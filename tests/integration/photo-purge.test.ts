// Photos orphelines (migration purge_orphan_photos) sur la base locale : ce que purge-photos
// efface chaque nuit, et surtout ce qu'il ne doit jamais effacer.
// Lancer avec `bash tests/integration/run.sh` (Supabase local démarré).
//
// La liste traverse toute la base partagée : chaque test ne regarde que ses propres fichiers.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, test } from "node:test";

import { deleteGroup } from "../../src/lib/groups.ts";
import {
  RECIPE_BUCKET,
  uploadProfilePhoto,
  uploadRecipePhoto,
} from "../../src/lib/photo-storage.ts";
import { saveRecipe, type RecipeDraft } from "../../src/lib/recipes.ts";
import {
  cleanUp,
  createGroup,
  createUser,
  orphanPhotos,
  removePhotos,
  signInAs,
  uploadStrayPhoto,
  type TestUser,
} from "./fixtures.ts";
import { supabase } from "./supabase-test-client.ts";

let alice: TestUser;
let bea: TestUser;
const leftovers: { bucket: string; path: string }[] = [];

before(async () => {
  alice = await createUser("Alice");
  bea = await createUser("Bea");
});

after(async () => {
  for (const { bucket, path } of leftovers) await removePhotos(bucket, [path]);
  await cleanUp();
});

const jpeg = () => new Uint8Array(2048).fill(9);
const inTwoDays = () => new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

const draft: RecipeDraft = {
  title: "Gratin (test purge)",
  servings: 4,
  steps: ["Cuire"],
  ingredients: [
    {
      raw: "1 kg pommes de terre",
      label: "pommes de terre",
      quantity: 1,
      unit: "kg",
      foodId: null,
    },
  ],
  chefTip: null,
  category: null,
  diets: [],
  totalMinutes: null,
  budget: null,
};

describe("photos orphelines", () => {
  test("foyer supprimé : la photo de sa recette devient orpheline, après un jour", async () => {
    const foyerId = await createGroup(alice, []);
    await signInAs(alice);
    const recipeId = await saveRecipe(foyerId, null, draft);
    const path = await uploadRecipePhoto(foyerId, recipeId, jpeg(), null);
    leftovers.push({ bucket: RECIPE_BUCKET, path });
    const key = `${RECIPE_BUCKET}/${path}`;

    assert.ok(
      !(await orphanPhotos(inTwoDays())).includes(key),
      "tant que la recette existe, la photo reste",
    );

    await deleteGroup(foyerId);
    assert.ok(
      (await orphanPhotos(inTwoDays())).includes(key),
      "le foyer supprimé, la photo est listée",
    );
    assert.ok(!(await orphanPhotos(new Date())).includes(key), "moins d'un jour : pas encore");
  });

  test("photo de profil : celle du profil reste, un fichier sans profil est listé", async () => {
    await createGroup(bea, []);
    await signInAs(bea);
    const used = await uploadProfilePhoto(jpeg(), null);
    leftovers.push({ bucket: "avatars", path: used });
    const stray = `${bea.id}/${randomUUID()}.jpg`;
    await uploadStrayPhoto("avatars", stray);
    leftovers.push({ bucket: "avatars", path: stray });

    const orphans = await orphanPhotos(inTwoDays());
    assert.ok(!orphans.includes(`avatars/${used}`), "la photo du profil n'est pas listée");
    assert.ok(orphans.includes(`avatars/${stray}`), "le fichier abandonné est listé");
  });

  test("photo d'une recette de base : jamais listée, même sans recette", async () => {
    const path = `base/${randomUUID()}.jpg`;
    await uploadStrayPhoto(RECIPE_BUCKET, path);
    leftovers.push({ bucket: RECIPE_BUCKET, path });

    assert.ok(!(await orphanPhotos(inTwoDays())).includes(`${RECIPE_BUCKET}/${path}`));
  });

  test("réservée au serveur : l'app ne peut pas lire la liste", async () => {
    await signInAs(alice);
    const { error } = await supabase.rpc("orphan_photos", {});
    assert.ok(error, "un compte de l'app est refusé");
  });
});
