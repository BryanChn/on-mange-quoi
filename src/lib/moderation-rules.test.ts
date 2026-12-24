import assert from "node:assert/strict";
import { test } from "node:test";

import { moderationErrorMessage, REPORT_REASONS } from "./moderation-rules.ts";

test("REPORT_REASONS : les quatre valeurs de l'enum, une fois chacune", () => {
  assert.deepEqual(
    REPORT_REASONS.map((reason) => reason.value),
    ["inapproprie", "harcelement", "spam", "autre"],
  );
});

test("moderationErrorMessage : un texte pour chaque refus prévu, rien pour le reste", () => {
  assert.match(moderationErrorMessage("too_many_reports") ?? "", /demain/);
  assert.match(moderationErrorMessage("target_not_found") ?? "", /plus dans le foyer/);
  assert.match(moderationErrorMessage("cannot_remove_self") ?? "", /Quitter le foyer/);
  assert.equal(moderationErrorMessage(undefined), null);
  assert.equal(moderationErrorMessage("autre_chose"), null);
});
