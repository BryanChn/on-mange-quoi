// Compte de démonstration pour les vérificateurs de Google Play (Play Console → Sign in
// details) : ils ne peuvent pas lire une boîte mail, donc pas recevoir le code de connexion.
// Pour cette seule adresse, l'écran du code demande un mot de passe ; la fonction
// review-sign-in le compare à un secret rangé dans Supabase (jamais dans le code) et renvoie
// un code de connexion à usage unique, vérifié comme un code reçu par email.
// La connexion par mot de passe de Supabase reste inutilisée : l'ouvrir vaudrait pour toutes
// les adresses (risque de compte créé d'avance avec un mot de passe, voir le journal).
import {
  REVIEW_EMAIL,
  reviewFailureFromStatus,
  type ReviewSignInFailure,
} from "./review-account-rules";
import { supabase } from "./supabase";

export { isReviewEmail, REVIEW_EMAIL } from "./review-account-rules";

export class ReviewSignInError extends Error {
  constructor(readonly reason: ReviewSignInFailure) {
    super(`review_sign_in_${reason}`);
  }
}

export async function signInAsReviewer(password: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke<{ email_otp: string }>("review-sign-in", {
    body: { password },
  });
  if (error) {
    const status = (error as { context?: { status?: number } }).context?.status;
    throw new ReviewSignInError(reviewFailureFromStatus(status));
  }
  if (!data?.email_otp) throw new ReviewSignInError("unexpected");

  const { error: verifyError } = await supabase.auth.verifyOtp({
    email: REVIEW_EMAIL,
    token: data.email_otp,
    type: "email",
  });
  if (verifyError) throw verifyError;
}
