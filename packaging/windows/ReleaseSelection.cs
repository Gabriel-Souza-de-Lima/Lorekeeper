using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

internal sealed class ReleaseRecord
{
    public int sequence { get; set; }
    public string revision { get; set; }
    public string database { get; set; }
}

internal static class ReleaseSelection
{
    internal static string Database { get; private set; }
    private static readonly JavaScriptSerializer Json = new JavaScriptSerializer();

    private static ReleaseRecord Read(string path, bool active)
    {
        if (!File.Exists(path)) return null;
        var value = Json.Deserialize<ReleaseRecord>(File.ReadAllText(path));
        if (value == null || value.sequence < 1 || !Regex.IsMatch(value.revision ?? "", "^[a-f0-9]{40}$") ||
            (active && !Regex.IsMatch(value.database ?? "", "^(lorekeeper|acervo-[a-f0-9-]{36})\\.sqlite$")))
            throw new IOException("Não foi possível identificar a versão ou o acervo ativo.");
        return value;
    }

    internal static string Select(bool scheduled)
    {
        var root = AppDomain.CurrentDomain.BaseDirectory;
        var data = Operations.Data;
        var version = Read(Path.Combine(root, "release.json"), false);
        if (version == null) throw new IOException("Os dados da versão instalada não foram encontrados.");
        var marker = Path.Combine(data, "active-release.json");
        var active = Read(marker, true);
        if (Same(active, version))
        {
            Database = Path.Combine(data, active.database);
            return null;
        }

        if (scheduled) return active == null ? "" : PreviousExecutable(root, active);
        if (active != null && active.sequence >= version.sequence) return PreviousExecutable(root, active);

        var info = new ProcessStartInfo(Path.Combine(root, "runtime", "node.exe"),
            "src/server/release-cli.ts \"" + data + "\"") {
            WorkingDirectory = root, UseShellExecute = false, CreateNoWindow = true,
            RedirectStandardError = true, StandardErrorEncoding = Encoding.UTF8
        };
        info.EnvironmentVariables.Remove("NODE_OPTIONS");
        info.EnvironmentVariables.Remove("NODE_PATH");
        string failure;
        using (var process = Process.Start(info))
        {
            failure = process.StandardError.ReadToEnd().Trim();
            process.WaitForExit();
            if (process.ExitCode == 0)
            {
                active = Read(marker, true);
                if (!Same(active, version)) throw new IOException("A ativação não foi confirmada.");
                Database = Path.Combine(data, active.database);
                return null;
            }
        }
        var message = "A versão nova não pôde ser preparada. O acervo anterior foi preservado." + Environment.NewLine + failure;
        if (active == null) throw new IOException(message);
        System.Windows.Forms.MessageBox.Show(message, "Lorekeeper", System.Windows.Forms.MessageBoxButtons.OK,
            System.Windows.Forms.MessageBoxIcon.Warning);
        return PreviousExecutable(root, active);
    }

    private static bool Same(ReleaseRecord left, ReleaseRecord right)
    {
        return left != null && left.sequence == right.sequence && left.revision == right.revision;
    }

    private static string PreviousExecutable(string root, ReleaseRecord active)
    {
        var versions = Directory.GetParent(root.TrimEnd(Path.DirectorySeparatorChar)).FullName;
        var executable = Path.Combine(versions, active.sequence.ToString(CultureInfo.InvariantCulture) +
            "-" + active.revision, "Lorekeeper.exe");
        if (!File.Exists(executable))
            throw new IOException("Reinstale a versão selecionada do Lorekeeper para abrir o acervo.");
        return executable;
    }
}
