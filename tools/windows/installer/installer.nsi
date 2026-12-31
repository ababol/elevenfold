; ElevenFold-windows.exe: installs for this user only, so no administrator question. Saved games live in %APPDATA%\ElevenFold and are never touched.
;   makensis -DSRC=folder with ElevenFold.exe -DOUT=ElevenFold-windows.exe -DVERSION=1.0.0 -DBUILD=17 installer.nsi       silent: /S
Unicode true
!include MUI2.nsh
!include LogicLib.nsh
!include x64.nsh
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\ElevenFold"
Name "ElevenFold"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\ElevenFold"
InstallDirRegKey HKCU "Software\ElevenFold" "Folder"
SetCompressor zlib
VIProductVersion "${VERSION}.${BUILD}"
VIAddVersionKey "ProductName" "ElevenFold"
VIAddVersionKey "FileDescription" "ElevenFold Setup"
VIAddVersionKey "FileVersion" "${VERSION}.${BUILD}"
VIAddVersionKey "ProductVersion" "${VERSION}.${BUILD}"
VIAddVersionKey "LegalCopyright" "© 2026 Arnaud Babol"
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\ElevenFold.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Play now"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

!macro CLOSED un
Function ${un}Closed ; a program that runs can't be opened for writing
  ${If} ${FileExists} "$INSTDIR\ElevenFold.exe"
    again:
    ClearErrors
    FileOpen $0 "$INSTDIR\ElevenFold.exe" a
    ${If} ${Errors}
      MessageBox MB_RETRYCANCEL "Please close ElevenFold first." /SD IDCANCEL IDRETRY again
      SetErrorLevel 2
      Abort
    ${EndIf}
    FileClose $0
  ${EndIf}
FunctionEnd
!macroend
!insertmacro CLOSED ""
!insertmacro CLOSED "un."

!macro GAMEFILES ; only what this installer put there, by name: the folder may hold other things
  RMDir /r "$INSTDIR\resources\app"
  RMDir "$INSTDIR\resources"
  !include "remove.nsh"
!macroend

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK "ElevenFold needs 64-bit Windows 10 or later." /SD IDOK
    Abort
  ${EndIf}
FunctionEnd

Section
  Call Closed
  ${If} ${FileExists} "$INSTDIR\resources\app\levels.json"
    !insertmacro GAMEFILES
  ${EndIf}
  SetOutPath "$INSTDIR"
  File /r "${SRC}/*"
  WriteUninstaller "$INSTDIR\Uninstall ElevenFold.exe"
  CreateShortcut "$SMPROGRAMS\ElevenFold.lnk" "$INSTDIR\ElevenFold.exe"
  CreateShortcut "$DESKTOP\ElevenFold.lnk" "$INSTDIR\ElevenFold.exe"
  WriteRegStr HKCU "Software\ElevenFold" "Folder" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "DisplayName" "ElevenFold"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\ElevenFold.exe"
  WriteRegStr HKCU "${KEY}" "Publisher" "Arnaud Babol"
  WriteRegStr HKCU "${KEY}" "URLInfoAbout" "https://elevenfoldgame.com"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall ElevenFold.exe"'
  WriteRegStr HKCU "${KEY}" "QuietUninstallString" '"$INSTDIR\Uninstall ElevenFold.exe" /S'
  WriteRegDWORD HKCU "${KEY}" "EstimatedSize" ${KB}
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Call un.Closed
  !insertmacro GAMEFILES
  Delete "$INSTDIR\Uninstall ElevenFold.exe"
  SetOutPath "$TEMP"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\ElevenFold.lnk"
  Delete "$DESKTOP\ElevenFold.lnk"
  DeleteRegKey HKCU "${KEY}"
  DeleteRegKey HKCU "Software\ElevenFold"
SectionEnd
