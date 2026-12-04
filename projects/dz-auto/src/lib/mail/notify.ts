import type { ContactRequest } from "../repo/requests";
import { REQUEST_TOPICS } from "../repo/requests";

export type NotifyResult = "sent" | "not_configured" | "failed";

export interface MailConfig {
  apiKey?: string;
  from?: string;
  to?: string;
}

export function mailConfig(settingsEmail: string): MailConfig {
  return {
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.MAIL_FROM,
    to: settingsEmail || process.env.NOTIFY_EMAIL || undefined,
  };
}

export function isMailConfigured(c: MailConfig) {
  return Boolean(c.apiKey && c.from && c.to);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

/**
 * Notifie l'administrateur d'une nouvelle demande via l'API Resend (https://resend.com).
 * Sans configuration, la demande reste consultable dans /admin/demandes.
 */
export async function notifyNewRequest(req: ContactRequest, cfg: MailConfig, adminUrl: string): Promise<NotifyResult> {
  if (!isMailConfigured(cfg)) return "not_configured";
  const subject = `Nouvelle demande ZD AUTO — ${REQUEST_TOPICS[req.topic] ?? "Contact"}${req.vehicle_label ? ` : ${req.vehicle_label}` : ""}`;
  const lines: [string, string | null][] = [
    ["Objet", REQUEST_TOPICS[req.topic] ?? req.topic],
    ["Véhicule", req.vehicle_label],
    ["Nom", req.name],
    ["E-mail", req.email],
    ["Téléphone", req.phone],
  ];
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">
<h2 style="margin:0 0 16px">Nouvelle demande reçue sur le site ZD AUTO</h2>
<table cellpadding="6" style="border-collapse:collapse">${lines
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="color:#666">${esc(k)}</td><td><strong>${esc(v!)}</strong></td></tr>`)
    .join("")}</table>
<p style="white-space:pre-wrap;border-left:3px solid #FF6A00;padding-left:12px">${esc(req.message)}</p>
<p><a href="${esc(adminUrl)}">Ouvrir la demande dans l'administration</a></p></div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: cfg.from, to: [cfg.to], reply_to: req.email, subject, html }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
