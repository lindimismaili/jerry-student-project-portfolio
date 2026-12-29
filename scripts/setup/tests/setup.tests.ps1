# Run with powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/setup/tests/setup.tests.ps1
& {
    . "$PSScriptRoot/../setup.ps1"
    $root = (Resolve-Path "$PSScriptRoot/../../..").Path
    $scratch = Join-Path $root ".temp/setup-$([guid]::NewGuid())"
    $remote = "$scratch/remote.git"
    $source = "$scratch/portfolio"
    $answers = [Collections.Generic.Queue[string]]::new()
    $events = [Collections.Generic.List[string]]::new()

    function Assert-Setup($Condition, $Message) {
        if (!$Condition) { throw $Message }
    }
    function Read-Host($Prompt) { $events.Add($Prompt); return $answers.Dequeue() }
    function Write-Host($Message) { $events.Add($Message); Microsoft.PowerShell.Utility\Write-Host $Message }
    function Start-Process($Url) { $events.Add("open $Url") }
    function Invoke-WebRequest($Uri, $Method, [switch]$UseBasicParsing, $TimeoutSec, $ErrorAction) {
        $events.Add("check $Uri")
        if (@($events -match '^check ').Count -eq 1) { throw 'HTTP 404' }
        return @{ StatusCode = 200 }
    }
    function Start-Sleep($Seconds) { $events.Add("wait $Seconds") }
    $answers.Enqueue('n')
    Open-PortfolioPages 'https://student.github.io/skip/'
    Assert-Setup (!($events -match '^(check|open) ')) 'Skip should avoid checking or opening Pages'
    foreach ($reply in @(' ', 'x', ' y ', 'N')) { $answers.Enqueue($reply) }
    Assert-Setup (!(Confirm-Choice 'Continue?')) 'Invalid input must repeat the question until a valid answer'
    Assert-Setup (@($events -eq 'Continue? (Y/n, Enter = yes)').Count -eq 4) 'Expected four identical prompts'
    $answers.Enqueue('')
    Assert-Setup (Confirm-Choice 'Continue?') 'Enter should mean yes'
    # Simulate missing tools without running WinGet or changing the machine.
    & {
        function Get-Command($Name, $CommandType, $ErrorAction) {
            if ($Name -eq 'winget' -or $events.Contains("installed $Name")) { return $Name }
        }
        function Invoke-Checked($Program, $Arguments) {
            if ($Program -eq 'winget') {
                Assert-Setup (($Arguments -join ' ') -eq 'install --id GitHub.cli --exact --source winget') 'Wrong install request'
                $events.Add('installed gh')
            } else {
                Assert-Setup ($Program -eq 'gh' -and $Arguments[0] -eq '--version') 'Missing version check'
            }
        }
        $oldPath = $env:Path
        try {
            $answers.Enqueue('n')
            Assert-Setup (!(Confirm-Tool git Git.Git)) 'Ignored declined installation'
            $answers.Enqueue('y')
            Assert-Setup (Confirm-Tool gh GitHub.cli) 'Installation failed'
        } finally { $env:Path = $oldPath }
    }
    function Confirm-Tool($Program, $Package) { $events.Add($Program); return $true }
    function gh {
        $global:LASTEXITCODE = 0
        $events.Add($args -join ' ')
        switch ("$($args[0]) $($args[1])") {
            'auth status' { $global:LASTEXITCODE = 1 }
            'auth login' {}
            'api user' { 'student' }
            'api repos/student/My-Art/pages' {
                Assert-Setup (($args -join ' ') -eq 'api repos/student/My-Art/pages --method POST -f build_type=workflow --jq .build_type, .html_url') 'Wrong Pages settings'
                Assert-Setup (!(git "--git-dir=$remote" branch --list main)) 'Pages must be enabled before push'
                'workflow'
                'https://student.github.io/My-Art/'
            }
            'repo create' {
                Assert-Setup (($args -join ' ') -eq 'repo create student/My-Art --public') 'Unexpected repository'
                if ($nameTaken) { $global:LASTEXITCODE = 1; return }
                Invoke-Checked git @('config','--local',"url.$remote.insteadOf",'https://github.com/student/My-Art.git')
            }
            'repo view' { 'student/My-Art'; 'PUBLIC' }
            default { throw 'Unexpected GitHub command' }
        }
    }

    $oldHost = $env:GH_HOST
    $oldProtocols = $env:GIT_ALLOW_PROTOCOL
    $oldConfig = $env:GIT_CONFIG_GLOBAL
    $hadTemp = Test-Path "$root/.temp"
    try {
        $env:GIT_ALLOW_PROTOCOL = 'file'
        $env:GIT_CONFIG_GLOBAL = 'NUL'
        if ($env:GIT_DIR -or $env:GIT_WORK_TREE -or $env:GIT_INDEX_FILE) { throw 'Remove Git overrides before testing.' }
        New-Item -ItemType Directory -Path "$source/site" -Force | Out-Null
        $sampleLinks = @('https://yourgithubusername.github.io/your-github-repo/',
                         'https://yourgithubusername.github.io/your-github-repo/editor/')
        Set-Content "$source/README.md" $sampleLinks -Encoding UTF8
        Set-Content "$source/site/index.html" 'sample'
        Push-Location -LiteralPath $source
        try {
            Invoke-Checked git @('init','--bare','-b','main',$remote)
            foreach ($reply in @('','First Name','','bad','a.b@host','a@.com','a@host.','a@@host.com','a@host..com','123+first@users.noreply.github.com','../bad','My-Art','n')) { $answers.Enqueue($reply) }
            Start-PortfolioSetup
            Assert-Setup ((git config --local user.email) -eq '123+first@users.noreply.github.com') 'Email validation failed'
            Assert-Setup (!(git ls-files) -and !($events -match '^repo create')) 'Cancellation staged or published files'
            $nameTaken = $true
            Invoke-Checked git @('config','--local','user.email','student@host')
            foreach ($reply in @('Student Name','','x.x.x@x.x.x','My-Art','y')) { $answers.Enqueue($reply) }
            try { Start-PortfolioSetup; throw 'Ignored creation failure' }
            catch { if ($_.Exception.Message -notlike 'gh repo failed*') { throw } }
            Assert-Setup (!(git ls-files)) 'Failed creation staged files'
            $nameTaken = $false
            foreach ($reply in @('','','My-Art','y','','')) { $answers.Enqueue($reply) }
            Start-PortfolioSetup
            $lines = $events -join "`n"
            Assert-Setup ($lines.Contains("Current Author: Student Name`nAuthor Name (Press 'Enter' to skip)")) 'Missing two-line author prompt'
            Assert-Setup ($lines.Contains("Current Email: x.x.x@x.x.x`nAuthor Email (Press 'Enter' to skip)")) 'Missing two-line email prompt'
            Assert-Setup ($events -match '^auth login .*workflow') 'Missing workflow sign-in'
            Assert-Setup (@($events -match '^api repos/student/My-Art/pages ').Count -eq 1) 'Expected one Pages request'
            $formUrl = 'https://github.com/settings/personal-access-tokens/new?name=portfolio-editor-token&target_name=student&expires_in=none&contents=write'
            $tokenPrompt = $events.IndexOf("Press 'Enter' to generate the token link")
            $pagesPrompt = $events.LastIndexOf("Press 'Enter' to visit your GitHub Pages site, or submit 'n' to skip")
            Assert-Setup ($lines.Contains("'Only select repositories' and select only the newly created repository: My-Art.")) 'Missing repository selection instructions'
            Assert-Setup ($tokenPrompt -ge 0 -and $events.IndexOf($formUrl) -gt $tokenPrompt -and
                $events.IndexOf("open $formUrl") -gt $events.IndexOf($formUrl) -and
                $pagesPrompt -gt $events.IndexOf("open $formUrl")) 'Expected the prefilled token form before the Pages prompt'
            Assert-Setup (@($events -eq 'check https://student.github.io/My-Art/').Count -eq 2) 'Expected retry during deployment'
            Assert-Setup ($events -contains 'open https://student.github.io/My-Art/') 'Wrong browser address'
            $history = @(git "--git-dir=$remote" log --reverse --format=%s)
            Assert-Setup ($history.Count -eq 2 -and $history[0] -ceq 'init: Initialize repository.' -and
                $history[1] -ceq 'setup-script: Update README.md to latest username and repository names') 'Wrong pushed history'
            Assert-Setup ((git log -1 '--format=%an <%ae>') -eq 'Student Name <x.x.x@x.x.x>') 'Wrong author'
            Assert-Setup ((git diff --name-only HEAD~1 HEAD) -eq 'README.md') 'Unexpected second commit files'
            $result = Get-Content README.md -Raw -Encoding UTF8
            Assert-Setup ($result.Contains('https://student.github.io/My-Art/') -and
                $result.Contains('https://student.github.io/My-Art/editor/') -and
                $result -notmatch 'yourgithubusername|your-github-repo') 'Wrong Pages links'
            Assert-Setup (!(git status --porcelain)) 'Uncommitted changes'
            Set-Content "$source/README.md" $sampleLinks -Encoding UTF8
            try { Start-PortfolioSetup; throw 'Accepted existing repository' }
            catch { if ($_.Exception.Message -notlike '*already has Git work*') { throw } }
            Write-Host 'Setup tests passed.'
        } finally { Pop-Location }
    } finally {
        $env:GH_HOST = $oldHost
        $env:GIT_ALLOW_PROTOCOL = $oldProtocols
        $env:GIT_CONFIG_GLOBAL = $oldConfig
        if ((Test-Path -LiteralPath $scratch) -and
            (Resolve-Path -LiteralPath $scratch).Path.StartsWith((Join-Path $root '.temp\setup-'))) {
            Remove-Item -LiteralPath $scratch -Recurse -Force
        }
        if (!$hadTemp -and (Test-Path "$root/.temp") -and !(Get-ChildItem "$root/.temp" -Force)) {
            Remove-Item -LiteralPath "$root/.temp"
        }
    }
}
