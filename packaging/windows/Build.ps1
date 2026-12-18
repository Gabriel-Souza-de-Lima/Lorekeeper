param(
    [Parameter(Mandatory)][string]$NodeZip,
    [Parameter(Mandatory)][ValidatePattern('^[A-Fa-f0-9]{64}$')][string]$NodeSha256,
    [Parameter(Mandatory)][string]$InnoCompiler,
    [Parameter(Mandatory)][string]$Dumpbin,
    [Parameter(Mandatory)][string]$OutputDirectory,
    [ValidateRange(1, 2147483647)][int]$ReleaseSequence = 1
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Invoke-Checked($Program, [string[]]$Arguments) {
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Falha em $Program (código $LASTEXITCODE)." }
}

if (-not [Environment]::Is64BitProcess -or $env:PROCESSOR_ARCHITECTURE -ne 'AMD64') {
    throw 'Execute a preparação em Windows x64 com PowerShell de 64 bits.'
}
$nodeArchive = (Resolve-Path -LiteralPath $NodeZip).Path
$iscc = (Resolve-Path -LiteralPath $InnoCompiler).Path
$dump = (Resolve-Path -LiteralPath $Dumpbin).Path
$output = [IO.Path]::GetFullPath($OutputDirectory)
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
if ($output -eq $repo -or $output.StartsWith($repo + '\', [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Escolha um novo diretório de saída fora do repositório.'
}
if (Test-Path -LiteralPath $output) { throw 'O diretório de saída deve ser novo.' }
if ((Get-FileHash -LiteralPath $nodeArchive -Algorithm SHA256).Hash -ne $NodeSha256) {
    throw 'O SHA-256 do ZIP do Node não corresponde ao valor oficial verificado.'
}
$work = Join-Path ([IO.Path]::GetTempPath()) ('lorekeeper-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $work | Out-Null
$oldOptions = $env:NODE_OPTIONS
$oldNodePath = $env:NODE_PATH
$env:NODE_OPTIONS = ''
$env:NODE_PATH = ''

try {
    Push-Location $repo
    try {
        if (Invoke-Checked git @('status', '--porcelain', '--untracked-files=all')) {
            throw 'Prepare o instalador a partir de um checkout limpo.'
        }
        $sha = Invoke-Checked git @('rev-parse', 'HEAD')
        $sourceZip = Join-Path $work 'source.zip'
        Invoke-Checked git @('archive', '--format=zip', '--output', $sourceZip, $sha)
    } finally { Pop-Location }

    $source = Join-Path $work 'source'
    $runtime = Join-Path $work 'node'
    $stage = Join-Path $work 'stage'
    New-Item -ItemType Directory -Path $stage, (Join-Path $stage 'runtime'), (Join-Path $stage 'src') | Out-Null
    Expand-Archive -LiteralPath $sourceZip -DestinationPath $source
    Expand-Archive -LiteralPath $nodeArchive -DestinationPath $runtime
    $metadata = Get-Content -Raw -LiteralPath (Join-Path $source 'package.json') | ConvertFrom-Json
    $version = $metadata.engines.node
    $nodeHome = Join-Path $runtime "node-v$version-win-x64"
    $node = Join-Path $nodeHome 'node.exe'
    $npm = Join-Path $nodeHome 'node_modules\npm\bin\npm-cli.js'
    $abi = Invoke-Checked $node @('-p', 'process.version + " " + process.platform + " " + process.arch + " " + process.versions.modules')
    if ($abi -notmatch ('^v' + [regex]::Escape($version) + ' win32 x64 \d+$') -or
        (Invoke-Checked $node @($npm, '--version')) -ne $metadata.engines.npm) {
        throw 'Versões ou arquitetura diferentes das fixadas no projeto.'
    }

    $previousPath = $env:PATH
    $env:PATH = "$nodeHome;$previousPath"
    Push-Location $source
    try {
        Invoke-Checked $node @($npm, 'ci', '--ignore-scripts')
        Invoke-Checked $node @($npm, 'run', 'build')
        foreach ($file in @('package.json', 'package-lock.json', 'README.md')) {
            Copy-Item -LiteralPath $file -Destination $stage
        }
        foreach ($file in @('contracts.ts','narrative.ts','perspectives.ts','text-import.ts','wiki-reference.ts')) {
            Copy-Item -LiteralPath (Join-Path 'src' $file) -Destination (Join-Path $stage 'src')
        }
        foreach ($file in Get-ChildItem -LiteralPath 'src\server' -File -Recurse -Filter '*.ts') {
            $relative = $file.FullName.Substring($source.Length + 1)
            $target = Join-Path $stage $relative
            New-Item -ItemType Directory -Force -Path (Split-Path $target) | Out-Null
            Copy-Item -LiteralPath $file.FullName -Destination $target
        }
        Copy-Item -LiteralPath 'dist' -Destination $stage -Recurse
    } finally {
        Pop-Location
        $env:PATH = $previousPath
    }

    Copy-Item -LiteralPath $node -Destination (Join-Path $stage 'runtime')
    Copy-Item -LiteralPath (Join-Path $nodeHome 'LICENSE') -Destination (Join-Path $stage 'runtime\LICENSE-Node.txt')
    Push-Location $stage
    try {
        Invoke-Checked $node @($npm, 'ci', '--omit=dev', '--ignore-scripts', '--no-bin-links')
        $modules = Join-Path $stage 'node_modules'
        $fixtureDirectories = Get-ChildItem -LiteralPath $modules -Directory -Recurse -Force |
            Where-Object Name -Match '^fixtures?$' | Sort-Object { $_.FullName.Length } -Descending
        foreach ($directory in $fixtureDirectories) {
            $fixturePath = (Resolve-Path -LiteralPath $directory.FullName).Path
            if (-not $fixturePath.StartsWith($modules + '\', [StringComparison]::OrdinalIgnoreCase) -or
                ($directory.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                throw "Diretório de fixtures fora do staging ou redirecionado: $fixturePath"
            }
            Remove-Item -LiteralPath $fixturePath -Recurse -Force
        }
        $notice = Join-Path $modules 'abstract-logging\LICENSE-Lorekeeper.txt'
        Copy-Item -LiteralPath (Join-Path $source 'packaging\windows\LICENSE-abstract-logging.txt') -Destination $notice

        $prebuilds = Join-Path $stage 'node_modules\better-sqlite3\prebuilds'
        Get-ChildItem -LiteralPath $prebuilds -File |
            Where-Object Name -ne 'win32-x64.node' | Remove-Item
        $sqlite = Join-Path $prebuilds 'win32-x64.node'
        $packagedNode = Join-Path $stage 'runtime\node.exe'
        $smoke = Join-Path $stage 'verify-build.mjs'
        @'
import Database from 'better-sqlite3'
const db = new Database(':memory:')
db.exec('create virtual table smoke using fts5(value)')
if (db.pragma('integrity_check', { simple: true }) !== 'ok') process.exitCode = 1
db.close()
'@ | Set-Content -LiteralPath $smoke -Encoding Ascii
        Invoke-Checked $packagedNode @($smoke)
        Remove-Item -LiteralPath $smoke
        $buildVersion = $metadata.version
        if ($buildVersion -notmatch '^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$') { throw 'Versão de distribuição inválida.' }
        $installerName = "Lorekeeper-$buildVersion-Windows-x64.exe"
        Set-Content -LiteralPath 'version.txt' -Value $buildVersion -Encoding Ascii
        $releaseFolder = "$ReleaseSequence-$sha"
        [ordered]@{ sequence = $ReleaseSequence; revision = $sha; version = $buildVersion } |
            ConvertTo-Json -Compress | Set-Content -LiteralPath 'release.json' -Encoding Ascii

        $csc = Join-Path ([Environment]::GetFolderPath('Windows')) 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
        Invoke-Checked $csc @('/nologo', '/target:winexe', '/platform:x64', '/optimize+', '/codepage:65001',
            '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll',
            '/reference:System.Web.Extensions.dll', '/reference:System.Security.dll',
            '/out:Lorekeeper.exe', (Join-Path $source 'packaging\windows\Launcher.cs'),
            (Join-Path $source 'packaging\windows\Operations.cs'),
            (Join-Path $source 'packaging\windows\ReleaseSelection.cs'))
        $binaries = @($packagedNode, $sqlite, (Join-Path $stage 'Lorekeeper.exe'))
        $nativeReport = foreach ($binary in $binaries) {
            $headers = Invoke-Checked $dump @('/nologo', '/headers', $binary)
            if (($headers -join "`n") -notmatch '8664 machine') { throw "Binário fora de x64: $binary" }
            "=== $([IO.Path]::GetFileName($binary)) ==="
            Invoke-Checked $dump @('/nologo', '/dependents', $binary)
        }

        $manifest = foreach ($file in Get-ChildItem -LiteralPath $stage -File -Recurse -Force | Sort-Object FullName) {
            $relative = $file.FullName.Substring($stage.Length + 1).Replace('\', '/')
            if ($relative -match '(^|/)fixtures?(/|$)' -or ($relative -match '(^|/)(\.env(\.|$)|data/)' -and $relative -notlike 'node_modules/*')) {
                throw "Conteúdo não autorizado no pacote: $relative"
            }
            if ($relative -match '\.(sqlite(-wal|-shm)?|lkb|pem|pfx|key|log)$') {
                throw "Arquivo persistente ou sensível no pacote: $relative"
            }
            [ordered]@{ path = $relative; size = $file.Length; sha256 = (Get-FileHash -LiteralPath $file.FullName).Hash }
        }
        $installedPaths = Invoke-Checked $node @('-p', "Object.keys(require('./package-lock.json').packages).filter(p => p.startsWith('node_modules/')).join(String.fromCharCode(10))")
        $licenses = foreach ($dependency in $installedPaths) {
            $directory = Join-Path $stage $dependency
            if (-not (Test-Path -LiteralPath $directory -PathType Container)) { continue }
            $package = Get-Content -Raw -LiteralPath (Join-Path $directory 'package.json') | ConvertFrom-Json
            $notices = Get-ChildItem -LiteralPath $directory -File | Where-Object Name -Match '^(license|licence|copying|notice|copyright)'
            [ordered]@{
                path = $dependency; version = $package.version
                license = if ($package.PSObject.Properties['license']) { $package.license } else { 'REVIEW' }
                notices = @($notices | ForEach-Object Name)
            }
        }
        [ordered]@{ revision = $sha; sequence = $ReleaseSequence; version = $buildVersion; runtime = $abi; nodeZipSha256 = $NodeSha256; installer = $installerName
            dependencies = @($licenses); files = @($manifest) } |
            ConvertTo-Json -Depth 6 | Set-Content -LiteralPath 'manifest.json' -Encoding UTF8

        New-Item -ItemType Directory -Path $output | Out-Null
        Copy-Item -LiteralPath 'manifest.json' -Destination $output
        $nativeReport | Set-Content -LiteralPath (Join-Path $output 'dependencias-nativas.txt') -Encoding UTF8
        Invoke-Checked $iscc @("/DPackageRoot=$stage", "/DPackageVersion=$buildVersion", "/DOutputRoot=$output",
            "/DPackageRelease=$releaseFolder", "/DReleaseSequence=$ReleaseSequence",
            "/DInstallerBaseName=$([IO.Path]::GetFileNameWithoutExtension($installerName))",
            (Join-Path $source 'packaging\windows\Lorekeeper.iss'))
        $digest = (Get-FileHash -LiteralPath (Join-Path $output $installerName) -Algorithm SHA256).Hash.ToLowerInvariant()
        "$digest  $installerName" | Set-Content -LiteralPath (Join-Path $output 'SHA256.txt') -Encoding Ascii
    } finally { Pop-Location }
} finally {
    $env:NODE_OPTIONS = $oldOptions
    $env:NODE_PATH = $oldNodePath
    Remove-Item -LiteralPath $work -Recurse -Force
}
