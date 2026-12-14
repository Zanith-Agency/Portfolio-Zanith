// Formulaire de la page Contact (src/pages/contact.astro).
// Vérifie les champs dans le navigateur, puis envoie le message en JSON
// à /api/contact (src/pages/api/contact.ts), qui le transmet par email.
// Un envoi réussi est signalé à Google Tag Manager (événement
// « generate_lead »), seulement si le visiteur a accepté la mesure.
import { trackEvent } from "./consent";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function initContactForm() {
  const form = document.querySelector("[data-contact-form]");
  if (!form || form.dataset.ready) return;
  form.dataset.ready = "true";

  const submit = form.querySelector("[data-contact-submit]");
  const submitLabel = form.querySelector("[data-contact-submit-label]");
  const status = form.querySelector("[data-contact-status]");
  const startedAt = Date.now(); // anti-robots : délai minimal avant l'envoi

  const setStatus = (text, kind = "") => {
    status.textContent = text;
    status.classList.toggle("is-error", kind === "error");
    status.classList.toggle("is-success", kind === "success");
  };

  const fields = {
    name: form.elements.namedItem("name"),
    email: form.elements.namedItem("email"),
    message: form.elements.namedItem("message"),
  };
  Object.values(fields).forEach((field) =>
    field.addEventListener("input", () => field.removeAttribute("aria-invalid"))
  );

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const values = {
      subject: form.elements.namedItem("subject")?.value ?? "autre",
      name: fields.name.value.trim(),
      email: fields.email.value.trim(),
      message: fields.message.value.trim(),
      website: form.elements.namedItem("website").value,
      startedAt,
    };

    // Champs manquants ou email invalide : on les signale
    const invalid = [];
    if (!values.name) invalid.push(fields.name);
    if (!EMAIL.test(values.email)) invalid.push(fields.email);
    if (!values.message) invalid.push(fields.message);
    if (invalid.length) {
      invalid.forEach((field) => field.setAttribute("aria-invalid", "true"));
      invalid[0].focus();
      setStatus("Merci de remplir votre nom, un email valide et votre message.", "error");
      return;
    }

    submit.disabled = true;
    submitLabel.textContent = "Envoi…";
    setStatus("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.error || "Envoi impossible");

            form.reset();
      trackEvent("generate_lead", { form_subject: values.subject });
      setStatus("Merci, votre message est bien parti. Je reviens vers vous rapidement.", "success");
    } catch (error) {
      setStatus(
        "Le message n'a pas pu être envoyé. Réessayez, ou écrivez directement à contact@zanith.be.",
        "error"
      );
    } finally {
      submit.disabled = false;
      submitLabel.textContent = "Envoyer";
    }
  });
}