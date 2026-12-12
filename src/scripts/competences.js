// Page Compétences (src/pages/competences.astro).
//
// - Le fil du sommaire se remplit au défilement et l'étape en cours
//   s'allume (les précédentes sont marquées comme faites).
// - Les liens du schéma et du sommaire font défiler en douceur jusqu'à
//   l'étape (avec Lenis s'il est actif).
// - Les étapes apparaissent quand elles arrivent à l'écran.

export function initCompetences() {
  const root = document.querySelector("[data-cp]");
  if (!root || root.dataset.cpReady) return;
  root.dataset.cpReady = "true";

  const journey = root.querySelector("[data-cp-journey]");
  const steps = Array.from(root.querySelectorAll("[data-cp-step]"));
  const railItems = Array.from(root.querySelectorAll("[data-cp-rail]"));

  // ---------- Défilement vers une étape ----------
  root.querySelectorAll("[data-cp-goto]").forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      if (window.__lenis) window.__lenis.scrollTo(target, { offset: -40 });
      else target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // ---------- Fil et étape en cours ----------
  let scheduled = false;
  const update = () => {
    scheduled = false;
    const mid = window.innerHeight * 0.45;
    const box = journey.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (mid - box.top) / (box.height - window.innerHeight * 0.5)));
    journey.style.setProperty("--cp-progress", progress.toFixed(3));

    let active = -1;
    steps.forEach((step, index) => {
      if (step.getBoundingClientRect().top < mid) active = index;
    });
    railItems.forEach((item, index) => {
      item.classList.toggle("is-active", index === active);
      item.classList.toggle("is-done", index < active);
    });
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  update();

  // ---------- Apparition des étapes ----------
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) return;
  root.classList.add("has-reveal");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12 }
  );
  steps.forEach((step) => observer.observe(step));
}