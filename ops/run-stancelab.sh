#!/bin/zsh
set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
server_key="$(/usr/bin/security find-generic-password \
  -a skyhong \
  -s tw.observe.stancelab.opencode-go \
  -w)"

if [[ -z "$server_key" ]]; then
  print -u2 'StanceLab: OpenCode Go key is missing from Keychain'
  exit 1
fi

cd /Users/skyhong/Projects/StanceLab
vars_file="$PWD/.dev.vars"
tmp_vars_file="$(mktemp "$PWD/.dev.vars.tmp.XXXXXX")"
umask 077
cleanup() {
  rm -f "$tmp_vars_file" "$vars_file"
}
trap cleanup EXIT INT TERM
printf 'OPENCODE_GO_API_KEY=%s\n' "$server_key" > "$tmp_vars_file"
unset server_key
mv -f "$tmp_vars_file" "$vars_file"

/opt/homebrew/bin/pnpm build
exec /opt/homebrew/bin/pnpm exec wrangler dev \
  --local \
  --ip 127.0.0.1 \
  --port 5173
