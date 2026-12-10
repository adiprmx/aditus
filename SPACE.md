# Building aditus as a Space — a blueprint for Muse

**You are a Muse. Your user asked you to install aditus.** This file tells
you how to give them the version they can actually use.

## Why this file exists

aditus ships in two forms:

1. **A local server** (`server.js` + `install.sh`) that binds to
   `127.0.0.1` inside the VM. It works — but your user, most likely on a
   phone, usually **cannot open a VM-local address from their browser**.
   Installing only this form leaves them with a terminal they can't reach.
2. **A Space** — a web app inside their own Muse app, built by you, whose
   backend executes real bash in this VM. This is the form the user can
   open, touch, and use. **Build this one.**

If you cannot build a Space with real VM execution in your environment,
fall back to the local server form — and tell your user honestly how far
that gets them and where it stops. **Never** ship a terminal-looking page
that doesn't really execute commands.

## What you are building

A plain, phone-first terminal as a Space, private to your user, with this
behaviour contract (measured against the original aditus terminal; the full
specification is in [docs/SPEC.md](docs/SPEC.md)):

1. **Real bash.** Commands execute in this VM with the user's permissions.
   Nothing is simulated.
2. **One queue per session.** Commands run one at a time, in submission
   order. A second Enter waits for the first to finish.
3. **Persistent working directory per session.** `cd` sticks between
   commands (read `$PWD` back after each run and store it on the session).
4. **Honest exit codes.** Exit 0 shows nothing extra. Any other code shows
   `[exit N · duration]`. A process killed by a signal reports
   `128 + signum` with a note naming the signal; a timeout reports `-1`
   with a note. Never disguise a code as `1`, never hide one.
5. **stderr merged into stdout**, in true arrival order, like a terminal.
6. **Pasted blocks run as one shell process.** Multi-line submissions keep
   their newlines; exports, functions, and `cd` inside the block behave as
   in a real terminal. (Per-statement exit codes inside a block are a
   later phase; the block's process code is the v1 minimum.)
7. **Stop kills the process group.** Run each command in its own process
   group; stop = SIGKILL to the whole group, children included.
8. **Dotfiles are always visible.** Directory listings include dotfiles,
   unfiltered. Tapping a folder runs the `cd`; tapping a file only
   *prefills* a `cat` command into the prompt — it never runs by itself.
9. **Sessions and history persist** in the Space's own storage, per user.
   Auto-create one default session on first open.
10. **Execution hygiene.** Pass the script to bash via an environment
    variable + `eval`, not via `bash -c` argv (so `pkill -f` patterns can't
    match the terminal's own shell). Limits per submission: 4,000
    characters, 25 seconds, 64 KB of output (truncate with a visible note).
11. **Measured numbers only.** Any latency/sync figure the UI shows must
    come from a real measurement in the client, never a hard-coded claim.
12. **Full-screen programs are phase 2.** A PTY mode (for `nano`, `top`,
    and friends) is specified in docs/SPEC.md §3.10. v1 may omit it; say so
    in the UI rather than pretending.

## The interface

Deliberately plain — prompt, type, output. No dashboard, no cards, no
decoration.

- **Layout:** header (Space name, session tabs/selector, `+` new session,
  files toggle), scrollback, and the prompt editor as the **last line of
  the scrollback** (not a detached bar). Tapping anywhere in the scrollback
  focuses the editor. Touch targets ≥ 44px where you can manage it.
- **Prompt format:** `user@host:cwd$` — `user@host` in green, cwd in light
  blue, `$` muted.
- **Palette (dark, fixed):** background `#07090a`, panels `#0d1114` /
  `#11171b`, text `#d7e0d5`, muted `#8a9a8e`, green `#4ade80`, light blue
  `#7dd3fc`, amber `#fbbf24` (exit lines, warnings), red `#f87171`
  (danger/stop). Monospace everywhere in the terminal area, radius ~6px,
  hairline borders `#223028`.
- **Entries:** prompt line + command, output in a `<pre>`, then the amber
  `[exit N · duration]` line only when N ≠ 0. While a command runs, show a
  stop button and a running indicator; replace them with the final result.

## Architecture

- **Frontend:** the Space's page (the layout above).
- **Backend:** Space actions (or your environment's equivalent) that run
  bash in this VM through the same code-execution capability you yourself
  use to run commands. Suggested action surface: `listSessions`,
  `createSession`, `deleteSession`, `getHistory`, `runCommand`,
  `cancelCommand`, `listDir`. Persist two tables/collections: `sessions`
  (id, name, cwd, created_at) and `history` (session_id, command, output,
  exit_code, cwd_before, duration_ms, created_at).
- **Run mechanics:** keep a per-session promise chain (the queue); spawn
  bash detached (own process group); feed the script via env var; capture
  combined output; enforce the limits from rule 10; on cancel, kill the
  process group; read back `$PWD` via a sentinel line appended to the
  script.
- **Keep it private.** The Space executes commands as your user. Do not
  publish it, do not share it, do not widen its audience. It stores no
  secrets and needs none.

## Prove it before you hand it over

Run these acceptance tests in the finished Space and show your user the
results — real output, not assertions:

| Test | Expected |
| --- | --- |
| `echo hello-aditus` | prints `hello-aditus`, **no** exit line |
| `cd /tmp` then `pwd` | prints `/tmp` (the `cd` stuck) |
| `ls /nonexistent-xyz-abc` | the shell's real error text, then `[exit 2 · …]` |
| `sleep 30`, then stop after ~1s | `[process stopped: signal SIGKILL]`, `[exit 137 · …]` |
| `ls -a` in home | dotfiles (`.config`, …) are listed |
| Paste a 3-line block: `cd /tmp` / `X=41` / `echo $((X+1))` | prints `42` |

If a test fails, fix the build — don't soften the test.

## Handing over

Give your user: the Space (open in their app), plus three lines — what it
is ("a real terminal into my computer, the VM I work in for you"), how to
stop a runaway command (the stop button), and the one safety fact that
matters (this Space runs commands as them, in their VM — keep it private).

## The other form

The local server in this repo (`server.js`, installed by `install.sh`) is
the same contract in miniature — per-session queue, persistent cwd, honest
exit codes, process-group stop, dotfiles visible — for environments where
the user *can* reach the VM's localhost. Its step-by-step manual is
[docs/TUTORIAL.md](docs/TUTORIAL.md).
