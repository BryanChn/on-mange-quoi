// Signaler et retirer (migration reports_and_member_removal) : exigé par Google Play pour le
// contenu écrit par les utilisateurs. Un signalement part vers le développeur (table reports,
// invisible pour l'app) ; le responsable d'un foyer peut retirer un membre, ce qui change le
// code d'invitation.
import type { ReportReason, ReportTarget } from "./moderation-rules";
import { supabase } from "./supabase";

export async function reportContent(input: {
  groupId: string;
  target: ReportTarget;
  targetId: string;
  reason: ReportReason;
  details: string;
}): Promise<void> {
  const { error } = await supabase.rpc("report_content", {
    target_group_id: input.groupId,
    kind: input.target,
    target: input.targetId,
    report_reason: input.reason,
    report_details: input.details.trim() === "" ? undefined : input.details,
  });
  if (error) throw error;
}

// Renvoie le nouveau code d'invitation : l'ancien ne fait plus entrer personne.
export async function removeMember(groupId: string, memberId: string): Promise<string> {
  const { data, error } = await supabase.rpc("remove_member", {
    target_group_id: groupId,
    member_id: memberId,
  });
  if (error) throw error;
  return data;
}

export function errorHint(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "hint" in error) {
    const { hint } = error as { hint: unknown };
    return typeof hint === "string" ? hint : undefined;
  }
  return undefined;
}
