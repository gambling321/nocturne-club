/**
 * "Direkt zu den Spielen": jumps instantly (no smooth scroll through the whole film,
 * which would trigger frame loading on the way) and moves keyboard focus to the overview.
 */
export function jumpToGames(event?: { preventDefault(): void }) {
  const target = document.getElementById("spiele");
  if (!target) return; // let the plain #spiele link do its job
  event?.preventDefault();
  const html = document.documentElement;
  const previous = html.style.scrollBehavior;
  html.style.scrollBehavior = "auto";
  try {
    target.scrollIntoView({ block: "start" });
  } finally {
    html.style.scrollBehavior = previous;
  }
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  try { target.focus({ preventScroll: true }); } catch { target.focus(); }
}
