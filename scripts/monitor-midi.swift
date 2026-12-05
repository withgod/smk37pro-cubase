// Read-only CoreMIDI input monitor. No MIDI output / SysEx / hardware writes.
import Foundation
import CoreMIDI

let arguments = Array(CommandLine.arguments.dropFirst())
let portName = "SMK-37 Pro_BLE Bluetooth"
func displayName(_ endpoint: MIDIEndpointRef) -> String {
    var value: Unmanaged<CFString>?
    guard MIDIObjectGetStringProperty(endpoint, kMIDIPropertyDisplayName, &value) == noErr,
          let value = value else { return "(unnamed)" }
    return value.takeRetainedValue() as String
}
let sources = (0..<MIDIGetNumberOfSources()).map { MIDIGetSource($0) }
for source in sources { print("INPUT \(displayName(source))") }
if arguments.contains("--list") { exit(0) }
guard let endpoint = sources.first(where: { displayName($0) == portName }) else {
    fputs("Bluetooth source not found; no USB fallback is selected.\n", stderr)
    exit(2)
}
let duration = arguments.first.flatMap(Double.init) ?? 30
guard duration > 0 && duration <= 120 else { exit(2) }
var client = MIDIClientRef()
var input = MIDIPortRef()
guard MIDIClientCreateWithBlock("SMK37Pro ReadOnly Monitor" as CFString, &client, nil) == noErr else { exit(3) }
defer { MIDIClientDispose(client) }
let result = MIDIInputPortCreateWithBlock(client, "SMK37Pro Monitor" as CFString, &input) { list, _ in
    let offset = MemoryLayout<MIDIPacketList>.offset(of: \.packet)!
    var packet = UnsafeRawPointer(list).advanced(by: offset).assumingMemoryBound(to: MIDIPacket.self)
    for _ in 0..<list.pointee.numPackets {
        let bytes = withUnsafeBytes(of: packet.pointee.data) { Array($0.prefix(Int(packet.pointee.length))) }
        print(bytes.map { String(format:"%02X", $0) }.joined(separator:" "))
        fflush(stdout)
        packet = UnsafePointer(MIDIPacketNext(packet))
    }
}
guard result == noErr else { exit(3) }
defer { MIDIPortDispose(input) }
guard MIDIPortConnectSource(input, endpoint, nil) == noErr else { exit(3) }
print("LISTENING \(portName) for \(duration)s; input only")
fflush(stdout)
RunLoop.current.run(until: Date().addingTimeInterval(duration))
MIDIPortDisconnectSource(input, endpoint)
