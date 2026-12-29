# Run from any directory, or double-click start-setup.cmd on Windows.
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

function Confirm-Choice($Question) {
    while ($true) {
        switch ((Read-Host "$Question (y/n)").Trim()) {
            'y' { return $true }
            'n' { return $false }
        }
    }
}

function Invoke-Checked($Program, [string[]]$Arguments) {
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Program $($Arguments[0]) failed (exit code $LASTEXITCODE)."
    }
}

function Confirm-Tool($Program, $Package) {
    if (-not (Get-Command $Program -CommandType Application -ErrorAction SilentlyContinue)) {
        if (-not (Confirm-Choice "Install $Program ($Package) on this computer with WinGet?")) {
            return $false
        }
        if (-not (Get-Command winget -CommandType Application -ErrorAction SilentlyContinue)) {
            throw 'Install or update App Installer from the Microsoft Store, then restart setup.'
        }
        Invoke-Checked winget @('install','--id',$Package,'--exact','--source','winget') | Out-Host
        $env:Path = $env:Path + ';' + [Environment]::GetEnvironmentVariable('Path','Machine') +
            ';' + [Environment]::GetEnvironmentVariable('Path','User')
        if (-not (Get-Command $Program -CommandType Application -ErrorAction SilentlyContinue)) {
            throw "Reopen PowerShell and restart setup so Windows can find $Program."
        }
    }
    Invoke-Checked $Program @('--version') | Out-Host
    return $true
}

function Connect-GitHub {
    $env:GH_HOST = 'github.com'
    $status = gh auth status --active --hostname github.com
    if ($LASTEXITCODE -ne 0) {
        Write-Host 'Follow the GitHub browser sign-in instructions, then return here.'
        Invoke-Checked gh @('auth','login','--hostname','github.com','--git-protocol','https','--web','--scopes','workflow') | Out-Host
    } elseif ($status -match 'Token scopes:' -and -not ($status -match '\bworkflow\b')) {
        Write-Host 'Authorize GitHub CLI to upload the included Pages workflow.'
        Invoke-Checked gh @('auth','refresh','--hostname','github.com','--scopes','workflow') | Out-Host
    }
    $login = Invoke-Checked gh @('api','user','--jq','.login')
    if ($login -notmatch '^[a-zA-Z0-9-]+$') { throw 'Could not verify your GitHub account.' }
    Write-Host "Signed in to GitHub as $login."
    return $login
}

function Read-GitIdentity($Field, $Pattern) {
    $current = git config --get "user.$Field"
    if ($LASTEXITCODE -gt 1) { throw "Could not read Git user.$Field." }
    $prompt = if ($Field -eq 'name') { 'Author Name' } else { 'Author Email' }
    $canSkip = $current -and $current -match $Pattern
    if ($current) {
        $label = if ($Field -eq 'name') { 'Current Author' } else { 'Current Email' }
        Write-Host "${label}: $current"
        if ($canSkip) { $prompt += " (Press 'Enter' to skip)" }
        else { Write-Host 'Please replace the invalid saved value.' }
    }
    do {
        $value = (Read-Host $prompt).Trim()
        if (!$value -and $canSkip) { return $current }
        if ($Field -eq 'email' -and $value -notmatch $Pattern) {
            Write-Host 'Enter an email address like name@example.com.'
        }
    } until ($value -match $Pattern)
    Invoke-Checked git @('config','--local',"user.$Field",$value)
    return $value
}

function Start-PortfolioSetup {
    $readme = Join-Path $PWD.Path 'README.md'
    $template = [IO.File]::ReadAllText($readme)
    $example = 'yourgithubusername.github.io/your-github-repo/'
    if (-not $template.Contains($example) -or !(Test-Path 'site/index.html')) {
        throw 'Use a fresh portfolio ZIP with the original README links.'
    }
    if ($env:GIT_DIR -or $env:GIT_WORK_TREE -or $env:GIT_INDEX_FILE) {
        throw 'Open a new terminal without Git directory or index overrides.'
    }
    if (!(Confirm-Tool git Git.Git)) { return }
    if (Test-Path .git) {
        if (!(Test-Path .git -PathType Container) -or
            (Invoke-Checked git @('rev-list','--all','--max-count=1')) -or
            (Invoke-Checked git @('remote')) -or
            (Invoke-Checked git @('ls-files')) -or
            (Invoke-Checked git @('symbolic-ref','HEAD')) -ne 'refs/heads/main') {
            throw 'This folder already has Git work. Use a fresh ZIP to avoid changing it.'
        }
    } else {
        Invoke-Checked git @('init','-b','main')
    }

    Write-Host 'Your commit name and email will be public. Matching your GitHub username and email is recommended but optional.'
    Write-Host 'For privacy, you can use the no-reply address from https://github.com/settings/emails'
    $author = Read-GitIdentity name '^[^<>"\r\n]+$'
    $email = Read-GitIdentity email '^[^@.\s<>"]+(?:\.[^@.\s<>"]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]+$'
    if (!(Confirm-Tool gh GitHub.cli)) { return }
    $login = Connect-GitHub
    do {
        $name = (Read-Host 'New repository name (1-100 letters, numbers, dots, hyphens or underscores)').Trim()
    } until ($name -match '^[a-z0-9_][a-z0-9_.-]{0,99}$' -and $name -notmatch '\.git$')
    $repo = "$login/$name"
    $url = "https://github.com/$repo"

    Write-Host 'Review every file below, including contact details in site/catalog.js, uploads and your resume.'
    Invoke-Checked git @('status','--short','--untracked-files=all')
    Write-Host "These files and both commits will be PUBLIC at $url."
    if (!(Confirm-Choice "Create this public repository and upload the files as $author <$email>?")) { return }

    # Reserve the name before staging so a name conflict leaves setup retryable.
    Invoke-Checked gh @('repo','create',$repo,'--public')
    $created = Invoke-Checked gh @('repo','view',$repo,'--json','nameWithOwner,visibility','--jq','.nameWithOwner, .visibility')
    if ($created[0] -cne $repo -or $created[1] -ne 'PUBLIC') {
        throw 'Could not verify the new public repository. No files uploaded.'
    }
    Write-Host "Confirmed public repository $url"
    Invoke-Checked git @('add','--all')
    Invoke-Checked git @('commit','-m','init: Initialize repository.')
    Invoke-Checked git @('remote','add','origin',"$url.git")

    if ([IO.File]::ReadAllText($readme) -cne $template) { throw 'README changed during setup. Review it before continuing.' }
    $updated = $template.Replace($example, "$login.github.io/$name/")
    $updated = $updated -replace '(?m)^Hosting your own copy\? Replace .+\r?\n(\r?\n)?',''
    [IO.File]::WriteAllText($readme, $updated, [Text.UTF8Encoding]::new($false))
    Invoke-Checked git @('add','--','README.md')
    Invoke-Checked git @('commit','-m','setup-script: Update README.md to latest username and repository names')
    # Use the verified CLI account for this push only.
    Invoke-Checked git @('-c','credential.helper=','-c','credential.helper=!gh auth git-credential','push','-u','origin','main')
    Write-Host "Uploaded both commits. Continue with step 4 in docs/SETUP.md to enable Pages."
    Write-Host $url
    if ((Read-Host 'Press Enter to visit the GitHub repository, or type n to skip') -eq '') {
        Start-Process $url
    }
}

if ($MyInvocation.InvocationName -ne '.') {
    Push-Location -LiteralPath (Join-Path $PSScriptRoot '../..')
    $previousHost = $env:GH_HOST
    try {
        Start-PortfolioSetup
        [void](Read-Host 'Press Enter to finish setup')
    } finally {
        $env:GH_HOST = $previousHost
        Pop-Location
    }
}
