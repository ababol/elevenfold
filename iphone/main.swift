// The program around the game for the iPhone, on iOS's own web engine (WKWebView): one full screen page, the game's own files under game://, and nothing from the internet
// but the way to a friend (Play as two). The same idea as mac-app-store/build/webkit/main.swift; what differs is the phone: scenes, edges, the background, memory.
// Only public parts of WebKit. Built by build.sh; -D TESTING adds the door for our own tests (drive.mjs).
import UIKit
import WebKit

let APP = "ElevenFold", SCHEME = "game", HOME = "game://elevenfold/", MEETING = ["0.peerjs.com", "elevenfold-relay.elevenfoldgame.workers.dev", "scores.elevenfoldgame.com"] // core/coop/line.js: SERVERS; the last one is the leaderboard (tools/build.js --scores)
let NIGHT = UIColor(red: 11 / 255, green: 26 / 255, blue: 51 / 255, alpha: 1), DAWN = UIColor(red: 1, green: 246 / 255, blue: 220 / 255, alpha: 1)
struct Level: Codable { let id: String; let floor: Int; let name: String }
struct Note: Codable { var at: String; var reached: [String] }
let ENV = ProcessInfo.processInfo.environment
let GAME = Bundle.main.resourceURL!.appendingPathComponent("game", isDirectory: true).standardizedFileURL
let LEVELS = try! JSONDecoder().decode([Level].self, from: Data(contentsOf: GAME.appendingPathComponent("levels.json")))
func json(_ v: some Encodable) -> String { String(data: try! JSONEncoder().encode(v), encoding: .utf8)!.replacingOccurrences(of: "\u{2028}", with: "\\u2028").replacingOccurrences(of: "\u{2029}", with: "\\u2029") }

/* ---------- what is remembered between two evenings ---------- */
// elevenfold.json: the floor you are on and the floors reached. saves.json: a second copy of the game's own saves, should WebKit forget what the page keeps.
final class Memory {
  let noteFile: URL, savesFile: URL; var note = Note(at: LEVELS[0].id, reached: [LEVELS[0].id]), saves: [String: String] = [:]; private var due = false
  init() {
    let place = try! FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true).appendingPathComponent(APP, isDirectory: true)
    noteFile = place.appendingPathComponent("elevenfold.json"); savesFile = place.appendingPathComponent("saves.json"); try? FileManager.default.createDirectory(at: place, withIntermediateDirectories: true)
    if let d = try? Data(contentsOf: noteFile), let n = try? JSONDecoder().decode(Note.self, from: d) {
      let real = Set(LEVELS.map(\.id)); if real.contains(n.at) { note.at = n.at }; for id in n.reached where real.contains(id) && !note.reached.contains(id) { note.reached.append(id) }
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
      if let r = range, let m = r.wholeMatch(of: #/bytes=(\d*)-(\d*)/#), !(m.1.isEmpty && m.2.isEmpty) {
        let from = Int(m.1) ?? max(0, data.count - (Int(m.2) ?? 0)), to = m.1.isEmpty ? data.count - 1 : min(Int(m.2) ?? data.count - 1, data.count - 1)
        if from > to { return (416, ["Content-Range": "bytes */\(data.count)", "Content-Length": "0"], Data()) }
        head["Content-Range"] = "bytes \(from)-\(to)/\(data.count)"; head["Content-Length"] = "\(to - from + 1)"; return (206, head, data.subdata(in: from ..< to + 1))
      }
      head["Content-Length"] = "\(data.count)"; return (200, head, data)
    }
    return (404, ["Content-Length": "0"], Data())
  }
}

/* ---------- the page ---------- */
final class Screen: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
  let memory = Memory(), files = Files(); var page: WKWebView!, content: WKUserContentController!, netRules: WKContentRuleList!, dead = false, ends: [Date] = [], floor = "", session: [String: String] = [:]
  override var prefersStatusBarHidden: Bool { true }
  override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all } // a swipe near the edge is a dodge first; iOS asks for a second one before it leaves the game
  override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }

  override func viewDidLoad() {
    super.viewDidLoad(); view.backgroundColor = NIGHT
    NotificationCenter.default.addObserver(forName: UIResponder.keyboardDidHideNotification, object: nil, queue: .main) { [weak self] _ in self?.page?.scrollView.setContentOffset(.zero, animated: false) } // the page was pushed up for the field with the friend's code
    guardNet { [self] in
      fresh()
      #if TESTING
      door()
      #endif
      load()
    }
  }
  // Every floor gets a page of its own. In one and the same page iOS still holds the old floor while the new one is being built, and at 2 GB it closes the page (iPhone 16 Pro, second or third floor of an evening).
  func fresh() {
    if let old = page { old.navigationDelegate = nil; old.stopLoading(); content.removeAllScriptMessageHandlers(); content.removeAllUserScripts(); content.removeAllContentRuleLists(); old.removeFromSuperview(); page = nil; content = nil }
    view.backgroundColor = NIGHT; let c = WKWebViewConfiguration(); content = c.userContentController; c.setURLSchemeHandler(files, forURLScheme: SCHEME); content.add(self, name: "app")
    c.mediaTypesRequiringUserActionForPlayback = []; c.allowsInlineMediaPlayback = true; c.allowsAirPlayForMediaPlayback = false; c.allowsPictureInPictureMediaPlayback = false; c.dataDetectorTypes = []; c.preferences.javaScriptCanOpenWindowsAutomatically = false; c.preferences.isElementFullscreenEnabled = false
    page = WKWebView(frame: view.bounds, configuration: c); page.autoresizingMask = [.flexibleWidth, .flexibleHeight]; page.navigationDelegate = self; page.allowsLinkPreview = false; page.isOpaque = false; page.backgroundColor = NIGHT; page.underPageBackgroundColor = NIGHT
    let s = page.scrollView; s.contentInsetAdjustmentBehavior = .never; s.isScrollEnabled = false; s.bounces = false; s.showsVerticalScrollIndicator = false; s.showsHorizontalScrollIndicator = false
    view.addSubview(page); content.add(netRules); script()
    #if TESTING
    page.isInspectable = true
    #endif
  }
  func move(_ to: URL) { // to another floor: the old page saves as on every farewell, then it goes, and gets a moment to give its memory back
    // iOS ends the graphics process too when memory is short, 0.2 to 0.6 s after the page, and a page that has begun to load by then stops (Arnaud's iPhone, 1 January 2027, with 0.4 s here). Should it ever take longer, the page opens anew by itself (core/index.html).
    page.evaluateJavaScript("dispatchEvent(new PageTransitionEvent('pagehide', {persisted: false})); 1") { [self] _, _ in
      floor = ""; fresh(); if to.fragment?.hasPrefix("came-") == true || to.fragment == "two" { for v in [view, page, page.scrollView] { v!.backgroundColor = DAWN } } // the floor below ended in white, and the next one's loading screen has this colour (core/menu.css)
      DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [self] in page.load(URLRequest(url: to)) }
    }
  }
  func load(_ hash: String = "") { dead = false; page.load(URLRequest(url: URL(string: HOME + memory.note.at + "/index.html" + hash)!)) }

  // Only the service that introduces two players and the one that gives the backup route's keys, and only encrypted; the game itself goes straight between the two.
  func guardNet(_ then: @escaping () -> Void) {
    let hosts = MEETING.flatMap { ["https://\($0)/", "wss://\($0)/"] }
    let rules: [[String: Any]] = ["^https?://", "^wss?://", "^ftp://"].map { ["trigger": ["url-filter": $0], "action": ["type": "block"]] } + hosts.map { ["trigger": ["url-filter": "^" + NSRegularExpression.escapedPattern(for: $0).replacingOccurrences(of: "\\/", with: "/")], "action": ["type": "ignore-previous-rules"]] }
    let text = String(data: try! JSONSerialization.data(withJSONObject: rules), encoding: .utf8)!
    WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "net", encodedContentRuleList: text) { [self] list, error in guard let list else { fatalError("no net rules: \(String(describing: error))") }; netRules = list; then() } // never without them
  }
  // What the game may ask the program for, and the second copy of the saves. Made anew for every page, so that it knows the newest state.
  // navigator.standalone: the game then behaves as from the Home Screen: under the camera, signs and buttons clear of it, no card about full screen (core/controls/controls.js).
  func script() {
    content.removeAllUserScripts(); let reached = LEVELS.filter { memory.note.reached.contains($0.id) }
    let js = """
    (() => { const tell = m => window.webkit.messageHandlers.app.postMessage(m), kept = \(json(memory.saves)), tab = \(json(session));
      try { for (const k in tab) if (sessionStorage.getItem(k) === null) sessionStorage.setItem(k, tab[k]); } catch {}
      Object.defineProperty(navigator, 'standalone', {value: true, configurable: true});
      Object.defineProperty(window, 'desktop', {value: Object.freeze({phone: true, privacy: () => tell({privacy: 1}), levels: \(json(reached)), floors: \(json(LEVELS))})});
      try { for (const k in kept) if (localStorage.getItem(k) === null) localStorage.setItem(k, kept[k]); for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k); if (kept[k] !== v) tell({set: k, to: v}); } } catch (e) { console.error('saves', e); }
      const P = Storage.prototype, {setItem, removeItem, clear} = P;
      P.setItem = function (k, v) { setItem.call(this, k, v); tell({[this === localStorage ? 'set' : 'tab']: String(k), to: String(v)}); };
      P.removeItem = function (k) { removeItem.call(this, k); tell({[this === localStorage ? 'drop' : 'untab']: String(k)}); };
      P.clear = function () { clear.call(this); tell({[this === localStorage ? 'empty' : 'untabAll']: 1}); };
      addEventListener('mousedown', e => { if (document.activeElement?.matches?.('input:not([readonly])') && e.target.closest?.('button')) e.preventDefault(); }, true); // a button beside a field with the keyboard up: the field keeps the keyboard until the tap has counted. Otherwise the form jumps back to its long shape (phone.css) between finger and click, and the first tap on "Skip", "Join the leaderboard" or a friend's "Join" is lost
      for (const k of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click']) addEventListener(k, e => { if (!e.target.closest?.('[data-privacy]')) return; e.stopImmediatePropagation(); if (k === 'click') window.desktop.privacy(); }, true);
    })();
    """
    content.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    #if TESTING
    content.addUserScript(WKUserScript(source: "(() => { const say = t => webkit.messageHandlers.app.postMessage({log: String(t).slice(0, 600)}), was = console.error; console.error = (...a) => { say(a.map(x => x?.stack || x).join(' ')); was.apply(console, a); }; addEventListener('error', e => say((e.message || 'a file: ' + (e.target?.src || e.target?.href || '')) + ' ' + (e.error?.stack || '')), true); addEventListener('unhandledrejection', e => say('promise ' + (e.reason?.stack || e.reason))); })();" + ((try? String(contentsOf: DOOR.appendingPathComponent("init.js"), encoding: .utf8)) ?? ""), injectionTime: .atDocumentStart, forMainFrameOnly: true))
    #endif
  }
  func userContentController(_: WKUserContentController, didReceive m: WKScriptMessage) {
    guard m.frameInfo.isMainFrame, let b = m.body as? [String: Any] else { return }
    if b["privacy"] != nil { privacy() }
    else if let k = b["set"] as? String, let v = b["to"] as? String { if memory.saves[k] != v { memory.saves[k] = v; memory.changed() } }
    else if let k = b["drop"] as? String { memory.saves[k] = nil; memory.changed() } else if b["empty"] != nil { memory.saves = [:]; memory.changed() }
    if let k = b["tab"] as? String { session[k] = b["to"] as? String } else if let k = b["untab"] as? String { session[k] = nil } else if b["untabAll"] != nil { session = [:] }
    #if TESTING
    if let t = b["log"] as? String { say("error", t) }
    #endif
  }
  func webView(_: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
    guard let u = a.request.url, a.targetFrame != nil, u.absoluteString.hasPrefix(HOME) else { return decisionHandler(.cancel) }
    if a.targetFrame!.isMainFrame { let to = u.pathComponents.count > 1 ? u.pathComponents[1] : ""; note(u); if !floor.isEmpty && to != floor { decisionHandler(.cancel); return DispatchQueue.main.async { self.move(u) } }; floor = to; script() }; decisionHandler(.allow)
  }
  func note(_ u: URL) {
    let id = u.pathComponents.count > 1 ? u.pathComponents[1] : "", hash = u.fragment ?? ""; guard LEVELS.contains(where: { $0.id == id }), !hash.hasPrefix("join=") else { return } // visiting a friend's floor is not reaching it
    if hash != "two" { memory.note.at = id } // they went up in the friend's journey; their own waits where it was
    if !memory.note.reached.contains(id) { memory.note.reached.append(id) }; memory.keepNote()
  }

  /* ---------- iOS takes the page away: too much memory, or long in the background ---------- */
  func webViewWebContentProcessDidTerminate(_: WKWebView) {
    #if TESTING
    say("error", "CRASH \(UIApplication.shared.applicationState == .active ? "in front" : "behind")")
    #endif
    dead = true; if UIApplication.shared.applicationState == .active { again() } // behind other apps nothing may load: front() does it
  }
  func again() { // back to the last save. Three times in two minutes: stop and say so, instead of trying for ever
    ends = ends.filter { $0.timeIntervalSinceNow > -120 } + [Date()]; if ends.count < 3 { return afresh() }
    let a = UIAlertController(title: "ElevenFold needs more memory", message: "Your game is saved. Close other apps, then try again.", preferredStyle: .alert); a.addAction(UIAlertAction(title: "Try again", style: .default) { [self] _ in ends = []; afresh() }); present(a, animated: true)
  }
  func afresh() { dead = false; floor = ""; fresh(); DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [self] in load() } } // the graphics process ends with the page; a page that starts before the next one is there finds no graphics and stays empty
  func front() { UIApplication.shared.isIdleTimerDisabled = true; setNeedsUpdateOfScreenEdgesDeferringSystemGestures(); if dead && presentedViewController == nil { ends = []; afresh() } } // with a controller nobody touches the glass, and the screen would go dark
  func behind() { // 'blur' pauses the game and saves
    UIApplication.shared.isIdleTimerDisabled = false; var id = UIBackgroundTaskIdentifier.invalid; let done = { if id != .invalid { UIApplication.shared.endBackgroundTask(id); id = .invalid } }
    id = UIApplication.shared.beginBackgroundTask(expirationHandler: done); page.evaluateJavaScript("dispatchEvent(new Event('blur')); window.save?.keep?.(true); 1") { _, _ in }
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self.memory.flush(); done() }
  }

  func privacy() { // Apple's rule 5.1.1: easy to find inside the app
    if presentedViewController != nil { return }
    let c = UIViewController(), t = UITextView(); t.text = (try? String(contentsOf: Bundle.main.url(forResource: "privacy", withExtension: "txt")!, encoding: .utf8)) ?? ""; t.isEditable = false; t.font = .preferredFont(forTextStyle: .body); t.adjustsFontForContentSizeCategory = true; t.textContainerInset = UIEdgeInsets(top: 16, left: 20, bottom: 24, right: 20); t.dataDetectorTypes = [.link]
    c.view.backgroundColor = .systemBackground; t.alwaysBounceVertical = true; t.translatesAutoresizingMaskIntoConstraints = false; c.view.addSubview(t); let g = c.view.safeAreaLayoutGuide // clear of the camera and of the title
    NSLayoutConstraint.activate([t.leadingAnchor.constraint(equalTo: g.leadingAnchor), t.trailingAnchor.constraint(equalTo: g.trailingAnchor), t.topAnchor.constraint(equalTo: g.topAnchor), t.bottomAnchor.constraint(equalTo: c.view.bottomAnchor)])
    c.title = "Privacy Policy"; c.navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .done, primaryAction: UIAction { [weak self] _ in self?.dismiss(animated: true) }); present(Upright(rootViewController: c), animated: true)
  }
  final class Upright: UINavigationController { override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape } }

  #if TESTING
  // The door for drive.mjs, through files, because that works on a simulated and on a real iPhone: Documents/door/ask-N.json {js} or {load} or {picture} or {press: "privacy"}; the answer is answer-N.json {value} or {error}.
  func door() {
    try? FileManager.default.createDirectory(at: DOOR, withIntermediateDirectories: true); for f in (try? FileManager.default.contentsOfDirectory(at: DOOR, includingPropertiesForKeys: nil)) ?? [] where f.lastPathComponent != "init.js" { try? FileManager.default.removeItem(at: f) } // what an earlier test left
    say("ready", ["ios": UIDevice.current.systemVersion]); var last = 0
    Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { [self] _ in
      let f = DOOR.appendingPathComponent("ask-\(last + 1).json"); guard let d = try? Data(contentsOf: f), let o = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] else { return }; last += 1; let n = last; try? FileManager.default.removeItem(at: f)
      func put(_ v: [String: Any]) { try? JSONSerialization.data(withJSONObject: v).write(to: DOOR.appendingPathComponent("answer-\(n).json"), options: .atomic) }
      if let js = o["js"] as? String { page.callAsyncJavaScript("const r = await (0, eval)(code); return r === undefined ? 'null' : JSON.stringify(r) ?? 'null'", arguments: ["code": js], in: nil, in: .page) { r in switch r { case .success(let v): put(["value": v]); case .failure(let e): put(["error": ((e as NSError).userInfo["WKJavaScriptExceptionMessage"] as? String) ?? "\(e)"]) } } }
      else if let u = o["load"] as? String { page.load(URLRequest(url: URL(string: u)!)); put(["value": "null"]) }
      else if o["picture"] != nil { page.takeSnapshot(with: nil) { i, e in if let j = i?.jpegData(compressionQuality: 0.85) { put(["value": "\"" + j.base64EncodedString() + "\""]) } else { put(["error": "\(String(describing: e))"]) } } }
      else if o["press"] as? String == "privacy" { privacy(); put(["value": "null"]) } else if o["press"] as? String == "close" { dismiss(animated: false); put(["value": "null"]) }
    }
  }
  #endif
}
#if TESTING
let DOOR = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("door", isDirectory: true)
func say(_ what: String, _ data: Any) { // to the console, and into a file for a phone without one
  guard let d = try? JSONSerialization.data(withJSONObject: data, options: [.fragmentsAllowed]) else { return }; let line = "@\(what) ".data(using: .utf8)! + d + "\n".data(using: .utf8)!; FileHandle.standardOutput.write(line)
  let f = DOOR.appendingPathComponent("log.txt"); if let h = try? FileHandle(forWritingTo: f) { h.seekToEndOfFile(); h.write(line); try? h.close() } else { try? FileManager.default.createDirectory(at: DOOR, withIntermediateDirectories: true); try? line.write(to: f) }
}
#endif

final class Scene: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  func scene(_ s: UIScene, willConnectTo _: UISceneSession, options _: UIScene.ConnectionOptions) { guard let s = s as? UIWindowScene else { return }; let w = UIWindow(windowScene: s); w.backgroundColor = NIGHT; w.rootViewController = Screen(); w.makeKeyAndVisible(); window = w }
  func sceneDidBecomeActive(_: UIScene) { (window?.rootViewController as? Screen)?.front() }
  func sceneDidEnterBackground(_: UIScene) { (window?.rootViewController as? Screen)?.behind() }
}
final class Program: UIResponder, UIApplicationDelegate {
  func application(_: UIApplication, configurationForConnecting s: UISceneSession, options _: UIScene.ConnectionOptions) -> UISceneConfiguration { let c = UISceneConfiguration(name: nil, sessionRole: s.role); c.delegateClass = Scene.self; return c }
}
UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(Program.self))
