# Project Portfolio

This student portfolio includes a public gallery, a music player, and a browser editor.

## GitHub Pages Links

These example links show the address of each page after deployment.

| Destination | GitHub Pages URL |
| --- | --- |
| **Main Portfolio** — Share this with visitors | [lindimismaili.github.io/jerry-student-project-portfolio/](https://lindimismaili.github.io/jerry-student-project-portfolio/) |
| **Portfolio Editor** — Update and publish your work | [lindimismaili.github.io/jerry-student-project-portfolio/editor/](https://lindimismaili.github.io/jerry-student-project-portfolio/editor/) |

[![Portfolio homepage with a profile and music player on the left and illustrated Artwork and Music cards on the right](docs/home-1920x1080.png)](docs/home-1920x1080.png)

## Getting Started

For a quick local preview, extract the ZIP and open `site/index.html` in a browser.

1. **[Set Up Your Portfolio](docs/SETUP.md)** — Start here if you received a ZIP. Create your GitHub account, publish the site, and connect the editor.
2. **[Edit Your Portfolio](docs/PORTFOLIO.md)** — Update your profile, upload work, organize pages, and check what visitors see.

## Quick Start

Extract the ZIP and [review what will be public](docs/SETUP.md#1-check-what-will-be-public). The setup script creates a **public GitHub repository** and uploads your files after you confirm.

The examples assume you extracted the project to a folder named `portfolio` in Downloads. Replace the example path with the folder on your computer that contains `README.md` and `scripts`.

**macOS (Terminal)**

Open **Terminal** directly in the project folder, or use `cd` to navigate there.

```bash
cd "$HOME/Downloads/portfolio"
```

Run the setup script and follow the prompts.

```bash
bash scripts/setup/setup.sh
```

**Windows (PowerShell)**

Open **PowerShell** directly in the project folder, or use `cd` to navigate there.

```powershell
cd "$HOME\Downloads\portfolio"
```

Run the setup script and follow the prompts.

```powershell
.\scripts\setup\start-setup.cmd
```

If the script fails, you may need to follow the [manual setup instructions](docs/SETUP.md#2-create-your-account-and-sign-in). Resume at the first step the script didn't finish.

## GitHub Access Token

You need a **fine-grained GitHub personal access token** each time you publish changes from the Portfolio Editor. [Create your token](docs/SETUP.md#5-give-the-editor-access) during setup and save it immediately in a password manager. The editor clears the token after each publishing attempt.

Only paste the token into your own portfolio editor. Keep it out of project files, messages, and screenshots. If you lose it or it expires, you can create a new one and delete old tokens. **Delete an exposed token immediately.** See [GitHub’s guide to managing personal access tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens).
