# Set Up Your Portfolio From a ZIP

Use this guide once to put your portfolio on GitHub Pages. You'll need a Windows or Mac computer, a browser, and the project ZIP. Use Git and GitHub CLI for the first upload. After that, you can [edit your portfolio](PORTFOLIO.md) in a browser.

## 1. Check What Will Be Public

Extract the ZIP and open the folder that contains `site` and `README.md`. Double-click `site/index.html` to see the starting portfolio.

**The first upload makes the repository public, including files that don't appear on a page.** Before uploading anything, review the following in the extracted copy.

- Open [site/catalog.js](../site/catalog.js) in a plain-text or code editor. Near the top, replace the sample `name`, `email`, `role`, `location`, and `about` values. Use an email address you're comfortable publishing. Keep the double quotes and commas. You can use `""` for a blank location.
- To leave out the test résumé, set `"resume": ""`, remove the entire object with `"id": "test-resume"` from the `media` list including its following comma, and move `site/assets/uploaded/other/test-resume.pdf` outside the extracted folder. Clearing the button alone leaves the PDF public.
- Review the portrait, art, recordings, links, and remaining files under `site/`. Only publish work you have permission to share. If you need a clean starter copy, ask the person who gave you the ZIP to remove unwanted files and their catalog references before you upload.

Save the file and refresh the local preview. Check that the profile, artwork, and music still load. If the page goes blank, compare the punctuation with the original ZIP. Changes made in the local browser editor won't write back to these files.

## 2. Create Your Account and Sign In

[Sign up for GitHub](https://github.com/signup), choose a username suitable for your public site address, and verify your email. Keep your recovery codes private. Skip signup if you already have an account.

**Windows shortcut** — After reviewing the files in step 1, double-click [start-setup.cmd](../scripts/setup/start-setup.cmd) in `scripts\setup`. It runs [setup.ps1](../scripts/setup/setup.ps1), offers to install missing tools through WinGet, asks for a public commit name and email for this project, and checks your GitHub sign-in. Check the account, repository name, and file list before confirming. The script creates a **public** repository, updates the README links, requests GitHub Pages publishing through GitHub Actions, and uploads both commits. At the token prompt, press Enter to open the prefilled GitHub form. Follow the instructions in the terminal and save your token in a password manager. At the website prompt, press Enter to wait up to two minutes for the portfolio to go live and open it in your browser, or type `n` and press Enter to skip. Press any key to close the setup window. Continue at [step 4](#4-turn-on-github-pages).

**macOS shortcut** — After reviewing the files in step 1, open Terminal in the extracted folder containing `README.md` and run [the setup script](../scripts/setup/setup.sh).

```sh
bash scripts/setup/setup.sh
```

If a tool is missing, follow the [macOS installation steps](#macos-terminal) and rerun the script. If Homebrew is available, the script can install GitHub CLI with your permission. Review the account, public author details, and files before confirming the upload. Follow the token and website prompts, then continue at [step 4](#4-turn-on-github-pages).

For manual setup on Windows or macOS, follow the instructions below.

Git saves versions of the project on your computer. GitHub CLI (`gh`) signs you in and uploads the project. Open **PowerShell** on Windows or **Terminal** on macOS. Run each command on its own line.

```text
git --version
gh --version
```

If both commands print version numbers, skip to [Sign In to GitHub](#sign-in-to-github). Otherwise, install only the missing tools for your system.

### Windows PowerShell

Use [WinGet](https://learn.microsoft.com/windows/package-manager/winget/) to install [Git for Windows](https://git-scm.com/install/windows) and [GitHub CLI](https://github.com/cli/cli#installation).

```powershell
winget install --id Git.Git --exact --source winget
winget install --id GitHub.cli --exact --source winget
```

If Windows can't find `winget`, install or update **App Installer** in the Microsoft Store. Close and reopen PowerShell after installation, then repeat the version checks.

### macOS Terminal

If Git is missing, install [Apple's Command Line Tools](https://git-scm.com/install/mac) and finish the installation dialog before continuing.

```sh
xcode-select --install
```

Run `brew --version` to check for Homebrew. If the command is missing, follow the [Homebrew installation instructions](https://brew.sh/), including the **Next steps** printed at the end so Terminal can find `brew`. Then install [GitHub CLI](https://formulae.brew.sh/formula/gh) and repeat the version checks.

```sh
brew install gh
```

### Sign In to GitHub

The remaining commands work in both PowerShell and Terminal unless labeled otherwise. Start [GitHub CLI's browser sign-in](https://cli.github.com/manual/gh_auth_login) with permission to upload the included Actions workflow.

```text
gh auth login --hostname github.com --git-protocol https --web --scopes workflow
```

Choose **Yes** if asked to authenticate Git. Copy the one-time code shown in your terminal, press Enter to open the browser, and enter the code on GitHub. Confirm your account and authorize GitHub CLI. Return to the terminal and run these commands to [connect Git to GitHub CLI](https://cli.github.com/manual/gh_auth_setup-git) and confirm the active account.

```text
gh auth setup-git --hostname github.com
gh auth status --hostname github.com
```

Check that your username is the active account. The one-time code is only for signing in. You'll create a separate token for the portfolio editor in step 5.

## 3. Upload the Project

Use a fresh copy of the extracted ZIP. The examples assume you named the extracted folder `portfolio` and put it in Downloads. Adjust the path to the folder that directly contains `site` and `README.md`.

**Windows PowerShell** — Open the folder and list hidden files.

```powershell
Set-Location "$HOME\Downloads\portfolio"
Get-ChildItem -Force
```

**macOS Terminal** — Open the folder and list hidden files.

```sh
cd "$HOME/Downloads/portfolio"
ls -a
```

Look for `.github`, `.gitignore`, `AGENTS.md`, `README.md`, `docs`, and `site` together. If you see a single enclosing folder, open it first. If you see a `.git` folder, use a clean copy of the project without the old repository history. Stop if a command reports an error.

### Save Your First Version

Replace both quoted examples below with your public author name and the exact no-reply address shown in [GitHub email settings](https://github.com/settings/emails) under **Keep my email addresses private**. These settings apply only to this project. Your public portfolio contact email is separate.

```text
git init -b main
git config --local user.name "Your Name"
git config --local user.email "12345678+USERNAME@users.noreply.github.com"
git add -- .github/workflows/pages.yml .gitignore AGENTS.md README.md docs site
git status --short
```

Review the list before continuing. Check for `site/index.html` and `.github/workflows/pages.yml` and make sure every listed file can be public. If you spot a private file, move it outside the project, run the same `git add` command again, and recheck the list. Once the list is correct, save your first local version.

```text
git commit -m "Add portfolio"
```

### Create the Public Repository

The next command [creates a public repository](https://cli.github.com/manual/gh_repo_create) under your signed-in account and uploads your commit. GitHub Free supports Pages for public repositories. Choose an unused name in place of `portfolio` if needed. You don't need to create a repository on the website first.

```text
gh repo create portfolio --public --source=. --remote=origin --push
gh repo view --web
```

Check that the browser shows your files on `main` at `https://github.com/USERNAME/portfolio`. Keep this tab open for the next step.

## 4. Turn On GitHub Pages

The included [Publish portfolio workflow](../.github/workflows/pages.yml) checks the project and deploys `site/` except for `site/tests/`. Your repository and your live website have different addresses.

1. On the repository website, open **Settings → Pages**. Under **Build and deployment → Source**, choose **GitHub Actions**. The project already includes the workflow. Skip the suggested templates. See [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
2. Open **Actions → Publish portfolio**. The first upload may have started a run before Pages was enabled. If it failed or no run started, select **Run workflow**, choose `main`, and click **Run workflow**. [GitHub's manual run guide](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) shows the branch selector.
3. Wait for a green check. Open **Settings → Pages → Visit site** and bookmark both addresses below. Substitute your username and the exact repository name you chose.

| Use | Example address |
| --- | --- |
| Share with visitors | `https://USERNAME.github.io/portfolio/` |
| Edit and publish | `https://USERNAME.github.io/portfolio/editor/` |

## 5. Give the Editor Access

If you already saved a token during Windows or macOS setup, continue to [step 6](#6-publish-your-first-edit). Otherwise, follow these steps to create one manually. The editor uses a fine-grained personal access token to save changes to your repository. Only the person publishing needs one. GitHub CLI uses the browser sign-in from step 2 for the initial upload.

1. In GitHub, click your profile picture → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**. You can also open [the token form](https://github.com/settings/personal-access-tokens/new).
2. Name it `portfolio-editor-token`, choose an expiration (both setup scripts prefill **No expiration**), and set **Resource owner** to your account.
3. Under **Repository access**, choose **Only select repositories** and select just your portfolio.
4. Under **Permissions**, add the repository permission **Contents** and set it to **Read and write**. Leave the automatic metadata permission and all other defaults alone.
5. Click **Generate token**. Copy it immediately into a password manager. Keep it out of project files, GitHub settings for Pages, screenshots, messages, and URLs. See [GitHub's token guide](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens).

**Only paste the token into your own trusted editor.** Check the full HTTPS address and repository name. Anyone can open the editor page. A valid token with write access lets someone change the repository.

## 6. Publish Your First Edit

Try a small change first so you can see the full process.

1. Open your bookmarked `/editor/` address. In **Profile**, check the public email and update **About Me**. Click **Preview**, check your change, then close the preview.
2. Click **Publish**. Check the displayed owner, repository, and any warning about unassigned media. Paste the token into **Fine-Grained GitHub Token** and click **Publish Changes**. The field clears after each attempt. Paste it again each time you publish.
3. Follow **Check deployment**. After the run succeeds, refresh the visitor address and confirm your change. Share that address.

For future updates, use [Edit Your Portfolio](PORTFOLIO.md). Before editing your local copy again, open the project folder in your terminal and run `git pull --ff-only origin main` to download changes published from the browser. The original ZIP stays unchanged.

## If Something Goes Wrong

Keep the editor tab open while troubleshooting. Copy any draft text you need before reloading.

| What you see | What to check |
| --- | --- |
| No workflow or a 404 | Check that Actions is enabled and the workflow and `site/index.html` are at the paths shown above on `main`. Confirm the Pages source and use the exact link under **Settings → Pages**. |
| A red check in Actions | Open the failed run and expand the failed step. For **Check catalog and media**, check the named file, spelling, capitalization, and catalog punctuation. Correct the files, commit, and push to `main`. |
| Publish opens help or has no token field | Use the standard `https://USERNAME.github.io/portfolio/editor/` address with the trailing slash. Local files and custom domains can't publish. Make a change before publishing. |
| GitHub rejects the token | Check expiration, selected repository, **Contents → Read and write**, and whether `main` allows direct updates. Generate a replacement if expired. |
| The catalog changed | Save your draft text elsewhere, wait for the latest Pages deployment, reload the editor, and reapply your edits. |
| A token was exposed | Immediately delete it under **Fine-grained tokens**, review repository activity, and create a replacement. |
