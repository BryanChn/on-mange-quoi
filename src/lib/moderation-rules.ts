// Logique pure de la modération (moderation.ts) : testée avec node --test.

// Copié de l'enum report_reason (migration reports_and_member_removal).
export type ReportReason = "inapproprie" | "harcelement" | "spam" | "autre";
export type ReportTarget = "member" | "recipe";

// Dans l'ordre de l'écran Signaler.
export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "inapproprie", label: "Contenu choquant ou inapproprié" },
  { value: "harcelement", label: "Harcèlement ou propos blessants" },
  { value: "spam", label: "Spam ou publicité" },
  { value: "autre", label: "Autre chose" },
];

export const REPORT_DETAILS_MAX = 500;

// Le hint renvoyé par report_content ou remove_member → ce que l'écran doit dire.
export function moderationErrorMessage(hint: string | undefined): string | null {
  if (hint === "too_many_reports") return "Trop de signalements aujourd’hui. Réessaie demain.";
  if (hint === "target_not_found")
    return "Cette personne ou cette recette n’est plus dans le foyer.";
  if (hint === "cannot_remove_self") return "Pour partir, utilise « Quitter le foyer ».";
  return null;
}
