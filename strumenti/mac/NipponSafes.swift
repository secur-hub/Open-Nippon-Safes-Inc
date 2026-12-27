/* Il gioco come programma per Mac: una finestra che mostra la cartella "gioco" con WebKit, il motore di Safari gia' presente nel sistema.
   Niente rete e niente server: i file arrivano al motore con un indirizzo finto (CASA). Si costruisce su un Mac con strumenti/mac/costruisci.sh.
   Ctrl+Cmd+F, il pulsante verde o quello del menu = schermo intero o finestra; "Esci" nel menu, oppure Cmd+Q.
   I suoni nel programma sono .m4a (li converte costruisci.sh): il gioco chiede sempre i .ogg, che WebKit legge solo da macOS 15.4, e riceve quelli.
   NIPPON_PROVA=<cartella>: si apre in finestra, esegue <cartella>/prova.js, scrive li' esito.json e schermata.png ed esce (lo usa prova.sh) */
import Cocoa
import WebKit

let SCHEMA = "nippon", CASA = "nippon://gioco/index.html", SITO = "https://nipponsafes.app/"
let PROVA = ProcessInfo.processInfo.environment["NIPPON_PROVA"].map { URL(fileURLWithPath: $0, isDirectory: true) }
let FONDO = NSColor(srgbRed: 0x17 / 255.0, green: 0x12 / 255.0, blue: 0x1c / 255.0, alpha: 1)

let PAROLE: [String: [String]] = [
    "it": ["Informazioni su Nippon Safes Inc.", "Nascondi", "Nascondi altre", "Esci da Nippon Safes Inc.", "Composizione", "Taglia", "Copia", "Incolla", "Seleziona tutto", "Finestra", "Schermo intero", "Riduci", "Versione modificata, non ufficiale. Gioco originale © 1992 Dynabyte Software, distribuito gratuitamente."],
    "en": ["About Nippon Safes Inc.", "Hide", "Hide Others", "Quit Nippon Safes Inc.", "Edit", "Cut", "Copy", "Paste", "Select All", "Window", "Full Screen", "Minimize", "Modified, unofficial version. Original game © 1992 Dynabyte Software, distributed free of charge."],
    "fr": ["À propos de Nippon Safes Inc.", "Masquer", "Masquer les autres", "Quitter Nippon Safes Inc.", "Édition", "Couper", "Copier", "Coller", "Tout sélectionner", "Fenêtre", "Plein écran", "Réduire", "Version modifiée, non officielle. Jeu original © 1992 Dynabyte Software, distribué gratuitement."],
    "de": ["Über Nippon Safes Inc.", "Ausblenden", "Andere ausblenden", "Nippon Safes Inc. beenden", "Bearbeiten", "Ausschneiden", "Kopieren", "Einsetzen", "Alles auswählen", "Fenster", "Vollbild", "Im Dock ablegen", "Veränderte, inoffizielle Version. Originalspiel © 1992 Dynabyte Software, kostenlos verbreitet."]
]
let P: [String] = PAROLE[String((Locale.preferredLanguages.first ?? "en").prefix(2))] ?? PAROLE["en"]!

/* i file del gioco, compresi i pezzi: musiche e voci li chiedono a intervalli */
final class Archivio: NSObject, WKURLSchemeHandler {
    nonisolated static let TIPI = ["html": "text/html", "js": "text/javascript", "css": "text/css", "json": "application/json", "txt": "text/plain", "webp": "image/webp", "png": "image/png", "jpg": "image/jpeg", "svg": "image/svg+xml", "woff2": "font/woff2", "wav": "audio/wav", "m4a": "audio/mp4", "ogg": "audio/ogg", "webmanifest": "application/manifest+json"]
    let base: URL
    private var aperte = Set<ObjectIdentifier>()                  // solo dal filo principale: rispondere a una richiesta annullata farebbe cadere il programma
    private let fila = DispatchQueue(label: "archivio", qos: .userInitiated, attributes: .concurrent)
    init(_ base: URL) { self.base = base.standardizedFileURL }

    func webView(_ v: WKWebView, start r: WKURLSchemeTask) {
        let chi = ObjectIdentifier(r); aperte.insert(chi)
        let u = r.request.url!, pezzo = r.request.value(forHTTPHeaderField: "Range"), base = self.base
        fila.async {
            let (risposta, dati) = Archivio.leggi(u, pezzo, base)
            DispatchQueue.main.async {
                guard self.aperte.remove(chi) != nil else { return }
                r.didReceive(risposta); r.didReceive(dati); r.didFinish()
            }
        }
    }
    func webView(_ v: WKWebView, stop r: WKURLSchemeTask) { aperte.remove(ObjectIdentifier(r)) }

    nonisolated private static func leggi(_ u: URL, _ pezzo: String?, _ base: URL) -> (HTTPURLResponse, Data) {
        func no(_ n: Int) -> (HTTPURLResponse, Data) { (HTTPURLResponse(url: u, statusCode: n, httpVersion: "HTTP/1.1", headerFields: ["Content-Length": "0"])!, Data()) }
        var f = base.appendingPathComponent(u.path).standardizedFileURL
        guard f.path.hasPrefix(base.path + "/") else { return no(404) }
        if f.pathExtension == "ogg" { let m = f.deletingPathExtension().appendingPathExtension("m4a"); if FileManager.default.fileExists(atPath: m.path) { f = m } }
        guard let tutto = try? Data(contentsOf: f, options: .mappedIfSafe) else { return no(404) }
        var campi = ["Content-Type": TIPI[f.pathExtension] ?? "application/octet-stream", "Accept-Ranges": "bytes", "Cache-Control": "no-cache"], stato = 200, dati = tutto
        if let p = pezzo, p.hasPrefix("bytes="), !p.contains(","), !tutto.isEmpty {
            let q = p.dropFirst(6).split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false).map { Int($0) }
            var da = 0, a = tutto.count - 1
            if q.count == 2 {
                if let x = q[0] { da = x; if let y = q[1] { a = min(a, y) } } else if let y = q[1] { da = max(0, tutto.count - y) }
            }
            guard da <= a else { return no(416) }
            dati = tutto.subdata(in: da..<(a + 1)); stato = 206; campi["Content-Range"] = "bytes \(da)-\(a)/\(tutto.count)"
        }
        campi["Content-Length"] = String(dati.count)
        return (HTTPURLResponse(url: u, statusCode: stato, httpVersion: "HTTP/1.1", headerFields: campi)!, dati)
    }
}

/* il tasto destro nel gioco vuol dire "esamina": niente menu del motore */
final class Vista: WKWebView {
    override func willOpenMenu(_ menu: NSMenu, with event: NSEvent) { menu.removeAllItems() }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}
/* Esc nel gioco apre il menu: non deve far uscire dallo schermo intero, ne' suonare come tasto sbagliato */
final class Cornice: NSWindow {
    override func cancelOperation(_ sender: Any?) {}
    override func noResponder(for eventSelector: Selector) {}
}

final class Programma: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    var finestra: Cornice!, vista: Vista!, provato = false
    let memoria = UserDefaults.standard

    func applicationDidFinishLaunching(_ n: Notification) {
        barra()
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Archivio(Bundle.main.resourceURL!.appendingPathComponent("gioco", isDirectory: true)), forURLScheme: SCHEMA)
        c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.add(self, name: "nippon")
        c.userContentController.addUserScript(WKUserScript(source: "window.NIPPON_APP=function(t){webkit.messageHandlers.nippon.postMessage(t)};NIPPON_APP.tasti='⌃⌘F';", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        vista = Vista(frame: .zero, configuration: c)
        vista.navigationDelegate = self; vista.uiDelegate = self
        vista.allowsBackForwardNavigationGestures = false; vista.allowsMagnification = false
        vista.underPageBackgroundColor = FONDO

        let s = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1280, height: 800)
        finestra = Cornice(contentRect: NSRect(x: 0, y: 0, width: min(1300, s.width * 0.8), height: min(800, s.height * 0.8)), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        finestra.title = "Nippon Safes Inc."
        finestra.backgroundColor = FONDO
        finestra.isReleasedWhenClosed = false
        finestra.minSize = NSSize(width: 640, height: 440)
        finestra.collectionBehavior = .fullScreenPrimary
        finestra.tabbingMode = .disallowed
        finestra.delegate = self
        finestra.contentView = vista
        finestra.center()
        if PROVA == nil { finestra.setFrameAutosaveName("gioco") }
        finestra.makeKeyAndOrderFront(nil)
        finestra.makeFirstResponder(vista)
        NSApp.activate(ignoringOtherApps: true)
        vista.load(URLRequest(url: URL(string: CASA + (PROVA == nil ? "" : "?prove"))!))
        if PROVA == nil && !memoria.bool(forKey: "in_finestra") { finestra.toggleFullScreen(nil) }      // la prima volta: schermo intero, come su Windows
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { true }
    func applicationSupportsSecureRestorableState(_ a: NSApplication) -> Bool { true }
    func windowDidEnterFullScreen(_ n: Notification) { if PROVA == nil { memoria.set(false, forKey: "in_finestra") } }
    func windowDidExitFullScreen(_ n: Notification) { if PROVA == nil { memoria.set(true, forKey: "in_finestra") } }

    func barra() {
        func voce(_ m: NSMenu, _ t: String, _ a: Selector, _ k: String, _ tasti: NSEvent.ModifierFlags = .command) { let i = NSMenuItem(title: t, action: a, keyEquivalent: k); i.keyEquivalentModifierMask = tasti; m.addItem(i) }
        func gruppo(_ t: String) -> NSMenu { let i = NSMenuItem(), m = NSMenu(title: t); i.submenu = m; NSApp.mainMenu!.addItem(i); return m }
        NSApp.mainMenu = NSMenu()
        let g = gruppo("Nippon Safes Inc.")
        voce(g, P[0], #selector(notizie), ""); g.addItem(.separator())
        voce(g, P[1], #selector(NSApplication.hide(_:)), "h"); voce(g, P[2], #selector(NSApplication.hideOtherApplications(_:)), "h", [.command, .option]); g.addItem(.separator())
        voce(g, P[3], #selector(NSApplication.terminate(_:)), "q")
        let c = gruppo(P[4])                                      // servono per scrivere il nome nella Hall of Fame
        voce(c, P[5], #selector(NSText.cut(_:)), "x"); voce(c, P[6], #selector(NSText.copy(_:)), "c"); voce(c, P[7], #selector(NSText.paste(_:)), "v"); voce(c, P[8], #selector(NSText.selectAll(_:)), "a")
        let f = gruppo(P[9])
        voce(f, P[10], #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control]); voce(f, P[11], #selector(NSWindow.performMiniaturize(_:)), "m")
        NSApp.windowsMenu = f
    }
    @objc func notizie() { NSApp.orderFrontStandardAboutPanel(options: [.credits: NSAttributedString(string: P[12], attributes: [.font: NSFont.systemFont(ofSize: 11), .foregroundColor: NSColor.labelColor])]) }

    static func gioco(_ u: URL?) -> Bool { u?.scheme == SCHEMA && u?.host == "gioco" && (u?.path == "/" || u?.path == "/index.html") }
    /* i collegamenti si aprono nel browser di chi gioca; le pagine del gioco (privacy, licenza, scopri) sono quelle del sito */
    func fuori(_ u: URL?) {
        guard var x = u else { return }
        if x.scheme == SCHEMA { x = URL(string: SITO + x.path.dropFirst().replacingOccurrences(of: "index.html", with: "")) ?? URL(string: SITO)! }
        if x.scheme == "https" || x.scheme == "mailto" { NSWorkspace.shared.open(x) }
    }
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if a.targetFrame != nil && Programma.gioco(a.request.url) { decisionHandler(.allow); return }
        decisionHandler(.cancel); fuori(a.request.url)
    }
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { v.reload() }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, Programma.gioco(m.frameInfo.request.url), let t = m.body as? String else { return }
        if t == "schermo" { finestra.toggleFullScreen(nil) } else if t == "esci" { NSApp.terminate(nil) }
    }

    /* prova automatica */
    func webView(_ v: WKWebView, didFinish n: WKNavigation!) {
        guard let d = PROVA, !provato else { return }
        provato = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 150) { NSLog("prova: tempo scaduto"); exit(3) }
        guard let js = try? String(contentsOf: d.appendingPathComponent("prova.js"), encoding: .utf8) else { NSLog("prova: manca prova.js"); exit(2) }
        v.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { r in
            var testo = "", bene = false
            switch r { case .success(let x): testo = x as? String ?? "{}"; bene = true; case .failure(let e): testo = "{\"errore\":\"\((e as NSError).userInfo)\"}" }
            try? testo.write(to: d.appendingPathComponent("esito.json"), atomically: true, encoding: .utf8)
            v.takeSnapshot(with: nil) { i, _ in
                if let t = i?.tiffRepresentation, let b = NSBitmapImageRep(data: t), let p = b.representation(using: .png, properties: [:]) { try? p.write(to: d.appendingPathComponent("schermata.png")) }
                if bene { NSApp.terminate(nil) } else { exit(1) }      // si chiude come farebbe chi gioca: i salvataggi devono restare
            }
        }
    }
}

let applicazione = NSApplication.shared, programma = Programma()
applicazione.setActivationPolicy(.regular)
applicazione.delegate = programma
applicazione.run()
