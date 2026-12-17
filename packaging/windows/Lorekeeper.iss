#ifndef PackageRoot
  #error PackageRoot obrigatório
#endif
#ifndef PackageVersion
  #error PackageVersion obrigatório
#endif
#ifndef OutputRoot
  #error OutputRoot obrigatório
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
OutputBaseFilename=Lorekeeper-Setup-Windows-x64

[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Tasks]
Name: "desktopicon"; Description: "Criar atalho na área de trabalho"; Flags: unchecked
Name: "startup"; Description: "Iniciar o servidor do Lorekeeper ao entrar no Windows"; Flags: unchecked

[Files]
Source: "{#PackageRoot}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{userprograms}\Lorekeeper"; Filename: "{app}\Lorekeeper.exe"
Name: "{userdesktop}\Lorekeeper"; Filename: "{app}\Lorekeeper.exe"; Tasks: desktopicon

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "Lorekeeper"; ValueData: """{app}\Lorekeeper.exe"" --background"; Flags: uninsdeletevalue; Tasks: startup

[Run]
Filename: "{app}\Lorekeeper.exe"; Description: "Abrir Lorekeeper"; Flags: postinstall nowait skipifsilent

[Code]
function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  if DirExists(ExpandConstant('{localappdata}\Lorekeeper')) or
     DirExists(ExpandConstant('{app}')) then
    Result := 'Já existe uma instalação ou um acervo neste perfil. Este instalador aceita somente uma primeira instalação. Preserve o acervo e aguarde o procedimento de atualização e recuperação.';
end;
