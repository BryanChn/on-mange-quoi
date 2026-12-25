import * as Sentry from "@sentry/react-native";
import { isRunningInExpoGo } from "expo";
import * as Updates from "expo-updates";

import { withoutContent, withoutUrlParams } from "./sentry-rules";

// Suivi des plantages et des erreurs de l'app Android (Sentry, données hébergées dans l'UE).
// Erreurs et traces seulement : pas de Session Replay, aucun utilisateur attaché aux erreurs.
// Coupé sur le web (sentry.web.ts). Ce qui est retiré des rapports : sentry-rules.ts.
// Le DSN est public (il finit dans l'app) ; sans lui (.env local incomplet), Sentry est coupé.
const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

export function initSentry() {
  Sentry.init({
    dsn,
    enabled: Boolean(dsn),
    // Le canal EAS (preview, production) sépare la bêta de la prod dans Sentry.
    environment: __DEV__ ? "development" : (Updates.channel ?? "inconnu"),
    // Ni adresse IP ni paramètres d'écran. Ne retire pas les filtres des URL : voir plus bas.
    sendDefaultPii: false,
    // Une trace sur dix en vrai usage (quota gratuit), toutes en développement.
    tracesSampleRate: __DEV__ ? 1.0 : 0.1,
    integrations: [
      Sentry.expoRouterIntegration({ enableTimeToInitialDisplay: !isRunningInExpoGo() }),
    ],
    enableNativeFramesTracking: !isRunningInExpoGo(),
    beforeBreadcrumb: (breadcrumb) => withoutContent(breadcrumb),
    beforeSendSpan: (span) => withoutUrlParams(span),
  });
}

export const wrapRootLayout = Sentry.wrap;
export const wrapErrorBoundary = Sentry.wrapExpoRouterErrorBoundary;
