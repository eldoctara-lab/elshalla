Unicode true
!include "MUI2.nsh"

Name "ناولني — نقل ملفات"
OutFile "/tmp/proj/wassalha-win/dist/Wassalha-Setup.exe"
InstallDir "$PROGRAMFILES64\Wassalha"
InstallDirRegKey HKLM "Software\Wassalha" "InstallDir"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
ShowInstDetails show
ShowUninstDetails show

VIProductVersion "5.4.0.0"
VIAddVersionKey "ProductName" "Wassalha"
VIAddVersionKey "CompanyName" "Dr Mohamed Hamada"
VIAddVersionKey "FileDescription" "ناولني — نقل ملفات بين الموبايل والكمبيوتر"
VIAddVersionKey "FileVersion" "6.0.11"
VIAddVersionKey "LegalCopyright" "Dr Mohamed Hamada"

!define MUI_ABORTWARNING
!define MUI_ICON "/tmp/proj/wassalha-win/icon.ico"
!define MUI_UNICON "/tmp/proj/wassalha-win/icon.ico"
Icon "/tmp/proj/wassalha-win/icon.ico"
UninstallIcon "/tmp/proj/wassalha-win/icon.ico"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "ناولني" SecMain
  SetOutPath "$INSTDIR"
  File /r "/tmp/proj/wassalha-win/dist/Wassalha/*.*"

  CreateShortCut "$DESKTOP\ناولني.lnk" "$INSTDIR\Wassalha.exe" "" "$INSTDIR\icon.ico" 0
  CreateDirectory "$SMPROGRAMS\ناولني"
  CreateShortCut "$SMPROGRAMS\ناولني\ناولني.lnk" "$INSTDIR\Wassalha.exe" "" "$INSTDIR\icon.ico" 0
  CreateShortCut "$SMPROGRAMS\ناولني\إلغاء التثبيت.lnk" "$INSTDIR\Uninstall.exe"

  WriteRegStr HKLM "Software\Wassalha" "InstallDir" "$INSTDIR"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Wassalha" "DisplayName" "ناولني"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Wassalha" "DisplayVersion" "6.0.11"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Wassalha" "Publisher" "Dr Mohamed Hamada"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Wassalha" "DisplayIcon" "$INSTDIR\Wassalha.exe"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Wassalha" "UninstallString" "$INSTDIR\Uninstall.exe"
  WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Wassalha" "NoModify" 1
  WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Wassalha" "NoRepair" 1

  WriteUninstaller "$INSTDIR\Uninstall.exe"
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\ناولني.lnk"
  Delete "$SMPROGRAMS\ناولني\ناولني.lnk"
  Delete "$SMPROGRAMS\ناولني\إلغاء التثبيت.lnk"
  RMDir "$SMPROGRAMS\ناولني"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Wassalha"
  DeleteRegKey HKLM "Software\Wassalha"
SectionEnd
