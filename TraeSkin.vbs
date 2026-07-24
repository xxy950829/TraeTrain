' TraeSkin.vbs - Hidden launcher (no console window).
' Pure ASCII to avoid codepage issues in Windows Script Host.
Set sh = CreateObject("WScript.Shell")
batPath = Replace(WScript.ScriptFullName, "TraeSkin.vbs", "TraeSkin.bat")
sh.Run """" & batPath & """", 0, False