using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Security.AccessControl;
using System.Security.Principal;
using System.Text;
using System.Threading;
using System.Windows.Forms;

internal static class Launcher
{
    internal const string MutexName = @"Local\Lorekeeper.Windows.Panel";
    private const string ActivateEvent = @"Local\Lorekeeper.Windows.Activate";

    [STAThread]
    private static void Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try
        {
            bool created;
            var user = WindowsIdentity.GetCurrent().User;
            var eventSecurity = new EventWaitHandleSecurity();
            eventSecurity.AddAccessRule(new EventWaitHandleAccessRule(user, EventWaitHandleRights.FullControl, AccessControlType.Allow));
            using (var activate = new EventWaitHandle(false, EventResetMode.AutoReset, ActivateEvent, out created, eventSecurity))
            using (var mutex = new Mutex(true, MutexName, out created))
            {
                if (!created)
                {
                    activate.Set();
                    return;
                }
                using (var panel = new ServerPanel(activate, Array.IndexOf(args, "--background") >= 0))
                    Application.Run(panel);
            }
        }
        catch (Exception)
        {
            MessageBox.Show("Não foi possível abrir o painel. Confira as permissões do seu perfil do Windows.",
                "Lorekeeper", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}

internal sealed class ServerPanel : Form
{
    private const string Origin = "http://127.0.0.1:3000";
    private readonly string root = AppDomain.CurrentDomain.BaseDirectory;
    private readonly string data = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Lorekeeper");
    private readonly EventWaitHandle activate;
    private readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
    private readonly Label status = new Label();
    private readonly Button open = new Button();
    private readonly Button stop = new Button();
    private readonly Button diagnostics = new Button();
    private readonly object diagnosticLock = new object();
    private Process child;
    private DateTime deadline;
    private int diagnosticLines;
    private string failure;
    private bool ready;
    private bool stopping;
    private bool stoppedByUser;
    private bool closeAfterStop;
    private bool openOnReady;

    internal ServerPanel(EventWaitHandle activate, bool background)
    {
        this.activate = activate;
        Text = "Lorekeeper";
        AutoScaleMode = AutoScaleMode.Font;
        ClientSize = new Size(500, 245);
        MinimumSize = new Size(440, 280);
        BackColor = Color.FromArgb(32, 31, 29);
        ForeColor = Color.FromArgb(255, 242, 214);
        Font = new Font("Segoe UI", 10);
        var layout = new FlowLayoutPanel {
            Dock = DockStyle.Fill, FlowDirection = FlowDirection.TopDown, WrapContents = false,
            AutoScroll = true, Padding = new Padding(18)
        };
        var title = new Label { Text = "Lorekeeper", AutoSize = true, Font = new Font("Georgia", 22) };
        var version = new Label { Text = "Versão " + File.ReadAllText(Path.Combine(root, "version.txt")).Trim(), AutoSize = true };
        status.AutoSize = true;
        status.MaximumSize = new Size(400, 0);
        status.Margin = new Padding(3, 12, 3, 12);
        Configure(open, "Abrir Lorekeeper", delegate { if (ready && !stopping) OpenBrowser(); else StartServer(true); });
        Configure(stop, "Parar servidor", delegate { ConfirmStop(); });
        Configure(diagnostics, "Diagnósticos locais", delegate {
            try { Process.Start(new ProcessStartInfo(Path.Combine(data, "diagnostico.log")) { UseShellExecute = true }); }
            catch (Exception) { MessageBox.Show(this, "Não foi possível abrir o diagnóstico local.", Text); }
        });
        var actions = new FlowLayoutPanel { AutoSize = true, WrapContents = true, Width = 430 };
        actions.Controls.AddRange(new Control[] { open, stop, diagnostics });
        layout.Controls.AddRange(new Control[] { title, version, status, actions });
        Controls.Add(layout);
        Display("Servidor parado.");
        timer.Interval = 250;
        timer.Tick += delegate { CheckState(); };
        timer.Start();
        Shown += delegate {
            if (background) WindowState = FormWindowState.Minimized;
            StartServer(!background);
        };
        FormClosed += delegate { timer.Dispose(); };
    }

    private static void Configure(Button button, string label, EventHandler click)
    {
        button.Text = label;
        button.AutoSize = true;
        button.FlatStyle = FlatStyle.Flat;
        button.BackColor = Color.FromArgb(54, 48, 40);
        button.ForeColor = Color.FromArgb(255, 225, 158);
        button.MinimumSize = new Size(0, 36);
        button.Click += click;
    }

    private void Display(string message)
    {
        status.Text = message;
        open.Enabled = child == null || (ready && !stopping);
        stop.Enabled = child != null && !stopping;
        diagnostics.Enabled = File.Exists(Path.Combine(data, "diagnostico.log"));
    }

    private void StartServer(bool showBrowser)
    {
        if (child != null) return;
        Process process = null;
        try
        {
            if (String.IsNullOrWhiteSpace(data) || !Path.IsPathRooted(data))
                throw new IOException("LocalAppData indisponível.");
            Directory.CreateDirectory(data);
            diagnosticLines = 0;
            File.WriteAllText(Path.Combine(data, "diagnostico.log"), "Início da tentativa de execução." + Environment.NewLine);
            var info = new ProcessStartInfo(Path.Combine(root, "runtime", "node.exe"), "src/server/index.ts --supervised") {
                WorkingDirectory = root, UseShellExecute = false, CreateNoWindow = true,
                RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true,
                StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8
            };
            info.EnvironmentVariables.Remove("NODE_OPTIONS");
            info.EnvironmentVariables.Remove("NODE_PATH");
            info.EnvironmentVariables.Remove("NODE_COMPILE_CACHE");
            info.EnvironmentVariables["PORT"] = "3000";
            info.EnvironmentVariables["LOREKEEPER_DB_PATH"] = Path.Combine(data, "lorekeeper.sqlite");
            process = new Process { StartInfo = info };
            process.OutputDataReceived += delegate(object sender, DataReceivedEventArgs args) {
                if (args.Data == "READY " + Origin)
                    BeginInvoke((MethodInvoker)delegate {
                        if (child != process || stopping || process.HasExited) return;
                        ready = true;
                        Display("Servidor em execução.");
                        if (openOnReady) OpenBrowser();
                    });
            };
            process.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs args) {
                if (args.Data == null) return;
                lock (diagnosticLock)
                {
                    var reason = DescribeFailure(args.Data);
                    if (reason != null) failure = reason;
                    try {
                        if (diagnosticLines++ < 100)
                            File.AppendAllText(Path.Combine(data, "diagnostico.log"), args.Data + Environment.NewLine);
                    } catch (IOException) {} catch (UnauthorizedAccessException) {}
                }
            };
            lock (diagnosticLock) failure = null;
            openOnReady = showBrowser;
            stoppedByUser = false;
            deadline = DateTime.UtcNow.AddSeconds(30);
            process.Start();
            child = process;
            process.BeginErrorReadLine();
            process.BeginOutputReadLine();
            Display("Inicializando o servidor…");
        }
        catch (Exception)
        {
            if (child == null && process != null) process.Dispose();
            Display("Falha ao iniciar. Verifique se a instalação está completa e se há espaço e permissão na pasta do acervo.");
        }
    }

    private static string DescribeFailure(string line)
    {
        if (line.Contains("EADDRINUSE")) return "A porta 3000 está ocupada. Feche o serviço que a utiliza ou peça ajuda.";
        if (line.Contains("SQLITE_BUSY") || line.Contains("SQLITE_LOCKED")) return "O acervo está em uso. Feche a outra instância.";
        if (line.Contains("ENOSPC") || line.Contains("SQLITE_FULL")) return "O disco está sem espaço para abrir ou gravar o acervo.";
        if (line.Contains("EACCES") || line.Contains("EPERM") || line.Contains("SQLITE_READONLY"))
            return "O Windows não permitiu acesso aos arquivos do acervo.";
        return null;
    }

    private void CheckState()
    {
        if (activate.WaitOne(0))
        {
            WindowState = FormWindowState.Normal;
            Activate();
            if (child == null) StartServer(true);
            else if (ready && !stopping) OpenBrowser();
            else if (!stopping) openOnReady = true;
        }
        if (child == null) return;
        if (child.HasExited)
        {
            child.WaitForExit();
            var code = child.ExitCode;
            child.Dispose();
            child = null;
            ready = false;
            stopping = false;
            string reason;
            lock (diagnosticLock) reason = failure;
            Display(stoppedByUser && code == 0 ? "Servidor parado." :
                stoppedByUser ? "Falha de encerramento. Consulte os diagnósticos." :
                reason ?? "O servidor encerrou inesperadamente. Consulte os diagnósticos antes de reabrir.");
            if (closeAfterStop && code == 0) Close();
            closeAfterStop = false;
        }
        else if (DateTime.UtcNow >= deadline)
        {
            if (stopping) Display("O encerramento ainda não foi confirmado. Aguarde as operações em andamento.");
            else if (!ready) Display("O servidor ainda não confirmou a inicialização. Aguarde ou solicite a parada.");
        }
    }

    private void OpenBrowser()
    {
        try { Process.Start(new ProcessStartInfo(Origin) { UseShellExecute = true }); }
        catch (Exception) { Display("Servidor disponível em " + Origin + ". Não foi possível abrir o navegador padrão."); }
    }

    private bool ConfirmStop()
    {
        if (child == null || stopping) return false;
        if (MessageBox.Show(this,
            "Salve as alterações no navegador antes de parar. Dispositivos conectados perderão o acesso até a próxima abertura. Parar agora?",
            Text, MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) != DialogResult.Yes)
            return false;
        try
        {
            child.StandardInput.WriteLine("STOP");
            child.StandardInput.Close();
            stoppedByUser = true;
            stopping = true;
            deadline = DateTime.UtcNow.AddSeconds(30);
            Display("Encerrando o servidor…");
            return true;
        }
        catch (IOException)
        {
            Display("Falha ao solicitar o encerramento. Consulte os diagnósticos.");
            return false;
        }
    }

    protected override void OnFormClosing(FormClosingEventArgs args)
    {
        if (child != null)
        {
            args.Cancel = true;
            if (!stopping) closeAfterStop = ConfirmStop();
        }
        base.OnFormClosing(args);
    }
}
