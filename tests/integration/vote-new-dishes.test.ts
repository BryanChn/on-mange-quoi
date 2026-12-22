// Nouveaux plats (migration vote_new_dishes) sur la base locale : quels votes entrent dans la
// file, quand elle part, et ce qui n'y entre jamais. Qui reçoit la notification et avec quel
// texte (notify-vote) est testé à part (messages.test.ts) ; ici, sans Vault,
// call_edge_function ne part pas, on lit la file.
//
// Heure de référence fixe, dans le futur (15 janvier 2030, Paris = UTC+1) : pg_cron tourne
// vraiment sur la base locale toutes les 5 min, et une file antidatée dans le passé pourrait
// partir en plein test. Une file datée de 2030 n'est jamais due pour lui.
// Rôles : Alice owner, Bea lance le vote, Chloé propose.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import { addProposal, closeSession, startSession } from "../../src/lib/votes.ts";
import {
  cleanUp,
  createGroup,
  createUser,
  newDishesPendingSince,
  sendNewDishNotices,
  setNewDishesSince,
  signInAs,
  type TestUser,
} from "./fixtures.ts";
import { supabase } from "./supabase-test-client.ts";

let alice: TestUser;
let bea: TestUser;
let chloe: TestUser;

before(async () => {
  alice = await createUser("Alice");
  bea = await createUser("Bea");
  chloe = await createUser("Chloe");
});

after(cleanUp);

const MINUTE = 60 * 1000;
const parisTime = (hours: number, minutes = 0) =>
  new Date(Date.UTC(2030, 0, 15, hours - 1, minutes));

// Vote du soir lancé par Bea avec un plat, puis la file antidatée à `since`.
async function voteWithDish(since: Date) {
  const groupId = await createGroup(alice, [bea, chloe]);
  await signInAs(bea);
  const sessionId = await startSession(groupId, "soir");
  assert.equal(await addProposal(sessionId, "Pizza"), true);
  assert.ok(await newDishesPendingSince(sessionId), "le plat met le vote dans la file");
  await setNewDishesSince(sessionId, since);
  return sessionId;
}

describe("nouveaux plats", () => {
  test("10 min après le premier plat : la file part, une fois", async () => {
    const since = parisTime(18);
    const sessionId = await voteWithDish(since);

    await sendNewDishNotices(new Date(since.getTime() + 5 * MINUTE));
    assert.ok(await newDishesPendingSince(sessionId), "trop tôt : la rafale continue peut-être");

    assert.ok((await sendNewDishNotices(new Date(since.getTime() + 10 * MINUTE))) >= 1);
    assert.equal(await newDishesPendingSince(sessionId), null);
  });

  test("un plat de plus pendant l'attente : la file garde l'heure du premier", async () => {
    const since = parisTime(18);
    const sessionId = await voteWithDish(since);
    await signInAs(chloe);
    assert.equal(await addProposal(sessionId, "Tacos"), true);
    assert.equal(new Date((await newDishesPendingSince(sessionId))!).getTime(), since.getTime());
  });

  test("la nuit (22 h – 8 h) : la file attend le matin", async () => {
    const since = parisTime(21, 55);
    const sessionId = await voteWithDish(since);

    assert.equal(await sendNewDishNotices(parisTime(22, 10)), 0);
    assert.ok(await newDishesPendingSince(sessionId));
  });

  test("vote clôturé : la file est vidée sans rien envoyer", async () => {
    const sessionId = await voteWithDish(parisTime(18));
    await signInAs(bea);
    await closeSession(sessionId);

    await sendNewDishNotices(parisTime(22, 30));
    assert.equal(await newDishesPendingSince(sessionId), null);
  });

  test("l'app ne voit pas la file et ne peut pas l'envoyer", async () => {
    const sessionId = await voteWithDish(parisTime(18));
    await signInAs(chloe);

    const { data } = await supabase
      .from("vote_new_dishes_pending")
      .select("session_id")
      .eq("session_id", sessionId);
    assert.deepEqual(data ?? [], []);

    const { error } = await supabase.rpc("send_new_dish_notices", {
      reference_time: parisTime(18, 30).toISOString(),
    });
    assert.ok(error, "un membre ne doit pas pouvoir déclencher l'envoi");
  });
});
