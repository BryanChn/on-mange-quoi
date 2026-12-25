// Règles de confidentialité de Sentry, sans React Native (testées avec node). La politique de
// confidentialité promet : ni nom, ni email, ni contenu dans un rapport de plantage. Or les
// requêtes Supabase portent leurs filtres dans l'adresse (« ?profile_id=eq.… »).

type Data = Record<string, unknown>;

function withoutQuery(text: string): string {
  return text.replace(/[?#]\S*/, "");
}

// Les étapes avant une erreur (breadcrumbs) : adresses sans paramètres, et aucun console.*
// (messages libres).
export function withoutContent<T extends { category?: string; data?: Data }>(
  breadcrumb: T,
): T | null {
  if (breadcrumb.category === "console") return null;
  const url = breadcrumb.data?.url;
  if (typeof url !== "string") return breadcrumb;
  return { ...breadcrumb, data: { ...breadcrumb.data, url: withoutQuery(url) } };
}

// Les mesures d'une trace (spans) : le SDK y copie l'adresse sous plusieurs noms (url,
// http.url, url.full) et les paramètres à part (http.query). On nettoie toute valeur qui est
// une adresse, pour ne pas dépendre de ces noms.
export function withoutUrlParams<T extends { op?: string; description?: string; data: object }>(
  span: T,
): T {
  const data = Object.fromEntries(
    Object.entries(span.data)
      .filter(([key]) => !/(^|\.)(query|fragment)$/.test(key))
      .map(([key, value]) => [
        key,
        typeof value === "string" && /^[a-z][a-z0-9+.-]*:\/\//i.test(value)
          ? withoutQuery(value)
          : value,
      ]),
  );
  const isRequest = span.op?.startsWith("http") ?? false;
  return {
    ...span,
    data,
    ...(isRequest && span.description ? { description: withoutQuery(span.description) } : {}),
  };
}
