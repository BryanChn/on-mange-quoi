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

export function voteIdeaBody(moment: MealMoment): string {
  return `On mange quoi ${moment === "midi" ? "ce midi" : "ce soir"} ? Personne n'a encore lancé le vote.`;
}

// Tous les téléphones du foyer qui gardent « Idée de vote » : personne n'a rien fait, il n'y
// a donc personne à exclure. Le toucher ouvre le foyer (notification-link.ts dans l'app).
export function buildVoteIdeaMessages(
  groupId: string,
  groupName: string,
  moment: MealMoment,
  tokens: string[],
): ExpoMessage[] {
  return [...new Set(tokens)].map((token) => ({
    to: token,
    title: groupName,
    body: voteIdeaBody(moment),
    data: { groupId },
    sound: "default",
    channelId: "default",
    priority: "high",
  }));
}
