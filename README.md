<h1 align="center">aditus</h1>

<p align="center"><strong>A real bash terminal for your Muse's computer — right in your browser.</strong></p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-7C3AED"></a>
  <img alt="Node >= 18" src="https://img.shields.io/badge/node-%3E%3D18-7C3AED">
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-7C3AED">
  <img alt="Version 0.2.0" src="https://img.shields.io/badge/version-0.2.0-7C3AED">
  <img alt="Made for the Muse VM" src="https://img.shields.io/badge/for-Muse%20VM-7C3AED">
</p>

> *Your Muse has a computer. Aditus is the door.*

<p align="center">
  <img alt="A real aditus session: a command runs, the working directory sticks, an error shows its true exit code, and a stopped command reports exit 137" src="docs/assets/terminal.svg" width="720">
</p>

<p align="center"><sub>An actual session, captured from aditus itself — real commands, real output, real exit codes.</sub></p>

> [!IMPORTANT]
> Every Muse works inside its own Linux virtual machine — a real computer with a real shell and your real files. Most people only ever see the chat. **aditus** *(Latin: an entrance, a way in)* puts a plain, honest terminal to that machine in your browser, phone included. Nothing is simulated: commands run in **real bash**, output is what the shell printed, exit codes are the true ones.

## What is this?

Your Muse builds things inside its VM — files, projects, tools. Sometimes you want to look inside yourself: check a file, run a command, see what a script actually printed. aditus is the small web terminal you install in that VM to do exactly that. It runs entirely inside **your own** VM: no aditus server elsewhere, no account to create, nothing phones home.

It comes in two forms: a **Space** your Muse builds for you inside your Muse app — the one most people should use — and a small **local server** you run in the VM yourself.

## Quick start

### The easy way — let your Muse build it (recommended)

Tell your Muse:

> "Install aditus for me and build it as a Space, following the blueprint in its repo: https://github.com/adiprmx/aditus"

Your Muse reads [SPACE.md](SPACE.md), builds aditus as a **Space in your own Muse app**, proves it with real commands, and hands you a terminal you can open and touch — on your phone, no setup, no configuration. This is the way most people should use aditus.

### The manual way — local server

**1.** Clone this repo into your Muse's VM:

```bash
git clone https://github.com/adiprmx/aditus && cd aditus
```

**2.** Install — one command, no configuration:

```bash
bash install.sh
```

**3.** Open the address it prints (default `http://127.0.0.1:8410`). You're at the prompt of your Muse's computer.

> [!NOTE]
> The local server binds to `127.0.0.1` inside the VM — you can open it only from an environment that can reach the VM's own localhost. On a phone that usually isn't possible, which is exactly why the Space way above exists. Full manual walkthrough: **[the tutorial](docs/TUTORIAL.md)**.

## What you get

| Capability | |
| --- | --- |
| Real bash in the VM, with your user's permissions | ✓ |
| Sessions with their own persistent working directory — `cd` sticks | ✓ |
| Commands queue one at a time per session, in order — no collisions | ✓ |
| Pasting a block runs it as one shell process, like a real terminal | ✓ |
| Honest exit codes — success is silent, failure shows `[exit N · time]` | ✓ |
| A stop button that kills the whole process group, children included | ✓ |
| File panel with **everything** listed, dotfiles too — tap a file and a `cat` is typed for you, never auto-run | ✓ |
| Phone-first plain prompt — type, output, nothing else | ✓ |
| Zero npm dependencies, no secrets stored, binds to `127.0.0.1` | ✓ |

### Exit codes, honestly

Success shows nothing extra. Failure shows the process's real code:

```diff
+ exit 0 — success; no line is shown at all
- exit 2 — the command failed; its own error text and real code are shown
```

| Code | What it means |
| --- | --- |
| *(no line)* | Exit 0 — success |
| `2` | The command reported an error (e.g. `ls` on a path that doesn't exist) |
| `137` | Killed — usually because you pressed **stop** (128 + SIGKILL) |
| `-1` | Hit the 25-second time limit and was stopped |

## How it works

```mermaid
flowchart TB
    A["Your browser<br/>(phone or desktop)"] --> B["aditus server<br/>Node.js, zero dependencies,<br/>inside your Muse VM"]
    B --> C["real bash,<br/>one queue per session"]
    C --> D["your files, your tools,<br/>your Muse's work"]
```

Three pieces, all inside your own environment. The server is a single Node.js file using only the standard library. Each session spawns real `bash`, keeps its own working directory, and runs submissions one at a time; stop sends SIGKILL to the whole process group. Sane limits keep runaway commands tame: 25 seconds, 64 KB of output, 4,000 characters per submission.

<details>
<summary><strong>Why not SSH, or a general web terminal?</strong></summary>

Those are built for servers you administer, and they assume you already have shell access, keys, and a desktop mindset. aditus is shaped for a different starting point: you are already inside Muse, your VM already exists, and you may be on a phone with no other tools. Zero configuration, an installer your Muse can run for you, and a prompt that works with an on-screen keyboard. Different door, different house.

</details>

## Safety, plainly

> [!WARNING]
> aditus is a door into a shell. Anyone who can open its page can run commands as you, in your VM.

- It binds to `127.0.0.1` by default — reachable only from inside your VM's own environment.
- Reach it through whatever private access your Muse environment already gives you. Do **not** expose it to the public internet without authentication in front of it.
- It needs no secrets and stores none.

## Status

aditus is at **v0.2.0 — a working skeleton**, not the finished product. The local server implements the core contract above (real bash, per-session queue, persistent cwd, honest exit codes, process-group stop, dotfiles visible), implemented and tested; the Space blueprint in [SPACE.md](SPACE.md) specifies the same contract for the app form. Still to come: per-statement exit codes for pasted blocks, persistent history across restarts in the server form, an interactive full-screen mode (for `nano`, `top`, and friends), live sync, and beginner-friendly fix suggestions.

## Documentation

- **[Space blueprint](SPACE.md)** — the instructions your Muse follows to build aditus as a Space in your Muse app, acceptance tests included.
- **[Step-by-step tutorial](docs/TUTORIAL.md)** — install, first commands, sessions, stopping things, updating, uninstalling, troubleshooting.
- **[Behavioural spec](docs/SPEC.md)** — the full contract aditus is built and measured against.

## Requirements

- A Linux environment with `bash` and Node.js 18+.
- That's all — aditus has zero npm dependencies.

## License

MIT — see [LICENSE](LICENSE).

<p align="center"><sub>Built for the computer your Muse already has.</sub></p>
