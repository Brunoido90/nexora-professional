Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
Name "Nexora Professional"
OutFile "..\..\Nexora-Paket\Nexora-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Nexora Professional"
RequestExecutionLevel user
ShowInstDetails show
ShowUninstDetails show
BrandingText "Nexora Professional 2.0"
VIProductVersion "2.0.0.0"
VIAddVersionKey /LANG=1031 "ProductName" "Nexora Professional"
VIAddVersionKey /LANG=1031 "CompanyName" "Nexora"
VIAddVersionKey /LANG=1031 "FileDescription" "Nexora Professional - Windows Setup"
VIAddVersionKey /LANG=1031 "FileVersion" "2.0.0"
VIAddVersionKey /LANG=1031 "ProductVersion" "2.0.0"
VIAddVersionKey /LANG=1031 "LegalCopyright" "Nexora"
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Nexora Professional 2.0"
!define MUI_WELCOMEPAGE_TEXT "Installiert Nexora Professional fuer Windows x64 aus dem beigefuegten Ordner Nexora-Application.$\r$\n$\r$\nDie Installation erfolgt nur fuer dein Benutzerkonto. Eine vorhandene Nexora-1.x-Installation und deren Daten bleiben unveraendert."
!define MUI_FINISHPAGE_RUN "$INSTDIR\Nexora Professional.exe"
!define MUI_FINISHPAGE_RUN_NOTCHECKED
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "German"
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Nexora Professional benoetigt Windows x64."
    Abort
  ${EndIf}
  SetShellVarContext current
  SetRegView 64
  IfFileExists "$EXEDIR\Nexora-Application\Nexora Professional.exe" +3
    MessageBox MB_ICONSTOP "Bitte zuerst das gesamte ZIP-Paket entpacken. Der Ordner Nexora-Application muss neben dieser Setup-Datei liegen."
    Abort
  IfFileExists "$EXEDIR\Nexora-Application\resources\app.asar" +3
    MessageBox MB_ICONSTOP "Das Anwendungspaket ist unvollstaendig. Bitte erneut entpacken."
    Abort
  FindWindow $0 "" "Nexora Professional"
  StrCmp $0 0 +3
    MessageBox MB_ICONEXCLAMATION "Bitte Nexora Professional vor der Installation schliessen."
    Abort
FunctionEnd
Section "Nexora Professional"
  SetShellVarContext current
  SetRegView 64
  SetOutPath "$INSTDIR"
  ClearErrors
  !include "install-files.nsh"
  IfErrors 0 +3
    MessageBox MB_ICONSTOP "Die Dateien konnten nicht vollstaendig kopiert werden. Bitte die Eingabedateien und den freien Speicher pruefen."
    Abort
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\Nexora Professional"
  CreateShortcut "$SMPROGRAMS\Nexora Professional\Nexora Professional.lnk" "$INSTDIR\Nexora Professional.exe"
  CreateShortcut "$SMPROGRAMS\Nexora Professional\Deinstallieren.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Nexora Professional.lnk" "$INSTDIR\Nexora Professional.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraProfessional" "DisplayName" "Nexora Professional"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraProfessional" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraProfessional" "DisplayVersion" "2.0.0"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraProfessional" "Publisher" "Nexora"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraProfessional" "DisplayIcon" "$INSTDIR\Nexora Professional.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraProfessional" "InstallLocation" "$INSTDIR"
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraProfessional" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraProfessional" "NoRepair" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraProfessional" "EstimatedSize" 366307
SectionEnd
Function un.onInit
  SetShellVarContext current
  SetRegView 64
  FindWindow $0 "" "Nexora Professional"
  StrCmp $0 0 +3
    MessageBox MB_ICONEXCLAMATION "Bitte Nexora Professional vor der Deinstallation schliessen."
    Abort
FunctionEnd
Section "Uninstall"
  SetShellVarContext current
  SetRegView 64
  Delete "$DESKTOP\Nexora Professional.lnk"
  Delete "$SMPROGRAMS\Nexora Professional\Nexora Professional.lnk"
  Delete "$SMPROGRAMS\Nexora Professional\Deinstallieren.lnk"
  RMDir "$SMPROGRAMS\Nexora Professional"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraProfessional"
  !include "uninstall-files.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
