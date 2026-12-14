// Consentement cookies (RGPD) + chargement de Google Tag Manager.
//
// Principe : RIEN n'est chargé tant que le visiteur n'a pas accepté.
//   - Le mode « consentement » de Google est réglé sur « refusé » par
//     défaut (voir le <script> dans Layout.astro).
//   - Google Tag Manager n'est chargé qu'après un « oui » à au moins une
//     catégorie. Dans GTM, chaque balise exige son consentement :
//     GA4 → analytics_storage ; Meta Pixel → ad_storage.
//   - Le choix est gardé 6 mois dans le navigateur (localStorage), puis
//     la question est reposée.
//   - Le lien « Gérer les cookies » du pied de page rouvre la carte.
//
// Sans ID GTM (variable PUBLIC_GTM_ID absente), le site ne mesure rien :
// la carte ne s'affiche pas du tout.

const STORAGE_KEY = "zanith:consent";
const VERSION = 1; // à augmenter si les catégories changent (on redemande)
const MAX_AGE = 1000 * 60 * 60 * 24 * 182; // ~6 mois

const readChoice = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || saved.v !== VERSION || Date.now() - saved.date > MAX_AGE) return null;
    return saved;
  } catch {
    return null;
  }
};

const saveChoice = (choice) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...choice, v: VERSION, date: Date.now() }));
  } catch {
    /* navigation privée : le choix vaut pour cette page seulement */
  }
};

// IMPORTANT : Google Tag Manager ne reconnaît une commande « consent »
// que si elle est poussée sous forme d'objet `arguments` (comme le code
// officiel de Google), pas d'un tableau. D'où une fonction classique ici.
function gtag() {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(arguments);
}

let gtmLoaded = false;
const loadGtm = (id) => {
  if (gtmLoaded || !id) return;
  gtmLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
};

const applyChoice = (choice, id) => {
  const state = (granted) => (granted ? "granted" : "denied");
  gtag("consent", "update", {
    analytics_storage: state(choice.analytics),
    ad_storage: state(choice.ads),
    ad_user_data: state(choice.ads),
    ad_personalization: state(choice.ads),
  });
  if (choice.analytics || choice.ads) loadGtm(id);
};

export function initConsent() {
  const root = document.querySelector("[data-consent]");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "true";

  const id = root.dataset.gtmId;
  if (!id) return; // aucun outil de mesure configuré

  const panel = root.querySelector("[data-consent-panel]");
  const toggles = {
    analytics: root.querySelector("[data-consent-toggle='analytics']"),
    ads: root.querySelector("[data-consent-toggle='ads']"),
  };

  const open = (withDetails = false) => {
    const saved = readChoice();
    toggles.analytics.checked = Boolean(saved?.analytics);
    toggles.ads.checked = Boolean(saved?.ads);
    panel.hidden = !withDetails;
    root.hidden = false;
    requestAnimationFrame(() => root.classList.add("is-open"));
  };
  const close = () => {
    root.classList.remove("is-open");
    setTimeout(() => (root.hidden = true), 400);
  };
  const decide = (choice) => {
    saveChoice(choice);
    applyChoice(choice, id);
    close();
  };

  root.querySelectorAll("[data-consent-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.consentAction;
      if (action === "accept") decide({ analytics: true, ads: true });
      else if (action === "refuse") decide({ analytics: false, ads: false });
      else if (action === "details") panel.hidden = !panel.hidden;
      else if (action === "save") decide({ analytics: toggles.analytics.checked, ads: toggles.ads.checked });
    });
  });

  // « Gérer les cookies » (pied de page, mentions légales)
  document.querySelectorAll("[data-consent-open]").forEach((link) => {
    link.hidden = false;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      open(true);
    });
  });

  const saved = readChoice();
  if (saved) {
    applyChoice(saved, id);
    return;
  }

  // Pas encore de choix : on affiche la carte, mais pas par-dessus
  // l'animation d'intro de l'accueil (on attend sa fin).
  const header = document.getElementById("site-header");
  if (header?.classList.contains("is-intro")) {
    const observer = new MutationObserver(() => {
      if (header.classList.contains("is-intro")) return;
      observer.disconnect();
      setTimeout(() => open(false), 600);
    });
    observer.observe(header, { attributes: true, attributeFilter: ["class"] });
  } else {
    setTimeout(() => open(false), 800);
  }
}

// Événement de conversion (ex. formulaire envoyé). Sans consentement,
// GTM n'est pas chargé : l'événement reste dans la page et n'est envoyé
// nulle part.
export function trackEvent(name, params = {}) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...params });
}