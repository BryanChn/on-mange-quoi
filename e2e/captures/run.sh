#!/usr/bin/env bash
# Captures d'écran de l'app connectée (Supabase local démarré : npm run db:start).
#   bash e2e/captures/run.sh
#   CHROMIUM_PATH=~/.cache/ms-playwright/chromium_headless_shell-XXXX/chrome-headless-shell-linux64/chrome-headless-shell bash e2e/captures/run.sh
# 1. exporte l'app web pointée sur la base locale, 2. la sert, 3. crée un jeu de données et
# capture les écrans dans e2e/captures/shots/ (ignoré par Git).
# Le navigateur n'a pas de barre Android : les marges basses se vérifient sur un téléphone.
set -euo pipefail
cd "$(dirname "$0")/../.."

status=$(npx supabase status -o json 2>/dev/null) || {
  echo "Supabase local injoignable : lancer npm run db:start." >&2
  exit 1
}
read_key() { node -e 'console.log(JSON.parse(process.argv[1])[process.argv[2]])' "$status" "$1"; }
url=$(read_key API_URL)
anon_key=$(read_key ANON_KEY)

case "$url" in
  http://127.0.0.1:* | http://localhost:*) ;;
  *) echo "Refus : $url n'est pas la base locale." >&2; exit 1 ;;
esac

npx supabase migration up --local >/dev/null

# Les variables du shell priment sur .env : l'export vise la base locale, pas le projet en ligne.
rm -rf e2e/dist-web
EXPO_PUBLIC_SUPABASE_URL="$url" EXPO_PUBLIC_SUPABASE_ANON_KEY="$anon_key" \
  npx expo export -p web --output-dir e2e/dist-web >/dev/null

if ! grep -rqF "$url" e2e/dist-web; then
  echo "L'export ne vise pas $url : arrêt avant de toucher une autre base." >&2
  exit 1
fi

export PORT=${PORT:-4199}
node e2e/server.mjs e2e/dist-web "$PORT" >/dev/null &
server=$!
trap 'kill $server' EXIT
sleep 1

node e2e/captures/capture.mjs
