// swift-tools-version: 5.9
import PackageDescription
import AppleProductTypes

let package = Package(
    name: "Rigside",
    platforms: [.iOS("16.0")],
    products: [
        .iOSApplication(
            name: "Rigside",
            targets: ["Rigside"],
            bundleIdentifier: "app.rigside.editor",
            displayVersion: "1.0",
            bundleVersion: "1",
            appIcon: .placeholder(icon: .guitar),
            accentColor: .presetColor(.orange),
            supportedDeviceFamilies: [.pad, .phone],
            supportedInterfaceOrientations: [.portrait, .landscapeLeft, .landscapeRight, .portraitUpsideDown(.when(deviceFamilies: [.pad]))]
        )
    ],
    targets: [.executableTarget(name: "Rigside", path: ".", resources: [.process("Resources")])]
)
