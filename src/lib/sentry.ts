import * as Sentry from "@sentry/react-native";
import { isRunningInExpoGo } from "expo";
import * as Updates from "expo-updates";

// Suivi des plantages et des erreurs (Sentry, données hébergées dans l'UE). Erreurs et traces
// seulement : pas de Session Replay. Aucune donnée personnelle : sendDefaultPii coupé (ni IP
// ni paramètres d'écran), aucun utilisateur attaché aux erreurs.
// Le DSN est public (il finit dans l'app) ; sans lui (.env local incomplet), Sentry est coupé.
const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

export function initSentry() {
  Sentry.init({
    dsn,
    enabled: Boolean(dsn),
    // Le canal EAS (preview, production) sépare la bêta de la prod dans Sentry.
    environment: __DEV__ ? "development" : (Updates.channel ?? "inconnu"),
    sendDefaultPii: false,
    // Une trace sur dix en vrai usage (quota gratuit), toutes en développement.
    tracesSampleRate: __DEV__ ? 1.0 : 0.1,
    integrations: [
      Sentry.expoRouterIntegration({ enableTimeToInitialDisplay: !isRunningInExpoGo() }),
    ],
    enableNativeFramesTracking: !isRunningInExpoGo(),
    beforeBreadcrumb: withoutContent,
  });
}

// Les étapes avant une erreur (breadcrumbs) ne doivent porter aucun contenu, comme promis
// dans la politique de confidentialité : les URL Supabase gardent leur chemin mais perdent
// leurs filtres (« ?label=eq.Lait »), et les console.* (messages libres) sont ignorés.
function withoutContent(breadcrumb: Sentry.Breadcrumb): Sentry.Breadcrumb | null {
  if (breadcrumb.category === "console") return null;
  const url = breadcrumb.data?.url;
  if (typeof url === "string") {
    return { ...breadcrumb, data: { ...breadcrumb.data, url: url.split("?")[0] } };
  }
  return breadcrumb;
}

export const wrapRootLayout = Sentry.wrap;
export const wrapErrorBoundary = Sentry.wrapExpoRouterErrorBoundary;
