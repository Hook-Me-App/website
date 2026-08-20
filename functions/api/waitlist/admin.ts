// Cloudflare Pages Function — read-only admin view of waitlist signups.
// Gate: Authorization: Bearer <WAITLIST_ADMIN_TOKEN> (Pages secret).
//   GET /api/waitlist/admin                → JSON list
//   GET /api/waitlist/admin?format=csv     → CSV for importing into an email tool

interface Env {
  WAITLIST_KV: KVNamespace;
  WAITLIST_ADMIN_TOKEN?: string;
}

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  if (request.method !== "GET") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const expected = env.WAITLIST_ADMIN_TOKEN;
  if (!expected) {
    return Response.json({ error: "Admin token not configured" }, { status: 503 });
  }
  if (request.headers.get("Authorization") !== `Bearer ${expected}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // walk all KV keys (waitlist entries only — skip the rl: rate-limit buckets)
  const raw: { key: string; value: string }[] = [];
  let cursor: string | undefined;
  for (;;) {
    const page = await env.WAITLIST_KV.list({ cursor });
    for (const key of page.keys) {
      if (key.name.startsWith("rl:")) continue;
      const value = await env.WAITLIST_KV.get(key.name);
      if (value) raw.push({ key: key.name, value });
    }
    if (!page.list_complete) cursor = page.cursor;
    else break;
  }

  const signups = raw
    .map((e) => {
      try {
        return JSON.parse(e.value) as Record<string, unknown>;
      } catch {
        return null;
      }
    })
    .filter((v): v is Record<string, unknown> => v !== null)
    .sort((a, b) =>
      String(a.createdAt ?? "").localeCompare(String(b.createdAt ?? "")),
    );

  if (new URL(request.url).searchParams.get("format") === "csv") {
    const esc = (s: unknown) => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const rows = [
      "name,email,neighborhood,createdAt",
      ...signups.map((s) =>
        [esc(s.name), esc(s.email), esc(s.neighborhood), esc(s.createdAt)].join(","),
      ),
    ];
    return new Response(rows.join("\n"), {
      headers: { "Content-Type": "text/csv; charset=utf-8" },
    });
  }

  return Response.json({ total: signups.length, signups });
};
