import assert from "node:assert/strict";
import { test } from "node:test";

import { withoutContent, withoutUrlParams } from "./sentry-rules.ts";

const VOTES = "https://x.supabase.co/rest/v1/votes";

test("étape : une requête garde son adresse mais perd ses filtres", () => {
  assert.deepEqual(
    withoutContent({
      category: "fetch",
      data: { url: `${VOTES}?profile_id=eq.42`, status_code: 500 },
    }),
    { category: "fetch", data: { url: VOTES, status_code: 500 } },
  );
});

test("étape : un fragment d'URL est retiré aussi", () => {
  const cleaned = withoutContent({ data: { url: "https://x.test/page#access_token=abc" } });
  assert.equal(cleaned?.data?.url, "https://x.test/page");
});

test("étape : les messages de console ne partent jamais", () => {
  assert.equal(withoutContent({ category: "console", data: {} }), null);
});

test("étape : sans URL, rien ne change", () => {
  const tap = { category: "touch", data: { label: "Valider" } };
  assert.equal(withoutContent(tap), tap);
});

test("trace : aucun filtre ne reste, quel que soit le nom du champ", () => {
  const cleaned = withoutUrlParams({
    op: "http.client",
    description: `GET ${VOTES}?profile_id=eq.42`,
    data: {
      url: `${VOTES}?profile_id=eq.42`,
      "http.url": `${VOTES}?profile_id=eq.42`,
      "url.full": `${VOTES}?profile_id=eq.42`,
      "http.query": "?profile_id=eq.42",
      "http.fragment": "#abc",
      "http.method": "GET",
      "http.response.status_code": 200,
    },
  });
  assert.doesNotMatch(JSON.stringify(cleaned), /eq\.42|#abc/);
  assert.deepEqual(cleaned, {
    op: "http.client",
    description: `GET ${VOTES}`,
    data: {
      url: VOTES,
      "http.url": VOTES,
      "url.full": VOTES,
      "http.method": "GET",
      "http.response.status_code": 200,
    },
  });
});

test("trace : une navigation garde le nom de l'écran", () => {
  const navigation = {
    op: "navigation",
    description: "group/[id]",
    data: { "route.name": "group/[id]" },
  };
  assert.deepEqual(withoutUrlParams(navigation), navigation);
});
