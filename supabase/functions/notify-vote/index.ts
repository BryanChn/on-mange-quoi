// notify-vote : envoie les notifications push d'un vote (lancement, résultat, rappel,
// nouveaux plats). Appelée par le trigger notify_vote_session, send_vote_reminders et
// send_new_dish_notices (pg_net), jamais par l'app.

import {
  internalError,
  json,
  reachableTokens,
  rejectUnlessInternal,
  sendPushMessages,
  serviceClient,
} from "../_shared/server.ts";
import {
  buildMessages,
  menuIfLast,
  notificationCategory,
  notifiedProfileIds,
  parseNotifyRequest,
  type MealMode,
  type MenuDish,
  type MessageInput,
  type ProposalSnapshot,
  type VoteTopic,
} from "./messages.ts";

Deno.serve(async (request) => {
  const rejected = rejectUnlessInternal(request);
  if (rejected) return rejected;

  const notify = parseNotifyRequest(await request.json().catch(() => null));
  if (!notify) return json(400, { error: "invalid_body" });

  const supabase = serviceClient();

  // On ne fait confiance qu'à l'identifiant : tout le reste est relu en base.
  const { data: session, error: sessionError } = await supabase
    .from("vote_sessions")
    .select("id, group_id, organizer_id, status, winner_proposal_id, topic, moment")
    .eq("id", notify.sessionId)
    .maybeSingle();
  if (sessionError) return internalError("Lecture de la session", sessionError);
  if (!session) return json(404, { error: "session_not_found" });

  // Vote déjà clôturé avant l'envoi du lancement ou du rappel : prévenir ne servirait plus à rien.
  const expectedStatus = notify.event === "closed" ? "closed" : "open";
  if (session.status !== expectedStatus) return json(200, { sent: 0, skipped: "stale_event" });

  // Rappel et nouveaux plats : les plats, qui les a proposés et cochés, relus à l'envoi.
  const needsProposals = notify.event === "reminder" || notify.event === "new_dishes";
  const [groupResult, organizerResult, winnerResult, membersResult, proposalsResult, noticesResult] = await Promise.all([
    supabase.from("groups").select("name, soiree_mode").eq("id", session.group_id).single(),
    session.organizer_id
      ? supabase.from("profiles").select("display_name").eq("id", session.organizer_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    session.winner_proposal_id
      ? supabase.from("proposals").select("name").eq("id", session.winner_proposal_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase.from("group_members").select("profile_id").eq("group_id", session.group_id),
    needsProposals
      ? supabase
          .from("proposals")
          .select("name, proposed_by, created_at, votes(profile_id, created_at)")
          .eq("session_id", session.id)
      : Promise.resolve({ data: [], error: null }),
    // Nouveaux plats : déjà prévenus pour ce vote, une fois suffit.
    notify.event === "new_dishes"
      ? supabase.from("vote_new_dish_notices").select("profile_id").eq("session_id", session.id)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const readError = [groupResult, organizerResult, winnerResult, membersResult, proposalsResult, noticesResult].find(
    (result) => result.error,
  )?.error;
  if (readError) return internalError("Lecture du groupe", readError);

  // Repas « maison » : le menu n'est annoncé qu'à la fin du dernier vote, avec tous ses plats.
  const mealMode = (groupResult.data!.soiree_mode ?? null) as MealMode | null;
  let menu: MenuDish[] | null = null;
  if (mealMode === "maison" && notify.event === "closed") {
    const { data: votes, error: votesError } = await supabase
      .from("vote_sessions")
      .select("id, topic, status, closed_at, winner:proposals!vote_sessions_winner_fk(name)")
      .eq("group_id", session.group_id);
    if (votesError) return internalError("Lecture du menu", votesError);
    menu = menuIfLast(
      (votes ?? []).map((vote) => ({
        id: vote.id,
        topic: vote.topic as VoteTopic,
        status: vote.status as "open" | "closed",
        closedAt: vote.closed_at,
        winnerName: (vote.winner as { name: string } | null)?.name ?? null,
      })),
      session.id,
    );
  }

  // Seulement ceux qui n'ont pas coupé cette catégorie dans Mon compte.
  const memberIds = (membersResult.data ?? []).map((member) => member.profile_id);
  let recipients;
  try {
    recipients = await reachableTokens(
      supabase,
      session.group_id,
      memberIds,
      notificationCategory(mealMode),
    );
  } catch (error) {
    return internalError("Lecture des réglages et des jetons", error);
  }

  const proposals: ProposalSnapshot[] = (proposalsResult.data ?? []).map((proposal) => ({
    name: proposal.name,
    proposedBy: proposal.proposed_by,
    createdAt: proposal.created_at,
    votes: proposal.votes.map((vote) => ({ profileId: vote.profile_id, createdAt: vote.created_at })),
  }));

  const input: MessageInput = {
    event: notify.event,
    sessionId: session.id,
    groupName: groupResult.data!.name,
    mealMode,
    topic: session.topic as VoteTopic,
    moment: (session.moment ?? null) as "midi" | "soir" | null,
    menu,
    organizerId: session.organizer_id,
    organizerName: organizerResult.data?.display_name ?? null,
    winnerName: winnerResult.data?.name ?? null,
    recipients,
    proposals,
    since: notify.since,
    alreadyNotifiedIds: (noticesResult.data ?? []).map((notice) => notice.profile_id),
  };

  // Noté avant l'envoi : un envoi raté ne doit pas en déclencher un deuxième plus tard.
  if (notify.event === "new_dishes") {
    const notified = notifiedProfileIds(input);
    if (notified.length > 0) {
      const { error } = await supabase
        .from("vote_new_dish_notices")
        .upsert(
          notified.map((profileId) => ({ session_id: session.id, profile_id: profileId })),
          { onConflict: "session_id,profile_id", ignoreDuplicates: true },
        );
      if (error) return internalError("Note des membres prévenus", error);
    }
  }

  return json(200, await sendPushMessages(supabase, buildMessages(input)));
});
