// Logique pure de review-sign-in : testée avec node --test (review.test.ts).

import { safeEqual } from "../_shared/expo-push.ts";

// Copié de l'app (src/lib/review-account-rules.ts) : une Edge Function ne peut pas importer
// le code de l'app. La seule adresse que cette fonction sait connecter.
export const REVIEW_EMAIL = "omq.app+review@gmail.com";

// En dessous, un mot de passe se devinerait : la fonction reste coupée.
export const MIN_SECRET_LENGTH = 16;

export function isReviewEnabled(secret: string | undefined): secret is string {
  return typeof secret === "string" && secret.length >= MIN_SECRET_LENGTH;
}

// Le corps vient de l'app, mais l'URL est publique : on valide tout.
export function parseReviewRequest(body: unknown): { password: string } | null {
  if (typeof body !== "object" || body === null) return null;
  const { password } = body as Record<string, unknown>;
  if (typeof password !== "string" || password.length === 0 || password.length > 200) return null;
  return { password };
}

// Comparaison en temps constant : la durée ne dit rien du nombre de caractères justes.
export function passwordMatches(given: string, secret: string): boolean {
  return safeEqual(given, secret);
}
