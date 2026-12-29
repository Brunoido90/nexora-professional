Unicode true
Name "Nexora 3 Alpha 7"
OutFile "Nexora-Setup.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\NexoraRust3"
Icon "icon.ico"
!include nsDialogs.nsh
!include LogicLib.nsh
BrandingText "Nexora    /    Windows x64"
Caption "Nexora   ·   Setup"
AutoCloseWindow true
Var choice
Var prompt
Var code
Var index
Page custom Choose
Function Choose
 nsDialogs::Create 1018
 Pop $0
 SetCtlColors $0 162341 F3F6FD
 ${NSD_CreateLabel} 18u 12u 260u 38u "Nexora"
 Pop $1
 CreateFont $2 "Segoe UI" 24 700
 SendMessage $1 ${WM_SETFONT} $2 0
 SetCtlColors $1 20366B F3F6FD
 ${NSD_CreateLabel} 20u 62u 260u 22u ""
 Pop $prompt
 CreateFont $2 "Segoe UI" 11 500
 SendMessage $prompt ${WM_SETFONT} $2 0
 SetCtlColors $prompt 253754 F3F6FD
 ${NSD_CreateDropList} 20u 89u 242u 160u ""
 Pop $choice
 SendMessage $choice ${WM_SETFONT} $2 0
 ${NSD_CB_AddString} $choice "Deutsch"
 ${NSD_CB_AddString} $choice "English"
 ${NSD_CB_AddString} $choice "Français"
 ${NSD_CB_AddString} $choice "Italiano"
 ${NSD_CB_AddString} $choice "Português"
 ${NSD_CB_AddString} $choice "Español"
 ${NSD_CB_AddString} $choice "Rumantsch"
 ${NSD_CB_AddString} $choice "हिन्दी"
 ${NSD_CB_AddString} $choice "தமிழ்"
 ${NSD_CB_AddString} $choice "සිංහල"
 ${NSD_CB_AddString} $choice "বাংলা"
 ${NSD_CB_AddString} $choice "తెలుగు"
 ${NSD_CB_AddString} $choice "മലയാളം"
 ${NSD_CB_AddString} $choice "ಕನ್ನಡ"
 ${NSD_CB_AddString} $choice "मराठी"
 ${NSD_CB_AddString} $choice "ગુજરાતી"
 ${NSD_CB_AddString} $choice "ਪੰਜਾਬੀ"
 ${NSD_CB_SetSelectionIndex} $choice 0
 ${NSD_OnChange} $choice Changed
 Call UpdateLabels
 nsDialogs::Show
FunctionEnd
Function Changed
 Pop $0
 Call UpdateLabels
FunctionEnd
Function UpdateLabels
 ${NSD_CB_GetSelectionIndex} $choice $index
 GetDlgItem $1 $HWNDPARENT 1
 ${If} $index == 0
  StrCpy $code "de"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:Installieren"
  ${NSD_SetText} $prompt "Sprache auswählen"
 ${EndIf}
 ${If} $index == 1
  StrCpy $code "en"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:Install"
  ${NSD_SetText} $prompt "Choose your language"
 ${EndIf}
 ${If} $index == 2
  StrCpy $code "fr"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:Installer"
  ${NSD_SetText} $prompt "Choisir la langue"
 ${EndIf}
 ${If} $index == 3
  StrCpy $code "it"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:Installa"
  ${NSD_SetText} $prompt "Scegli la lingua"
 ${EndIf}
 ${If} $index == 4
  StrCpy $code "pt"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:Instalar"
  ${NSD_SetText} $prompt "Escolha o idioma"
 ${EndIf}
 ${If} $index == 5
  StrCpy $code "es"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:Instalar"
  ${NSD_SetText} $prompt "Elige el idioma"
 ${EndIf}
 ${If} $index == 6
  StrCpy $code "rm"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:Installar"
  ${NSD_SetText} $prompt "Tscherner la lingua"
 ${EndIf}
 ${If} $index == 7
  StrCpy $code "hi"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:इंस्टॉल करें"
  ${NSD_SetText} $prompt "भाषा चुनें"
 ${EndIf}
 ${If} $index == 8
  StrCpy $code "ta"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:நிறுவு"
  ${NSD_SetText} $prompt "மொழியைத் தேர்ந்தெடுக்கவும்"
 ${EndIf}
 ${If} $index == 9
  StrCpy $code "si"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:ස්ථාපනය"
  ${NSD_SetText} $prompt "භාෂාව තෝරන්න"
 ${EndIf}
 ${If} $index == 10
  StrCpy $code "bn"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:ইনস্টল"
  ${NSD_SetText} $prompt "ভাষা বেছে নিন"
 ${EndIf}
 ${If} $index == 11
  StrCpy $code "te"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:ఇన్‌స్టాల్"
  ${NSD_SetText} $prompt "భాషను ఎంచుకోండి"
 ${EndIf}
 ${If} $index == 12
  StrCpy $code "ml"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:ഇൻസ്റ്റാൾ"
  ${NSD_SetText} $prompt "ഭാഷ തിരഞ്ഞെടുക്കുക"
 ${EndIf}
 ${If} $index == 13
  StrCpy $code "kn"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:ಸ್ಥಾಪಿಸಿ"
  ${NSD_SetText} $prompt "ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ"
 ${EndIf}
 ${If} $index == 14
  StrCpy $code "mr"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:इन्स्टॉल"
  ${NSD_SetText} $prompt "भाषा निवडा"
 ${EndIf}
 ${If} $index == 15
  StrCpy $code "gu"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:ઇન્સ્ટોલ"
  ${NSD_SetText} $prompt "ભાષા પસંદ કરો"
 ${EndIf}
 ${If} $index == 16
  StrCpy $code "pa"
  SendMessage $1 ${WM_SETTEXT} 0 "STR:ਇੰਸਟਾਲ"
  ${NSD_SetText} $prompt "ਭਾਸ਼ਾ ਚੁਣੋ"
 ${EndIf}
FunctionEnd
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
Section
 SetOutPath "$INSTDIR"
 File "nexora.exe"
 File "icon.ico"
 !ifdef GNU
 File "WebView2Loader.dll"
 !endif
 ${If} $code != ""
  CreateDirectory "$LOCALAPPDATA\NexoraRust3"
  FileOpen $1 "$LOCALAPPDATA\NexoraRust3\language" w
  FileWrite $1 "$code"
  FileClose $1
 ${EndIf}
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$SMPROGRAMS\Nexora Rust 3.lnk" "$INSTDIR\nexora.exe" "" "$INSTDIR\icon.ico"
 CreateShortcut "$DESKTOP\Nexora Rust 3.lnk" "$INSTDIR\nexora.exe" "" "$INSTDIR\icon.ico"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraRust3" "DisplayName" "Nexora 3 Alpha 7"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraRust3" "UninstallString" '$\"$INSTDIR\Uninstall.exe$\"'
SectionEnd
Section "Uninstall"
 Delete "$SMPROGRAMS\Nexora Rust 3.lnk"
 Delete "$DESKTOP\Nexora Rust 3.lnk"
 Delete "$INSTDIR\nexora.exe"
 Delete "$INSTDIR\icon.ico"
 Delete "$INSTDIR\WebView2Loader.dll"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NexoraRust3"
SectionEnd
