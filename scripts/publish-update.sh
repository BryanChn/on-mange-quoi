#!/usr/bin/env bash
# Publie le JavaScript sur les APK installés (canal preview), puis envoie ses source maps à
# Sentry : sans elles, une erreur venue d'une mise à jour pointe vers index.bundle au lieu de
# la ligne TypeScript. Usage : npm run update -- --message "…"
# Le jeton SENTRY_AUTH_TOKEN vient de l'environnement EAS preview (visibilité sensitive),
# jamais d'un fichier du dépôt. Sans lui, la mise à jour reste publiée : seul l'envoi échoue.
set -euo pipefail
cd "$(dirname "$0")/.."

npx --yes eas-cli@latest update --channel preview --environment preview --platform android "$@"

if ! npx --yes eas-cli@latest env:exec preview 'npx sentry-expo-upload-sourcemaps dist' --non-interactive; then
  echo "Mise à jour publiée, mais source maps NON envoyées à Sentry (jeton SENTRY_AUTH_TOKEN ?)." >&2
  exit 1
fi
