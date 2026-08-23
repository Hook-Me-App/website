// Cloudflare Pages Function — waitlist signup.
// Flow: Turnstile verify → per-IP throttle → email dedupe → KV write.
// KV is keyed by (lowercased) email: free dedupe + trivial export via
// /api/waitlist/admin. Clickwrap consent (consent + termsVersion) is required
// and is logged alongside the entry.

interface WaitlistBody {
  name?: string;
  email?: string;
  neighborhood?: string;
  turnstileToken?: string;
  consent?: boolean;
  termsVersion?: string;
  consentAt?: string;
}

interface Env {
  WAITLIST_KV: KVNamespace;
  TURNSTILE_SECRET: string;
}

const SIGNUPS_PER_HOUR_PER_IP = 20;

async function verifyTurnstile(secret: string, token: string, ip: string): Promise<boolean> {
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token, remoteip: ip }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  let body: WaitlistBody;
  try {
    body = (await request.json()) as WaitlistBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase() ?? "";
  const name = body.name?.trim() ?? "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Valid email required" }, { status: 400 });
  }
  if (!name) {
    return Response.json({ error: "Name required" }, { status: 400 });
  }
  if (body.consent !== true) {
    return Response.json({ error: "You must agree to the Terms and Privacy Policy." }, { status: 400 });
  }

  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";

  // 1) Turnstile — fail closed: no secret configured means no signups
  if (!env.TURNSTILE_SECRET) {
    return Response.json({ error: "Captcha not configured" }, { status: 500 });
  }
  const human = await verifyTurnstile(env.TURNSTILE_SECRET, body.turnstileToken ?? "", ip);
  if (!human) {
    return Response.json({ error: "Verification failed. Please try again." }, { status: 400 });
  }

  // 2) Cheap per-IP throttle (hourly bucket in KV; TTL keeps it tidy)
  const hour = Math.floor(Date.now() / 3_600_000);
  const rlKey = `rl:${ip}:${hour}`;
  const used = Number((await env.WAITLIST_KV.get(rlKey)) ?? "0");
  if (used >= SIGNUPS_PER_HOUR_PER_IP) {
    return Response.json({ error: "Too many signups from this address. Try again later." }, { status: 429 });
  }
  await env.WAITLIST_KV.put(rlKey, String(used + 1), { expirationTtl: 7_200 });

  // 3) Dedupe by email
  const existing = await env.WAITLIST_KV.get(email);
  if (existing) {
    return Response.json({ ok: true, already: true, message: "You're already on the list." });
  }

  // 4) Store (no TTL — waitlist entries live until exported)
  // Records clickwrap acceptance so the Terms are enforceable and the Privacy
  // notice-at-collection is documented.
  await env.WAITLIST_KV.put(
    email,
    JSON.stringify({
      name,
      email,
      neighborhood: body.neighborhood?.trim() ?? "",
      createdAt: new Date().toISOString(),
      consent: true,
      termsVersion: body.termsVersion ?? "1.0",
      consentAt: body.consentAt ?? new Date().toISOString(),
      ip,
    }),
  );
  console.log("waitlist-signup", JSON.stringify({ name, email, neighborhood: body.neighborhood, termsVersion: body.termsVersion }));

  return Response.json({ ok: true, message: "You're on the list. See you in Chicago!" });
};
