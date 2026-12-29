# Use the same packaging rules on Windows through Git for Windows.
$ErrorActionPreference = 'Stop'
$git = (Get-Command git.exe -CommandType Application | Select-Object -First 1).Source
$gitRoot = Split-Path (Split-Path $git -Parent) -Parent
$bash = Join-Path $gitRoot 'bin\bash.exe'
if (!(Test-Path -LiteralPath $bash)) {
    throw 'Git Bash was not found. Run bash scripts/package/package.sh from Git Bash.'
}

& $bash (Join-Path $PSScriptRoot 'package.sh')
if ($LASTEXITCODE -ne 0) { throw 'Portfolio packaging failed.' }
