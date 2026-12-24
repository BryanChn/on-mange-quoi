// Signaler et retirer (migration reports_and_member_removal) sur la base locale : le vrai code
// de src/lib/moderation.ts, les règles de report_content et de remove_member.
// Lancer avec `bash tests/integration/run.sh` (Supabase local démarré).
//
// Rôles : Alice responsable d'un foyer avec Bea et Chloé ; Dan a son propre foyer.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import { fetchGroup, joinGroup } from "../../src/lib/groups.ts";
import { errorHint, removeMember, reportContent } from "../../src/lib/moderation.ts";
import { saveRecipe, type RecipeDraft } from "../../src/lib/recipes.ts";
import {
  cleanUp,
  createGroup,
  createUser,
  reportsAbout,
  signInAs,
  type TestUser,
} from "./fixtures.ts";
import { supabase } from "./supabase-test-client.ts";

let alice: TestUser;
let bea: TestUser;
let chloe: TestUser;
let dan: TestUser;

before(async () => {
  alice = await createUser("Alice");
  bea = await createUser("Bea");
  chloe = await createUser("Chloe");
  dan = await createUser("Dan");
});

after(cleanUp);

const draft: RecipeDraft = {
  title: "Quiche (test signalement)",
  servings: 4,
  steps: ["Cuire"],
  ingredients: [{ raw: "3 œufs", label: "œufs", quantity: 3, unit: null, foodId: null }],
  chefTip: null,
  category: null,
  diets: [],
  totalMinutes: null,
  budget: null,
};

// La promesse doit échouer avec ce hint (ou ce code Postgres, pour un refus de droit).
async function rejectsWith(promise: Promise<unknown>, expected: { hint?: string; code?: string }) {
  try {
    await promise;
  } catch (error) {
    if (expected.hint) assert.equal(errorHint(error), expected.hint);
    if (expected.code) assert.equal((error as { code?: string }).code, expected.code);
    return;
  }
  assert.fail("la promesse aurait dû échouer");
}

describe("signaler", () => {
  test("un membre signale un autre membre : enregistré, invisible pour l'app", async () => {
    const groupId = await createGroup(alice, [bea, chloe]);
    await signInAs(bea);
    await reportContent({
      groupId,
      target: "member",
      targetId: chloe.id,
      reason: "harcelement",
      details: "  des messages blessants  ",
    });

    assert.deepEqual(await reportsAbout(chloe.id), [
      { reason: "harcelement", details: "des messages blessants" },
    ]);
    const { data, error } = await supabase.from("reports").select("id");
    assert.ok(error || (data ?? []).length === 0, "l'app ne relit pas les signalements");
  });

  test("une recette du carnet se signale ; pas celle d'un autre foyer", async () => {
    const groupId = await createGroup(alice, [bea]);
    await signInAs(alice);
    const recipeId = await saveRecipe(groupId, null, draft);
    await signInAs(bea);
    await reportContent({
      groupId,
      target: "recipe",
      targetId: recipeId,
      reason: "inapproprie",
      details: "",
    });
    assert.equal((await reportsAbout(recipeId)).length, 1);

    const danGroupId = await createGroup(dan, []);
    await signInAs(dan);
    const danRecipeId = await saveRecipe(danGroupId, null, draft);
    await signInAs(bea);
    // La recette de Dan, au nom du foyer de Bea : refusée.
    await rejectsWith(
      reportContent({
        groupId,
        target: "recipe",
        targetId: danRecipeId,
        reason: "spam",
        details: "",
      }),
      { hint: "target_not_found" },
    );
    // Le foyer de Dan, où Bea n'est pas : refusé.
    await rejectsWith(
      reportContent({
        groupId: danGroupId,
        target: "recipe",
        targetId: danRecipeId,
        reason: "spam",
        details: "",
      }),
      { code: "42501" },
    );
  });

  test("on ne se signale pas soi-même, ni quelqu'un hors du foyer", async () => {
    const groupId = await createGroup(alice, [bea]);
    await signInAs(bea);
    await rejectsWith(
      reportContent({ groupId, target: "member", targetId: bea.id, reason: "autre", details: "" }),
      { hint: "target_not_found" },
    );
    await rejectsWith(
      reportContent({ groupId, target: "member", targetId: dan.id, reason: "autre", details: "" }),
      { hint: "target_not_found" },
    );
  });

  test("au plus 20 signalements par jour et par personne", async () => {
    const groupId = await createGroup(alice, [chloe]);
    await signInAs(chloe);
    for (let i = 0; i < 20; i++) {
      await reportContent({
        groupId,
        target: "member",
        targetId: alice.id,
        reason: "spam",
        details: "",
      });
    }
    await rejectsWith(
      reportContent({ groupId, target: "member", targetId: alice.id, reason: "spam", details: "" }),
      { hint: "too_many_reports" },
    );
  });
});

describe("retirer un membre", () => {
  test("le responsable retire un membre : il perd l'accès, et l'ancien code ne marche plus", async () => {
    const groupId = await createGroup(alice, [bea]);
    await signInAs(alice);
    const oldCode = (await fetchGroup(groupId)).invite_code;

    const newCode = await removeMember(groupId, bea.id);
    assert.notEqual(newCode, oldCode);
    const detail = await fetchGroup(groupId);
    assert.deepEqual(
      detail.members.map((member) => member.id),
      [alice.id],
    );
    assert.equal(detail.invite_code, newCode);

    await signInAs(bea);
    await assert.rejects(fetchGroup(groupId), "Bea ne voit plus le foyer");
    assert.equal(await joinGroup(oldCode), null, "l'ancien code ne fait plus entrer");
  });

  test("un simple membre ne retire personne, et le responsable ne se retire pas lui-même", async () => {
    const groupId = await createGroup(alice, [bea, chloe]);
    await signInAs(bea);
    await rejectsWith(removeMember(groupId, chloe.id), { code: "42501" });

    await signInAs(alice);
    await rejectsWith(removeMember(groupId, alice.id), { hint: "cannot_remove_self" });
    await rejectsWith(removeMember(groupId, dan.id), { hint: "target_not_found" });
  });
});
