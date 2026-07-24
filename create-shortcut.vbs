' create-shortcut.vbs — 在桌面创建 Trae Skin 快捷方式
Set fso = CreateObject("Scripting.FileSystemObject")
Set ws = CreateObject("WScript.Shell")
desktop = ws.SpecialFolders("Desktop")
Set lnk = ws.CreateShortcut(desktop & "\Trae Skin.lnk")
lnk.TargetPath = fso.GetParentFolderName(WScript.ScriptFullName) & "\TraeSkin.vbs"
lnk.WorkingDirectory = fso.GetParentFolderName(WScript.ScriptFullName)
lnk.WindowStyle = 7
lnk.Description = "Trae Skin 一键启动 - 换肤工具"
lnk.IconLocation = fso.GetParentFolderName(WScript.ScriptFullName) & "\bin\node.exe,0"
lnk.Save
WScript.StdOut.WriteLine "OK: " & desktop & "\Trae Skin.lnk"
