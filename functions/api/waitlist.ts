// Cloudflare Pages Function — waitlist signup stub.
// The waitlist form in the site posts JSON here. Wire to KV/email/CRM as needed.
// For MVP this validates and echoes success; log to console (visible in Pages logs).

interface WaitlistEntry {
  name: string;
  email: string;
  neighborhood?: string;
}

export const onRequest: PagesFunction = async ({ request, env }) => {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  let body: WaitlistEntry;
  try {
    body = (await request.json()) as WaitlistEntry;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase() ?? "";
  const name = body.name?.trim() ?? "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Valid email required" }, { status: 400 });
  }

  console.log("waitlist-signup", JSON.stringify({ name, email, neighborhood: body.neighborhood }));

  // TODO: persist — e.g. `await env.WAITLIST_KV.put(email, JSON.stringify(body))`
  // and create a KV namespace bound as WAITLIST_KV in the Pages dashboard.

  return Response.json({ ok: true, message: "You're on the list. See you in Chicago!" });
};
