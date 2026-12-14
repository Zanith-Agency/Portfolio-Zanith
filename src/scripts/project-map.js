// Plan des projets (ProjectMap.astro).
//
// Dans la section :
//   - survoler une boutique (ou une ligne de la légende) l'allume et
//     affiche sa fiche ; sur ordinateur, une bulle d'info apparaît
//     au-dessus de la boutique et un clic ouvre le projet ;
//   - sur écran tactile, un premier appui ouvre la bulle, le bouton
//     « Visiter » de la bulle ouvre le projet ;
//   - la maquette se construit à l'arrivée ; sur petit écran, elle
//     défile jusqu'au repère « Vous êtes ici ».
// En plein écran (bouton « Explorer le plan ») :
//   - glisser pour se déplacer, molette / pincement / boutons pour
//     zoomer, double-clic pour zoomer sur un point ;
//   - mini-carte avec le cadre de la vue (cliquer ou glisser dessus) ;
//   - liste des projets : un clic vole jusqu'à la boutique ;
//   - un clic sur une boutique ouvre sa bulle.
// Ouvrir un projet referme la section en diagonale, puis la page du
// projet s'ouvre avec le mouvement inverse.

import { playDiagonalExit, markDiagonalTransition } from "./page-transition";

const MIN_ZOOM = 1; // vue d'ensemble
const MAX_ZOOM = 7;

export function initProjectMap() {
  const root = document.querySelector("[data-pmap]");
  if (!root || root.dataset.pmapReady) return;
  root.dataset.pmapReady = "true";

  const board = root.querySelector(".pmap-board");
  const scroller = root.querySelector("[data-pmap-scroll]");
  const svg = root.querySelector("[data-pmap-svg]");
  const items = Array.from(root.querySelectorAll("[data-pmap-store]"));
  const entries = Array.from(root.querySelectorAll(".pmap-item[data-pmap-store]"));
  const entryOf = (slug) => entries.find((e) => e.dataset.pmapStore === slug);
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------- Fiche sous la maquette ----------------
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

  const setActive = (slug) => {
    if (!slug || slug === active) return;
    active = slug;
    items.forEach((item) => item.classList.toggle("is-active", item.dataset.pmapStore === slug));
    root.querySelectorAll("[data-pmap-fly]").forEach((b) => b.classList.toggle("is-active", b.dataset.pmapFly === slug));

    const entry = entryOf(slug);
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

  // ---------------- Bulle d'information ----------------
  const bubble = root.querySelector("[data-pmap-bubble]");
  const bubbleEls = {
    meta: bubble.querySelector("[data-pmap-bubble-meta]"),
    title: bubble.querySelector("[data-pmap-bubble-title]"),
    summary: bubble.querySelector("[data-pmap-bubble-summary]"),
    link: bubble.querySelector("[data-pmap-bubble-link]"),
    label: bubble.querySelector("[data-pmap-bubble-label]"),
  };
  let bubbleSlug = null;
  let hideTimer = null;

  // Point d'accroche : l'enseigne de la boutique dans la maquette
  const anchorOf = (slug) =>
    svg.querySelector(`.pmap-shop-sign[data-pmap-store="${slug}"]`) ||
    svg.querySelector(`.pmap-shop[data-pmap-store="${slug}"]`);

  const placeBubble = () => {
    if (!bubbleSlug) return;
    const anchor = anchorOf(bubbleSlug);
    if (!anchor) return;
    const a = anchor.getBoundingClientRect();
    const b = board.getBoundingClientRect();
    const width = bubble.offsetWidth;
    const centre = a.left + a.width / 2 - b.left;
    const left = Math.min(Math.max(centre, width / 2 + 8), b.width - width / 2 - 8);
    bubble.style.left = `${left}px`;
    bubble.style.top = `${a.top - b.top}px`;
    bubble.style.setProperty("--arrow", `${width / 2 + (centre - left)}px`);
    // hors de la vue : on la cache
    const outside = a.bottom < b.top || a.top > b.bottom || a.right < b.left || a.left > b.right;
    bubble.style.visibility = outside ? "hidden" : "";
  };

  const showBubble = (slug) => {
    const entry = entryOf(slug);
    if (!entry) return;
    clearTimeout(hideTimer);
    bubbleSlug = slug;
    const here = entry.dataset.here === "true";
    bubbleEls.meta.textContent = entry.dataset.meta;
    bubbleEls.title.textContent = entry.dataset.title;
    bubbleEls.summary.textContent = entry.dataset.summary;
    bubbleEls.link.href = entry.dataset.href;
    bubbleEls.label.textContent = here ? "Vous êtes ici" : "Visiter le projet";
    bubbleEls.link.classList.toggle("is-disabled", here);
    const sector = entry.closest(".pmap-sector");
    bubble.style.setProperty("--sector", sector ? getComputedStyle(sector).getPropertyValue("--sector") : "");
    bubble.hidden = false;
    placeBubble();
  };
  const hideBubble = () => {
    bubble.hidden = true;
    bubbleSlug = null;
  };
  const hideBubbleSoon = () => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideBubble, 180);
  };

  bubble.querySelector("[data-pmap-bubble-close]").addEventListener("click", hideBubble);
  bubble.addEventListener("mouseenter", () => clearTimeout(hideTimer));
  bubble.addEventListener("mouseleave", () => {
    if (canHover && !board.classList.contains("is-full")) hideBubbleSoon();
  });
  scroller.addEventListener("scroll", () => !board.classList.contains("is-full") && hideBubble(), { passive: true });
  // Un appui ailleurs que sur la bulle ou une boutique la referme
  document.addEventListener("pointerdown", (event) => {
    if (bubble.hidden) return;
    if (event.target.closest(".pmap-bubble, .pmap-shop, .pmap-shop-sign, [data-pmap-fly], [data-pmap-zoom]")) return;
    // en plein écran, un appui sur la maquette peut être le début d'un glisser
    if (board.classList.contains("is-full") && scroller.contains(event.target)) return;
    hideBubble();
  });
  scroller.addEventListener("click", (event) => {
    if (!board.classList.contains("is-full") || dragged || bubble.hidden) return;
    if (event.target.closest(".pmap-bubble, .pmap-shop, .pmap-shop-sign")) return;
    hideBubble();
  });
  window.addEventListener("resize", placeBubble);

  // ---------------- Survol ----------------
  items.forEach((item) => {
    const slug = item.dataset.pmapStore;
    const inMap = svg.contains(item);
    item.addEventListener("mouseenter", () => {
      setActive(slug);
      if (inMap && canHover && !board.classList.contains("is-full")) showBubble(slug);
    });
    item.addEventListener("mouseleave", () => {
      if (inMap && canHover && !board.classList.contains("is-full")) hideBubbleSoon();
    });
    item.addEventListener("focus", () => setActive(slug));
  });

  // Au départ : le projet suivant
  setActive(root.dataset.initial);

  // ---------------- Arrivée : la maquette se construit ----------------
  if (!reduced && "IntersectionObserver" in window) {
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

  // Petit écran : la maquette défile jusqu'à « Vous êtes ici »
  const here = root.querySelector("[data-pmap-here]");
  const scrollToHere = () => {
    if (!here || scroller.scrollWidth <= scroller.clientWidth) return;
    const box = here.getBoundingClientRect();
    const frame = scroller.getBoundingClientRect();
    scroller.scrollLeft += box.left - frame.left - frame.width / 2 + box.width / 2;
  };
  scrollToHere();

  // ---------------- Ouvrir un projet ----------------
  let leaving = false;
  let dragged = false; // un glisser n'est pas un clic
  const isModifiedClick = (event) => event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0;

  root.querySelectorAll("[data-pmap-link]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (isModifiedClick(event)) return;
      event.preventDefault();
      if (dragged || leaving || link.classList.contains("is-disabled")) return;

      // Dans la maquette : sur tactile ou en plein écran, le clic ouvre
      // d'abord la bulle (le bouton « Visiter » de la bulle ouvre le projet)
      const slug = link.dataset.pmapStore;
      if (slug && svg.contains(link) && (!canHover || board.classList.contains("is-full"))) {
        setActive(slug);
        showBubble(slug);
        return;
      }

      leaving = true;
      const href = typeof link.href === "string" ? link.href : link.getAttribute("href");
      const target = board.classList.contains("is-full") ? board : root;
      playDiagonalExit(target).then(() => {
        markDiagonalTransition();
        window.location.href = href;
      });
    });
  });

  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    leaving = false;
    root.style.clipPath = "";
    board.style.clipPath = "";
  });

  // ================= Plein écran =================
  const openButton = root.querySelector("[data-pmap-open]");
  const ui = root.querySelector("[data-pmap-full-ui]");
  const mini = root.querySelector("[data-pmap-mini]");
  const miniView = root.querySelector("[data-pmap-mini-view]");
  const base = svg.viewBox.baseVal;
  const home = { x: base.x, y: base.y, w: base.width, h: base.height }; // vue d'ensemble
  let view = { ...home };
  let isFull = false;
  let lastFocus = null;
  let tween = null;

  const applyView = () => {
    svg.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
    updateMini();
    placeBubble();
  };

  // Garde le centre de la vue dans la maquette
  const clampView = (v) => {
    const w = Math.min(home.w, Math.max(home.w / MAX_ZOOM, v.w));
    const h = (w / home.w) * home.h;
    const cx = Math.min(home.x + home.w, Math.max(home.x, v.x + v.w / 2));
    const cy = Math.min(home.y + home.h, Math.max(home.y, v.y + v.h / 2));
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  };

  // Point de l'écran → coordonnées de la maquette
  const toScene = (clientX, clientY) => {
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  };

  // Zoom autour d'un point de la maquette (il reste sous le curseur)
  const zoomAt = (factor, px, py) => {
    const w = Math.min(home.w / MIN_ZOOM, Math.max(home.w / MAX_ZOOM, view.w / factor));
    const k = w / view.w;
    view = clampView({ x: px - (px - view.x) * k, y: py - (py - view.y) * k, w, h: view.h * k });
    applyView();
  };

  // Déplacement animé de la vue
  const flyTo = (target, duration = reduced ? 0 : 650) => {
    cancelAnimationFrame(tween);
    const from = { ...view };
    const to = clampView(target);
    const start = performance.now();
    const step = (now) => {
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      view = {
        x: from.x + (to.x - from.x) * e,
        y: from.y + (to.y - from.y) * e,
        w: from.w + (to.w - from.w) * e,
        h: from.h + (to.h - from.h) * e,
      };
      applyView();
      if (t < 1) tween = requestAnimationFrame(step);
    };
    tween = requestAnimationFrame(step);
  };

  // Vue centrée sur une boutique
  const flyToShop = (slug) => {
    const shop = svg.querySelector(`.pmap-shop[data-pmap-store="${slug}"]`);
    if (!shop) return;
    const b = shop.getBBox();
    const w = Math.max(b.width * 2.6, home.w / MAX_ZOOM);
    const h = (w / home.w) * home.h;
    flyTo({ x: b.x + b.width / 2 - w / 2, y: b.y + b.height / 2 - h / 2 - h * 0.08, w, h });
    setActive(slug);
    setTimeout(() => showBubble(slug), reduced ? 0 : 680);
  };

  // Mini-carte : cadre de la partie visible
  const updateMini = () => {
    if (!isFull) return;
    const frame = svg.getBoundingClientRect();
    const a = toScene(frame.left, frame.top);
    const b = toScene(frame.right, frame.bottom);
    miniView.setAttribute("x", a.x);
    miniView.setAttribute("y", a.y);
    miniView.setAttribute("width", b.x - a.x);
    miniView.setAttribute("height", b.y - a.y);
  };
  const miniToScene = (event) => {
    const point = mini.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(mini.getScreenCTM().inverse());
  };
  let miniDrag = false;
  const centreOn = (p) => {
    view = clampView({ x: p.x - view.w / 2, y: p.y - view.h / 2, w: view.w, h: view.h });
    applyView();
  };
  mini.addEventListener("pointerdown", (event) => {
    miniDrag = true;
    mini.setPointerCapture(event.pointerId);
    cancelAnimationFrame(tween);
    centreOn(miniToScene(event));
  });
  mini.addEventListener("pointermove", (event) => miniDrag && centreOn(miniToScene(event)));
  mini.addEventListener("pointerup", () => (miniDrag = false));

  // Glisser (un doigt / souris) et pincer (deux doigts)
  const pointers = new Map();
  let pinch = null;
  let start = null;

  scroller.addEventListener("pointerdown", (event) => {
    if (!isFull) return;
    if (event.target.closest(".pmap-bubble")) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    cancelAnimationFrame(tween);
    dragged = false;
    start = { x: event.clientX, y: event.clientY };
    if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      pinch = { dist: Math.hypot(p1.x - p2.x, p1.y - p2.y) };
    }
  });
  scroller.addEventListener("pointermove", (event) => {
    if (!isFull || !pointers.has(event.pointerId)) return;
    const prev = pointers.get(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.size === 2 && pinch) {
      const [p1, p2] = [...pointers.values()];
      const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      const mid = toScene((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
      zoomAt(dist / pinch.dist, mid.x, mid.y);
      pinch.dist = dist;
      dragged = true;
      return;
    }
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) {
      if (!dragged) {
        // premier mouvement réel : on capture le pointeur pour suivre le glisser
        dragged = true;
        scroller.setPointerCapture(event.pointerId);
        scroller.classList.add("is-dragging");
      }
    }
    if (!dragged) return;
    const scale = 1 / svg.getScreenCTM().a;
    view = clampView({ x: view.x - (event.clientX - prev.x) * scale, y: view.y - (event.clientY - prev.y) * scale, w: view.w, h: view.h });
    applyView();
  });
  const endPointer = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    if (!pointers.size) {
      scroller.classList.remove("is-dragging");
      setTimeout(() => (dragged = false), 0); // laisse le clic voir qu'on a glissé
    }
  };
  scroller.addEventListener("pointerup", endPointer);
  scroller.addEventListener("pointercancel", endPointer);

  scroller.addEventListener(
    "wheel",
    (event) => {
      if (!isFull) return;
      event.preventDefault();
      cancelAnimationFrame(tween);
      const p = toScene(event.clientX, event.clientY);
      zoomAt(Math.exp(-event.deltaY * 0.0015), p.x, p.y);
    },
    { passive: false }
  );
  scroller.addEventListener("dblclick", (event) => {
    if (!isFull || event.target.closest("a")) return;
    const p = toScene(event.clientX, event.clientY);
    const w = Math.max(home.w / MAX_ZOOM, view.w / 2);
    flyTo({ x: p.x - w / 2, y: p.y - ((w / home.w) * home.h) / 2, w, h: (w / home.w) * home.h }, 400);
  });

  // Boutons de zoom
  root.querySelectorAll("[data-pmap-zoom]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.pmapZoom;
      const cx = view.x + view.w / 2;
      const cy = view.y + view.h / 2;
      if (action === "in" || action === "out") {
        const k = action === "in" ? 1 / 1.6 : 1.6;
        const w = view.w * k;
        const h = view.h * k;
        flyTo({ x: cx - w / 2, y: cy - h / 2, w, h }, 300);
      } else if (action === "fit") {
        hideBubble();
        flyTo(home);
      } else if (action === "here") {
        const current = root.querySelector(".pmap-item.is-here")?.dataset.pmapStore;
        if (current) flyToShop(current);
        else if (here) {
          // pas de projet affiché : le repère est à l'entrée
          const b = here.getBBox();
          const w = home.w / 3;
          const h = (w / home.w) * home.h;
          flyTo({ x: b.x + b.width / 2 - w * 0.3, y: b.y + b.height / 2 - h / 2, w, h });
        }
      }
    });
  });

  // Liste des projets
  root.querySelectorAll("[data-pmap-fly]").forEach((button) => {
    button.addEventListener("click", () => flyToShop(button.dataset.pmapFly));
  });

  // Ouvrir / fermer
  const keydown = (event) => {
    if (event.key === "Escape") {
      if (!bubble.hidden) hideBubble();
      else closeFull();
    } else if (event.key === "+" || event.key === "=") {
      zoomAt(1.4, view.x + view.w / 2, view.y + view.h / 2);
    } else if (event.key === "-") {
      zoomAt(1 / 1.4, view.x + view.w / 2, view.y + view.h / 2);
    }
  };

  const openFull = () => {
    if (isFull) return;
    isFull = true;
    lastFocus = document.activeElement;
    hideBubble();
    board.classList.add("is-full");
    ui.hidden = false;
    window.__lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    view = { ...home };
    // Écran en hauteur (téléphone) : on part déjà zoomé sur « Vous êtes ici »
    if (window.innerHeight > window.innerWidth && here) {
      const box = here.getBBox();
      const w = home.w / 2.6;
      const h = (w / home.w) * home.h;
      view = clampView({ x: box.x + box.width / 2 - w / 2, y: box.y + box.height / 2 - h / 2, w, h });
    }
    applyView();
    document.addEventListener("keydown", keydown);
    root.querySelector("[data-pmap-close]").focus();
  };
  const closeFull = () => {
    if (!isFull) return;
    isFull = false;
    cancelAnimationFrame(tween);
    hideBubble();
    board.classList.remove("is-full");
    ui.hidden = true;
    view = { ...home };
    svg.setAttribute("viewBox", `${home.x} ${home.y} ${home.w} ${home.h}`);
    window.__lenis?.start();
    document.documentElement.style.overflow = "";
    document.removeEventListener("keydown", keydown);
    scrollToHere();
    lastFocus?.focus?.({ preventScroll: true });
  };

  openButton.addEventListener("click", openFull);
  root.querySelector("[data-pmap-close]").addEventListener("click", closeFull);
}