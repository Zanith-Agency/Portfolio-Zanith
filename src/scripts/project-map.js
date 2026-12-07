// Plan des projets (ProjectMap.astro).
//
// Survoler ou atteindre au clavier une boutique du plan, ou une ligne de
// la légende, allume ce projet dans les deux et affiche sa fiche. Ouvrir
// un projet referme la section en diagonale, puis la page du projet
// s'ouvre avec le mouvement inverse. À l'arrivée, la maquette se
// construit ; sur petit écran, elle défile jusqu'au repère « Vous êtes ici ».

import { playDiagonalExit, markDiagonalTransition } from "./page-transition";

export function initProjectMap() {
  const root = document.querySelector("[data-pmap]");
  if (!root || root.dataset.pmapReady) return;
  root.dataset.pmapReady = "true";

  const items = Array.from(root.querySelectorAll("[data-pmap-store]"));
  const entries = Array.from(root.querySelectorAll(".pmap-item[data-pmap-store]"));
  const card = {
    meta: root.querySelector("[data-pmap-card-meta]"),
    title: root.querySelector("[data-pmap-card-title]"),
    summary: root.querySelector("[data-pmap-card-summary]"),
    pages: root.querySelector("[data-pmap-card-pages]"),
    pagesWrap: root.querySelector("[data-pmap-card-pages-wrap]"),
    link: root.querySelector("[data-pmap-card-link]"),
    label: root.querySelector("[data-pmap-card-link-label]"),
  };

  let active = null;
  let leaving = false;

  const setActive = (slug) => {
    if (!slug || slug === active) return;
    active = slug;
    items.forEach((item) => item.classList.toggle("is-active", item.dataset.pmapStore === slug));

    const entry = entries.find((e) => e.dataset.pmapStore === slug);
    if (!entry) return;
    const here = entry.dataset.here === "true";
    card.meta.textContent = entry.dataset.meta;
    card.title.textContent = entry.dataset.title;
    card.summary.textContent = entry.dataset.summary;
    card.summary.toggleAttribute("hidden", !entry.dataset.summary);
    card.pages.textContent = entry.dataset.pages;
    card.pagesWrap.toggleAttribute("hidden", !entry.dataset.pages);
    card.link.href = entry.dataset.href;
    card.label.textContent = here ? "Vous êtes ici" : `Visiter ${entry.dataset.title}`;
    card.link.classList.toggle("is-disabled", here);
    if (here) card.link.setAttribute("aria-disabled", "true");
    else card.link.removeAttribute("aria-disabled");
  };

  items.forEach((item) => {
    const slug = item.dataset.pmapStore;
    item.addEventListener("mouseenter", () => setActive(slug));
    item.addEventListener("focus", () => setActive(slug));
  });

  // Au départ : le projet suivant
  setActive(root.dataset.initial);

  // Arrivée : la maquette se construit (bâtiments puis enseignes)
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const svg = root.querySelector(".pmap-svg");
  if (!reduced && svg && "IntersectionObserver" in window) {
    root.classList.add("has-build");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          root.classList.add("is-built");
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(svg);
  }

  // Petit écran : le plan défile pour montrer « Vous êtes ici »
  const scroller = root.querySelector("[data-pmap-scroll]");
  const here = root.querySelector("[data-pmap-here]");
  if (scroller && here && scroller.scrollWidth > scroller.clientWidth) {
    const box = here.getBoundingClientRect();
    const frame = scroller.getBoundingClientRect();
    scroller.scrollLeft = box.left - frame.left - frame.width / 2 + box.width / 2;
  }

  // Ouvrir un projet avec la sortie diagonale
  const isModifiedClick = (event) =>
    event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0;

  root.querySelectorAll("[data-pmap-link]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (isModifiedClick(event)) return;
      if (link.classList.contains("is-disabled")) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      if (leaving) return;
      leaving = true;
      // Les liens du plan sont des liens SVG : leur adresse est dans href.baseVal
      const href = typeof link.href === "string" ? link.href : link.getAttribute("href");
      playDiagonalExit(root).then(() => {
        markDiagonalTransition();
        window.location.href = href;
      });
    });
  });

  // Retour arrière : la page peut être restaurée refermée
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    leaving = false;
    root.style.clipPath = "";
  });
}