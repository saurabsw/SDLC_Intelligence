using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace PulseFlowLauncher
{
    internal static class Program
    {
        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern IntPtr LoadLibrary(string lpFileName);

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern bool SetDllDirectory(string lpPathName);

        private static readonly string AppDataDir = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "PulseFlow_SDLC_Intelligence",
            "runtime_v1"
        );

        [STAThread]
        private static void Main(string[] args)
        {
            try { SetProcessDPIAware(); } catch { }

            AppDomain.CurrentDomain.AssemblyResolve += ResolveEmbeddedAssembly;

            bool forceBrowser = false;
            bool allowDevTools = false;
            foreach (string a in args)
            {
                if (string.Equals(a, "--browser", StringComparison.OrdinalIgnoreCase)) forceBrowser = true;
                if (string.Equals(a, "--devtools", StringComparison.OrdinalIgnoreCase)) allowDevTools = true;
            }

            string htmlPath;
            try
            {
                Directory.CreateDirectory(AppDataDir);
                string loaderPath = Path.Combine(AppDataDir, "WebView2Loader.dll");
                ExtractResourceToFile("WebView2Loader.dll.gz", loaderPath);
                SetDllDirectory(AppDataDir);
                LoadLibrary(loaderPath);
                htmlPath = Path.Combine(AppDataDir, "index.html");
                ExtractResourceToFile("index.html.gz", htmlPath);
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Unable to initialize PulseFlow workspace:\n" + ex.Message,
                    "PulseFlow AI",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            if (forceBrowser)
            {
                OpenInEdgeAppOrBrowser(htmlPath);
                return;
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            try
            {
                Application.Run(new MainForm(htmlPath, allowDevTools));
            }
            catch (Exception ex)
            {
                DialogResult res = MessageBox.Show(
                    "Embedded WebView2 could not start (" + ex.Message + ").\n\nOpen PulseFlow AI in Microsoft Edge / Default Browser instead?",
                    "PulseFlow AI",
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Question
                );
                if (res == DialogResult.Yes)
                {
                    OpenInEdgeAppOrBrowser(htmlPath);
                }
            }
        }

        private static Assembly ResolveEmbeddedAssembly(object sender, ResolveEventArgs args)
        {
            string simpleName = new AssemblyName(args.Name).Name;
            string resName = simpleName + ".dll.gz";
            byte[] bytes = ReadEmbeddedGzip(resName);
            if (bytes == null) return null;
            return Assembly.Load(bytes);
        }

        private static byte[] ReadEmbeddedGzip(string resourceName)
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            using (Stream s = asm.GetManifestResourceStream(resourceName))
            {
                if (s == null) return null;
                using (GZipStream gz = new GZipStream(s, CompressionMode.Decompress))
                using (MemoryStream ms = new MemoryStream())
                {
                    gz.CopyTo(ms);
                    return ms.ToArray();
                }
            }
        }

        private static void ExtractResourceToFile(string resourceName, string targetPath)
        {
            byte[] data = ReadEmbeddedGzip(resourceName);
            if (data == null) throw new InvalidOperationException("Missing embedded resource: " + resourceName);

            if (File.Exists(targetPath))
            {
                FileInfo fi = new FileInfo(targetPath);
                if (fi.Length == data.Length)
                {
                    return;
                }
            }

            File.WriteAllBytes(targetPath, data);
        }

        internal static void OpenInEdgeAppOrBrowser(string htmlPath)
        {
            string fileUri = new Uri(htmlPath).AbsoluteUri;
            string[] edgeCandidates = new[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
            };

            foreach (string edge in edgeCandidates)
            {
                if (File.Exists(edge))
                {
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = edge,
                        Arguments = "--app=\"" + fileUri + "\"",
                        UseShellExecute = true,
                    });
                    return;
                }
            }

            Process.Start(new ProcessStartInfo
            {
                FileName = fileUri,
                UseShellExecute = true,
            });
        }

        internal sealed class MainForm : Form
        {
            private readonly WebView2 _webView;
            private readonly string _htmlPath;
            private readonly bool _allowDevTools;

            public MainForm(string htmlPath, bool allowDevTools)
            {
                _htmlPath = htmlPath;
                _allowDevTools = allowDevTools;

                Text = "PulseFlow AI · TelcoNova SDLC & Engineering KPI Platform";
                Size = new Size(1380, 860);
                MinimumSize = new Size(1024, 680);
                StartPosition = FormStartPosition.CenterScreen;
                WindowState = FormWindowState.Maximized;
                BackColor = Color.FromArgb(17, 27, 43);

                _webView = new WebView2
                {
                    Dock = DockStyle.Fill,
                };
                Controls.Add(_webView);

                Load += OnFormLoad;
            }

            private async void OnFormLoad(object sender, EventArgs e)
            {
                try
                {
                    string userData = Path.Combine(AppDataDir, "webview2_profile");
                    Directory.CreateDirectory(userData);
                    CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(null, userData);
                    await _webView.EnsureCoreWebView2Async(env);

                    _webView.CoreWebView2.Settings.AreDevToolsEnabled = _allowDevTools;
                    _webView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = _allowDevTools;
                    _webView.CoreWebView2.Settings.IsStatusBarEnabled = false;
                    _webView.CoreWebView2.Navigate(new Uri(_htmlPath).AbsoluteUri);
                }
                catch (Exception ex)
                {
                    DialogResult res = MessageBox.Show(
                        "Microsoft Edge WebView2 Runtime is required for the embedded window (" + ex.Message + ").\n\nOpen in your browser instead?",
                        "PulseFlow AI",
                        MessageBoxButtons.YesNo,
                        MessageBoxIcon.Warning
                    );
                    if (res == DialogResult.Yes)
                    {
                        OpenInEdgeAppOrBrowser(_htmlPath);
                    }
                    Close();
                }
            }
        }
    }
}
