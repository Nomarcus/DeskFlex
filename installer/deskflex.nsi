; DeskFlex installer (NSIS 3.08+). Built by `npm run build:setup` – don't run makensis by hand.
; Per-user install: no admin rights, no UAC prompt. Lives in %LOCALAPPDATA%\Programs\DeskFlex.
; Silent install/uninstall: /S
;
; Defines passed in by scripts/build-desktop.mjs:
;   VERSION  e.g. 1.2.0
;   EXE      path to the built DeskFlex.exe
;   ICON     path to the .ico
;   OUTFILE  path of the setup to create
;   SIGNCMD  (optional) command that signs the file given as %1

Unicode true
SetCompressor /SOLID lzma
ManifestDPIAware true

!include "MUI2.nsh"

!define APP       "DeskFlex"
!define PUBLISHER "MPAI – Marcus Petersson AI"
!define UNINST    "Software\Microsoft\Windows\CurrentVersion\Uninstall\DeskFlex"
!define RUNKEY    "Software\Microsoft\Windows\CurrentVersion\Run"

Name "${APP}"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\DeskFlex"
RequestExecutionLevel user
BrandingText "${APP} ${VERSION} · ${PUBLISHER}"

VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName"     "${APP}"
VIAddVersionKey "CompanyName"     "${PUBLISHER}"
VIAddVersionKey "FileDescription" "${APP} Setup"
VIAddVersionKey "FileVersion"     "${VERSION}"
VIAddVersionKey "ProductVersion"  "${VERSION}"
VIAddVersionKey "LegalCopyright"  "© 2026 ${PUBLISHER}"

!ifdef SIGNCMD
  !finalize '${SIGNCMD}'
  !uninstfinalize '${SIGNCMD}'
!endif

!define MUI_ICON   "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Install DeskFlex"
!define MUI_WELCOMEPAGE_TEXT "Flex reminds you to stand up and stretch during the workday, and shows you three short exercises.$\r$\n$\r$\nDeskFlex installs for your user only. No admin rights are needed, and nothing leaves your computer.$\r$\n$\r$\nClick Install to continue."
!define MUI_FINISHPAGE_TITLE "DeskFlex is installed"
!define MUI_FINISHPAGE_TEXT "You will find DeskFlex in the Start menu. While it runs, Flex sits in the system tray next to the clock."
!define MUI_FINISHPAGE_RUN "$INSTDIR\DeskFlex.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Start DeskFlex now"

!define MUI_PAGE_CUSTOMFUNCTION_SHOW WelcomeInstallButton
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function WelcomeInstallButton
  GetDlgItem $0 $HWNDPARENT 1
  SendMessage $0 ${WM_SETTEXT} 0 "STR:&Install"
FunctionEnd

!macro StopApp
  ; Close a running DeskFlex so its file can be replaced or removed.
  nsExec::Exec 'taskkill /F /IM DeskFlex.exe'
  Sleep 600
!macroend

Section "DeskFlex"
  !insertmacro StopApp
  SetOutPath "$INSTDIR"
  File "/oname=DeskFlex.exe" "${EXE}"
  WriteUninstaller "$INSTDIR\Uninstall DeskFlex.exe"
  CreateShortcut "$SMPROGRAMS\DeskFlex.lnk" "$INSTDIR\DeskFlex.exe" "" "$INSTDIR\DeskFlex.exe" 0 SW_SHOWNORMAL "" "Movement breaks with Flex"

  ; Apps & features entry
  WriteRegStr   HKCU "${UNINST}" "DisplayName"          "${APP}"
  WriteRegStr   HKCU "${UNINST}" "DisplayVersion"       "${VERSION}"
  WriteRegStr   HKCU "${UNINST}" "Publisher"            "${PUBLISHER}"
  WriteRegStr   HKCU "${UNINST}" "DisplayIcon"          "$INSTDIR\DeskFlex.exe"
  WriteRegStr   HKCU "${UNINST}" "InstallLocation"      "$INSTDIR"
  WriteRegStr   HKCU "${UNINST}" "UninstallString"      '"$INSTDIR\Uninstall DeskFlex.exe"'
  WriteRegStr   HKCU "${UNINST}" "QuietUninstallString" '"$INSTDIR\Uninstall DeskFlex.exe" /S'
  WriteRegDWORD HKCU "${UNINST}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINST}" "NoRepair" 1
  WriteRegDWORD HKCU "${UNINST}" "EstimatedSize" 4200

  ; If autostart was on (e.g. from an older copy elsewhere), point it at this install.
  ReadRegStr $0 HKCU "${RUNKEY}" "DeskFlex"
  StrCmp $0 "" +2
    WriteRegStr HKCU "${RUNKEY}" "DeskFlex" '"$INSTDIR\DeskFlex.exe" --hidden'
SectionEnd

Section "Uninstall"
  !insertmacro StopApp
  DeleteRegValue HKCU "${RUNKEY}" "DeskFlex"
  Delete "$SMPROGRAMS\DeskFlex.lnk"
  Delete "$INSTDIR\DeskFlex.exe"
  Delete "$INSTDIR\Uninstall DeskFlex.exe"
  Delete "$INSTDIR\neutralinojs.log"
  RMDir /r "$INSTDIR\.tmp"
  RMDir /r "$INSTDIR\.storage"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${UNINST}"
SectionEnd
