# aditus

A real terminal for your Muse's computer — in your browser.

## Your Muse has a computer

Every Muse works inside its own Linux virtual machine. It has a real home
directory, a real shell, real files — including everything your Muse has built
for you. Most people never see it. They only see the chat.

That's a shame, because sometimes you want to look inside yourself: check a
file, run a command, see what a script actually printed, fix something by hand.

## This is the door

*aditus* (Latin: an entrance, a way in) is a small web terminal you install
inside that VM. Open it in your phone or desktop browser and you get a plain,
honest prompt connected to **real bash** in that machine — your machine, in
your Muse account. Nothing is simulated. The commands run, the output is what
the shell printed, and the exit codes are the real ones.

aditus runs entirely inside your own VM. There is no aditus server elsewhere,
no account to create, and nothing phones home.

## Install

One command, from the directory you cloned this repo into:

```bash
bash install.sh
```

No configuration is needed before it runs. The installer puts aditus in
`~/.local/share/aditus`, adds an `aditus` command to `~/.local/bin`, and — if
your VM supports user services — registers a service so it stays up. It prints
the local address when it's done (default `http://127.0.0.1:8410`). All you
need beforehand is Node.js 18+ and bash — the installer checks and tells you
plainly if either is missing.

If no service was registered, start it with the `aditus` command. If your
shell says `aditus: command not found`, your `~/.local/bin` isn't on your
PATH yet — run `~/.local/bin/aditus` instead (new terminals usually pick it
up on their own). To stop it: `systemctl --user stop aditus` for the service,
or Ctrl+C where you started it manually. To update later, just run
`bash install.sh` again — it refreshes everything in place.

Don't want to type anything? Just tell your Muse:

> "Install aditus from this repo for me."

It can run the installer itself and hand you the address.

Then open the address in your browser. That's it — you're at the prompt of
your Muse's computer.

## What you get

- **Real bash, not a toy.** Commands execute in the VM with your user's
  permissions, in a persistent working directory per session.
- **Sessions that behave.** Each session keeps its own working directory
  (`cd` sticks between commands), and commands run one at a time, in order —
  pasting a whole block runs it as one shell process, like a real terminal.
- **Honest exit codes.** Success shows nothing extra. Failure shows
  `[exit N · 0.4s]` with the real code — including `137` when a process was
  killed and `-1` when it hit the time limit. Nothing is dressed up.
- **A stop button that stops.** Stop kills the whole process group, not just
  the shell — runaway children die too.
- **Files, including the hidden ones.** The file panel lists everything in
  the current directory, dotfiles too. Tap a folder to go there; tap a file
  to load a `cat` command into the prompt (it never opens anything by
  itself — you press Enter).
- **Phone-first.** A plain prompt-type-output page that works with an
  on-screen keyboard. No dashboards, no decoration.
- **Sane limits.** 25 seconds per command, 64 KB of output per command,
  4,000 characters per submission — so a runaway command can't flood you.

## Safety, plainly

aditus is a door into a shell. Anyone who can open its page can run commands
as you, in your VM. So:

- It binds to `127.0.0.1` by default — only reachable from inside the VM's
  own environment.
- Reach it through whatever private access your Muse environment already
  gives you. Do **not** expose it to the public internet without
  authentication in front of it.
- It needs no secrets and stores none.

## Status

aditus is at **v0.1 — a working skeleton**, not the finished product. The
core contract above (real bash, per-session queue, persistent cwd, honest
exit codes, process-group stop) is implemented and tested. Still to come:
per-statement exit codes for pasted blocks, persistent history across
restarts, an interactive full-screen mode (for `nano`, `top`, and friends),
live sync, and beginner-friendly fix suggestions. The full behavioural spec
lives in [SPEC.md](SPEC.md).

## Requirements

- A Linux environment with `bash` and Node.js 18+.
- That's all — aditus has zero npm dependencies.

## License

MIT — see [LICENSE](LICENSE).
