import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildVoteIdeaMessages,
  isOpenVotePast,
  parseVoteIdeaRequest,
  voteIdeaBody,
} from "./messages.ts";

const GROUP_ID = "6f1c2a9e-3b4d-4e5f-8a7b-1c2d3e4f5a6b";

test("parseVoteIdeaRequest accepte un foyer et un repas", () => {
  assert.deepEqual(parseVoteIdeaRequest({ group_id: GROUP_ID, moment: "soir" }), {
    groupId: GROUP_ID,
    moment: "soir",
  });
});

test("parseVoteIdeaRequest refuse tout le reste", () => {
  assert.equal(parseVoteIdeaRequest(null), null);
  assert.equal(parseVoteIdeaRequest({ group_id: "pas-un-uuid", moment: "soir" }), null);
  assert.equal(parseVoteIdeaRequest({ group_id: GROUP_ID, moment: "gouter" }), null);
  assert.equal(parseVoteIdeaRequest({ group_id: GROUP_ID }), null);
});

test("le texte dit pour quel repas", () => {
  assert.equal(voteIdeaBody("midi"), "On mange quoi ce midi ? Personne n'a encore lancé le vote.");
  assert.equal(voteIdeaBody("soir"), "On mange quoi ce soir ? Personne n'a encore lancé le vote.");
});

test("tout le foyer, un jeton une seule fois, le toucher ouvre le foyer", () => {
  const messages = buildVoteIdeaMessages(GROUP_ID, "Famille", "soir", [
    "ExponentPushToken[a]",
    "ExponentPushToken[b]",
    "ExponentPushToken[a]",
  ]);
  assert.deepEqual(
    messages.map((message) => message.to),
    ["ExponentPushToken[a]", "ExponentPushToken[b]"],
  );
  assert.equal(messages[0].title, "Famille");
  assert.deepEqual(messages[0].data, { groupId: GROUP_ID });
});

test("un ancien vote resté ouvert : le texte dit de le terminer", () => {
  assert.equal(
    voteIdeaBody("soir", true),
    "On mange quoi ce soir ? Un ancien vote est resté ouvert : termine-le pour lancer celui du soir.",
  );
  assert.equal(
    voteIdeaBody("midi", true),
    "On mange quoi ce midi ? Un ancien vote est resté ouvert : termine-le pour lancer celui de midi.",
  );
  const [message] = buildVoteIdeaMessages(GROUP_ID, "Famille", "midi", ["ExponentPushToken[a]"], true);
  assert.equal(message.body, voteIdeaBody("midi", true));
});

// Heures UTC ; Paris = UTC+1 en hiver, UTC+2 en été.
test("isOpenVotePast : un autre jour à Paris, ou midi après 15 h", () => {
  const launched = new Date("2026-12-24T10:00:00Z"); // 11 h à Paris
  assert.equal(isOpenVotePast(launched, "midi", new Date("2026-12-24T13:59:00Z")), false);
  assert.equal(isOpenVotePast(launched, "midi", new Date("2026-12-24T14:00:00Z")), true);
  assert.equal(isOpenVotePast(launched, "soir", new Date("2026-12-24T17:05:00Z")), false);
  assert.equal(isOpenVotePast(launched, "soir", new Date("2026-12-25T10:05:00Z")), true);
  // 23 h 30 UTC le 24 = 0 h 30 à Paris le 25 : déjà le lendemain.
  assert.equal(isOpenVotePast(launched, "soir", new Date("2026-12-24T23:30:00Z")), true);
  // Été : 13 h UTC = 15 h à Paris.
  assert.equal(
    isOpenVotePast(new Date("2026-07-01T08:00:00Z"), "midi", new Date("2026-07-01T13:00:00Z")),
    true,
  );
});
