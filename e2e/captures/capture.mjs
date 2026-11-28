// Captures d'écran de l'app connectée, taille téléphone, en clair et en sombre.
// Lancé par captures/run.sh (base locale démarrée, export web servi sur PORT).
// 1. un jeu de données par l'API (deux membres, un foyer, une recette, un vote, des courses),
// 2. la session du membre posée dans localStorage, 3. Playwright parcourt les écrans.
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";

import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";

const PORT = Number(process.env.PORT ?? 4199);
const BASE = `http://localhost:${PORT}`;
const OUT = new URL("./shots/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

// ─── base locale ───

const status = JSON.parse(
  execFileSync("npx", ["supabase", "status", "-o", "json"], {
    cwd: new URL("../..", import.meta.url),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }),
);
const { API_URL: url, ANON_KEY: anonKey, SERVICE_ROLE_KEY: serviceKey } = status;
// Garde-fou : la clé service_role contourne la RLS, jamais vers le projet en ligne.
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error(`Captures refusées sur une base distante (${url}).`);
}
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, serviceKey, options);

function check({ data, error }, what) {
  if (error) throw new Error(`${what} : ${error.message}`);
  return data;
}

async function member(name) {
  const email = `captures-${randomUUID().slice(0, 8)}@example.test`;
  const password = randomUUID();
  const { user } = check(
    await admin.auth.admin.createUser({ email, password, email_confirm: true }),
    name,
  );
  check(await admin.from("profiles").insert({ id: user.id, display_name: name }), "profil");
  const client = createClient(url, anonKey, options);
  const { session } = check(await client.auth.signInWithPassword({ email, password }), "connexion");
  return { id: user.id, client, session };
}

// ─── jeu de données ───

async function seed() {
  const bryan = await member("Bryan");
  const lea = await member("Léa");
  const { id: groupId } = check(
    await bryan.client.rpc("create_group", { group_name: "Maison" }),
    "foyer",
  );
  check(await admin.from("group_members").insert({ group_id: groupId, profile_id: lea.id }), "Léa");

  // Les food_id viennent de Ciqual (migration ciqual) : bœuf, carotte, poireau.
  const recipeId = check(
    await bryan.client.rpc("save_recipe", {
      target_group_id: groupId,
      recipe_title: "Pot-au-feu",
      recipe_servings: 4,
      recipe_steps: [
        "Mets la viande dans l’eau froide et porte à frémissement.",
        "Écume, ajoute le bouquet garni et laisse cuire 2 h à petits bouillons.",
        "Ajoute les légumes et poursuis 45 min.",
      ],
      ingredients: [
        {
          raw: "1 kg Bœuf à braiser",
          label: "Bœuf à braiser",
          quantity: 1,
          unit: "kg",
          food_id: 6002,
        },
        { raw: "4 Carotte", label: "Carotte", quantity: 4, unit: null, food_id: 20009 },
        { raw: "2 Poireau", label: "Poireau", quantity: 2, unit: null, food_id: 20039 },
        { raw: "1 Bouquet garni", label: "Bouquet garni", quantity: 1, unit: null, food_id: null },
      ],
      recipe_chef_tip:
        "Démarre la viande à l’eau froide : le bouillon reste clair et la viande fondante.",
      recipe_category: "viande",
      recipe_diets: ["sans_gluten"],
      recipe_total_minutes: 180,
      recipe_budget: 2,
    }),
    "recette",
  );

  const { id: sessionId } = check(
    await bryan.client
      .from("vote_sessions")
      .insert({ group_id: groupId, organizer_id: bryan.id, moment: "soir" })
      .select("id")
      .single(),
    "vote",
  );
  for (const [name, by] of [
    ["Pot-au-feu", bryan],
    ["Pizza", lea],
    ["Curry de lentilles", lea],
  ]) {
    check(
      await by.client.from("proposals").insert({ session_id: sessionId, name, proposed_by: by.id }),
      name,
    );
  }
  const proposals = check(
    await bryan.client.from("proposals").select("id, name").eq("session_id", sessionId),
    "propositions",
  );
  const pizza = proposals.find((proposal) => proposal.name === "Pizza");
  check(
    await bryan.client.from("votes").insert({ proposal_id: pizza.id, profile_id: bryan.id }),
    "vote",
  );

  for (const [label, quantity, aisle] of [
    ["Lait", "2", "cremerie"],
    ["Pommes", "1 kg", "fruits_legumes"],
    ["Carottes", null, "fruits_legumes"],
    ["Pâtes", null, "epicerie_salee"],
    ["Jambon", "4 tranches", "charcuterie_traiteur"],
  ]) {
    check(
      await bryan.client
        .from("shopping_items")
        .insert({ group_id: groupId, label, quantity, aisle }),
      label,
    );
  }
  return { groupId, recipeId, sessionId, session: bryan.session };
}

// ─── navigateur ───

const HELP_KEYS = ["repas", "courses", "vote", "recette", "accueil"];

async function newPage(browser, scheme, session) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    colorScheme: scheme,
  });
  // La session Supabase (clé sb-<hôte>-auth-token) et les aides déjà vues.
  await context.addInitScript(
    ([session, keys]) => {
      localStorage.setItem("sb-127-auth-token", JSON.stringify(session));
      for (const key of keys) localStorage.setItem(`omq.help.${key}`, "1");
    },
    [session, HELP_KEYS],
  );
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  return { page, context, errors };
}

async function open(page, path) {
  await page.goto(BASE + path);
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.waitForTimeout(1500);
}

// Une ScrollView React Native est une div qui défile, pas la page : fullPage ne la voit pas.
async function scrollBy(page, dy) {
  return page.evaluate((dy) => {
    const scrollables = [...document.querySelectorAll("div")].filter((el) => {
      const { overflowY } = getComputedStyle(el);
      return /(auto|scroll)/.test(overflowY) && el.scrollHeight > el.clientHeight + 4;
    });
    const el = scrollables.sort((a, b) => b.clientHeight - a.clientHeight)[0];
    if (!el) return true;
    const before = el.scrollTop;
    el.scrollTop = before + dy;
    return el.scrollTop === before;
  }, dy);
}

// Un écran qui défile : une capture par hauteur d'écran, jusqu'en bas.
async function series(page, name) {
  for (let index = 1; index <= 8; index += 1) {
    await page.screenshot({ path: `${OUT}${name}-${index}.png` });
    const isAtEnd = await scrollBy(page, 600);
    await page.waitForTimeout(300);
    if (isAtEnd) break;
  }
}

const data = await seed();
const { groupId, recipeId, sessionId } = data;
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
const report = {};

for (const scheme of ["light", "dark"]) {
  const suffix = scheme === "light" ? "clair" : "sombre";
  const { page, context, errors } = await newPage(browser, scheme, data.session);

  await open(page, "/");
  await series(page, `accueil-${suffix}`);
  await open(page, `/recette/ecrire?groupId=${groupId}`);
  await series(page, `ecrire-${suffix}`);
  await open(page, `/recette/ecrire?groupId=${groupId}&id=${recipeId}`);
  await series(page, `modifier-${suffix}`);
  await open(page, `/recette/${recipeId}?groupId=${groupId}`);
  await series(page, `recette-${suffix}`);
  await open(page, `/recette/cuisine?id=${recipeId}&servings=4`);
  await page.screenshot({ path: `${OUT}cuisine-${suffix}.png` });
  await open(page, `/session/${sessionId}`);
  await page.screenshot({ path: `${OUT}vote-${suffix}.png` });
  await open(page, `/courses/${groupId}`);
  await series(page, `courses-${suffix}`);

  if (scheme === "light") {
    // Le nom vidé, « Enregistrer » touché depuis le bas : l'erreur doit rester visible.
    await open(page, `/recette/ecrire?groupId=${groupId}&id=${recipeId}`);
    await page.getByLabel("Nom de la recette").fill("");
    await scrollBy(page, 100000);
    await page.getByText("Enregistrer la recette").click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}cas-erreur-nom.png` });
    // La confirmation du retrait : un seul bouton principal.
    await page.getByText("Retirer du carnet").click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}cas-retirer.png` });
  }

  report[suffix] = errors;
  await context.close();
}

await browser.close();
console.log(`Captures dans ${OUT}`);
console.log("Erreurs de la console :", JSON.stringify(report, null, 2));
