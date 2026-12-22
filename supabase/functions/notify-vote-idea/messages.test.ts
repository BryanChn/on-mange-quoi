import assert from "node:assert/strict";
import { test } from "node:test";

import { buildVoteIdeaMessages, parseVoteIdeaRequest, voteIdeaBody } from "./messages.ts";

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
