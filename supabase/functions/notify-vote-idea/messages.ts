// Logique pure de notify-vote-idea : quel corps accepter, et le texte de l'idée de vote.
// Testée avec node --test (messages.test.ts).

import type { ExpoMessage } from "../_shared/expo-push.ts";

export type MealMoment = "midi" | "soir";

export type VoteIdeaRequest = { groupId: string; moment: MealMoment };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Le corps vient de send_vote_ideas, mais l'URL de la fonction est publique : on valide tout.
export function parseVoteIdeaRequest(body: unknown): VoteIdeaRequest | null {
  if (typeof body !== "object" || body === null) return null;
  const { group_id: groupId, moment } = body as Record<string, unknown>;
  if (typeof groupId !== "string" || !UUID.test(groupId)) return null;
  if (moment !== "midi" && moment !== "soir") return null;
  return { groupId, moment };
}

// Jour (« 2026-12-24 ») et heure à Paris : le serveur tourne en UTC, les repas en heure de Paris.
function parisDayAndHour(date: Date): { day: string; hour: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

// Un vote ouvert dont le repas est passé : lancé un autre jour (Paris), ou pour midi après
// 15 h. Il ne retient plus l'idée de vote (même règle que send_vote_ideas et que l'app,
// isOpenVotePast).
export function isOpenVotePast(createdAt: Date, moment: MealMoment | null, now: Date): boolean {
  const launched = parisDayAndHour(createdAt);
  const current = parisDayAndHour(now);
  if (launched.day !== current.day) return true;
  return moment === "midi" && current.hour >= 15;
}

// hasPastVote : un vote passé est resté ouvert. Le toucher ouvre le foyer, qui le montre :
// on ne dit pas « personne n'a lancé le vote », on dit quoi faire.
export function voteIdeaBody(moment: MealMoment, hasPastVote = false): string {
  const question = `On mange quoi ${moment === "midi" ? "ce midi" : "ce soir"} ?`;
  if (hasPastVote) {
    return `${question} Un ancien vote est resté ouvert : termine-le pour lancer celui ${moment === "midi" ? "de midi" : "du soir"}.`;
  }
  return `${question} Personne n'a encore lancé le vote.`;
}

// Tous les téléphones du foyer qui gardent « Idée de vote » : personne n'a rien fait, il n'y
// a donc personne à exclure. Le toucher ouvre le foyer (notification-link.ts dans l'app).
export function buildVoteIdeaMessages(
  groupId: string,
  groupName: string,
  moment: MealMoment,
  tokens: string[],
  hasPastVote = false,
): ExpoMessage[] {
  return [...new Set(tokens)].map((token) => ({
    to: token,
    title: groupName,
    body: voteIdeaBody(moment, hasPastVote),
    data: { groupId },
    sound: "default",
    channelId: "default",
    priority: "high",
  }));
}
