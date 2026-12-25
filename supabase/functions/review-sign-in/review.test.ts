import assert from "node:assert/strict";
import { test } from "node:test";

import { isReviewEnabled, parseReviewRequest, passwordMatches } from "./review.ts";

const SECRET = "un-secret-assez-long-2026";

test("isReviewEnabled : coupée sans secret, ou avec un secret trop court", () => {
  assert.equal(isReviewEnabled(undefined), false);
  assert.equal(isReviewEnabled(""), false);
  assert.equal(isReviewEnabled("court"), false);
  assert.equal(isReviewEnabled(SECRET), true);
});

test("parseReviewRequest : un mot de passe en texte, rien d'autre", () => {
  assert.deepEqual(parseReviewRequest({ password: SECRET }), { password: SECRET });
  assert.equal(parseReviewRequest(null), null);
  assert.equal(parseReviewRequest({}), null);
  assert.equal(parseReviewRequest({ password: "" }), null);
  assert.equal(parseReviewRequest({ password: 1234 }), null);
  assert.equal(parseReviewRequest({ password: "x".repeat(201) }), null);
});

test("passwordMatches : exactement le secret", () => {
  assert.equal(passwordMatches(SECRET, SECRET), true);
  assert.equal(passwordMatches(SECRET + " ", SECRET), false);
  assert.equal(passwordMatches(SECRET.slice(0, -1), SECRET), false);
  assert.equal(passwordMatches("", SECRET), false);
});
