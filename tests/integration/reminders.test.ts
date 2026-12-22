// Rappel unique (send_vote_reminders, migrations vote_reminders et vote_new_dishes) sur la
// base locale : quels votes du foyer sont relancés, à quelle heure, et jamais deux fois.
// L'envoi lui-même (notify-vote) est testé à part (messages.test.ts) ; ici, sans Vault,
// call_edge_function ne part pas, on lit la marque reminder_sent_at. Les votes des repas à
// plusieurs gardent leur règle (1 h après le lancement) : meals.test.ts.
//
// Heure de référence fixe, le 15 janvier 2025 (Paris = UTC+1) : les sessions des autres
// fichiers de test, créées « maintenant », sont toutes plus récentes et restent hors fenêtre.
// Le moment est toujours donné : sans lui, la base le déduirait de l'heure réelle du test.
// Rôles : Alice owner, Bea lance le vote (organisatrice), Chloé simple membre.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import { addProposal, closeSession, setVote, startSession } from "../../src/lib/votes.ts";
import {
  cleanUp,
  createGroup,
  createUser,
  reminderSentAt,
  sendVoteReminders,
  setSessionCreatedAt,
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
// La base renvoie « 2025-01-15T17:00:00+00:00 » : on compare des instants, pas des textes.
const instant = (value: string | null) => (value === null ? null : new Date(value).getTime());
// 15 janvier 2025 à l'heure de Paris donnée (hiver : UTC+1).
const parisTime = (hours: number, minutes = 0) =>
  new Date(Date.UTC(2025, 0, 15, hours - 1, minutes));

// Groupe neuf, vote lancé par Bea pour ce midi ou ce soir, avec un plat, antidaté.
async function launched(moment: "midi" | "soir", launchedAt: Date) {
  const groupId = await createGroup(alice, [bea, chloe]);
  await signInAs(bea);
  const sessionId = await startSession(groupId, moment);
  assert.equal(await addProposal(sessionId, "Pizza"), true);
  await setSessionCreatedAt(sessionId, launchedAt);
  return sessionId;
}

async function voteForFirstDish(sessionId: string) {
  const { data: proposals, error } = await supabase
    .from("proposals")
    .select("id")
    .eq("session_id", sessionId)
    .limit(1);
  if (error) throw error;
  await setVote(proposals[0].id, true);
}

describe("rappel unique d'un vote du foyer", () => {
  test("ce soir, lancé à 15 h : rappel à 18 h, une seule fois", async () => {
    const sessionId = await launched("soir", parisTime(15));

    await sendVoteReminders(parisTime(17, 50));
    assert.equal(await reminderSentAt(sessionId), null, "pas avant 18 h");

    const at = parisTime(18);
    await sendVoteReminders(at);
    assert.equal(instant(await reminderSentAt(sessionId)), at.getTime());

    // pg_cron repasse 10 min plus tard : la marque ne bouge pas, rien ne repart.
    await sendVoteReminders(new Date(at.getTime() + 10 * MINUTE));
    assert.equal(instant(await reminderSentAt(sessionId)), at.getTime());
  });

  test("ce midi, lancé à 9 h : rappel à 11 h", async () => {
    const sessionId = await launched("midi", parisTime(9));

    await sendVoteReminders(parisTime(10, 50));
    assert.equal(await reminderSentAt(sessionId), null);
    await sendVoteReminders(parisTime(11));
    assert.equal(instant(await reminderSentAt(sessionId)), parisTime(11).getTime());
  });

  test("lancé moins d'une heure avant 18 h : rappel 30 min après le lancement", async () => {
    const sessionId = await launched("soir", parisTime(17, 40));

    await sendVoteReminders(parisTime(18));
    assert.equal(await reminderSentAt(sessionId), null);
    await sendVoteReminders(parisTime(18, 10));
    assert.equal(instant(await reminderSentAt(sessionId)), parisTime(18, 10).getTime());
  });

  test("plus de 2 h après l'heure prévue : plus de rappel", async () => {
    const sessionId = await launched("soir", parisTime(15));
    await sendVoteReminders(parisTime(20, 5));
    assert.equal(await reminderSentAt(sessionId), null);
  });

  test("hors de 10 h – 21 h (heure de Paris) : pas de rappel", async () => {
    const lateSession = await launched("soir", parisTime(20, 45));
    assert.equal(await sendVoteReminders(parisTime(21, 15)), 0);
    assert.equal(await reminderSentAt(lateSession), null);

    assert.equal(await sendVoteReminders(parisTime(9, 30)), 0);
  });

  test("proposer ne suffit pas : relancé tant qu'on n'a pas voté (l'organisatrice ne compte pas)", async () => {
    // Chloé propose sans voter, Alice vote : Chloé est relancée.
    const sessionId = await launched("soir", parisTime(15));
    await signInAs(chloe);
    assert.equal(await addProposal(sessionId, "Tacos"), true);
    await signInAs(alice);
    await voteForFirstDish(sessionId);
    await sendVoteReminders(parisTime(18));
    assert.ok(await reminderSentAt(sessionId), "Chloé n'a pas voté");

    // Alice et Chloé ont voté : personne à relancer.
    const allVoted = await launched("soir", parisTime(15));
    for (const member of [alice, chloe]) {
      await signInAs(member);
      await voteForFirstDish(allVoted);
    }
    await sendVoteReminders(parisTime(18));
    assert.equal(await reminderSentAt(allVoted), null);
  });

  test("vote déjà clôturé : pas de rappel", async () => {
    const sessionId = await launched("soir", parisTime(15));
    await signInAs(bea);
    await closeSession(sessionId);

    await sendVoteReminders(parisTime(18));
    assert.equal(await reminderSentAt(sessionId), null);
  });

  test("l'app ne peut ni lancer les rappels ni écrire la marque", async () => {
    const at = parisTime(18);
    const sessionId = await launched("soir", parisTime(15));
    await signInAs(chloe);

    const { error: rpcError } = await supabase.rpc("send_vote_reminders", {
      reference_time: at.toISOString(),
    });
    assert.ok(rpcError, "un membre ne doit pas pouvoir déclencher les rappels");

    // Écriture directe refusée (droits par colonne) : un membre ne bloque ni ne force un rappel.
    const { error: updateError } = await supabase
      .from("vote_sessions")
      .update({ reminder_sent_at: at.toISOString() })
      .eq("id", sessionId);
    assert.ok(updateError, "un membre ne doit pas pouvoir écrire reminder_sent_at");
    assert.equal(await reminderSentAt(sessionId), null);
  });
});
