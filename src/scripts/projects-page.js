// Page Projets (src/pages/projets/index.astro) : bascule Plan / Liste.
// Le choix est gardé dans l'adresse (#liste) : un retour arrière depuis
// un projet ramène sur la même vue.

export function initProjectsPage() {
  const root = document.querySelector("[data-pj]");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "true";

  const tabs = Array.from(root.querySelectorAll("[data-pj-tab]"));
  const views = Array.from(root.querySelectorAll("[data-pj-view]"));

  const show = (name, updateUrl = true) => {
    tabs.forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.pjTab === name)));
    views.forEach((view) => (view.hidden = view.dataset.pjView !== name));
    if (updateUrl) history.replaceState(null, "", name === "liste" ? "#liste" : location.pathname);
    // le plan se recalcule (bulle, défilement) une fois visible
    window.dispatchEvent(new Event("resize"));
  };

  tabs.forEach((tab) => tab.addEventListener("click", () => show(tab.dataset.pjTab)));

  // Flèches gauche / droite entre les onglets
  root.querySelector("[role=tablist]")?.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const index = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    const next = tabs[(index + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    next.focus();
    show(next.dataset.pjTab);
  });

  if (location.hash === "#liste") show("liste", false);
}
