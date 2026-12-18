param(
    [Parameter(Mandatory)][string]$OutputDirectory,
    [Parameter(Mandatory)][ValidateRange(1, 2147483647)][int]$ReleaseSequence
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Download-Verified($Url, $Destination, $Digest) {
    Invoke-WebRequest -Uri $Url -OutFile $Destination
    if ((Get-FileHash -LiteralPath $Destination -Algorithm SHA256).Hash -ne $Digest) {
        throw "SHA-256 divergente para $Url."
    }
}

$inputs = Get-Content -Raw (Join-Path $PSScriptRoot 'ReleaseInputs.json') | ConvertFrom-Json
$metadata = Get-Content -Raw (Join-Path $PSScriptRoot '..\..\package.json') | ConvertFrom-Json
if ($metadata.engines.node -ne $inputs.nodeVersion) { throw 'Atualize o hash oficial do runtime Node.' }
$temp = Join-Path $env:RUNNER_TEMP ('lorekeeper-release-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $temp | Out-Null

try {
    $archive = Join-Path $temp "node-v$($inputs.nodeVersion)-win-x64.zip"
    Download-Verified "https://nodejs.org/dist/v$($inputs.nodeVersion)/$(Split-Path $archive -Leaf)" $archive $inputs.nodeWindowsX64Sha256

    $innoSetup = Join-Path $temp "innosetup-$($inputs.innoVersion).exe"
    Download-Verified "https://github.com/jrsoftware/issrc/releases/download/$($inputs.innoTag)/$(Split-Path $innoSetup -Leaf)" $innoSetup $inputs.innoSha256
    $compiler = Join-Path $temp 'Inno'
    $inno = Start-Process $innoSetup -ArgumentList "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /CURRENTUSER /DIR=`"$compiler`"" -Wait -PassThru
    if ($inno.ExitCode -ne 0) { throw "Inno Setup retornou $($inno.ExitCode)." }

    $vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
    $visualStudio = & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    if (-not $visualStudio) { throw 'Visual C++ Build Tools indisponível no runner.' }
    $dumpbin = Get-ChildItem (Join-Path $visualStudio 'VC\Tools\MSVC\*\bin\Hostx64\x64\dumpbin.exe') |
        Sort-Object FullName -Descending | Select-Object -First 1
    if (-not $dumpbin) { throw 'dumpbin.exe indisponível no runner.' }

    & (Join-Path $PSScriptRoot 'Build.ps1') -NodeZip $archive -NodeSha256 $inputs.nodeWindowsX64Sha256 `
        -InnoCompiler (Join-Path $compiler 'ISCC.exe') -Dumpbin $dumpbin.FullName `
        -OutputDirectory $OutputDirectory -ReleaseSequence $ReleaseSequence
} finally {
    Remove-Item -LiteralPath $temp -Recurse -Force
}
