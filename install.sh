#!/usr/bin/env bash
# aditus installer — idempotent: safe to run again (updates in place).
#
# Installs aditus into ~/.local/share/aditus, adds an `aditus` launcher to
# ~/.local/bin, and registers a systemd user service when available.
# No configuration needed. Set ADITUS_PORT to change the port (default 8410).

set -euo pipefail

APP="aditus"
PORT="${ADITUS_PORT:-8410}"
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INSTALL_DIR="${ADITUS_HOME:-$HOME/.local/share/aditus}"
BIN_DIR="$HOME/.local/bin"
UNIT_DIR="$HOME/.config/systemd/user"
UNIT_FILE="$UNIT_DIR/aditus.service"

echo "aditus installer"
echo "  source : $SRC_DIR"
echo "  install: $INSTALL_DIR"
echo "  port   : $PORT"

# --- prerequisites -----------------------------------------------------------
if ! command -v node >/dev/null 2>&1; then
  echo "error: Node.js 18+ is required but was not found in PATH." >&2
  exit 1
fi
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "error: Node.js 18+ is required (found $(node --version))." >&2
  exit 1
fi
command -v bash >/dev/null 2>&1 || { echo "error: bash is required." >&2; exit 1; }

# --- copy the app ------------------------------------------------------------
mkdir -p "$INSTALL_DIR" "$BIN_DIR"
if [ "$SRC_DIR" != "$INSTALL_DIR" ]; then
  cp -f "$SRC_DIR/server.js" "$SRC_DIR/package.json" "$INSTALL_DIR/"
  cp -f "$SRC_DIR/README.md" "$SRC_DIR/LICENSE" "$INSTALL_DIR/" 2>/dev/null || true
  cp -f "$SRC_DIR/docs/SPEC.md" "$INSTALL_DIR/SPEC.md" 2>/dev/null || true
  rm -rf "$INSTALL_DIR/public"
  cp -rf "$SRC_DIR/public" "$INSTALL_DIR/public"
fi

# --- launcher ----------------------------------------------------------------
cat > "$BIN_DIR/aditus" <<EOF
#!/bin/sh
exec node "$INSTALL_DIR/server.js"
EOF
chmod +x "$BIN_DIR/aditus"

# --- service (systemd user, when available) -----------------------------------
SERVICE_OK=0
if command -v systemctl >/dev/null 2>&1 && systemctl --user show-environment >/dev/null 2>&1; then
  mkdir -p "$UNIT_DIR"
  cat > "$UNIT_FILE" <<EOF
[Unit]
Description=aditus — terminal for this machine
After=network.target

[Service]
ExecStart=$(command -v node) $INSTALL_DIR/server.js
Environment=ADITUS_PORT=$PORT
Restart=on-failure
WorkingDirectory=$INSTALL_DIR

[Install]
WantedBy=default.target
EOF
  systemctl --user daemon-reload || true
  if systemctl --user enable --now aditus.service >/dev/null 2>&1; then
    SERVICE_OK=1
  fi
fi

echo
if [ "$SERVICE_OK" = "1" ]; then
  echo "aditus is running as a user service."
else
  echo "No user service manager available — start aditus any time with:"
  case ":$PATH:" in
    *":$BIN_DIR:"*) echo "  aditus" ;;
    *) echo "  $BIN_DIR/aditus" ;;
  esac
  echo "(or: ADITUS_PORT=$PORT node $INSTALL_DIR/server.js)"
fi
echo "Open: http://127.0.0.1:$PORT"
case ":$PATH:" in
  *":$BIN_DIR:"*) ;;
  *) echo "Note: $BIN_DIR is not in your PATH yet." ;;
esac
