// Version web de sentry.ts : Metro prend ce fichier pour le navigateur. Pas de Sentry sur la
// page des invités : il ajoutait 50 % de JavaScript à télécharger, et l'adresse de la page
// (jeton d'invitation, email de l'écran du code) serait partie avec chaque erreur.
//
// Mêmes exports que la version native, typés par elle.
import type * as Native from "./sentry";

export const initSentry: typeof Native.initSentry = () => {};
export const wrapRootLayout: typeof Native.wrapRootLayout = (RootComponent) => RootComponent;
export const wrapErrorBoundary: typeof Native.wrapErrorBoundary = (Boundary) => Boundary;
