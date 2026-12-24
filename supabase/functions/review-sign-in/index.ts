// review-sign-in : connexion du compte de démonstration des vérificateurs de Google Play.
// Appelée par l'app (src/lib/review-account.ts) sans être connecté, donc sans JWT
// (verify_jwt = false). Ne connaît qu'une adresse (REVIEW_EMAIL) ; le mot de passe est le
// secret REVIEW_PASSWORD du projet (`supabase secrets set`), jamais dans le code. Sans lui,
// la fonction est coupée (projet de dev).
//
// Renvoie un code de connexion à usage unique pour ce seul compte (generateLink, qui crée le
// compte s'il n'existe pas encore) : l'app le vérifie comme un code reçu par email.

import { internalError, json, serviceClient } from "../_shared/server.ts";
import { isReviewEnabled, parseReviewRequest, passwordMatches, REVIEW_EMAIL } from "./review.ts";

// Un mauvais mot de passe attend avant de répondre : les essais en rafale deviennent lents.
const WRONG_PASSWORD_DELAY_MS = 1000;

Deno.serve(async (request) => {
  if (request.method !== "POST") return json(405, { error: "method_not_allowed" });

  const secret = Deno.env.get("REVIEW_PASSWORD");
  if (!isReviewEnabled(secret)) return json(404, { error: "disabled" });

  const review = parseReviewRequest(await request.json().catch(() => null));
  if (!review) return json(400, { error: "invalid_body" });

  if (!passwordMatches(review.password, secret)) {
    await new Promise((resolve) => setTimeout(resolve, WRONG_PASSWORD_DELAY_MS));
    return json(401, { error: "wrong_password" });
  }

  const { data, error } = await serviceClient().auth.admin.generateLink({
    type: "magiclink",
    email: REVIEW_EMAIL,
  });
  if (error || !data.properties?.email_otp) return internalError("Lien du compte de démonstration", error);

  return json(200, { email_otp: data.properties.email_otp });
});
