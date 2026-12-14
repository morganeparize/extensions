import AppKit
import ApplicationServices

struct Failure: Error {
    let message: String
    init(_ message: String) { self.message = message }
}

extension AXUIElement {
    func attribute(_ name: String) -> AnyObject? {
        var value: CFTypeRef?
        guard AXUIElementCopyAttributeValue(self, name as CFString, &value) == .success else { return nil }
        return value
    }

    var children: [AXUIElement] { attribute("AXChildren") as? [AXUIElement] ?? [] }
    var id: String { attribute("AXIdentifier") as? String ?? "" }
    var role: String { attribute("AXRole") as? String ?? "" }
    var label: String { attribute("AXDescription") as? String ?? attribute("AXTitle") as? String ?? "" }
    var checked: Bool { (attribute("AXValue") as? NSNumber)?.boolValue == true }
    var isToggle: Bool { ["AXCheckBox", "AXRadioButton", "AXButton"].contains(role) }

    func press() throws {
        guard AXUIElementPerformAction(self, "AXPress" as CFString) == .success else {
            throw Failure("Cannot press " + label)
        }
    }

    func find(_ matches: (AXUIElement) -> Bool, depth: Int = 5) -> AXUIElement? {
        if matches(self) { return self }
        guard depth > 0, role != "AXApplication" || depth == 5 else { return nil }
        for child in children {
            if let result = child.find(matches, depth: depth - 1) { return result }
        }
        return nil
    }
}

func app(_ name: String) throws -> AXUIElement {
    guard let process = NSWorkspace.shared.runningApplications.first(where: { $0.executableURL?.lastPathComponent == name })
    else { throw Failure(name + " is unavailable") }
    return AXUIElementCreateApplication(process.processIdentifier)
}

func wait<T>(_ error: String, _ read: () -> T?) throws -> T {
    for _ in 0..<35 {
        if let result = read() { return result }
        Thread.sleep(forTimeInterval: 0.04)
    }
    throw Failure(error)
}

func run(_ args: [String]) throws -> String {
    guard AXIsProcessTrusted() else { throw Failure("Allow Raycast in Accessibility settings") }
    let bar = try app("MenuBarAgent")
    let center = try app("ControlCenter")
    let windows = bar.attribute("AXWindows") as? [AXUIElement] ?? []
    guard let sound = (windows + [bar]).lazy.compactMap({ root in
        root.find { $0.id == "com.apple.menuextra.sound" }
    }).first else { throw Failure("Show Sound in the menu bar") }
    func panel() -> AXUIElement? {
        let windows = center.attribute("AXWindows") as? [AXUIElement] ?? []
        for window in windows {
            if let area = window.find({ $0.role == "AXScrollArea" && $0.children.contains { $0.id.hasPrefix("sound-device-") } }) {
                return area
            }
        }
        return nil
    }
    let opened = panel() == nil
    if opened { try sound.press() }
    let area = try wait("Sound menu did not open", panel)
    defer { if opened && panel() != nil { try? sound.press() } }
    let rows = area.children
    guard let device = rows.first(where: { $0.id.hasPrefix("sound-device-") && $0.isToggle && $0.checked }),
          let triangle = rows.first(where: { $0.role == "AXDisclosureTriangle" && $0.id == device.id })
    else { throw Failure("Select your AirPods as the audio output") }
    let deviceID = device.id
    if !triangle.checked { try triangle.press() }

    let table = URL(fileURLWithPath: "/System/Library/CoreServices/ControlCenter.app/Contents/Resources/ListeningMode.loctable")
    let resources = try PropertyListSerialization.propertyList(from: Data(contentsOf: table), format: nil)
    guard let translations = resources as? [String: [String: Any]] else { throw Failure("Unknown language table") }
    let conversation = args.isEmpty
    let sectionKey = conversation ? "Conversation Awareness" : "Listening Mode"
    let reading = args == ["--current"]
    let modes = ["Transparency", "Adaptive", "Noise Cancellation"]
    guard conversation || reading || (args.count == 1 && modes.contains(args[0])) else {
        throw Failure("Unknown listening mode")
    }
    let keys = conversation ? ["CONVERSATION_DETECT_OFF", "CONVERSATION_DETECT_ON"] : (reading ? modes : args)
    let languages = translations.values.compactMap { $0 as? [String: String] }
    // Regional variants can share a heading but use different mode names.
    let labels = try wait("Selected modes unavailable for this output") {
        let visible = Set(area.children.filter { $0.id == deviceID }.map(\.label))
        return languages.first { strings in
            ([sectionKey] + keys).allSatisfy { key in
                guard let text = strings[key] else { return false }
                return visible.contains(text)
            }
        }
    }
    let heading = labels[sectionKey] ?? sectionKey
    let names = keys.map { labels[$0] ?? $0 }
    func controls() -> [AXUIElement]? {
        let items = area.children.filter { $0.id == deviceID }
        guard let start = items.firstIndex(where: { $0.label == heading }) else { return nil }
        let section = items.dropFirst(start + 1).prefix { $0.role != "AXHeading" }
        let buttons = names.compactMap { name in section.first { $0.isToggle && $0.label == name } }
        return buttons.count == keys.count ? buttons : nil
    }
    let buttons = try wait("Unavailable: " + heading + " (" + names.joined(separator: ", ") + ")", controls)
    if reading {
        return try wait("No active listening mode") {
            guard let index = controls()?.firstIndex(where: { $0.checked }) else { return nil }
            return keys[index]
        }
    }
    let target = conversation && buttons[0].checked ? 1 : 0
    if buttons[target].checked { return names[target] }
    try buttons[target].press()
    // Control Center can briefly select a mode before the AirPods reject it.
    let clock = ContinuousClock()
    var selectedSince: ContinuousClock.Instant?
    let failure = conversation ? "Changement non confirmé" : "Mode non confirmé · Vérifie le port des AirPods"
    _ = try wait(failure) { () -> Bool? in
        guard controls()?[target].checked == true else {
            selectedSince = nil
            return nil
        }
        let start = selectedSince ?? clock.now
        selectedSince = start
        return start.duration(to: clock.now) >= .milliseconds(650) ? true : nil
    }
    return names[target]
}

do {
    print(try run(Array(CommandLine.arguments.dropFirst())))
} catch {
    let message = (error as? Failure)?.message ?? error.localizedDescription
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}
