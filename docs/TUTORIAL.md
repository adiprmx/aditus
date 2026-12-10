# aditus — step-by-step tutorial

This tutorial takes you from zero to a working terminal inside your Muse's
computer, one small step at a time. Every step says what to do, what you
should see, and why it works that way.

> [!NOTE]
> aditus runs inside **your own** Muse virtual machine (VM). Nobody else's
> machine is involved, and nothing in this tutorial touches anyone else's
> computer.

> [!TIP]
> **There are two ways to use aditus.** This tutorial is the *manual* one:
> the local server form, installed and run by hand. The easier way for most
> people is the *Space* form — ask your Muse to build aditus as a Space
> in your Muse app, following [SPACE.md](../SPACE.md), and skip this
> tutorial entirely. Come back here if you want the server form, or if you
> want to understand exactly what the installer does.

---

## Step 0 — Before you start

You need three things:

| You need | How to check |
| --- | --- |
| A Muse account (your Muse works in its own Linux VM) | You already have this if you use Muse |
| Node.js 18 or newer inside that VM | Run `node --version` in any shell in the VM — or just ask your Muse: *"What Node version is in your VM?"* |
| `bash` | Present on every Linux VM by default |

> [!TIP]
> Don't want to type anything at all? Skip to
> [the shortcut](#the-shortcut--let-your-claude-do-it) at the end of Step 2.
> Your Muse can install aditus for you.

---

## Step 1 — Get the code

Clone the repository into your Muse's VM:

```bash
git clone https://github.com/adiprmx/aditus
cd aditus
```

No `git`? Download the repository as a ZIP from its GitHub page instead and
unpack it, then `cd` into the folder. Either way, you should now be inside a
folder containing `install.sh`, `server.js`, and `public/`.

---

## Step 2 — Install

Run the installer:

```bash
bash install.sh
```

Here is what it does, in order — nothing happens silently:

1. **Checks your tools.** It verifies Node.js 18+ and `bash` exist. If
   something is missing it stops and tells you plainly; nothing is
   half-installed.
2. **Copies aditus into place.** The app lands in `~/.local/share/aditus` —
   your own home directory, no system folders, no admin rights.
3. **Adds a launcher.** A small `aditus` command is created in
   `~/.local/bin`, so you can start the terminal from anywhere.
4. **Registers a service, if it can.** If your VM supports systemd *user*
   services, aditus is registered and started as one, so it stays up on its
   own. If not, the installer says so and tells you the exact command to
   start it by hand.
5. **Prints the address.** By default: `http://127.0.0.1:8410`
   (set the `ADITUS_PORT` environment variable before installing to use a
   different port).

The installer is **idempotent**: running it again later simply refreshes
everything in place. That is also how you update (Step 10).

### The shortcut — let your Muse do it

Open your Muse chat and say:

> "Install aditus from this repo for me: https://github.com/adiprmx/aditus"

Your Muse can clone the repo, run the installer inside its own VM, and hand
you the address. Then continue at Step 3. Or ask for the Space form instead —
"build it as a Space, following SPACE.md in the repo" — and your Muse will
stand the terminal up inside your Muse app, where your phone can actually
open it.

---

## Step 3 — Open the terminal

Open the address the installer printed (`http://127.0.0.1:8410` unless you
changed the port) in your browser — through whatever private access your
Muse environment already gives you to its VM.

> [!WARNING]
> aditus is a door into a shell: anyone who can open its page can run
> commands as you, in your VM. It binds to `127.0.0.1` (the VM itself) by
> default for exactly this reason. Reach it through your environment's
> private access — **do not** expose it to the public internet without
> authentication in front of it.

What you see:

- A header with the **aditus** name, a session selector, a **+ session**
  button, a **files** button, and the current working directory.
- A scrollback area (empty at first).
- A prompt at the bottom with a `$` — this is where you type.

That's the whole interface. It is deliberately plain: prompt, type, output.

---

## Step 4 — Your first commands

Type a command and press <kbd>Enter</kbd>:

```bash
echo hello-aditus
```

You should see the command echoed after the prompt, then its output:

```text
hello-aditus
```

Success shows **nothing extra** — no badge, no fanfare. Now try:

```bash
pwd
ls -a
```

- `pwd` prints your current directory (your home directory at first).
- `ls -a` lists everything in it — **including dotfiles** (names starting
  with `.`). aditus never hides them from you.

Reading a file is an ordinary command too:

```bash
cat README.md
```

### When a command fails

Failures are shown honestly, with the real exit code and how long the
command ran:

```bash
ls /nonexistent-xyz-abc
```

```text
ls: cannot access '/nonexistent-xyz-abc': No such file or directory
[exit 2 · 0.0s]
```

The `[exit N · time]` line appears **only** when the exit code is not zero.
The code is the process's real code — never rounded, never hidden. The codes
you will meet most often:

| Code | Meaning |
| --- | --- |
| *(no line)* | Exit 0 — success |
| `2` | The command itself reported a usage/not-found error (like the `ls` above) |
| `137` | The process was killed — usually because you pressed **stop** |
| `-1` | The command hit aditus's 25-second time limit and was stopped |

---

## Step 5 — Sessions and the working directory

**The working directory sticks.** This behaves like a real terminal:

```bash
cd /tmp
pwd
```

`pwd` prints `/tmp` — the `cd` from the previous command is still in effect.
Every session remembers its own working directory between commands.

**Sessions** are independent terminals, each with its own working directory
and history:

- Press **+ session** to open another one.
- Switch with the session selector in the header.
- Commands in one session never collide with another: within a session,
  commands run **one at a time, in the order you sent them** — press
  <kbd>Enter</kbd> twice and the second command politely waits for the
  first to finish.

---

## Step 6 — Pasting a block of commands

You can paste several lines at once — a whole little script. aditus runs the
pasted block as **one shell process**, exactly like a real terminal, so
variables and `cd`s inside the block behave the way you expect:

```bash
cd /tmp
mkdir -p demo
echo "it works" > demo/note.txt
cat demo/note.txt
```

Two things worth knowing:

- **Pasting never runs anything by itself.** The text lands in the prompt;
  you press <kbd>Enter</kbd> when you're ready.
- The block's reported exit code is the code of the whole shell process
  (per-line exit codes for pasted blocks are on the roadmap — see the
  README's status section).

---

## Step 7 — Stopping things

Start something slow:

```bash
sleep 30
```

While a command runs, a **stop** button appears. Press it: aditus kills the
**whole process group**, not just the shell — runaway child processes die
too. The entry in your scrollback tells the truth about what happened:

```text
[process stopped: signal SIGKILL]
[exit 137 · 1.0s]
```

Long-running commands also stop themselves: one command may run at most
**25 seconds**, and produce at most **64 KB** of output (you'll see a note
when output is cut). A single submission can be up to **4,000 characters**.
These limits exist so a runaway command can't flood your phone or bury the
prompt.

---

## Step 8 — The files panel

Press **files** in the header to list the current directory — everything,
dotfiles included:

- **Tap a folder** → aditus runs the `cd` into it for you.
- **Tap a file** → a `cat` command for it is typed into the prompt — but
  **not run**. You look at it, and you press <kbd>Enter</kbd> yourself if
  you want it. Nothing ever opens by itself.

This is deliberate: looking around should never execute anything you didn't
approve.

---

## Step 9 — Stopping the server

- **If aditus runs as a service:**

  ```bash
  systemctl --user stop aditus
  ```

  (Start it again with `systemctl --user start aditus`.)

- **If you started it by hand:** press <kbd>Ctrl</kbd>+<kbd>C</kbd> in the
  terminal where it's running.

---

## Step 10 — Updating

Go back to your clone of the repo, pull the newest version, and run the
installer again:

```bash
git pull
bash install.sh
```

Same command as installing — the installer refreshes everything in place.

---

## Step 11 — Uninstalling

```bash
systemctl --user disable --now aditus   # only if it runs as a service
rm -f ~/.config/systemd/user/aditus.service
rm -f ~/.local/bin/aditus
rm -rf ~/.local/share/aditus
```

That is everything aditus ever wrote. There are no other files, no hidden
state, no leftovers elsewhere.

---

## Troubleshooting

| Problem | What's going on | Fix |
| --- | --- | --- |
| `aditus: command not found` | `~/.local/bin` isn't on your `PATH` yet | Run `~/.local/bin/aditus` — new terminals usually pick the folder up on their own |
| The page doesn't load | The server isn't running, or you're using the wrong port | Start it (`aditus`, or `systemctl --user start aditus`); check the port (default `8410`) |
| "Node.js 18+ is required" during install | The VM's Node is older, or Node isn't installed | Ask your Muse to install a current Node.js in the VM, then re-run `bash install.sh` |
| A command ends with `[exit -1 …]` | It ran longer than 25 seconds | Break the work into smaller commands — full-screen/long-running programs (`top`, `nano`) are not supported yet |
| Output ends with a truncation note | The command printed more than 64 KB | Pipe through `head`, `tail`, or `grep` to see just the part you need |
| Two commands seem to run "one after another" slowly | That's the per-session queue working as designed | Open a second session for parallel work |

---

## Safety recap

- aditus binds to `127.0.0.1` by default — reachable only from inside your
  own VM's environment.
- It needs no secrets and stores none.
- It runs commands with **your** permissions, in **your** VM. Treat access
  to its page like access to your shell — because that is exactly what it
  is.

Next: the full behavioural specification lives in [SPEC.md](SPEC.md), and
the project overview in the [README](../README.md).
