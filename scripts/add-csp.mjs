// Ajoute la Content-Security-Policy à l'index.html exporté pour le web (page des invités) :
//   EXPO_PUBLIC_SUPABASE_URL=… node scripts/add-csp.mjs <dossier de l'export>
// Si un script étranger arrivait dans la page, le navigateur refuserait de l'exécuter et
// d'envoyer des données ailleurs que chez Supabase. En balise meta : l'export statique d'Expo
// ne permet pas d'en-têtes. L'adresse de Supabase change entre les tests et la production,
// d'où un ajout après l'export plutôt que dans public/index.html.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const folder = process.argv[2];
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
if (!folder || !supabaseUrl) {
  console.error("Usage : EXPO_PUBLIC_SUPABASE_URL=… node scripts/add-csp.mjs <dossier>");
  process.exit(1);
}

const { origin } = new URL(supabaseUrl);
const realtime = origin.replace(/^http/, "ws");

const policy = [
  "default-src 'self'",
  "script-src 'self'",
  // react-native-web écrit ses styles dans la page.
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${origin}`,
  "font-src 'self' data:",
  `connect-src 'self' ${origin} ${realtime}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

const file = join(folder, "index.html");
const html = readFileSync(file, "utf8");
const anchor = '<meta charset="utf-8" />';
if (!html.includes(anchor)) {
  console.error(`${file} : ${anchor} introuvable, CSP non ajoutée.`);
  process.exit(1);
}
writeFileSync(
  file,
  html.replace(
    anchor,
    `${anchor}\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`,
  ),
);
console.log(`CSP ajoutée à ${file}`);
