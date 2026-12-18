#ifndef PackageRoot
  #error PackageRoot obrigatório
#endif
#ifndef PackageVersion
  #error PackageVersion obrigatório
#endif
#ifndef OutputRoot
  #error OutputRoot obrigatório
#endif

#ifndef PackageRelease
  #error PackageRelease obrigatório
#endif
#ifndef ReleaseSequence
  #error ReleaseSequence obrigatório
#endif

#ifndef InstallerBaseName
  #error InstallerBaseName obrigatório
#endif

[Setup]
AppId=Lorekeeper.Local.Windows
AppName=Lorekeeper
AppVersion={#PackageVersion}
DefaultDirName={localappdata}\Programs\Lorekeeper
DefaultGroupName=Lorekeeper
DisableDirPage=yes
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible and not arm64
ArchitecturesInstallIn64BitMode=x64compatible and not arm64
MinVersion=10.0.22000
AppMutex=Local\Lorekeeper.Windows.Panel
CloseApplications=no
RestartApplications=no
UsePreviousAppDir=no
DisableWelcomePage=no
OutputDir={#OutputRoot}
OutputBaseFilename={#InstallerBaseName}

[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Tasks]
Name: "desktopicon"; Description: "Criar atalho na área de trabalho"; Flags: unchecked
Name: "startup"; Description: "Iniciar o servidor do Lorekeeper ao entrar no Windows"; Flags: unchecked

[Files]
Source: "{#PackageRoot}\*"; DestDir: "{app}\versions\{#PackageRelease}"; Flags: ignoreversion onlyifdoesntexist recursesubdirs createallsubdirs

[Icons]
Name: "{userprograms}\Lorekeeper"; Filename: "{app}\versions\{#PackageRelease}\Lorekeeper.exe"
Name: "{userdesktop}\Lorekeeper"; Filename: "{app}\versions\{#PackageRelease}\Lorekeeper.exe"; Tasks: desktopicon

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "Lorekeeper"; ValueData: """{app}\versions\{#PackageRelease}\Lorekeeper.exe"" --background"; Flags: uninsdeletevalue; Tasks: startup

[Run]
Filename: "{app}\versions\{#PackageRelease}\Lorekeeper.exe"; Description: "Abrir Lorekeeper"; Flags: postinstall nowait skipifsilent

[UninstallRun]
Filename: "{app}\versions\{#PackageRelease}\Lorekeeper.exe"; Parameters: "--remove-backup-task"; Flags: runhidden waituntilterminated; RunOnceId: "RemoveLorekeeperBackupTask"

[Code]
function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  State: AnsiString;
  Index, EndIndex, ActiveSequence: Integer;
  Marker: String;
begin
  Result := '';
  if FileExists(ExpandConstant('{app}\Lorekeeper.exe')) then
  begin
    Result := 'Desinstale a edição de ensaio anterior antes de instalar esta versão. A desinstalação preserva o acervo. Faça uma cópia verificada antes de continuar.';
    Exit;
  end;
  Marker := ExpandConstant('{localappdata}\Lorekeeper\active-release.json');
  if not FileExists(Marker) then Exit;
  if not LoadStringFromFile(Marker, State) then
  begin
    Result := 'Não foi possível ler a versão ativa do acervo.';
    Exit;
  end;
  Index := Pos('"sequence":', String(State));
  if Index > 0 then
  begin
    Index := Index + Length('"sequence":');
    EndIndex := Index;
    while (EndIndex <= Length(State)) and (State[EndIndex] >= '0') and (State[EndIndex] <= '9') do
      EndIndex := EndIndex + 1;
    ActiveSequence := StrToIntDef(Copy(String(State), Index, EndIndex - Index), 0);
  end
  else ActiveSequence := 0;
  if (ActiveSequence < 1) or (ActiveSequence > {#ReleaseSequence}) then
    Result := 'Este instalador é anterior à versão ativa do acervo ou a versão ativa é inválida.';
end;
