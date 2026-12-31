import AppKit

// Reference macOS loader snippet; caller resolves style and state via the validated contract manifest.
// Native macOS runtime verification is tracked separately and not claimed by this file alone.
func buddyCursor(styleDirectory: URL, state: String) -> NSCursor? {
    let states = [
        "idle", "observe", "click", "drag", "scroll", "text",
        "key", "navigate", "app", "transfer", "record", "system",
        "waiting", "done", "failed", "takeover",
    ]
    guard states.contains(state) else { return nil }
    let image = NSImage(size: NSSize(width: 32, height: 32))
    for pixels in [32, 64] {
        let url = styleDirectory.appendingPathComponent("\(state)-\(pixels).png")
        guard let rep = NSBitmapImageRep(contentsOf: url) else { return nil }
        rep.size = NSSize(width: 32, height: 32)
        image.addRepresentation(rep)
    }
    return NSCursor(image: image, hotSpot: NSPoint(x: 4, y: 4))
}
