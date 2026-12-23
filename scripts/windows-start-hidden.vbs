Option Explicit
Dim shell, files, folder, nodePath, command, result
Set shell = CreateObject("WScript.Shell")
Set files = CreateObject("Scripting.FileSystemObject")
folder = files.GetParentFolderName(WScript.ScriptFullName)
If WScript.Arguments.Count = 0 Then WScript.Quit 2
nodePath = WScript.Arguments(0)
shell.CurrentDirectory = files.GetParentFolderName(folder)
command = Chr(34) & nodePath & Chr(34) & " " & Chr(34) & files.BuildPath(folder, "pm2-start.cjs") & Chr(34)
' Window style 0 prevents a console flash; retain the launcher exit status.
result = shell.Run(command, 0, True)
WScript.Quit result
