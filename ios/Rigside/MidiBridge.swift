import CoreMIDI
import Foundation
import WebKit

/// Connects the page to the FM9's USB-MIDI port through Core MIDI.
/// The page posts {op:"open"} and {op:"send", data:[bytes]}; incoming bytes go to window.__midiIn.
final class MidiBridge: NSObject, WKScriptMessageHandler {
    weak var web: WKWebView?
    /// Optional filter used by the Mac test harness to guarantee read-only runs.
    var allow: (([UInt8]) -> Bool)?
    private var client = MIDIClientRef(), input = MIDIPortRef(), output = MIDIPortRef()
    private var source = MIDIEndpointRef(), destination = MIDIEndpointRef()
    private var pending: [UInt8] = []
    private var flushScheduled = false

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let op = body["op"] as? String else { return }
        if op == "open" { open() }
        if op == "send", let d = body["data"] as? [NSNumber] { send(d.map { $0.uint8Value }) }
    }

    private func open() {
        if client == 0 {
            MIDIClientCreateWithBlock("Rigside" as CFString, &client) { [weak self] note in
                if note.pointee.messageID == .msgSetupChanged { DispatchQueue.main.async { self?.scan() } }
            }
            MIDIOutputPortCreate(client, "out" as CFString, &output)
            MIDIInputPortCreateWithBlock(client, "in" as CFString, &input) { [weak self] list, _ in
                var bytes: [UInt8] = []
                for packet in list.unsafeSequence() { bytes.append(contentsOf: packet.rigsideBytes()) }
                DispatchQueue.main.async { self?.receive(bytes) }
            }
        }
        source = 0; destination = 0
        scan()
    }

    private func name(_ o: MIDIObjectRef) -> String {
        var s: Unmanaged<CFString>?
        MIDIObjectGetStringProperty(o, kMIDIPropertyDisplayName, &s)
        return (s?.takeRetainedValue() as String?) ?? ""
    }

    private func scan() {
        let isFM9 = { (o: MIDIObjectRef) in self.name(o).range(of: "fm.?9", options: [.regularExpression, .caseInsensitive]) != nil }
        let s = (0..<MIDIGetNumberOfSources()).map(MIDIGetSource).first(where: isFM9) ?? 0
        let d = (0..<MIDIGetNumberOfDestinations()).map(MIDIGetDestination).first(where: isFM9) ?? 0
        if s != source {
            if source != 0 { MIDIPortDisconnectSource(input, source) }
            if s != 0 { MIDIPortConnectSource(input, s, nil) }
            source = s
        }
        destination = d
        web?.evaluateJavaScript("window.__midiState&&window.__midiState(\(s != 0 && d != 0))")
    }

    /// Batches incoming packets so a full block read costs a few script calls, not hundreds.
    private func receive(_ bytes: [UInt8]) {
        pending += bytes
        guard !flushScheduled else { return }
        flushScheduled = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.008) { [weak self] in
            guard let self else { return }
            let chunk = self.pending
            self.pending = []
            self.flushScheduled = false
            self.web?.evaluateJavaScript("window.__midiIn&&window.__midiIn([\(chunk.map(String.init).joined(separator: ","))])")
        }
    }

    private func send(_ bytes: [UInt8]) {
        guard destination != 0, !bytes.isEmpty, bytes.count < 900, allow?(bytes) ?? true else { return }
        var list = MIDIPacketList()
        withUnsafeMutablePointer(to: &list) { p in
            let first = MIDIPacketListInit(p)
            let size = MemoryLayout<MIDIPacketList>.size
            guard bytes.count <= 256 else { return }
            _ = MIDIPacketListAdd(p, size, first, 0, bytes.count, bytes)
            MIDISend(output, destination, p)
        }
    }
}

extension UnsafePointer where Pointee == MIDIPacket {
    func rigsideBytes() -> [UInt8] {
        let start = UnsafeRawPointer(self).advanced(by: MemoryLayout<MIDIPacket>.offset(of: \MIDIPacket.data)!)
        return Array(UnsafeRawBufferPointer(start: start, count: Int(pointee.length)))
    }
}

enum RigsidePage {
    static func make(_ bridge: MidiBridge) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.userContentController.add(bridge, name: "rigsideMidi")
        let web = WKWebView(frame: .zero, configuration: config)
        bridge.web = web
        return web
    }
}
