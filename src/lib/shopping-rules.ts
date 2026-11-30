// Règles pures de la liste de courses, sans Supabase ni React Native : testées avec node --test.

// Mêmes limites que les colonnes de shopping_items.
export const SHOPPING_LABEL_MAX_LENGTH = 80;
export const SHOPPING_QUANTITY_MAX_LENGTH = 20;

export type ShoppingItem = {
  id: string;
  label: string;
  // Texte libre (« 2 », « 500 g »), ou null.
  quantity: string | null;
  addedBy: string | null;
  // Coché = « je l'ai pris ». Heure et auteur posés par le serveur.
  checkedAt: string | null;
  checkedBy: string | null;
  createdAt: string;
  // Le rayon (deviné à l'ajout, changé par le foyer) et l'étoile « indispensable ».
  aisle: ShoppingAisle;
  isImportant: boolean;
};

// Ordre d'ajout ; deux articles ajoutés d'un coup (même instant, depuis une recette) gardent
// toujours le même ordre entre eux : sans ça, cocher l'un pouvait faire sauter l'autre.
export function byAddedOrder(a: ShoppingItem, b: ShoppingItem): number {
  return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}

// Ce qui reste à acheter d'abord, dans l'ordre d'ajout (on remplit la liste au fil de la
// semaine) ; puis ce qui est déjà pris, le dernier pris en tête (on voit ce qui vient
// d'être mis dans le caddie).
export function sortShoppingList(items: ShoppingItem[]): ShoppingItem[] {
  const toBuy = items.filter((item) => item.checkedAt === null).sort(byAddedOrder);
  const taken = items
    .filter((item) => item.checkedAt !== null)
    .sort((a, b) => (b.checkedAt ?? "").localeCompare(a.checkedAt ?? ""));
  return [...toBuy, ...taken];
}

// Texte saisi → valeurs à enregistrer : espaces superflus retirés, quantité vide = null.
export function cleanShoppingInput(
  label: string,
  quantity: string,
): { label: string; quantity: string | null } {
  const tidy = (text: string) => text.trim().replace(/\s+/g, " ");
  const cleanQuantity = tidy(quantity);
  return { label: tidy(label), quantity: cleanQuantity === "" ? null : cleanQuantity };
}

// Ce qu'on tape dans « Ajouter » : un nombre en tête, avec son unité, devient la quantité
// (« 500 g farine », « 3 citrons », « 2x yaourts »). Seulement en tête : « Coca 0 » ou
// « Pâtes 5 céréales » gardent leur nom entier. Sans nombre en tête, pas de quantité.
const ENTRY_QUANTITY = /^(\d+(?:[.,]\d+)?\s*(?:kg|g|mg|l|cl|ml|tr\.?|x)?)\s+(\S.*)$/i;

export function parseShoppingEntry(text: string): { label: string; quantity: string } {
  const tidy = text.trim().replace(/\s+/g, " ");
  const match = ENTRY_QUANTITY.exec(tidy);
  if (!match) return { label: tidy, quantity: "" };
  return { label: match[2], quantity: match[1].replace(/\s+/g, " ") };
}

// Le nom tel qu'on l'affiche : une majuscule en tête (« farine » → « Farine »).
export function capitalizeLabel(label: string): string {
  return label.charAt(0).toLocaleUpperCase("fr") + label.slice(1);
}

// « Lait », « lait » et « LAIT  » sont le même article ; « Œufs » et « oeufs » aussi.
export function normalizeLabel(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/gi, "oe")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("fr");
}

// L'article déjà dans la liste (à acheter ou déjà pris) qui porte ce nom, s'il y en a un.
// exceptId : l'article qu'on est en train de renommer, qui ne compte pas comme doublon.
export function findDuplicate(
  items: ShoppingItem[],
  label: string,
  exceptId: string | null = null,
): ShoppingItem | null {
  const wanted = normalizeLabel(label);
  return (
    items.find((item) => item.id !== exceptId && normalizeLabel(item.label) === wanted) ?? null
  );
}

// Un article rangé par « Retirer les achetés » : la matière des suggestions.
export type ShoppingHistoryEntry = {
  label: string;
  quantity: string | null;
  clearedAt: string;
  aisle: ShoppingAisle;
};

export type ShoppingSuggestion = {
  label: string;
  quantity: string | null;
  isImportant: boolean;
  // Le rayon de la dernière fois : l'emoji de la tuile.
  aisle: ShoppingAisle;
};

// Les indispensables du foyer : nom normalisé → nom tel qu'écrit la dernière fois.
export type ShoppingEssentials = ReadonlyMap<string, string>;

// Le nom correspond à ce qu'on tape : un mot du nom commence par la saisie (« la » trouve
// « Lait » et « Pâte à lasagnes », majuscules et accents ignorés).
export function matchesQuery(label: string, query: string): boolean {
  const wanted = normalizeLabel(parseShoppingEntry(query).label);
  if (wanted === "") return true;
  const name = normalizeLabel(label);
  return name.startsWith(wanted) || name.split(/[\s'’-]+/).some((word) => word.startsWith(wanted));
}

// Ce qu'on rajoute en un toucher, sous le champ d'ajout : d'abord les indispensables du foyer
// qui manquent à la liste, puis ce qu'on achète souvent (articles rangés regroupés par nom,
// les plus fréquents puis les plus récents), avec la dernière quantité utilisée. Ce qui est
// déjà dans la liste n'est pas proposé ; la saisie en cours filtre les propositions.
export function buildSuggestions(
  history: ShoppingHistoryEntry[],
  currentItems: ShoppingItem[],
  options: {
    essentials?: ShoppingEssentials;
    // Les rayons retenus par le foyer : pour un indispensable jamais rangé.
    chosen?: ReadonlyMap<string, ShoppingAisle>;
    query?: string;
    max?: number;
  } = {},
): ShoppingSuggestion[] {
  const { essentials = new Map<string, string>(), chosen, query = "", max = 5 } = options;
  const inList = new Set(currentItems.map((item) => normalizeLabel(item.label)));
  const byName = new Map<
    string,
    {
      label: string;
      quantity: string | null;
      aisle: ShoppingAisle;
      lastAt: string;
      count: number;
      isImportant: boolean;
    }
  >();

  for (const entry of history) {
    const key = normalizeLabel(entry.label);
    if (inList.has(key)) continue;
    const known = byName.get(key);
    if (!known) {
      byName.set(key, {
        label: entry.label,
        quantity: entry.quantity,
        aisle: entry.aisle,
        lastAt: entry.clearedAt,
        count: 1,
        isImportant: essentials.has(key),
      });
      continue;
    }
    known.count += 1;
    // Le nom, la quantité et le rayon de la dernière fois.
    if (entry.clearedAt > known.lastAt) {
      known.label = entry.label;
      known.quantity = entry.quantity;
      known.aisle = entry.aisle;
      known.lastAt = entry.clearedAt;
    }
  }
  // Un indispensable jamais rangé (étoilé, puis retiré de la liste) est proposé quand même.
  for (const [key, label] of essentials) {
    if (inList.has(key) || byName.has(key)) continue;
    byName.set(key, {
      label,
      quantity: null,
      aisle: guessAisle(label, chosen),
      lastAt: "",
      count: 0,
      isImportant: true,
    });
  }

  return [...byName.values()]
    .filter((entry) => matchesQuery(entry.label, query))
    .sort(
      (a, b) =>
        Number(b.isImportant) - Number(a.isImportant) ||
        b.count - a.count ||
        b.lastAt.localeCompare(a.lastAt),
    )
    .slice(0, max)
    .map(({ label, quantity, isImportant, aisle }) => ({ label, quantity, isImportant, aisle }));
}

// Le récap des courses faites (2026-11-30) : combien d'articles, en combien de temps, qui a
// pris quoi. Tout vient des coches (heure et auteur posés par le serveur). La durée va de la
// première à la dernière coche ; au-delà de 3 h, ce n'est plus un passage en magasin (du pain
// pris lundi, le reste samedi) : pas de durée.
export type ShoppingRecap = {
  count: number;
  minutes: number | null;
  byPerson: { profileId: string | null; count: number }[];
};

const RECAP_MAX_MINUTES = 180;

export function shoppingRecap(
  items: Pick<ShoppingItem, "checkedAt" | "checkedBy">[],
): ShoppingRecap {
  const taken = items.filter((item) => item.checkedAt !== null);
  const times = taken.map((item) => Date.parse(item.checkedAt ?? ""));
  const span =
    times.length > 1 ? Math.round((Math.max(...times) - Math.min(...times)) / 60000) : null;
  const counts = new Map<string | null, number>();
  for (const item of taken) counts.set(item.checkedBy, (counts.get(item.checkedBy) ?? 0) + 1);
  return {
    count: taken.length,
    minutes: span !== null && span >= 1 && span <= RECAP_MAX_MINUTES ? span : null,
    byPerson: [...counts]
      .map(([profileId, count]) => ({ profileId, count }))
      .sort((a, b) => b.count - a.count),
  };
}

// « 25 min », « 1 h 05 » : la durée d'un passage aux courses.
export function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest > 0 ? ` ${String(rest).padStart(2, "0")}` : ""}`;
}

// « 19 h 40 », l'heure de fin d'un passage aux courses (heure du téléphone).
export function clockLabel(instant: Date): string {
  const minutes = String(instant.getMinutes()).padStart(2, "0");
  return `${instant.getHours()} h ${minutes}`;
}

// Le passage à montrer sur la liste : le mien d'abord, sinon celui d'un autre (le plus récent).
export function tripToShow<T extends { shopperId: string }>(
  trips: T[],
  userId: string | undefined,
): { trip: T; isMine: boolean } | null {
  const mine = trips.find((trip) => trip.shopperId === userId);
  if (mine) return { trip: mine, isMine: true };
  return trips[0] ? { trip: trips[0], isMine: false } : null;
}

// ─── ajouter une recette aux courses ─────────────────────

// foodId : l'aliment Ciqual d'un ingrédient de recette, s'il y en a un (son rayon en dépend).
export type ShoppingAddition = { label: string; quantity: string | null; foodId?: number | null };

export type ShoppingPlan = {
  // Les nouveaux articles.
  toInsert: ShoppingAddition[];
  // Déjà pris (cochés) : ils reviennent dans « À acheter », comme un ajout à la main.
  toUncheck: string[];
  // Déjà à acheter : rien à faire, l'écran le dit.
  alreadyToBuy: string[];
};

// Les ingrédients cochés d'une recette → ce qu'il faut faire sur la liste, sans doublon : même
// règle que l'ajout à la main (le nom, sans accents ni majuscules). Deux lignes de la recette
// au même nom n'en font qu'une.
export function planShoppingAdditions(
  additions: ShoppingAddition[],
  items: ShoppingItem[],
): ShoppingPlan {
  const plan: ShoppingPlan = { toInsert: [], toUncheck: [], alreadyToBuy: [] };
  const seen = new Set<string>();
  for (const addition of additions) {
    const { label, quantity } = cleanShoppingInput(addition.label, addition.quantity ?? "");
    const key = normalizeLabel(label);
    if (key === "" || seen.has(key)) continue;
    seen.add(key);
    const existing = findDuplicate(items, label);
    if (!existing)
      plan.toInsert.push({
        label: label.slice(0, SHOPPING_LABEL_MAX_LENGTH),
        quantity: quantity?.slice(0, SHOPPING_QUANTITY_MAX_LENGTH) ?? null,
        foodId: addition.foodId ?? null,
      });
    else if (existing.checkedAt !== null) plan.toUncheck.push(existing.id);
    else plan.alreadyToBuy.push(existing.label);
  }
  return plan;
}

// ─── rayons (2026-11-27, maquette https://claude.ai/artifact/3PSCG8xwP2TxWtpr9VSQ9a) ──

export type ShoppingAisle =
  | "fruits_legumes"
  | "boucherie_poisson"
  | "charcuterie_traiteur"
  | "cremerie"
  | "boulangerie"
  | "epicerie_salee"
  | "epicerie_sucree"
  | "surgeles"
  | "boissons"
  | "bebe"
  | "animaux"
  | "maison_hygiene"
  | "autres";

// L'ordre par défaut, celui d'un supermarché courant ; « autres » toujours en dernier.
export const SHOPPING_AISLES: ShoppingAisle[] = [
  "fruits_legumes",
  "boulangerie",
  "boucherie_poisson",
  "charcuterie_traiteur",
  "cremerie",
  "epicerie_salee",
  "epicerie_sucree",
  "surgeles",
  "boissons",
  "bebe",
  "animaux",
  "maison_hygiene",
  "autres",
];

export const AISLE_LABELS: Record<ShoppingAisle, string> = {
  fruits_legumes: "Fruits et légumes",
  boucherie_poisson: "Boucherie et poisson",
  charcuterie_traiteur: "Charcuterie et traiteur",
  cremerie: "Crèmerie",
  boulangerie: "Boulangerie",
  epicerie_salee: "Épicerie salée",
  epicerie_sucree: "Épicerie sucrée",
  surgeles: "Surgelés",
  boissons: "Boissons",
  bebe: "Bébé",
  animaux: "Animaux",
  maison_hygiene: "Maison et hygiène",
  autres: "Autres",
};

// Le dictionnaire des rayons, calé sur l'organisation des enseignes françaises (Carrefour,
// Leclerc : la charcuterie et le traiteur à part de la boucherie, la pâte feuilletée et les
// pâtes fraîches au frais). Des expressions d'abord (« lait de coco » n'est pas de la
// crèmerie), puis des débuts de mots : « tomate » reconnaît « tomates » et « tomates cerises ».
// Les noms sont comparés normalisés (minuscules, sans accents, œ → oe). Exporté pour le script
// qui range les articles existants (scripts/aisle-backfill-to-sql.ts).
export const AISLE_PHRASES: [string, ShoppingAisle][] = [
  // Des modificateurs qui décident où qu'ils soient : « petits pois surgelés », « purée bébé ».
  ["surgele", "surgeles"],
  ["bebe", "bebe"],
  ["sirop d'erable", "epicerie_sucree"],
  ["jus de citron", "epicerie_salee"],
  ["the glace", "boissons"],
  ["creme dessert", "cremerie"],
  ["lait de coco", "epicerie_salee"],
  ["creme de coco", "epicerie_salee"],
  ["lait infantile", "bebe"],
  ["lait bebe", "bebe"],
  ["lait de croissance", "bebe"],
  ["petit pot", "bebe"],
  ["petits pots", "bebe"],
  ["pomme de terre", "fruits_legumes"],
  ["pommes de terre", "fruits_legumes"],
  ["petits pois", "fruits_legumes"],
  ["herbes fraiches", "fruits_legumes"],
  ["pate feuilletee", "charcuterie_traiteur"],
  ["pate brisee", "charcuterie_traiteur"],
  ["pate sablee", "charcuterie_traiteur"],
  ["pate a pizza", "charcuterie_traiteur"],
  ["pates fraiches", "charcuterie_traiteur"],
  ["pate a tartiner", "epicerie_sucree"],
  ["pate de fruits", "epicerie_sucree"],
  ["fruits secs", "epicerie_sucree"],
  ["fruits de mer", "boucherie_poisson"],
  ["thon frais", "boucherie_poisson"],
  ["pain de mie", "boulangerie"],
  ["pain d'epices", "epicerie_sucree"],
  ["creme glacee", "surgeles"],
  ["papier toilette", "maison_hygiene"],
  ["essuie tout", "maison_hygiene"],
  ["sac poubelle", "maison_hygiene"],
  ["sacs poubelle", "maison_hygiene"],
  ["liquide vaisselle", "maison_hygiene"],
  ["gel douche", "maison_hygiene"],
  ["huile d'olive", "epicerie_salee"],
  ["sauce tomate", "epicerie_salee"],
  ["concentre de tomate", "epicerie_salee"],
];

function inAisle(aisle: ShoppingAisle, words: string[]): [string, ShoppingAisle][] {
  return words.map((word) => [word, aisle]);
}

// Dans l'ordre : le premier mot qui correspond l'emporte (« laitue » avant « lait »).
export const AISLE_WORDS: [string, ShoppingAisle][] = [
  ...inAisle("fruits_legumes", [
    "tomate",
    "pomme",
    "poire",
    "banane",
    "citron",
    "orange",
    "clementine",
    "mandarine",
    "pamplemousse",
    "raisin",
    "fraise",
    "framboise",
    "myrtille",
    "peche",
    "nectarine",
    "abricot",
    "cerise",
    "prune",
    "kiwi",
    "ananas",
    "mangue",
    "melon",
    "pasteque",
    "grenade",
    "figue",
    "avocat",
    "salade",
    "laitue",
    "roquette",
    "mache",
    "epinard",
    "carotte",
    "oignon",
    "echalote",
    "poireau",
    "courgette",
    "aubergine",
    "poivron",
    "concombre",
    "radis",
    "chou",
    "brocoli",
    "champignon",
    "haricot",
    "patate",
    "potiron",
    "potimarron",
    "courge",
    "butternut",
    "celeri",
    "fenouil",
    "navet",
    "panais",
    "betterave",
    "persil",
    "coriandre",
    "basilic",
    "menthe",
    "ciboulette",
    "estragon",
    "thym",
    "romarin",
    "gingembre",
    "legume",
    "fruit",
    "asperge",
    "artichaut",
    "endive",
    "ail",
    "lime",
  ]),
  ...inAisle("boucherie_poisson", [
    "poulet",
    "dinde",
    "canard",
    "pintade",
    "boeuf",
    "veau",
    "porc",
    "agneau",
    "lapin",
    "viande",
    "steak",
    "hache",
    "escalope",
    "roti",
    "cote",
    "filet",
    "entrecote",
    "bavette",
    "merguez",
    "poisson",
    "saumon",
    "cabillaud",
    "colin",
    "crevette",
    "moule",
    "lieu",
    "truite",
    "dorade",
    "bar",
    "sole",
    "maquereau",
    "calamar",
    "noix de saint jacques",
  ]),
  ...inAisle("charcuterie_traiteur", [
    "jambon",
    "lardon",
    "saucisse",
    "saucisson",
    "chorizo",
    "bacon",
    "rillette",
    "pate en croute",
    "terrine",
    "knacki",
    "salami",
    "coppa",
    "surimi",
    "houmous",
    "taboule",
    "quiche",
    "gnocchi",
    "ravioli",
    "tortellini",
    "blini",
    "tarama",
    "guacamole",
  ]),
  ...inAisle("cremerie", [
    "lait",
    "oeuf",
    "beurre",
    "fromage",
    "yaourt",
    "yogourt",
    "creme",
    "parmesan",
    "emmental",
    "gruyere",
    "comte",
    "mozzarella",
    "burrata",
    "feta",
    "chevre",
    "camembert",
    "brie",
    "raclette",
    "reblochon",
    "roquefort",
    "mascarpone",
    "ricotta",
    "skyr",
    "faisselle",
    "margarine",
    "dessert lacte",
    "petit suisse",
    "petits suisses",
    "fromage blanc",
    "kefir",
  ]),
  ...inAisle("boulangerie", [
    "pain",
    "baguette",
    "brioche",
    "croissant",
    "viennoiserie",
    "tortilla",
    "wrap",
    "pita",
    "biscotte",
    "galette",
  ]),
  ...inAisle("epicerie_salee", [
    "pate",
    "spaghetti",
    "tagliatelle",
    "penne",
    "fusilli",
    "macaroni",
    "lasagne",
    "nouille",
    "riz",
    "semoule",
    "quinoa",
    "boulgour",
    "polenta",
    "farine",
    "fecule",
    "maizena",
    "huile",
    "vinaigre",
    "sel",
    "poivre",
    "epice",
    "moutarde",
    "mayonnaise",
    "ketchup",
    "sauce",
    "pesto",
    "bouillon",
    "conserve",
    "lentille",
    "pois chiche",
    "flageolet",
    "thon",
    "sardine",
    "olive",
    "cornichon",
    "capre",
    "chips",
    "cracker",
    "biscuit apero",
    "cacahuete",
    "pistache",
    "soupe",
    "levure",
    "chapelure",
    "curry",
    "paprika",
    "cumin",
    "cannelle",
    "muscade",
    "origan",
    "herbes de provence",
    "soja",
    "lait d'amande",
    "tomates pelees",
    "coulis",
  ]),
  ...inAisle("epicerie_sucree", [
    "sucre",
    "chocolat",
    "cacao",
    "cafe",
    "the",
    "tisane",
    "infusion",
    "biscuit",
    "gateau",
    "madeleine",
    "cookie",
    "confiture",
    "miel",
    "sirop d'erable",
    "cereale",
    "muesli",
    "flocons d'avoine",
    "compote",
    "nutella",
    "bonbon",
    "caramel",
    "vanille",
    "amande",
    "noisette",
    "noix",
    "raisins secs",
    "pruneau",
    "creme dessert",
  ]),
  ...inAisle("surgeles", [
    "surgele",
    "glace",
    "frite",
    "nugget",
    "poisson pane",
    "esquimau",
    "sorbet",
    "cone",
    "glacon",
  ]),
  ...inAisle("boissons", [
    "eau",
    "jus",
    "vin",
    "biere",
    "soda",
    "coca",
    "limonade",
    "sirop",
    "cidre",
    "champagne",
    "ice tea",
    "smoothie",
    "rhum",
    "whisky",
    "aperitif",
  ]),
  ...inAisle("bebe", ["couche", "lingette", "biberon", "tetine"]),
  ...inAisle("animaux", ["croquette", "patee", "litiere", "friandises pour", "chat", "chien"]),
  ...inAisle("maison_hygiene", [
    "eponge",
    "papier",
    "lessive",
    "adoucissant",
    "savon",
    "shampo",
    "apres shampo",
    "dentifrice",
    "brosse",
    "deodorant",
    "mouchoir",
    "coton",
    "rasoir",
    "serviette hygienique",
    "tampon",
    "protege slip",
    "aluminium",
    "film",
    "poubelle",
    "javel",
    "nettoyant",
    "vaisselle",
    "pastille lave",
    "sopalin",
    "pile",
    "ampoule",
    "bougie",
    "allumette",
    "creme solaire",
    "gel hydroalcoolique",
  ]),
];

// Le rayon d'un article : d'abord celui choisi par le foyer pour ce nom, sinon deviné d'après
// le nom, sinon « autres » (le foyer le range, et l'app s'en souviendra). Même algorithme que
// la fonction SQL de la migration qui range les articles existants.
export function guessAisle(
  label: string,
  chosen: ReadonlyMap<string, ShoppingAisle> = new Map(),
): ShoppingAisle {
  const key = normalizeLabel(label);
  const remembered = chosen.get(key);
  if (remembered) return remembered;

  // Les tirets comptent comme des espaces : « essuie-tout » = « essuie tout ».
  const text = key.replace(/-/g, " ");
  const phrase = AISLE_PHRASES.find(([needle]) => text.includes(needle));
  if (phrase) return phrase[1];
  const multi = AISLE_WORDS.find(([needle]) => needle.includes(" ") && text.includes(needle));
  if (multi) return multi[1];

  // Puis les mots dans l'ordre du nom : en français, le mot principal vient en premier
  // (« glace vanille », « jus d'orange »). Pour un mot, le mot-clé le plus long l'emporte
  // (« pâtée » avant « pâte », « laitue » avant « lait »).
  for (const word of text.split(/[\s']+/)) {
    let best: [string, ShoppingAisle] | null = null;
    for (const entry of AISLE_WORDS) {
      const [needle] = entry;
      if (needle.includes(" ")) continue;
      if (!keywordMatchesWord(needle, word)) continue;
      if (!best || needle.length > best[0].length) best = entry;
    }
    if (best) return best[1];
  }
  return "autres";
}

// Un mot-clé de quatre lettres ou plus : au début du mot (« tomate » dans « tomates ») ; plus
// court, le mot entier, au pluriel près (« eau » ne doit pas reconnaître « gateau »).
export function keywordMatchesWord(needle: string, word: string): boolean {
  return needle.length <= 3 ? word === needle || word === `${needle}s` : word.startsWith(needle);
}

// L'ordre des rayons du foyer, complété : un rayon ajouté depuis va avant « autres », qui reste
// en dernier. Sans ordre enregistré, l'ordre par défaut.
export function orderedAisles(saved: readonly ShoppingAisle[] | null): ShoppingAisle[] {
  if (!saved) return SHOPPING_AISLES;
  const known = saved.filter(
    (aisle, index) => SHOPPING_AISLES.includes(aisle) && saved.indexOf(aisle) === index,
  );
  const missing = SHOPPING_AISLES.filter((aisle) => !known.includes(aisle));
  const withoutOthers: ShoppingAisle[] = [...known, ...missing].filter(
    (aisle) => aisle !== "autres",
  );
  return [...withoutOthers, "autres"];
}

// Monter ou descendre un rayon d'un cran ; « autres » ne bouge pas et reste en dernier.
export function moveAisle(
  order: readonly ShoppingAisle[],
  aisle: ShoppingAisle,
  delta: -1 | 1,
): ShoppingAisle[] {
  const from = order.indexOf(aisle);
  const to = from + delta;
  const last = order.length - 1;
  if (aisle === "autres" || from < 0 || to < 0 || to >= last) return [...order];
  const next = [...order];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

// Les sections de la liste : les indispensables en tête, puis un rayon par section dans
// l'ordre du foyer (sections vides retirées). Un article pris reste dans sa section, barré :
// le « 2/5 » d'un rayon compte ce qui y a été pris.
export type ShoppingSectionGroup<T> = {
  key: "important" | ShoppingAisle;
  items: T[];
};

export function groupShoppingItems<T extends { aisle: ShoppingAisle; isImportant: boolean }>(
  items: T[],
  order: readonly ShoppingAisle[],
): ShoppingSectionGroup<T>[] {
  const important = items.filter((item) => item.isImportant);
  const groups: ShoppingSectionGroup<T>[] =
    important.length > 0 ? [{ key: "important", items: important }] : [];
  for (const aisle of order) {
    const inAisle = items.filter((item) => !item.isImportant && item.aisle === aisle);
    if (inAisle.length > 0) groups.push({ key: aisle, items: inAisle });
  }
  return groups;
}

// ─── Ciqual en renfort du dictionnaire ───────────────────

// Le rayon des sous-groupes d'aliments Ciqual (foods.group_name), comme en magasin.
const CIQUAL_AISLES: Record<string, ShoppingAisle> = {
  "aides culinaires": "epicerie_salee",
  algues: "epicerie_salee",
  "autres matières grasses": "epicerie_salee",
  "autres produits à base de viande": "charcuterie_traiteur",
  "barres céréalières": "epicerie_sucree",
  beurres: "cremerie",
  "biscuits apéritifs": "epicerie_salee",
  "biscuits sucrés": "epicerie_sucree",
  "boisson alcoolisées": "boissons",
  "boissons sans alcool": "boissons",
  "céréales de petit-déjeuner": "epicerie_sucree",
  "céréales et biscuits infantiles": "bebe",
  "charcuteries et alternatives végétales": "charcuterie_traiteur",
  "chocolats et produits à base de chocolat": "epicerie_sucree",
  condiments: "epicerie_salee",
  "confiseries non chocolatées": "epicerie_sucree",
  "confitures et assimilés": "epicerie_sucree",
  "crèmes et spécialités à base de crème": "cremerie",
  "desserts glacés": "surgeles",
  "desserts infantiles": "bebe",
  eaux: "boissons",
  épices: "epicerie_salee",
  farines: "epicerie_salee",
  "feuilletées et autres entrées": "charcuterie_traiteur",
  "fromages et alternatives végétales": "cremerie",
  fruits: "fruits_legumes",
  "fruits à coque et graines oléagineuses": "epicerie_sucree",
  "gâteaux et pâtisseries": "epicerie_sucree",
  glaces: "surgeles",
  herbes: "fruits_legumes",
  "huiles de poissons": "epicerie_salee",
  "huiles et graisses végétales": "epicerie_salee",
  "ingrédients pour végétariens": "charcuterie_traiteur",
  laits: "cremerie",
  "laits et boissons infantiles": "bebe",
  légumes: "fruits_legumes",
  légumineuses: "epicerie_salee",
  margarines: "cremerie",
  "mollusques et crustacés crus": "boucherie_poisson",
  "mollusques et crustacés cuits": "boucherie_poisson",
  oeufs: "cremerie",
  "pains et assimilés": "boulangerie",
  "pâtes à tarte": "charcuterie_traiteur",
  "pâtes, riz et céréales": "epicerie_salee",
  "petits pots salés et plats infantiles": "bebe",
  "pizzas, tartes et crêpes salées": "charcuterie_traiteur",
  "plats composés": "charcuterie_traiteur",
  "poissons crus": "boucherie_poisson",
  "poissons cuits": "boucherie_poisson",
  "pommes de terre et autres tubercules": "fruits_legumes",
  "produits à base de poissons et produits de la mer": "boucherie_poisson",
  "produits laitiers frais et alternatives végétales": "cremerie",
  "salades composées et crudités": "charcuterie_traiteur",
  sandwichs: "charcuterie_traiteur",
  sauces: "epicerie_salee",
  sels: "epicerie_salee",
  sorbets: "surgeles",
  soupes: "epicerie_salee",
  "sucres, miels et assimilés": "epicerie_sucree",
  "tartinables végétariens": "charcuterie_traiteur",
  "viandes crues": "boucherie_poisson",
  // Jambon cuit, poulet rôti en barquette : au rayon charcuterie et traiteur.
  "viandes cuites": "charcuterie_traiteur",
  viennoiseries: "boulangerie",
};

export function aisleFromCiqualGroup(group: string | null | undefined): ShoppingAisle | null {
  return group ? (CIQUAL_AISLES[group] ?? null) : null;
}

// L'aliment trouvé par la recherche Ciqual correspond-il vraiment au nom tapé ? Son premier mot
// doit commencer comme le premier mot du nom (« Goûter » → « Goûter fourré au chocolat »).
// Sinon on ne s'en sert pas : mieux vaut « Autres » qu'un rayon faux.
export function ciqualMatchesLabel(label: string, foodName: string): boolean {
  const [first] = normalizeLabel(label).split(/[\s'-]+/);
  const [foodFirst] = normalizeLabel(foodName).split(/[\s,'-]+/);
  if (!first || !foodFirst || first.length < 3) return false;
  const stem = first.replace(/s$/, "");
  return foodFirst.startsWith(stem) || stem.startsWith(foodFirst);
}

// Le rayon d'un nouvel article : le choix du foyer, puis le dictionnaire, puis le sous-groupe
// Ciqual de l'aliment (ingrédient de recette, ou trouvé par la recherche), sinon « Autres ».
export function resolveAisle(
  label: string,
  chosen: ReadonlyMap<string, ShoppingAisle>,
  ciqualGroup: string | null | undefined,
): ShoppingAisle {
  const guessed = guessAisle(label, chosen);
  if (guessed !== "autres") return guessed;
  return aisleFromCiqualGroup(ciqualGroup) ?? "autres";
}
