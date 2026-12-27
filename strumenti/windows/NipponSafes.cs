/* Il gioco come programma per Windows: una finestra senza bordi che mostra la cartella "gioco" con WebView2, il motore di Edge gia' presente in Windows.
   Niente rete e niente server: la cartella viene servita al motore con un indirizzo finto (CASA). Si costruisce con strumenti/windows/costruisci.ps1.
   F11 o il pulsante del menu = schermo intero o finestra; "Esci" nel menu, oppure Alt+F4.
   Salvataggi e impostazioni: %LOCALAPPDATA%\NipponSafesInc */
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Nippon Safes Inc. (versione modificata)")]
[assembly: AssemblyProduct("Nippon Safes Inc. (versione modificata, non ufficiale)")]
[assembly: AssemblyCopyright("Gioco originale (c) 1992 Dynabyte Software")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Programma
{
    public const string CASA = "gioco.nipponsafes.example", SITO = "https://nipponsafes.app/";
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr f);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr f, int come);

    [STAThread]
    static void Main(string[] a)
    {
        bool prima;
        using (var solo = new Mutex(true, "NipponSafesInc_uno_solo", out prima))
        {
            if (!prima) { Richiama(); return; }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new Finestra());
            GC.KeepAlive(solo);
        }
    }
    /* il gioco e' gia' aperto: si porta davanti quello, perche' due copie si rovinerebbero i salvataggi */
    static void Richiama()
    {
        var io = Process.GetCurrentProcess();
        foreach (var p in Process.GetProcessesByName(io.ProcessName))
            if (p.Id != io.Id && p.MainWindowHandle != IntPtr.Zero) { ShowWindow(p.MainWindowHandle, 5); SetForegroundWindow(p.MainWindowHandle); }
    }
}

class Finestra : Form
{
    static readonly Color FONDO = Color.FromArgb(0x17, 0x12, 0x1c);
    readonly WebView2 vista = new WebView2();
    readonly string cartella = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "gioco");
    readonly string dati = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "NipponSafesInc");
    bool intero;
    Rectangle posto;                                       // dove sta la finestra quando non e' a schermo intero

    string Nota { get { return Path.Combine(dati, "finestra.txt"); } }

    public Finestra()
    {
        Text = "Nippon Safes Inc.";
        BackColor = FONDO;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        MinimumSize = new Size(640, 440);
        var s = Screen.PrimaryScreen.WorkingArea;
        int l = Math.Min(1300, s.Width * 4 / 5), a = Math.Min(800, s.Height * 4 / 5);
        posto = new Rectangle(s.X + (s.Width - l) / 2, s.Y + (s.Height - a) / 2, l, a);
        StartPosition = FormStartPosition.Manual;
        Bounds = posto;
        vista.Dock = DockStyle.Fill;
        vista.DefaultBackgroundColor = FONDO;
        Controls.Add(vista);
        bool finestra = false;
        try { finestra = File.ReadAllText(Nota).Trim() == "finestra"; } catch (Exception) { /* prima volta: schermo intero */ }
        if (!finestra) Schermo(true);
        Load += async delegate { await Avvia(); };
    }

    void Schermo(bool si)
    {
        intero = si;
        if (si)
        {
            posto = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            WindowState = FormWindowState.Normal;          // da una finestra ingrandita Windows lascerebbe scoperta la barra
            FormBorderStyle = FormBorderStyle.None;
            WindowState = FormWindowState.Maximized;
        }
        else { WindowState = FormWindowState.Normal; FormBorderStyle = FormBorderStyle.Sizable; Bounds = posto; }
    }

    async Task Avvia()
    {
        try
        {
            Directory.CreateDirectory(dati);
            var o = new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required");
            var ambiente = await CoreWebView2Environment.CreateAsync(null, dati, o);
            await vista.EnsureCoreWebView2Async(ambiente);
        }
        catch (WebView2RuntimeNotFoundException)
        {
            if (MessageBox.Show(this, "Manca Microsoft Edge WebView2, il componente gratuito di Windows che mostra il gioco.\nAprire la pagina di Microsoft per installarlo?\n\nMicrosoft Edge WebView2 is missing. Open the Microsoft page to install it?", Text, MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                Fuori("https://developer.microsoft.com/microsoft-edge/webview2/");
            Close(); return;
        }
        catch (Exception x) { MessageBox.Show(this, x.Message, Text, MessageBoxButtons.OK, MessageBoxIcon.Error); Close(); return; }

        var w = vista.CoreWebView2; var c = w.Settings;
        c.AreDefaultContextMenusEnabled = false;           // il tasto destro nel gioco vuol dire "esamina"
        c.AreBrowserAcceleratorKeysEnabled = false;
        c.AreDevToolsEnabled = false;
        c.IsStatusBarEnabled = false;
        c.IsZoomControlEnabled = false;
        c.IsPinchZoomEnabled = false;
        c.IsSwipeNavigationEnabled = false;
        c.IsGeneralAutofillEnabled = false;
        c.IsPasswordAutosaveEnabled = false;
        w.SetVirtualHostNameToFolderMapping(Programma.CASA, cartella, CoreWebView2HostResourceAccessKind.DenyCors);
        w.WebMessageReceived += Messaggio;
        w.NewWindowRequested += delegate(object s, CoreWebView2NewWindowRequestedEventArgs e) { e.Handled = true; Fuori(e.Uri); };
        w.NavigationStarting += delegate(object s, CoreWebView2NavigationStartingEventArgs e) { if (!Gioco(e.Uri)) { e.Cancel = true; Fuori(e.Uri); } };
        w.ProcessFailed += delegate(object s, CoreWebView2ProcessFailedEventArgs e) { if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) w.Reload(); };
        await w.AddScriptToExecuteOnDocumentCreatedAsync(
            "window.NIPPON_APP=function(t){chrome.webview.postMessage(t)};" +
            "addEventListener('keydown',function(e){if(e.key==='F11'){e.preventDefault();if(!e.repeat)NIPPON_APP('schermo')}},true);");
        w.Navigate("https://" + Programma.CASA + "/index.html");
        vista.Focus();
    }

    static bool Gioco(string u)
    {
        Uri x; return Uri.TryCreate(u, UriKind.Absolute, out x) && x.Scheme == "https" && x.Host == Programma.CASA && (x.AbsolutePath == "/" || x.AbsolutePath == "/index.html");
    }

    /* i collegamenti si aprono nel browser di chi gioca; le pagine del gioco (privacy, licenza, scopri) sono quelle del sito */
    static void Fuori(string u)
    {
        Uri x; if (!Uri.TryCreate(u, UriKind.Absolute, out x)) return;
        if (x.Host == Programma.CASA) x = new Uri(Programma.SITO + x.PathAndQuery.TrimStart('/').Replace("index.html", ""));
        if (x.Scheme != "https" && x.Scheme != "mailto") return;
        try { Process.Start(new ProcessStartInfo(x.AbsoluteUri) { UseShellExecute = true }); } catch (Exception) { /* nessun browser */ }
    }

    void Messaggio(object s, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!Gioco(e.Source)) return;
        string t; try { t = e.TryGetWebMessageAsString(); } catch (ArgumentException) { return; }
        if (t == "schermo") Schermo(!intero); else if (t == "esci") Close();
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        try { File.WriteAllText(Nota, intero ? "intero" : "finestra"); } catch (Exception) { /* pazienza */ }
        base.OnFormClosing(e);
    }
    protected override void OnActivated(EventArgs e) { base.OnActivated(e); vista.Focus(); }
}
