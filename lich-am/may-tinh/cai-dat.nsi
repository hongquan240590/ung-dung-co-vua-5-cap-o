; Cài cho riêng người dùng, không cần quyền quản trị
Unicode true
!include MUI2.nsh
Name "Lịch âm"
OutFile "out\Cai-Lich-am.exe"
InstallDir "$LOCALAPPDATA\Programs\LichAm"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "out\icon.ico"
!define MUI_UNICON "out\icon.ico"
!define K "Software\Microsoft\Windows\CurrentVersion\Uninstall\LichAm"
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "Đã cài xong Lịch âm"
!define MUI_FINISHPAGE_TEXT "Biểu tượng Lịch âm đã có ngoài màn hình và trong menu Start."
!define MUI_FINISHPAGE_RUN "$INSTDIR\LichAm.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Mở Lịch âm ngay"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Vietnamese"
VIProductVersion "${VER}.0"
VIAddVersionKey /LANG=${LANG_VIETNAMESE} "ProductName" "Lịch âm"
VIAddVersionKey /LANG=${LANG_VIETNAMESE} "CompanyName" "Hongquansoftware"
VIAddVersionKey /LANG=${LANG_VIETNAMESE} "FileDescription" "Cài Lịch âm"
VIAddVersionKey /LANG=${LANG_VIETNAMESE} "FileVersion" "${VER}"
VIAddVersionKey /LANG=${LANG_VIETNAMESE} "LegalCopyright" ""
!macro TatApp
  nsExec::Exec 'taskkill /F /IM LichAm.exe'
  Pop $0
  Sleep 800
!macroend
Section
  !insertmacro TatApp
  RMDir /r "$LOCALAPPDATA\Programs\LichAm\resources\app"
  SetOutPath "$INSTDIR"
  File /r "out\win\*.*"
  CreateShortcut "$SMPROGRAMS\Lịch âm.lnk" "$INSTDIR\LichAm.exe"
  CreateShortcut "$DESKTOP\Lịch âm.lnk" "$INSTDIR\LichAm.exe"
  WriteUninstaller "$INSTDIR\Go-Lich-am.exe"
  WriteRegStr HKCU "${K}" "DisplayName" "Lịch âm"
  WriteRegStr HKCU "${K}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${K}" "Publisher" "Hongquansoftware"
  WriteRegStr HKCU "${K}" "DisplayIcon" "$INSTDIR\LichAm.exe"
  WriteRegStr HKCU "${K}" "UninstallString" '"$INSTDIR\Go-Lich-am.exe"'
  WriteRegDWORD HKCU "${K}" "NoModify" 1
  WriteRegDWORD HKCU "${K}" "NoRepair" 1
SectionEnd
; Gỡ ứng dụng thì vẫn giữ lịch đã ghi ở %APPDATA%\Lich am
Section "Uninstall"
  !insertmacro TatApp
  Delete "$SMPROGRAMS\Lịch âm.lnk"
  Delete "$DESKTOP\Lịch âm.lnk"
  RMDir /r "$LOCALAPPDATA\Programs\LichAm"
  DeleteRegKey HKCU "${K}"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "vn.quan.licham"
SectionEnd
