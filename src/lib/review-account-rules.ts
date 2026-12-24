// Logique pure du compte de démonstration (review-account.ts) : testée avec node --test.

// Une sous-adresse de omq.app@gmail.com : la même boîte, une adresse à part.
export const REVIEW_EMAIL = "omq.app+review@gmail.com";

export function isReviewEmail(email: string): boolean {
  return email.trim().toLowerCase() === REVIEW_EMAIL;
}

export type ReviewSignInFailure = "wrong_password" | "disabled" | "unexpected";

// Le statut renvoyé par review-sign-in → ce que l'écran doit dire.
export function reviewFailureFromStatus(status: number | undefined): ReviewSignInFailure {
  if (status === 401) return "wrong_password";
  if (status === 404) return "disabled";
  return "unexpected";
}
