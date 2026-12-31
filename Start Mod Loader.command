#!/bin/bash
# Starts the IdleOn Mod Loader on a Mac. The first start sets everything up in the folder .venv.
cd "$(dirname "$0")" || exit 1

stop() { echo; echo "$1"; echo; read -r -p "Press Enter to close this window. "; exit 1; }

if ! .venv/bin/python -c "import webview" 2>/dev/null; then
  python=""
  for p in /Library/Frameworks/Python.framework/Versions/Current/bin/python3 /opt/homebrew/bin/python3 /usr/local/bin/python3 /usr/bin/python3; do
    [ -x "$p" ] || continue
    # without Apple's developer tools this one is only a placeholder that opens an installer
    [ "$p" = /usr/bin/python3 ] && ! xcode-select -p >/dev/null 2>&1 && continue
    "$p" -c "import sys; sys.exit(sys.version_info < (3, 9))" 2>/dev/null && python="$p" && break
  done
  [ -n "$python" ] || stop "Python 3 is missing. Install it from https://www.python.org/downloads/ and start this file again."
  echo "First start: setting up. This needs the internet and can take a minute."
  rm -rf .venv
  "$python" -m venv .venv && .venv/bin/python -m pip install --quiet --disable-pip-version-check pywebview ||
    stop "The setup did not work. Check your internet connection and start this file again."
fi

.venv/bin/python launcher.py || stop "The mod loader closed with an error. Please report the text above."
