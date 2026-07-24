# install-shortcut.ps1 — 在桌面创建 "Trae Skin" 快捷方式
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$ws = New-Object -ComObject WScript.Shell
$desktop = $ws.SpecialFolders.Item("Desktop")
$lnkPath = Join-Path $desktop "Trae Skin.lnk"
$lnk = $ws.CreateShortcut($lnkPath)
$lnk.TargetPath = Join-Path $here "TraeSkin.vbs"
$lnk.WorkingDirectory = $here
$lnk.WindowStyle = 7
$lnk.Description = "Trae Skin 一键启动 - 换肤工具"
$lnk.IconLocation = (Join-Path $here "bin\node.exe") + ",0"
$lnk.Save()
Write-Host "已创建桌面快捷方式: $lnkPath" -ForegroundColor Green
