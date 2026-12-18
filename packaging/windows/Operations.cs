using System;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Security;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

internal sealed class BackupSettings
{
    public string Destination { get; set; }
    public string Volume { get; set; }
    public bool Daily { get; set; }
    public string Due { get; set; }
    public string LastSuccess { get; set; }
    public string LastFile { get; set; }
    public string Failure { get; set; }
}

internal sealed class Operations
{
    internal static readonly string Data = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Lorekeeper");
    private static readonly string Root = AppDomain.CurrentDomain.BaseDirectory;
    private static string Database { get { return ReleaseSelection.Database; } }
    private readonly string config = Path.Combine(Data, "backups.json");
    private readonly JavaScriptSerializer json = new JavaScriptSerializer();
    private DateTime retryAt;
    internal bool Busy { get; private set; }
    internal event Action Changed;

    internal BackupSettings Read()
    {
        return File.Exists(config) ? json.Deserialize<BackupSettings>(File.ReadAllText(config)) : new BackupSettings();
    }

    private void Save(BackupSettings settings)
    {
        Directory.CreateDirectory(Data);
        string staged = config + "." + Guid.NewGuid().ToString("N");
        try
        {
            File.WriteAllText(staged, json.Serialize(settings));
            if (File.Exists(config)) File.Replace(staged, config, null);
            else File.Move(staged, config);
        }
        finally { File.Delete(staged); }
    }

    private void Notify()
    {
        if (Changed != null) Changed();
    }

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool GetVolumePathName(string path, StringBuilder root, int size);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool GetVolumeInformation(string root, IntPtr name, int nameSize,
        out uint serial, out uint maximumComponent, out uint flags, IntPtr fileSystem, int fileSystemSize);

    private static string VolumeOf(string folder)
    {
        if (!Directory.Exists(folder)) throw new IOException("O destino de backup está indisponível.");
        var root = new StringBuilder(32768);
        uint serial, maximumComponent, flags;
        if (!GetVolumePathName(folder, root, root.Capacity) ||
            !GetVolumeInformation(root.ToString(), IntPtr.Zero, 0, out serial, out maximumComponent, out flags, IntPtr.Zero, 0))
            throw new IOException("Não foi possível identificar a unidade de backup.");
        if ((flags & 0x00400000) == 0) throw new IOException("Escolha um volume que aceite links físicos, como NTFS.");
        return serial.ToString("X8", CultureInfo.InvariantCulture);
    }

    internal void ChooseDestination(string folder)
    {
        var settings = Read();
        settings.Destination = folder;
        settings.Volume = VolumeOf(folder);
        settings.Failure = null;
        if (settings.Daily) settings.Due = DateTime.Today.AddHours(19).ToString("o");
        Save(settings);
        Notify();
    }

    internal void ConfigureDaily(bool enabled)
    {
        var settings = Read();
        if (enabled && String.IsNullOrEmpty(settings.Destination))
            throw new IOException("Escolha um destino antes de ativar o agendamento.");
        if (enabled) RegisterTask();
        else RemoveTask();
        settings.Daily = enabled;
        var due = DateTime.Today.AddHours(19);
        if (due <= DateTime.Now) due = due.AddDays(1);
        settings.Due = enabled ? due.ToString("o") : null;
        Save(settings);
        Notify();
    }

    private static string TaskName()
    {
        return "Lorekeeper Backup " + WindowsIdentity.GetCurrent().User.Value;
    }

    private static void RegisterTask()
    {
        var start = DateTime.Today.AddHours(19).ToString("yyyy-MM-ddTHH:mm:ss", CultureInfo.InvariantCulture);
        var user = WindowsIdentity.GetCurrent().User.Value;
        var executable = SecurityElement.Escape(Path.Combine(Root, "Lorekeeper.exe"));
        var xml = "<?xml version=\"1.0\" encoding=\"UTF-16\"?>" +
            "<Task version=\"1.2\" xmlns=\"http://schemas.microsoft.com/windows/2004/02/mit/task\">" +
            "<Triggers><CalendarTrigger><StartBoundary>" + start +
            "</StartBoundary><ScheduleByDay><DaysInterval>1</DaysInterval></ScheduleByDay></CalendarTrigger>" +
            "<LogonTrigger><UserId>" + user + "</UserId></LogonTrigger></Triggers>" +
            "<Principals><Principal id=\"Owner\"><UserId>" + user +
            "</UserId><LogonType>InteractiveToken</LogonType><RunLevel>LeastPrivilege</RunLevel></Principal></Principals>" +
            "<Settings><MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy><DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>" +
            "<StopIfGoingOnBatteries>false</StopIfGoingOnBatteries><StartWhenAvailable>true</StartWhenAvailable>" +
            "<ExecutionTimeLimit>PT0S</ExecutionTimeLimit></Settings><Actions Context=\"Owner\"><Exec><Command>" +
            executable + "</Command><Arguments>--scheduled-backup</Arguments></Exec></Actions></Task>";
        Directory.CreateDirectory(Data);
        var file = Path.Combine(Data, "agenda-" + Guid.NewGuid().ToString("N") + ".xml");
        try
        {
            File.WriteAllText(file, xml, Encoding.Unicode);
            if (TaskCommand("/Create /F /TN " + Quote(TaskName()) + " /XML " + Quote(file)) != 0)
                throw new IOException("O Windows não permitiu criar a tarefa de backup nesta conta.");
        }
        finally { File.Delete(file); }
    }

    private static int TaskCommand(string args)
    {
        using (var process = Process.Start(new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, "schtasks.exe"), args) {
            UseShellExecute = false, CreateNoWindow = true
        }))
        {
            process.WaitForExit();
            return process.ExitCode;
        }
    }

    internal static void RemoveTask()
    {
        if (TaskCommand("/Query /TN " + Quote(TaskName())) == 0 &&
            TaskCommand("/Delete /F /TN " + Quote(TaskName())) != 0)
            throw new IOException("O Windows não permitiu remover a tarefa de backup.");
    }

    private static byte[] Key()
    {
        Directory.CreateDirectory(Data);
        var file = Path.Combine(Data, "recovery.dpapi");
        if (File.Exists(file)) return ProtectedData.Unprotect(File.ReadAllBytes(file), null, DataProtectionScope.CurrentUser);
        var key = new byte[32];
        using (var random = RandomNumberGenerator.Create()) random.GetBytes(key);
        var staged = file + "." + Guid.NewGuid().ToString("N");
        try
        {
            File.WriteAllBytes(staged, ProtectedData.Protect(key, null, DataProtectionScope.CurrentUser));
            File.Move(staged, file);
            return key;
        }
        catch { Array.Clear(key, 0, key.Length); throw; }
        finally { File.Delete(staged); }
    }

    internal static void ExportKey(string path)
    {
        var key = Key();
        try
        {
            using (var file = new FileStream(path, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            {
                file.Write(key, 0, key.Length);
                file.Flush(true);
            }
        }
        finally { Array.Clear(key, 0, key.Length); }
    }

    private static string Quote(string argument)
    {
        return "\"" + argument.Replace("\"", "\\\"") + "\"";
    }

    private static async Task<string> Run(string command, string path, byte[] key)
    {
        try
        {
            var info = new ProcessStartInfo(Path.Combine(Root, "runtime", "node.exe"),
                "src/server/maintenance-cli.ts " + command + " " + Quote(Database) + " " + Quote(path)) {
                WorkingDirectory = Root, UseShellExecute = false, CreateNoWindow = true,
                RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true,
                StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8
            };
            info.EnvironmentVariables.Remove("NODE_OPTIONS");
            info.EnvironmentVariables.Remove("NODE_PATH");
            info.EnvironmentVariables["LOREKEEPER_INSTALL_DATA"] = Data;
            using (var worker = Process.Start(info))
            {
                var output = worker.StandardOutput.ReadToEndAsync();
                var error = worker.StandardError.ReadToEndAsync();
                await worker.StandardInput.WriteAsync(Convert.ToBase64String(key));
                worker.StandardInput.Close();
                var message = (await output).Trim();
                var failure = (await error).Trim();
                await Task.Run((Action)worker.WaitForExit);
                if (worker.ExitCode != 0)
                    throw new IOException(failure.Length == 0 ? "A operação não foi concluída." : failure);
                return message;
            }
        }
        finally { Array.Clear(key, 0, key.Length); }
    }

    internal async Task Backup(bool scheduled)
    {
        if (Busy) return;
        var settings = Read();
        DateTime due;
        if (scheduled && (!settings.Daily || !DateTime.TryParse(settings.Due, out due) ||
            DateTime.Now < due || DateTime.Now < retryAt)) return;
        if (String.IsNullOrEmpty(settings.Destination)) throw new IOException("Escolha uma pasta de destino.");
        Busy = true;
        Notify();
        try
        {
            var folder = settings.Destination;
            if (VolumeOf(folder) != settings.Volume) throw new IOException("Conecte a unidade que foi escolhida para a cópia.");
            var copy = Path.Combine(folder, "Lorekeeper-" + DateTime.Now.ToString("yyyyMMdd-HHmmss") +
                "-" + Guid.NewGuid().ToString("N").Substring(0, 8) + ".lkb");
            await Run("backup", copy, Key());
            settings.LastFile = copy;
            settings.LastSuccess = DateTime.Now.ToString("o");
            settings.Failure = null;
            if (settings.Daily) settings.Due = DateTime.Today.AddDays(1).AddHours(19).ToString("o");
            Save(settings);
        }
        catch (Exception error)
        {
            retryAt = DateTime.Now.AddMinutes(15);
            settings.Failure = error.Message;
            Save(settings);
            if (!scheduled) throw;
        }
        finally { Busy = false; Notify(); }
    }

    internal async Task<string> Restore(string backup, string keyFile)
    {
        if (Busy) throw new IOException("Aguarde a operação atual.");
        if (new FileInfo(keyFile).Length != 32) throw new IOException("Selecione uma chave de recuperação de 32 bytes.");
        Busy = true;
        Notify();
        try { return await Run("restore", backup, File.ReadAllBytes(keyFile)); }
        finally { Busy = false; Notify(); }
    }
}

internal sealed class OperationsPanel : Form
{
    private readonly Operations operations;
    private readonly Func<bool> canRestore;
    private readonly Label state = new Label { AutoSize = true, MaximumSize = new Size(490, 0) };
    private readonly FlowLayoutPanel layout = new FlowLayoutPanel {
        Dock = DockStyle.Fill, FlowDirection = FlowDirection.TopDown, WrapContents = false, AutoScroll = true,
        Padding = new Padding(14)
    };
    private readonly Button restore;
    private readonly Button daily;
    private bool actionRunning;

    internal OperationsPanel(Operations operations, Func<bool> canRestore)
    {
        this.operations = operations;
        this.canRestore = canRestore;
        Text = "Lorekeeper — Backup e recuperação";
        AutoScaleMode = AutoScaleMode.Font;
        ClientSize = new Size(560, 540);
        MinimumSize = new Size(440, 420);
        BackColor = Color.FromArgb(32, 31, 29);
        ForeColor = Color.FromArgb(255, 242, 214);
        Font = new Font("Segoe UI", 10);
        layout.Controls.Add(state);
        Add("Escolher destino", delegate {
            using (var picker = new FolderBrowserDialog { Description = "Escolha uma pasta no destino do backup." })
                if (picker.ShowDialog(this) == DialogResult.OK) operations.ChooseDestination(picker.SelectedPath);
            return Task.CompletedTask;
        });
        Add("Criar backup agora", () => operations.Backup(false));
        daily = Add("Agenda", delegate {
            operations.ConfigureDaily(!operations.Read().Daily);
            return Task.CompletedTask;
        });
        Add("Exportar chave de recuperação", delegate {
            if (MessageBox.Show(this, "Guarde a chave em um local seguro, separado das cópias. Qualquer pessoa com a chave e o backup pode acessar o acervo.",
                Text, MessageBoxButtons.OKCancel, MessageBoxIcon.Warning) == DialogResult.OK)
                using (var picker = new SaveFileDialog { FileName = "Lorekeeper-chave.bin", OverwritePrompt = true })
                    if (picker.ShowDialog(this) == DialogResult.OK) Operations.ExportKey(picker.FileName);
            return Task.CompletedTask;
        });
        restore = Add("Restaurar um backup", Restore);
        Controls.Add(layout);
        operations.Changed += RefreshStatus;
        FormClosed += delegate { operations.Changed -= RefreshStatus; };
        FormClosing += delegate(object sender, FormClosingEventArgs args) { if (actionRunning) args.Cancel = true; };
        RefreshStatus();
    }

    private Button Add(string name, Func<Task> action)
    {
        var button = new Button { Text = name, AutoSize = true, FlatStyle = FlatStyle.Flat,
            BackColor = Color.FromArgb(54, 48, 40), ForeColor = Color.FromArgb(255, 225, 158) };
        button.Click += async delegate {
            if (actionRunning || operations.Busy) return;
            actionRunning = true;
            RefreshStatus();
            try { await action(); }
            catch (Exception error) { MessageBox.Show(this, error.Message, Text, MessageBoxButtons.OK, MessageBoxIcon.Error); }
            finally { actionRunning = false; RefreshStatus(); }
        };
        layout.Controls.Add(button);
        return button;
    }

    private void RefreshStatus()
    {
        var settings = operations.Read();
        state.Text = "Guarde uma cópia fora do disco do acervo e a chave em outro local seguro." + Environment.NewLine +
            "Destino: " + (settings.Destination ?? "a configurar") + Environment.NewLine +
            "Último backup verificado: " + LocalDate(settings.LastSuccess) + Environment.NewLine +
            (settings.LastFile == null ? "" : settings.LastFile + Environment.NewLine) +
            "Próxima execução: " + (settings.Daily ? LocalDate(settings.Due) : "agenda desativada") + Environment.NewLine +
            (settings.Failure ?? "") + Environment.NewLine +
            (operations.Busy ? "Operação em andamento…" : canRestore() ? "" : "Pare o servidor antes de restaurar.");
        foreach (Control control in layout.Controls)
            if (control is Button) control.Enabled = !operations.Busy && !actionRunning;
        daily.Text = settings.Daily ? "Desativar backup diário" : "Ativar backup diário às 19h";
        restore.Enabled = restore.Enabled && canRestore();
    }

    private static string LocalDate(string date)
    {
        DateTime parsed;
        return DateTime.TryParse(date, out parsed) ? parsed.ToString("g") : "indisponível";
    }

    private async Task Restore()
    {
        if (!canRestore()) throw new IOException("Pare o servidor pelo painel antes de restaurar.");
        using (var backup = new OpenFileDialog { Title = "Escolha o backup", Filter = "Backup Lorekeeper|*.lkb" })
        using (var key = new OpenFileDialog { Title = "Escolha a chave correspondente", Filter = "Chave de recuperação|*.bin" })
        {
            if (backup.ShowDialog(this) != DialogResult.OK || key.ShowDialog(this) != DialogResult.OK) return;
            if (MessageBox.Show(this, "Substituir o acervo ativo pelo backup selecionado? O acervo anterior será preservado.",
                Text, MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) != DialogResult.Yes) return;
            MessageBox.Show(this, await operations.Restore(backup.FileName, key.FileName), Text);
        }
    }
}
