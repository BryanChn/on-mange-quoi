// notify-vote-idea : « On mange quoi ce soir ? Personne n'a encore lancé le vote. » à tout le
// foyer. Appelée par send_vote_ideas (pg_cron, 11 h et 18 h), jamais par l'app.

import {
  internalError,
  json,
  reachableTokens,
  rejectUnlessInternal,
  sendPushMessages,
  serviceClient,
} from "../_shared/server.ts";
import { buildVoteIdeaMessages, isOpenVotePast, parseVoteIdeaRequest } from "./messages.ts";

Deno.serve(async (request) => {
  const rejected = rejectUnlessInternal(request);
  if (rejected) return rejected;

  const idea = parseVoteIdeaRequest(await request.json().catch(() => null));
  if (!idea) return json(400, { error: "invalid_body" });

  const supabase = serviceClient();

  // On ne fait confiance qu'à l'identifiant : tout est relu en base.
  const [groupResult, openResult, membersResult] = await Promise.all([
    supabase.from("groups").select("name, kind").eq("id", idea.groupId).maybeSingle(),
    // Un seul vote ouvert possible par foyer (index unique partiel).
    supabase
      .from("vote_sessions")
      .select("created_at, moment")
      .eq("group_id", idea.groupId)
      .eq("status", "open")
      .maybeSingle(),
    supabase.from("group_members").select("profile_id").eq("group_id", idea.groupId),
  ]);
  const readError = [groupResult, openResult, membersResult].find((result) => result.error)?.error;
  if (readError) return internalError("Lecture du foyer", readError);
  if (!groupResult.data || groupResult.data.kind !== "foyer") {
    return json(404, { error: "group_not_found" });
  }
  // Quelqu'un a lancé le vote entre-temps : l'idée ne sert plus. Un vote d'un repas passé,
  // resté ouvert, ne la retient pas : le texte dit de le terminer.
  const openVote = openResult.data;
  const hasPastVote =
    openVote !== null && isOpenVotePast(new Date(openVote.created_at), openVote.moment, new Date());
  if (openVote && !hasPastVote) return json(200, { sent: 0, skipped: "vote_open" });

  let recipients;
  try {
    recipients = await reachableTokens(
      supabase,
      idea.groupId,
      (membersResult.data ?? []).map((member) => member.profile_id),
      "vote_ideas",
    );
  } catch (error) {
    return internalError("Lecture des réglages et des jetons", error);
  }

  const messages = buildVoteIdeaMessages(
    idea.groupId,
    groupResult.data.name,
    idea.moment,
    recipients.map((recipient) => recipient.token),
    hasPastVote,
  );
  return json(200, await sendPushMessages(supabase, messages));
});
