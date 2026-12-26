#!/usr/bin/env bash
# Tests the extension in a real VS Code without a window: needs `code` and a pogo that has `pogo lsp` on the PATH.
# Usage: test/editor.sh [DIR, pogo's examples/p/lock by default; a copy of it is used]
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -r "${1:-$here/../../pogo/examples/p/lock}" "$tmp/lock"
# a profile of its own: no settings, extensions or windows of the user's are touched
mkdir -p "$tmp/user/User"
echo '{ "security.workspace.trust.enabled": false, "telemetry.telemetryLevel": "off", "update.mode": "none", "extensions.autoCheckUpdates": false }' >"$tmp/user/User/settings.json"
export POGO_EDITOR_RESULT="$tmp/result"
timeout 90 code --verbose --user-data-dir "$tmp/user" --extensions-dir "$tmp/extensions" --ozone-platform=headless --disable-gpu \
  --skip-welcome --skip-release-notes --extensionDevelopmentPath="$here" --extensionTestsPath="$here/test/editor.js" "$tmp/lock" >"$tmp/log" 2>&1 || true
if ! grep -qx ok "$tmp/result" 2>/dev/null; then
  cat "$tmp/result" 2>/dev/null || tail -50 "$tmp/log"
  exit 1
fi
echo "the extension works in VS Code"
