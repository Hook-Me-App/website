// Waitlist form: validation → Turnstile → POST /api/waitlist → success state.
// Graceful mailto fallback only when the endpoint itself is unreachable
// (e.g. local dev without the function); server-side rejections (captcha,
// rate limit, duplicate) show inline messages instead.
// Clickwrap: the consent checkbox must be checked; the acceptance timestamp
// and version are sent and recorded alongside the KV entry.

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: {
        sitekey: string;
        callback?: (token: string) => void;
        "error-callback"?: () => void;
        "expired-callback"?: () => void;
      }) => string;
      getResponse: (widgetId: string) => string;
      reset: (widgetId: string) => void;
    };
  }
}

// Public by design (like a Google Maps key) — the secret lives server-side.
const TURNSTILE_SITEKEY = "0x4AAAAAAESJuWLtHNYQYxGw";
const TERMS_VERSION = "1.0";

export function initWaitlist(): void {
  const form = document.getElementById("waitlist-form") as HTMLFormElement | null;
  if (!form) return;
  const success = document.getElementById("waitlist-success");
  const successText = success?.querySelector("p");
  const fallback = document.getElementById("waitlist-fallback");
  const fallbackLink = document.getElementById("waitlist-mailto") as HTMLAnchorElement | null;
  const errorEl = document.getElementById("waitlist-error") as HTMLElement | null;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const emailInput = form.querySelector<HTMLInputElement>("#wl-email");
  const nameInput = form.querySelector<HTMLInputElement>("#wl-name");
  const neighborhoodSelect = form.querySelector<HTMLSelectElement>("#wl-neighborhood");
  const consentInput = form.querySelector<HTMLInputElement>("#wl-consent");

  let widgetId: string | null = null;
  let turnstileToken = "";

  const showError = (msg: string) => {
    if (!errorEl) return;
    errorEl.textContent = msg;
    errorEl.removeAttribute("hidden");
  };
  const clearError = () => errorEl?.setAttribute("hidden", "");

  // Render the widget as soon as the (async, deferred) script lands.
  // Managed mode auto-executes, so the callback usually fires within a second.
  const tryRender = () => {
    if (widgetId !== null || !window.turnstile) {
      if (!window.turnstile) {
        setTimeout(tryRender, 400);
      }
      return;
    }
    const el = document.getElementById("turnstile-widget");
    if (!el) return;
    widgetId = window.turnstile.render(el, {
      sitekey: TURNSTILE_SITEKEY,
      callback: (t) => {
        turnstileToken = t;
        clearError();
      },
      "expired-callback": () => {
        turnstileToken = "";
      },
      "error-callback": () => {
        turnstileToken = "";
        showError("Security check failed. Please reload and try again.");
      },
    });
  };
  tryRender();

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    form.classList.remove("shake");
    clearError();

    const name = nameInput?.value.trim() ?? "";
    const email = emailInput?.value.trim() ?? "";
    const neighborhood = neighborhoodSelect?.value.trim() ?? "";
    const consent = consentInput?.checked ?? false;

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      form.classList.add("shake");
      (name ? emailInput : nameInput)?.focus();
      return;
    }

    if (!consent) {
      form.classList.add("shake");
      showError("Please agree to the Terms and Privacy Policy to join the waitlist.");
      consentInput?.focus();
      return;
    }

    // Turnstile script not loaded (offline / blocked) or token not ready yet
    if (!window.turnstile || !turnstileToken) {
      showError("Completing security check… please try again in a second.");
      if (window.turnstile && widgetId) window.turnstile.reset(widgetId);
      tryRender();
      return;
    }

    button?.setAttribute("disabled", "");
    if (button) button.textContent = "Joining…";

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          neighborhood,
          turnstileToken,
          consent: true,
          termsVersion: TERMS_VERSION,
          consentAt: new Date().toISOString(),
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const data = (await res.json().catch(() => null)) as { error?: string; already?: boolean } | null;

      if (res.ok) {
        // already:true still lands here — the form just shows the "on the list" state
        if (successText && data?.already) {
          successText.textContent = "You're already on the list. See you in Chicago!";
        }
        form.hidden = true;
        success?.removeAttribute("hidden");
        if (widgetId) window.turnstile?.reset(widgetId);
        return;
      }

      if (res.status === 400 || res.status === 429) {
        // server-side rejection: show why, keep the form, mint a fresh token
        showError(data?.error ?? "Something went wrong. Please try again.");
        turnstileToken = "";
        if (widgetId) window.turnstile?.reset(widgetId);
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch {
      // endpoint unreachable (dev, or the function isn't deployed) → mailto fallback
      if (fallbackLink) {
        const subject = encodeURIComponent("HookMeApp waitlist");
        const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nNeighborhood: ${neighborhood}`);
        fallbackLink.href = `mailto:admin@hookmeapp.com?subject=${subject}&body=${body}`;
      }
      fallback?.removeAttribute("hidden");
    } finally {
      if (button) {
        button.removeAttribute("disabled");
        button.textContent = "Join the waitlist";
      }
    }
  });
}
