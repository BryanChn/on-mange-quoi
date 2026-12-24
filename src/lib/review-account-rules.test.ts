import assert from "node:assert/strict";
import { test } from "node:test";

import { isReviewEmail, reviewFailureFromStatus, REVIEW_EMAIL } from "./review-account-rules.ts";

test("isReviewEmail : seulement l'adresse du vérificateur, casse et espaces ignorés", () => {
  assert.equal(isReviewEmail(REVIEW_EMAIL), true);
  assert.equal(isReviewEmail("  OMQ.App+Review@Gmail.com "), true);
  assert.equal(isReviewEmail("omq.app@gmail.com"), false);
  assert.equal(isReviewEmail("omq.app+review@gmail.com.evil.fr"), false);
  assert.equal(isReviewEmail("x-omq.app+review@gmail.com"), false);
});

test("reviewFailureFromStatus : mauvais mot de passe, fonction coupée, le reste", () => {
  assert.equal(reviewFailureFromStatus(401), "wrong_password");
  assert.equal(reviewFailureFromStatus(404), "disabled");
  assert.equal(reviewFailureFromStatus(500), "unexpected");
  assert.equal(reviewFailureFromStatus(undefined), "unexpected");
});
