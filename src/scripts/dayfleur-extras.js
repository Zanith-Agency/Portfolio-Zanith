// Contenu interactif de la page Dayfleur (DayfleurExtras.astro) :
// la commande jouable. Fiche produit (7 tiges minimum, message
// personnalisé) → panier « Livraison & créneau » → ce que la commande
// transmet. Démonstration : rien n'est commandé.

const chf = (n) => "CHF " + n.toFixed(2);

export function initDayfleurExtras() {
  document.querySelectorAll("[data-dfl-order]").forEach(initOrder);
}

function initOrder(root) {
  if (root.dataset.ready) return;
  root.dataset.ready = "true";

  const price = Number(root.dataset.price);
  const min = Number(root.dataset.min);
  const max = 99;

  const qtyEl = root.querySelector("[data-qty]");
  const minus = root.querySelector("[data-qty-minus]");
  const plus = root.querySelector("[data-qty-plus]");
  const message = root.querySelector("[data-message]");
  const minNote = root.querySelector("[data-min-note]");
  const add = root.querySelector("[data-add]");

  const line = root.querySelector("[data-line]");
  const lineQty = root.querySelector("[data-line-qty]");
  const lineMessage = root.querySelector("[data-line-message]");
  const modeButtons = Array.from(root.querySelectorAll("[data-mode]"));
  const slotButtons = Array.from(root.querySelectorAll("[data-slot]"));
  const dateInput = root.querySelector("[data-date]");
  const total = root.querySelector("[data-total]");
  const checkout = root.querySelector("[data-checkout]");
  const checkoutLabel = root.querySelector("[data-checkout-label]");

  const recap = {
    item: root.querySelector("[data-r-item]"),
    message: root.querySelector("[data-r-message]"),
    mode: root.querySelector("[data-r-mode]"),
    date: root.querySelector("[data-r-date]"),
    slot: root.querySelector("[data-r-slot]"),
  };

  // Ce qui est sur la fiche, et ce qui est dans le panier
  let qty = min;
  const cart = { qty: min, message: "" };

  // Pas de date passée dans le calendrier
  const today = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  dateInput.min = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

  // ---------- Fiche produit ----------
  let flashTimer = null;
  const flashMin = () => {
    minNote.classList.add("is-flash");
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => minNote.classList.remove("is-flash"), 900);
  };

  const setQty = (value) => {
    if (value < min) {
      flashMin();
      value = min;
    }
    qty = Math.min(max, value);
    qtyEl.textContent = String(qty);
  };

  minus.addEventListener("click", () => setQty(qty - 1));
  plus.addEventListener("click", () => setQty(qty + 1));

  let lineTimer = null;
  add.addEventListener("click", () => {
    cart.qty = qty;
    cart.message = message.value.trim();
    renderCart();
    line.classList.add("is-updated");
    clearTimeout(lineTimer);
    lineTimer = setTimeout(() => line.classList.remove("is-updated"), 900);
  });

  // ---------- Panier ----------
  const checked = (buttons) => buttons.find((b) => b.getAttribute("aria-checked") === "true");
  const radio = (buttons) =>
    buttons.forEach((button) =>
      button.addEventListener("click", () => {
        buttons.forEach((b) => b.setAttribute("aria-checked", String(b === button)));
        renderRecap();
      })
    );
  radio(modeButtons);
  radio(slotButtons);
  dateInput.addEventListener("change", renderRecap);
  dateInput.addEventListener("input", renderRecap);

  let checkoutTimer = null;
  checkout.addEventListener("click", () => {
    checkoutLabel.textContent = "Démonstration · rien n'est commandé";
    clearTimeout(checkoutTimer);
    checkoutTimer = setTimeout(() => (checkoutLabel.textContent = "Passer la commande"), 2200);
  });

  function setValue(el, value) {
    el.textContent = value || "À choisir";
    el.classList.toggle("is-empty", !value);
  }

  function renderCart() {
    lineQty.textContent = `${cart.qty} × ${chf(price)}`;
    lineMessage.textContent = cart.message ? `« ${cart.message} »` : "";
    lineMessage.toggleAttribute("hidden", !cart.message);
    total.textContent = chf(cart.qty * price);
    renderRecap();
  }

  function renderRecap() {
    recap.item.textContent = `${cart.qty} × Roses rouges à la pièce`;
    recap.message.textContent = cart.message ? `« ${cart.message} »` : "Aucun";
    recap.message.classList.toggle("is-empty", !cart.message);

    setValue(recap.mode, checked(modeButtons)?.dataset.name);

    let dateText = "";
    if (dateInput.value) {
      const [y, m, d] = dateInput.value.split("-").map(Number);
      dateText = new Date(y, m - 1, d).toLocaleDateString("fr-CH", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
    setValue(recap.date, dateText);
    setValue(recap.slot, checked(slotButtons)?.dataset.name);
  }

  renderCart();
}