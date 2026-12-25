// Idée de vote (migration vote_ideas) sur la base locale : à 11 h et 18 h, quels foyers la
// reçoivent, et surtout lesquels ne la reçoivent pas. Le texte (notify-vote-idea) est testé à
// part (messages.test.ts) ; ici, sans Vault, call_edge_function ne part pas, on lit la marque
// vote_ideas_sent.
//
// Heure de référence fixe, dans le futur (15 janvier 2030, Paris = UTC+1) : pg_cron tourne
// vraiment sur la base locale, et ses passages (datés d'aujourd'hui) ne touchent jamais 2030.
// Rôles : Alice owner, Bea lance les votes.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import {
  fetchNotificationSettings,
  saveNotificationSetting,
} from "../../src/lib/notification-settings.ts";
import { addProposal, closeSession, startSession } from "../../src/lib/votes.ts";
import {
  cleanUp,
  createGroup,
  createUser,
  sendVoteIdeas,
  setSessionCreatedAt,
  signInAs,
  voteIdeaSent,
  type TestUser,
} from "./fixtures.ts";
import { supabase } from "./supabase-test-client.ts";

let alice: TestUser;
let bea: TestUser;

before(async () => {
  alice = await createUser("Alice");
  bea = await createUser("Bea");
});

after(cleanUp);

const DAY = "2030-01-15";
const parisTime = (day: number, hours: number, minutes = 0) =>
  new Date(Date.UTC(2030, 0, day, hours - 1, minutes));

// Foyer neuf, avec un vote lancé par Bea à `launchedAt`, un plat proposé, clôturé ou non
// (close_session refuse un vote sans plat).
async function foyerWithVote(moment: "midi" | "soir", launchedAt: Date, isClosed = true) {
  const groupId = await createGroup(alice, [bea]);
  await signInAs(bea);
  const sessionId = await startSession(groupId, moment);
  assert.equal(await addProposal(sessionId, "Pizza"), true);
  if (isClosed) await closeSession(sessionId);
  await setSessionCreatedAt(sessionId, launchedAt);
  return groupId;
}

describe("idée de vote", () => {
  test("18 h, rien de lancé pour ce soir : l'idée part pour le foyer", async () => {
    // Un vote il y a 5 jours : le foyer est actif.
    const groupId = await foyerWithVote("soir", parisTime(10, 18));
    assert.ok((await sendVoteIdeas(parisTime(15, 18, 5))) >= 1);
    assert.equal(await voteIdeaSent(groupId, DAY, "soir"), true);
    assert.equal(await voteIdeaSent(groupId, DAY, "midi"), false);
  });

  test("11 h : l'idée du midi", async () => {
    const groupId = await foyerWithVote("soir", parisTime(10, 18));
    await sendVoteIdeas(parisTime(15, 11, 5));
    assert.equal(await voteIdeaSent(groupId, DAY, "midi"), true);
  });

  test("en dehors de 11 h – 11 h 30 et 18 h – 18 h 30 : rien", async () => {
    assert.equal(await sendVoteIdeas(parisTime(15, 17, 50)), 0);
    assert.equal(await sendVoteIdeas(parisTime(15, 18, 30)), 0);
    assert.equal(await sendVoteIdeas(parisTime(15, 14)), 0);
  });

  test("un vote ouvert pour un repas à venir : rien", async () => {
    // Le vote du soir lancé le matin : à 11 h, quelqu'un s'occupe déjà du repas.
    const groupId = await foyerWithVote("soir", parisTime(15, 10), false);
    await sendVoteIdeas(parisTime(15, 11, 5));
    assert.equal(await voteIdeaSent(groupId, DAY, "midi"), false);
  });

  test("le vote de midi resté ouvert ne retient plus l'idée du soir", async () => {
    const groupId = await foyerWithVote("midi", parisTime(15, 10), false);
    await sendVoteIdeas(parisTime(15, 18, 5));
    assert.equal(await voteIdeaSent(groupId, DAY, "soir"), true);
  });

  test("un vote de la veille resté ouvert ne retient plus l'idée du midi", async () => {
    const groupId = await foyerWithVote("soir", parisTime(14, 17), false);
    await sendVoteIdeas(parisTime(15, 11, 5));
    assert.equal(await voteIdeaSent(groupId, DAY, "midi"), true);
  });

  test("le vote du soir déjà lancé aujourd'hui, même décidé : rien", async () => {
    const groupId = await foyerWithVote("soir", parisTime(15, 17));
    await sendVoteIdeas(parisTime(15, 18, 5));
    assert.equal(await voteIdeaSent(groupId, DAY, "soir"), false);
  });

  test("foyer inactif (aucun vote depuis 14 jours) : rien", async () => {
    const groupId = await foyerWithVote("soir", parisTime(1, 18));
    await sendVoteIdeas(parisTime(15, 18, 5));
    assert.equal(await voteIdeaSent(groupId, DAY, "soir"), false);
  });

  test("l'interrupteur « Idée de vote » s'enregistre ; l'app ne lance pas l'envoi", async () => {
    await signInAs(bea);
    await saveNotificationSetting("vote_ideas", false);
    const settings = await fetchNotificationSettings();
    assert.equal(settings.vote_ideas, false);
    assert.equal(settings.votes, true, "les autres interrupteurs ne bougent pas");

    const { error } = await supabase.rpc("send_vote_ideas", {
      reference_time: parisTime(15, 18, 5).toISOString(),
    });
    assert.ok(error, "un membre ne doit pas pouvoir déclencher l'envoi");
  });
});
