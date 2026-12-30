// The program around the game for the Mac App Store, on macOS's own web engine (WebKit) instead of Electron: one window, the game's own files under game://,
// and nothing from the internet but the way to a friend's computer (Play as two). All encryption in it is Apple's own, so the store needs no French declaration (to-do.md).
// It does what steam/windows/app/main.js and preload.js do there. Only public parts of WebKit: Apple refuses the others. Built by webkit/build.sh; -D TESTING adds the door for our own tests.
import AppKit
import WebKit

let APP = "ElevenFold", SCHEME = "game", HOME = "game://elevenfold/", MEETING = ["0.peerjs.com", "elevenfold-relay.elevenfoldgame.workers.dev"] // core/coop/line.js: SERVERS
struct Level: Codable { let id: String; let floor: Int; let name: String }
struct Note: Codable { var at: String; var reached: [String]; var full: Bool }
let ENV = ProcessInfo.processInfo.environment
let GAME = Bundle.main.resourceURL!.appendingPathComponent("game", isDirectory: true).standardizedFileURL
let LEVELS = try! JSONDecoder().decode([Level].self, from: Data(contentsOf: GAME.appendingPathComponent("levels.json")))
#if TESTING
let HIDDEN = ENV["HIDDEN"] != nil, WINDOWED = ENV["WINDOWED"] != nil
func say(_ what: String, _ data: Any) { if let d = try? JSONSerialization.data(withJSONObject: data, options: [.fragmentsAllowed]) { FileHandle.standardOutput.write("@\(what) ".data(using: .utf8)! + d + "\n".data(using: .utf8)!) } }
#else
let HIDDEN = false, WINDOWED = false
#endif

func json(_ v: some Encodable) -> String { String(data: try! JSONEncoder().encode(v), encoding: .utf8)!.replacingOccurrences(of: "\u{2028}", with: "\\u2028").replacingOccurrences(of: "\u{2029}", with: "\\u2029") }

/* ---------- what is remembered between two evenings ---------- */
// elevenfold.json: the floor you are on, the floors reached, full screen. saves.json: a second copy of the game's own saves. WebKit may forget what a page keeps if nobody
// clicks or types for days, and it doesn't count a controller; whatever is missing in the page comes back from here.
final class Memory {
  let folder: URL, noteFile: URL, savesFile: URL; var note = Note(at: LEVELS[0].id, reached: [LEVELS[0].id], full: true), saves: [String: String] = [:]; private var due = false
  init() {
    var place = try! FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true).appendingPathComponent(Bundle.main.bundleIdentifier ?? APP, isDirectory: true)
    #if TESTING
    if let s = ENV["STORE"] { place.appendPathComponent("test-" + s, isDirectory: true) }
    #endif
    folder = place; noteFile = place.appendingPathComponent("elevenfold.json"); savesFile = place.appendingPathComponent("saves.json")
    try? FileManager.default.createDirectory(at: place, withIntermediateDirectories: true)
    if let d = try? Data(contentsOf: noteFile), let n = try? JSONDecoder().decode(Note.self, from: d) {
      let real = Set(LEVELS.map(\.id)); if real.contains(n.at) { note.at = n.at }; note.full = n.full
      note.reached = [LEVELS[0].id]; for id in n.reached where real.contains(id) && !note.reached.contains(id) { note.reached.append(id) }
    }
    if let d = try? Data(contentsOf: savesFile), let s = try? JSONDecoder().decode([String: String].self, from: d) { saves = s }
  }
  func keepNote() { do { try JSONEncoder().encode(note).write(to: noteFile, options: .atomic) } catch { NSLog("not remembered: %@", "\(error)") } }
  func changed() { if due { return }; due = true; DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.flush() } }
  func flush() { if !due { return }; due = false; do { try JSONEncoder().encode(saves).write(to: savesFile, options: .atomic) } catch { NSLog("no second copy: %@", "\(error)") } }
}

/* ---------- the files: a level's own first, then the shared ones ---------- */
let TYPE = ["html": "text/html", "js": "text/javascript", "mjs": "text/javascript", "css": "text/css", "json": "application/json", "png": "image/png", "jpg": "image/jpeg", "webp": "image/webp", "svg": "image/svg+xml", "glb": "model/gltf-binary", "bin": "application/octet-stream", "mp3": "audio/mpeg", "ogg": "audio/ogg", "wav": "audio/wav", "mp4": "video/mp4", "webm": "video/webm", "woff2": "font/woff2", "hdr": "application/octet-stream", "wasm": "application/wasm", "txt": "text/plain"]
final class Files: NSObject, WKURLSchemeHandler {
  private var open = Set<ObjectIdentifier>(); private let reader = DispatchQueue(label: "files", qos: .userInitiated, attributes: .concurrent)
  func webView(_ w: WKWebView, start task: any WKURLSchemeTask) {
    let id = ObjectIdentifier(task), url = task.request.url!, range = task.request.value(forHTTPHeaderField: "Range"); open.insert(id)
    reader.async {
      let (status, head, data) = Files.find(url, range)
      DispatchQueue.main.async {
        guard self.open.remove(id) != nil else { return } // the page has moved on; answering it now would end the program
        #if TESTING
        if status >= 400 { say("error", "\(status) \(url.absoluteString)") }
        #endif
        task.didReceive(HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: head)!); if !data.isEmpty { task.didReceive(data) }; task.didFinish()
      }
    }
  }
  func webView(_ w: WKWebView, stop task: any WKURLSchemeTask) { open.remove(ObjectIdentifier(task)) }
  static func find(_ url: URL, _ range: String?) -> (Int, [String: String], Data) {
    let parts = (url.path(percentEncoded: false)).split(separator: "/", omittingEmptySubsequences: true).map(String.init)
    guard let level = parts.first, LEVELS.contains(where: { $0.id == level }), !parts.contains("..") else { return (404, ["Content-Length": "0"], Data()) }
    let rest = parts.count > 1 ? parts.dropFirst().joined(separator: "/") : "index.html"
    for place in [level, "shared"] {
      let file = GAME.appendingPathComponent(place, isDirectory: true).appendingPathComponent(rest); guard let data = try? Data(contentsOf: file, options: .mappedIfSafe) else { continue }
      var head = ["Content-Type": TYPE[file.pathExtension] ?? "application/octet-stream", "Accept-Ranges": "bytes", "Cache-Control": "no-store"]
      if let r = range, let m = r.wholeMatch(of: /bytes=(\d*)-(\d*)/), !(m.1.isEmpty && m.2.isEmpty) {
        let from = Int(m.1) ?? max(0, data.count - (Int(m.2) ?? 0)), to = m.1.isEmpty ? data.count - 1 : min(Int(m.2) ?? data.count - 1, data.count - 1)
        if from > to { return (416, ["Content-Range": "bytes */\(data.count)", "Content-Length": "0"], Data()) }
        head["Content-Range"] = "bytes \(from)-\(to)/\(data.count)"; head["Content-Length"] = "\(to - from + 1)"; return (206, head, data.subdata(in: from ..< to + 1))
      }
      head["Content-Length"] = "\(data.count)"; return (200, head, data)
    }
    return (404, ["Content-Length": "0"], Data())
  }
}

/* ---------- the window ---------- */
final class Page: WKWebView { override func willOpenMenu(_ menu: NSMenu, with event: NSEvent) { menu.removeAllItems() } } // no "Reload" on a right click
final class Window: NSWindow {
  override func noResponder(for event: Selector) {} // no beep for a key the game doesn't use
  override func cancelOperation(_ sender: Any?) {} // Escape is the game's pause, it doesn't leave full screen
}

final class Program: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKScriptMessageHandler {
  let memory = Memory(), files = Files(); var window: Window!, page: Page!, content: WKUserContentController!, calm = false, awake: NSObjectProtocol?
  func applicationDidFinishLaunching(_: Notification) {
    menus(); let c = WKWebViewConfiguration(); content = c.userContentController; c.setURLSchemeHandler(files, forURLScheme: SCHEME); content.add(self, name: "app")
    c.mediaTypesRequiringUserActionForPlayback = []; c.preferences.inactiveSchedulingPolicy = .none; c.preferences.javaScriptCanOpenWindowsAutomatically = false; c.preferences.isElementFullscreenEnabled = false; c.allowsAirPlayForMediaPlayback = false
    #if TESTING
    if let s = ENV["STORE"], let id = UUID(uuidString: s) { c.websiteDataStore = WKWebsiteDataStore(forIdentifier: id) }
    #endif
    let area = (NSScreen.main ?? NSScreen.screens.first)?.visibleFrame.size ?? NSSize(width: 1440, height: 900), w = min(1600, (area.width * 0.85).rounded()), h = min(w * 9 / 16, area.height * 0.9).rounded()
    page = Page(frame: NSRect(x: 0, y: 0, width: w, height: h), configuration: c); page.navigationDelegate = self; page.underPageBackgroundColor = NSColor(srgbRed: 11 / 255, green: 26 / 255, blue: 51 / 255, alpha: 1); page.allowsLinkPreview = false
    window = Window(contentRect: NSRect(x: 0, y: 0, width: w, height: h), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
    window.title = APP; window.backgroundColor = page.underPageBackgroundColor; window.contentMinSize = NSSize(width: 960, height: 540); window.collectionBehavior = [.fullScreenPrimary]; window.isReleasedWhenClosed = false; window.tabbingMode = .disallowed; window.delegate = self; window.contentView = page; window.center()
    NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [self] e in if !e.isARepeat && (e.keyCode == 103 || e.keyCode == 36 && e.modifierFlags.contains(.option)) { window.toggleFullScreen(nil); return nil }; return e } // F11, Alt+Enter, as on Windows
    script(); guardNet { [self] in
      #if TESTING
      tests()
      #endif
      page.load(URLRequest(url: URL(string: HOME + memory.note.at + "/index.html")!))
      if HIDDEN { return }
      window.makeKeyAndOrderFront(nil); window.makeFirstResponder(page); NSApp.activate(); if memory.note.full && !WINDOWED { window.toggleFullScreen(nil) }
    }
  }
  // Only the service that introduces two players and the one that gives the backup route's keys, and only encrypted; the game itself goes straight between the two.
  func guardNet(_ then: @escaping () -> Void) {
    var hosts = MEETING.flatMap { ["https://\($0)/", "wss://\($0)/"] }; _ = hosts.count
    #if TESTING
    if let m = ENV["MEETING"] { hosts += ["http://\(m)/", "ws://\(m)/"] }
    #endif
    let rules: [[String: Any]] = ["^https?://", "^wss?://", "^ftp://"].map { ["trigger": ["url-filter": $0], "action": ["type": "block"]] } + hosts.map { ["trigger": ["url-filter": "^" + NSRegularExpression.escapedPattern(for: $0).replacingOccurrences(of: "\\/", with: "/")], "action": ["type": "ignore-previous-rules"]] }
    let text = String(data: try! JSONSerialization.data(withJSONObject: rules), encoding: .utf8)!
    WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "net", encodedContentRuleList: text) { [self] list, error in guard let list else { fatalError("no net rules: \(String(describing: error))") }; content.add(list); then() } // never without them
  }
  // What the game's menu may ask the program for (core/coop/play.js, and pack.js: Floors and Quit), and the second copy of the saves. Made anew for every page, so that it knows the newest state.
  func script() {
    content.removeAllUserScripts(); let reached = LEVELS.filter { memory.note.reached.contains($0.id) }
    let js = """
    (() => { const tell = m => window.webkit.messageHandlers.app.postMessage(m), kept = \(json(memory.saves));
      Object.defineProperty(window, 'desktop', {value: Object.freeze({quit: () => tell({quit: 1}), levels: \(json(reached)), floors: \(json(LEVELS))})});
      try { for (const k in kept) if (localStorage.getItem(k) === null) localStorage.setItem(k, kept[k]); for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k); if (kept[k] !== v) tell({set: k, to: v}); } } catch (e) { console.error('saves', e); }
      const P = Storage.prototype, {setItem, removeItem, clear} = P;
      P.setItem = function (k, v) { setItem.call(this, k, v); if (this === localStorage) tell({set: String(k), to: String(v)}); };
      P.removeItem = function (k) { removeItem.call(this, k); if (this === localStorage) tell({drop: String(k)}); };
      P.clear = function () { clear.call(this); if (this === localStorage) tell({empty: 1}); };
    })();
    """
    content.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    #if TESTING
    content.addUserScript(WKUserScript(source: "(() => { const say = t => webkit.messageHandlers.app.postMessage({log: String(t).slice(0, 600)}), was = console.error; console.error = (...a) => { say(a.map(x => x?.stack || x).join(' ')); was.apply(console, a); }; addEventListener('error', e => say((e.message || 'a file: ' + (e.target?.src || e.target?.href || '')) + ' ' + (e.error?.stack || '')), true); addEventListener('unhandledrejection', e => say('promise ' + (e.reason?.stack || e.reason))); })();" + (HIDDEN ? "navigator.getGamepads = () => [];" : "") + (ENV["INIT"] ?? ""), injectionTime: .atDocumentStart, forMainFrameOnly: true))
    #endif
  }
  func userContentController(_: WKUserContentController, didReceive m: WKScriptMessage) {
    guard m.frameInfo.isMainFrame, let b = m.body as? [String: Any] else { return }
    if b["quit"] != nil { NSApp.terminate(nil) }
    else if let k = b["set"] as? String, let v = b["to"] as? String { if memory.saves[k] != v { memory.saves[k] = v; memory.changed() } }
    else if let k = b["drop"] as? String { memory.saves[k] = nil; memory.changed() } else if b["empty"] != nil { memory.saves = [:]; memory.changed() }
    #if TESTING
    if let t = b["log"] as? String { say("error", t) }
    #endif
  }
  func webView(_: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
    guard let u = a.request.url, a.targetFrame != nil, u.absoluteString.hasPrefix(HOME) else { return decisionHandler(.cancel) }
    if a.targetFrame!.isMainFrame { note(u); script() }; decisionHandler(.allow)
  }
  func note(_ u: URL) {
    let id = u.pathComponents.count > 1 ? u.pathComponents[1] : "", hash = u.fragment ?? ""; guard LEVELS.contains(where: { $0.id == id }), !hash.hasPrefix("join=") else { return } // visiting a friend's floor is not reaching it
    if hash != "two" { memory.note.at = id } // they went up in the friend's journey; their own waits where it was
    if !memory.note.reached.contains(id) { memory.note.reached.append(id) }; memory.keepNote()
  }
  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { // a crash of the picture: back to the last save
    #if TESTING
    say("error", "CRASH")
    #endif
    w.load(URLRequest(url: URL(string: HOME + memory.note.at + "/index.html")!))
  }

  func windowDidEnterFullScreen(_: Notification) { memory.note.full = true; memory.keepNote() }
  func windowDidExitFullScreen(_: Notification) { memory.note.full = false; memory.keepNote() }
  func applicationShouldTerminateAfterLastWindowClosed(_: NSApplication) -> Bool { true }
  func applicationDidBecomeActive(_: Notification) { if awake == nil && !HIDDEN { awake = ProcessInfo.processInfo.beginActivity(options: [.userInitiated, .idleDisplaySleepDisabled], reason: "Playing") } } // with a controller nobody touches the keyboard, and the screen would go dark
  func applicationDidResignActive(_: Notification) { if let a = awake { ProcessInfo.processInfo.endActivity(a); awake = nil } }
  func applicationShouldTerminate(_: NSApplication) -> NSApplication.TerminateReply { // a controller shakes on after the program is gone unless it is told to stop: 'blur' stops it in core/controls and saves, and the message needs a moment
    if calm || page == nil { memory.flush(); return .terminateNow }; calm = true; page.evaluateJavaScript("dispatchEvent(new Event('blur')); window.save?.keep?.(true); 1") { _, _ in }
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.memory.flush(); NSApp.reply(toApplicationShouldTerminate: true) }; return .terminateLater
  }

  @objc func privacy(_: Any?) { let a = NSAlert(); a.messageText = "Privacy Policy"; a.informativeText = (try? String(contentsOf: Bundle.main.url(forResource: "privacy", withExtension: "txt")!, encoding: .utf8)) ?? ""; a.addButton(withTitle: "OK"); a.beginSheetModal(for: window) } // Apple's rule 5.1.1: easy to find inside the app
  func menus() {
    func item(_ t: String, _ a: Selector?, _ k: String = "", _ m: NSEvent.ModifierFlags = .command, _ to: AnyObject? = nil) -> NSMenuItem { let i = NSMenuItem(title: t, action: a, keyEquivalent: k); i.keyEquivalentModifierMask = m; i.target = to; return i }
    func menu(_ t: String, _ items: [NSMenuItem]) -> NSMenu { let m = NSMenu(title: t); items.forEach(m.addItem); return m }
    let line = NSMenuItem.separator, first = menu(APP, [item("About \(APP)", #selector(NSApplication.orderFrontStandardAboutPanel(_:))), line(), item("Hide \(APP)", #selector(NSApplication.hide(_:)), "h"), item("Hide Others", #selector(NSApplication.hideOtherApplications(_:)), "h", [.command, .option]), item("Show All", #selector(NSApplication.unhideAllApplications(_:))), line(), item("Quit \(APP)", #selector(NSApplication.terminate(_:)), "q")])
    let edit = menu("Edit", [item("Cut", #selector(NSText.cut(_:)), "x"), item("Copy", #selector(NSText.copy(_:)), "c"), item("Paste", #selector(NSText.paste(_:)), "v"), item("Select All", #selector(NSText.selectAll(_:)), "a")]) // Cmd+V for a friend's code
    let view = menu("View", [item("Enter Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])]), windows = menu("Window", [item("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"), item("Zoom", #selector(NSWindow.performZoom(_:))), item("Close", #selector(NSWindow.performClose(_:)), "w")]), help = menu("Help", [item("Privacy Policy", #selector(privacy(_:)), "", .command, self)])
    let bar = NSMenu(); for m in [first, edit, view, windows, help] { let i = NSMenuItem(); i.submenu = m; bar.addItem(i) }; NSApp.mainMenu = bar; NSApp.windowsMenu = windows; NSApp.helpMenu = help
  }

  #if TESTING
  // The door for webkit/drive.mjs: one JSON per line on stdin, {n, js} or {n, load} or {n, picture} or {n, press: "privacy"}; the answer comes as "@answer {n, value | error}" on stdout.
  func tests() {
    if HIDDEN { // drawn like on a real screen, but never on one: a window that nobody can see doesn't draw otherwise. This private switch is only in test versions
      let s = Selector(("_setWindowOcclusionDetectionEnabled:")); if page.responds(to: s) { typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void; unsafeBitCast(page.method(for: s), to: F.self)(page, s, false) } else { say("error", "drawing may be slow while hidden") }
      let size = (ENV["SIZE"] ?? "1280x720").split(separator: "x").compactMap { Double($0) }; window.styleMask = [.borderless]; window.setFrame(NSRect(x: -20000, y: -20000, width: size[0], height: size[1]), display: true); window.ignoresMouseEvents = true; window.orderBack(nil)
    }
    Thread.detachNewThread { while let l = readLine() { DispatchQueue.main.async { self.order(l) } }; DispatchQueue.main.async { NSApp.terminate(nil) } }; say("ready", ["folder": memory.folder.path, "sandboxed": ENV["APP_SANDBOX_CONTAINER_ID"] != nil])
  }
  func order(_ l: String) {
    guard let o = (try? JSONSerialization.jsonObject(with: Data(l.utf8))) as? [String: Any], let n = o["n"] else { return }; func answer(_ v: Any) { say("answer", ["n": n, "value": v]) }; func fail(_ e: String) { say("answer", ["n": n, "error": e]) }
    if let js = o["js"] as? String { page.callAsyncJavaScript("const r = await (0, eval)(code); return r === undefined ? 'null' : JSON.stringify(r) ?? 'null'", arguments: ["code": js], in: nil, in: .page) { r in switch r { case .success(let v): answer(v); case .failure(let e): fail(((e as NSError).userInfo["WKJavaScriptExceptionMessage"] as? String) ?? "\(e)") } } }
    else if let u = o["load"] as? String { page.load(URLRequest(url: URL(string: u)!)); answer("null") }
    else if o["picture"] != nil { let c = WKSnapshotConfiguration(); page.takeSnapshot(with: c) { i, e in guard let t = i?.tiffRepresentation, let j = NSBitmapImageRep(data: t)?.representation(using: .jpeg, properties: [.compressionFactor: 0.85]) else { return fail("\(String(describing: e))") }; answer("\"" + j.base64EncodedString() + "\"") } }
    else if o["press"] as? String == "privacy" { privacy(nil); DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [self] in let s = window.attachedSheet; answer(json(s != nil)); if let s { window.endSheet(s) } } }
  }
  #endif
}

let program = Program(); NSApplication.shared.delegate = program; NSApp.setActivationPolicy(HIDDEN ? .prohibited : .regular); NSApp.run()
