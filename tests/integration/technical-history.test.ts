// Purge des historiques techniques (migration purge_technical_history) sur la base locale.
// Lancer avec `bash tests/integration/run.sh` (Supabase local démarré).
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

import { joinGroup } from "../../src/lib/groups.ts";
import { cleanUp, createUser, purgeTechnicalHistory, signInAs, type TestUser } from "./fixtures.ts";
import { supabase } from "./supabase-test-client.ts";

let alice: TestUser;

before(async () => {
  alice = await createUser("Alice");
});

after(cleanUp);

const inHours = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000);

describe("purge des historiques techniques", () => {
  test("un essai de code récent reste, il est effacé après un jour", async () => {
    // Vide d'abord les essais laissés par les autres fichiers de test.
    await purgeTechnicalHistory(inHours(25));
    await signInAs(alice);
    assert.equal(await joinGroup("FAUXCODE"), null);

    assert.equal((await purgeTechnicalHistory(inHours(23))).join_attempts, 0);
    assert.equal((await purgeTechnicalHistory(inHours(25))).join_attempts, 1);
  });

  test("les passages des tâches de moins de 7 jours restent", async () => {
    // Une première purge, puis une seconde : ce qui est récent n'est jamais compté.
    await purgeTechnicalHistory(new Date());
    assert.equal((await purgeTechnicalHistory(new Date())).cron_runs, 0);
  });

  test("un membre ne peut pas la lancer", async () => {
    await signInAs(alice);
    const { error } = await supabase.rpc("purge_technical_history");
    assert.equal(error?.code, "42501");
  });
});
