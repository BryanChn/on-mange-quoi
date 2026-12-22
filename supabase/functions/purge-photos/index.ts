// purge-photos : efface les photos que plus aucune ligne ne référence (foyer supprimé, envoi
// abandonné, retrait raté côté app). Appelée chaque nuit par pg_cron (migration
// purge_orphan_photos), jamais par l'app. La liste vient de orphan_photos, testée en
// intégration ; cette fonction ne fait qu'effacer ce qu'elle renvoie.

import { chunk } from "../_shared/expo-push.ts";
import { internalError, json, rejectUnlessInternal, serviceClient } from "../_shared/server.ts";

// Au plus 1 000 fichiers par passage : on reprend la nuit suivante s'il en reste.
const MAX_PHOTOS_PER_RUN = 1000;
// L'API Storage efface par lots.
const REMOVE_BATCH_SIZE = 100;

Deno.serve(async (request) => {
  const rejected = rejectUnlessInternal(request);
  if (rejected) return rejected;

  const supabase = serviceClient();
  const { data, error } = await supabase.rpc("orphan_photos", { max_count: MAX_PHOTOS_PER_RUN });
  if (error) return internalError("Lecture des photos orphelines", error);

  const byBucket = new Map<string, string[]>();
  for (const { bucket_id, name } of (data ?? []) as { bucket_id: string; name: string }[]) {
    byBucket.set(bucket_id, [...(byBucket.get(bucket_id) ?? []), name]);
  }

  let removed = 0;
  for (const [bucket, names] of byBucket) {
    for (const batch of chunk(names, REMOVE_BATCH_SIZE)) {
      const { error: removeError } = await supabase.storage.from(bucket).remove(batch);
      if (removeError) return internalError(`Effacement dans ${bucket}`, removeError);
      removed += batch.length;
    }
  }

  return json(200, { removed });
});
