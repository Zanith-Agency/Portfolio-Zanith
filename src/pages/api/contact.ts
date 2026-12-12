// Envoi du formulaire de contact (POST /api/contact).
//
// Le formulaire de la page Contact envoie ici ses champs en JSON. On les
// vérifie, puis on envoie un email via l'API de Resend (un simple appel
// HTTP, sans dépendance à installer). L'adresse du visiteur est mise en
// « répondre à » : il suffit de répondre au mail pour lui écrire.
//
// Variables d'environnement (Vercel → Settings → Environment Variables) :
//   RESEND_API_KEY  la clé API Resend (obligatoire)
//   CONTACT_TO      l'adresse qui reçoit les messages (défaut : contact@zanith.be)
//   CONTACT_FROM    l'expéditeur, sur un domaine vérifié dans Resend
//                   (défaut : « Site Zanith <site@zanith.be> »)
//
// Anti-spam simple : un champ piège invisible (« website ») que seuls les
// robots remplissent, et un délai minimal entre l'affichage et l'envoi.

import type { APIRoute } from "astro";

export const prerender = false;

const env = (name: string): string | undefined =>
  (typeof process !== "undefined" ? process.env[name] : undefined) ?? import.meta.env[name];

const SUBJECTS: Record<string, string> = {
  "nouveau-site": "Nouveau site",
  refonte: "Refonte",
  campagne: "Campagne publicitaire",
  autre: "Autre",
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const POST: APIRoute = async ({ request }) => {
  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return json(400, { ok: false, error: "Requête invalide." });
  }

  const text = (key: string, max: number) => String(data[key] ?? "").trim().slice(0, max);
  const name = text("name", 120);
  const email = text("email", 200);
  const subject = text("subject", 40);
  const message = text("message", 5000);

  // Robots : champ piège rempli ou envoi trop rapide → on fait comme si
  // tout s'était bien passé, sans rien envoyer.
  const startedAt = Number(data.startedAt) || 0;
  if (text("website", 200) || (startedAt && Date.now() - startedAt < 2500)) {
    return json(200, { ok: true });
  }

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(400, { ok: false, error: "Merci de remplir votre nom, un email valide et votre message." });
  }

  const apiKey = env("RESEND_API_KEY");
  if (!apiKey) {
    console.error("Contact : RESEND_API_KEY manquante.");
    return json(500, { ok: false, error: "L'envoi n'est pas encore configuré." });
  }

  const subjectLabel = SUBJECTS[subject] ?? "Autre";
  const html = `
    <p><strong>Nom :</strong> ${escapeHtml(name)}</p>
    <p><strong>Email :</strong> ${escapeHtml(email)}</p>
    <p><strong>Sujet :</strong> ${escapeHtml(subjectLabel)}</p>
    <p><strong>Message :</strong></p>
    <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env("CONTACT_FROM") || "Site Zanith <site@zanith.be>",
        to: [env("CONTACT_TO") || "contact@zanith.be"],
        reply_to: email,
        subject: `Contact — ${subjectLabel} — ${name}`,
        html,
        text: `Nom : ${name}\nEmail : ${email}\nSujet : ${subjectLabel}\n\n${message}`,
      }),
    });
    if (!response.ok) {
      console.error("Contact : Resend a refusé l'envoi", response.status, await response.text());
      return json(502, { ok: false, error: "Le message n'a pas pu être envoyé." });
    }
  } catch (error) {
    console.error("Contact : erreur réseau", error);
    return json(502, { ok: false, error: "Le message n'a pas pu être envoyé." });
  }

  return json(200, { ok: true });
};