// Waitlist form: validation → POST /api/waitlist (Pages Function) → success state.
// Graceful mailto: fallback when the endpoint isn't wired up yet (e.g. local dev).

export function initWaitlist(): void {
  const form = document.getElementById("waitlist-form") as HTMLFormElement | null;
  if (!form) return;
  const success = document.getElementById("waitlist-success");
  const fallback = document.getElementById("waitlist-fallback");
  const fallbackLink = document.getElementById("waitlist-mailto") as HTMLAnchorElement | null;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const emailInput = form.querySelector<HTMLInputElement>("#wl-email");
  const nameInput = form.querySelector<HTMLInputElement>("#wl-name");

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    form.classList.remove("shake");

    const name = nameInput?.value.trim() ?? "";
    const email = emailInput?.value.trim() ?? "";
    const neighborhood =
      (form.querySelector<HTMLSelectElement>("#wl-neighborhood")?.value ?? "").trim();

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      form.classList.add("shake");
      (name ? emailInput : nameInput)?.focus();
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
        body: JSON.stringify({ name, email, neighborhood }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      form.hidden = true;
      success?.removeAttribute("hidden");
    } catch {
      // endpoint not reachable (dev, or not wired yet) → mailto fallback
      if (fallbackLink) {
        const subject = encodeURIComponent("HookMeApp waitlist");
        const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nNeighborhood: ${neighborhood}`);
        fallbackLink.href = `mailto:admin@hookmeapp.com?subject=${subject}&body=${body}`;
      }
      fallback?.removeAttribute("hidden");
      if (button) {
        button.removeAttribute("disabled");
        button.textContent = "Join the waitlist";
      }
    }
  });
}
