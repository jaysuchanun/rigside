// Runs the real page in WebKit on the Mac against the connected FM9, using the iPhone app's bridge.
// READ-ONLY: every message that could change the FM9 is dropped and counted.
import AppKit
import WebKit
let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let bridge = MidiBridge(); var blocked = 0, sent = 0
bridge.allow = { m in
  let q: Bool
  switch m[5] { case 0x08, 0x13, 0x1F, 0x0E: q = true
    case 0x0D: q = true
    case 0x0C: q = m[6] == 0x7F
    case 0x14: q = m[6] == 0x7F && m[7] == 0x7F
    case 0x01: q = m[6] == 0x2E || ((m[6] == 0x1F || m[6] == 0x1B) && m[7] == 0)
    default: q = false }
  if q { sent += 1 } else { blocked += 1 }; return q }
let web = RigsidePage.make(bridge); web.frame = NSRect(x: 0, y: 0, width: 393, height: 852)
let win = NSWindow(contentRect: web.frame, styleMask: [.borderless], backing: .buffered, defer: false); win.contentView = web
win.setFrameOrigin(NSPoint(x: 20, y: 60)); win.alphaValue = 0.02; win.ignoresMouseEvents = true; win.level = .floating; win.orderFrontRegardless() // must count as visible or WebKit throttles timers
let page = URL(fileURLWithPath: CommandLine.arguments[1]); web.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
func js(_ s: String) async -> Any? { try? await web.callAsyncJavaScript(s, contentWorld: .page) }
func shot(_ n: String) async { let i = try! await web.takeSnapshot(configuration: nil); let r = NSBitmapImageRep(data: i.tiffRepresentation!)!; try! r.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[2] + "/" + n + ".png")) }
Task { @MainActor in
  let wait = { (s: Double) in try? await Task.sleep(nanoseconds: UInt64(s * 1e9)) }
  _ = await wait(4)
  print(await js("return JSON.stringify({kind:dev.kind,online:dev.online,fw:dev.fw,preset:dev.preset,scene:dev.scene,scenes:dev.sceneNames,tempo:dev.tempo,blocks:[...dev.blocks.values()].map(b=>blockInfo(b.id).name+(b.bypassed?' off':' on')+' '+'ABCD'[b.channel]),cells:dev.grid.length})") ?? "nil")
  await shot("chain")
  for (id, n) in [(206, "nam"), (66, "reverb"), (70, "delay")] {
    _ = await js("openBlock(\(id))"); _ = await wait(id == 206 ? 3.5 : 1.5)
    if id == 206 { print(await js("return JSON.stringify(dev.models)") ?? "nil") }
    print(await js("return blockInfo(dev.open).name+': '+[...document.querySelectorAll('.sheet .row')].map(r=>r.querySelector('.nm').textContent+'='+r.querySelector('.val').textContent).join(', ')") ?? "nil"); await shot(n) }
  for g in 0..<8 {
    _ = await js("if(\(g)==0)document.querySelector('[data-t=global]').click();openGlobal(GROUPS[\(g)])"); _ = await wait(1.2)
    print(await js("return ui.g.name+': '+[...ui.gsheet.querySelectorAll('[aria-pressed=true],.band,.row')].map(r=>r.querySelector('.nm')?r.querySelector('.nm').textContent+'='+r.querySelector('.val').textContent:r.textContent).join(', ')") ?? "nil") }
  for l in 0..<9 {
    _ = await js("if(\(l)==0)openFoot();ui.f.layout=\(l);watchFoot();drawFoot()"); _ = await wait(2.4)
    print(await js("return 'FOOT \(l+1): '+[...Array(12)].map((_,s)=>(s+1)+'='+[0,1].map(hd=>[fraw('cat',hd,s),fraw('fn',hd,s),...[0,1,2].map(i=>fraw('opt',hd,s,i))].join('.')+' '+footLine(hd,s)).join(' | ')).join('; ')") ?? "nil") }
  await shot("foot"); _ = await js("closeFoot()")
  _ = await js("closeGlobal()"); _ = await wait(0.6); await shot("global")
  _ = await js("closeSheet();document.querySelector('[data-t=stage]').click()"); _ = await wait(0.5); await shot("stage")
  print("queries sent", sent, "writes blocked", blocked); exit(0)
}
app.run()
