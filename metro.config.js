// Metro d'Expo, avec le sérialiseur de Sentry : chaque bundle reçoit un Debug ID qui relie
// une erreur à sa source map (pile d'appels lisible : verify.tsx:94 au lieu de index.bundle).
const { getSentryExpoConfig } = require("@sentry/react-native/metro");

module.exports = getSentryExpoConfig(__dirname);
