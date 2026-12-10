#!/usr/bin/env node
'use strict';

/*
 * aditus — a real terminal for your Muse's computer, in your browser.
 *
 * Zero-dependency Node.js server. Runs real bash per session:
 *  - commands queue serially per session (never collide)
 *  - working directory persists per session (cwd sentinel)
 *  - one submission = one bash process (a pasted block runs whole, in one shell)
 *  - stop kills the whole process group (SIGKILL)
 *  - exit codes are reported honestly (128+signum on signal, -1 on timeout)
 *  - stderr is merged into stdout in arrival order
 *  - limits: 4,000 chars per submission, 25 s per command, 64 KB of output
 */

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const PORT = parseInt(process.env.ADITUS_PORT || '8410', 10);
const HOST = process.env.ADITUS_HOST || '127.0.0.1';
const HOME_DIR = os.homedir() || '/';
const TIMEOUT_MS = 25_000;
const MAX_OUTPUT = 64 * 1024;
const MAX_COMMAND = 4_000;
const MAX_HISTORY = 500;
const MAX_LIST = 400;
const PUBLIC_DIR = path.join(__dirname, 'public');

/* ---------------- sessions ---------------- */

const sessions = new Map();
let sessionSeq = 0;

function createSession(name) {
  const id = crypto.randomUUID();
  const session = {
    id,
    name: name && String(name).trim() ? String(name).trim() : `session-${++sessionSeq}`,
    cwd: HOME_DIR,
    queue: Promise.resolve(),
    current: null, // child process of the running command, if any
    history: [],
  };
  sessions.set(id, session);
  return session;
}

// A default session so the terminal works the moment it is opened.
createSession('main');

function publicSession(s) {
  return { id: s.id, name: s.name, cwd: s.cwd, running: Boolean(s.current) };
}

/* ---------------- execution ---------------- */

function shellQuote(s) {
  return `'${String(s).replace(/'/g, `'\\''`)}'`;
}

function signalNumber(name) {
  const table = os.constants && os.constants.signals;
  return table && typeof table[name] === 'number' ? table[name] : 0;
}

function killGroup(child) {
  if (!child || child.pid == null) return;
  try {
    process.kill(-child.pid, 'SIGKILL'); // negative pid = whole process group
  } catch {
    try { child.kill('SIGKILL'); } catch { /* already gone */ }
  }
}

function execOne(session, command) {
  return new Promise((resolve) => {
    const started = Date.now();
    const cwdBefore = session.cwd;
    // Run the submission as one bash process in the session's cwd, then report
    // the new cwd through a sentinel line so `cd` persists across commands.
    const script = [
      `cd -- ${shellQuote(session.cwd)} || exit 99`,
      command,
      '__aditus_ec=$?',
      `printf '\\n__ADITUS_CWD__%s' "$PWD"`,
      'exit $__aditus_ec',
    ].join('\n');

    let child;
    try {
      child = spawn('bash', ['-c', script], {
        cwd: session.cwd,
        env: { ...process.env, TERM: 'xterm-256color' },
        detached: true, // own process group, so stop can kill the whole tree
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      resolve({
        command, output: `aditus: failed to start bash: ${err.message}`,
        exitCode: 1, cwdBefore, durationMs: Date.now() - started,
        at: new Date().toISOString(),
      });
      return;
    }

    session.current = child;
    let out = '';
    let truncated = false;
    let timedOut = false;
    const onData = (buf) => {
      if (out.length < MAX_OUTPUT) {
        out += buf.toString('utf8');
        if (out.length > MAX_OUTPUT) truncated = true;
      } else {
        truncated = true;
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData); // merged, in arrival order

    const timer = setTimeout(() => {
      timedOut = true;
      killGroup(child);
    }, TIMEOUT_MS);

    child.on('error', (err) => {
      clearTimeout(timer);
      if (session.current === child) session.current = null;
      resolve({
        command, output: `aditus: ${err.message}`, exitCode: 1,
        cwdBefore, durationMs: Date.now() - started,
        at: new Date().toISOString(),
      });
    });

    child.on('close', (code, signal) => {
      clearTimeout(timer);
      if (session.current === child) session.current = null;

      let exitCode = typeof code === 'number' ? code : 1;
      let note = '';
      if (timedOut) {
        exitCode = -1;
        note = `[process stopped: exceeded the ${TIMEOUT_MS / 1000} second limit]`;
      } else if (signal) {
        exitCode = 128 + signalNumber(signal);
        note = `[process stopped: signal ${signal}]`;
      }

      // Strip the cwd sentinel (and adopt the new cwd).
      const m = out.match(/\n__ADITUS_CWD__(.*)$/);
      if (m) {
        const newCwd = m[1].trim();
        if (newCwd) session.cwd = newCwd;
        out = out.slice(0, m.index);
      }
      if (truncated) out += `${out && !out.endsWith('\n') ? '\n' : ''}[output truncated at 64 KB]`;
      if (note) out += `${out && !out.endsWith('\n') ? '\n' : ''}${note}`;

      const entry = {
        command,
        output: out,
        exitCode,
        cwdBefore,
        durationMs: Date.now() - started,
        at: new Date().toISOString(),
      };
      session.history.push(entry);
      if (session.history.length > MAX_HISTORY) {
        session.history.splice(0, session.history.length - MAX_HISTORY);
      }
      resolve(entry);
    });
  });
}

function runCommand(session, command) {
  // Serial queue per session: the next command waits for the current one.
  const run = session.queue.then(() => execOne(session, command));
  session.queue = run.then(() => undefined, () => undefined);
  return run;
}

function stopSession(session) {
  if (session.current) {
    killGroup(session.current);
    return true;
  }
  return false;
}

/* ---------------- file listing ---------------- */

function listDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const items = entries.slice(0, MAX_LIST).map((e) => {
    const item = { name: e.name, dir: e.isDirectory() };
    if (!e.isDirectory()) {
      try { item.size = fs.statSync(path.join(dir, e.name)).size; } catch { item.size = null; }
    }
    return item;
  });
  items.sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name) : a.dir ? -1 : 1));
  return { path: dir, items, truncated: entries.length > MAX_LIST };
}

/* ---------------- http ---------------- */

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 128 * 1024) reject(new Error('body too large'));
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch { reject(new Error('invalid json')); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const parts = url.pathname.split('/').filter(Boolean);

  try {
    if (req.method === 'GET' && url.pathname === '/') {
      const html = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'));
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(html);
    }

    if (req.method === 'GET' && url.pathname === '/api/info') {
      let user = '';
      try { user = os.userInfo().username; } catch { user = ''; }
      return sendJson(res, 200, { user, host: os.hostname(), home: HOME_DIR });
    }

    if (parts[0] === 'api' && parts[1] === 'sessions') {
      if (req.method === 'GET' && parts.length === 2) {
        return sendJson(res, 200, [...sessions.values()].map(publicSession));
      }
      if (req.method === 'POST' && parts.length === 2) {
        const body = await readBody(req);
        const s = createSession(body.name);
        return sendJson(res, 201, publicSession(s));
      }
      const session = sessions.get(parts[2]);
      if (!session) return sendJson(res, 404, { error: 'session not found' });

      if (req.method === 'DELETE' && parts.length === 3) {
        stopSession(session);
        sessions.delete(session.id);
        return sendJson(res, 200, { ok: true });
      }
      if (req.method === 'GET' && parts[3] === 'history') {
        return sendJson(res, 200, session.history);
      }
      if (req.method === 'GET' && parts[3] === 'ls') {
        try {
          return sendJson(res, 200, listDir(session.cwd));
        } catch (err) {
          return sendJson(res, 200, { path: session.cwd, items: [], error: `ls: ${err.message}` });
        }
      }
      if (req.method === 'POST' && parts[3] === 'run') {
        const body = await readBody(req);
        const command = typeof body.command === 'string' ? body.command : '';
        if (!command.trim()) return sendJson(res, 400, { error: 'empty command' });
        if (command.length > MAX_COMMAND) {
          return sendJson(res, 400, { error: `command too long (max ${MAX_COMMAND} characters)` });
        }
        const entry = await runCommand(session, command);
        return sendJson(res, 200, entry);
      }
      if (req.method === 'POST' && parts[3] === 'stop') {
        return sendJson(res, 200, { stopped: stopSession(session) });
      }
    }

    return sendJson(res, 404, { error: 'not found' });
  } catch (err) {
    return sendJson(res, 500, { error: String(err && err.message || err) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`aditus listening on http://${HOST}:${PORT}`);
});
