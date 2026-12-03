import type { Db } from "../db/client";
import type { ContactInput } from "../validation/schemas";

export type RequestStatus = "new" | "in_progress" | "closed";
export const REQUEST_STATUSES: Record<RequestStatus, string> = {
  new: "Nouvelle",
  in_progress: "En cours",
  closed: "Traitée",
};
export const REQUEST_TOPICS: Record<string, string> = {
  general: "Demande générale",
  vehicle: "Véhicule",
  sell: "Proposition de véhicule",
};

export interface ContactRequest {
  id: string;
  vehicle_id: string | null;
  vehicle_label: string | null;
  vehicle_slug?: string | null;
  topic: "general" | "vehicle" | "sell";
  name: string;
  email: string;
  phone: string | null;
  message: string;
  privacy_consent: boolean;
  consent_at: Date;
  status: RequestStatus;
  notified: boolean;
  created_at: Date;
}

export async function createRequest(db: Db, input: ContactInput & { vehicle_label: string | null }): Promise<ContactRequest> {
  const { rows } = await db.query<ContactRequest>(
    `INSERT INTO contact_requests (vehicle_id, vehicle_label, topic, name, email, phone, message, privacy_consent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, true) RETURNING *`,
    [input.vehicle_id, input.vehicle_label, input.topic, input.name, input.email, input.phone, input.message],
  );
  return rows[0];
}

export async function markNotified(db: Db, id: string) {
  await db.query("UPDATE contact_requests SET notified = true WHERE id = $1", [id]);
}

export async function listRequests(db: Db, opts: { status?: string; limit?: number } = {}): Promise<ContactRequest[]> {
  const params: unknown[] = [];
  let where = "";
  if (opts.status && opts.status in REQUEST_STATUSES) {
    params.push(opts.status);
    where = `WHERE r.status = $1`;
  }
  params.push(opts.limit ?? 500);
  const { rows } = await db.query<ContactRequest>(
    `SELECT r.*, v.slug AS vehicle_slug FROM contact_requests r LEFT JOIN vehicles v ON v.id = r.vehicle_id
     ${where} ORDER BY r.created_at DESC LIMIT $${params.length}`,
    params,
  );
  return rows;
}

export async function getRequest(db: Db, id: string): Promise<ContactRequest | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { rows } = await db.query<ContactRequest>(
    `SELECT r.*, v.slug AS vehicle_slug FROM contact_requests r LEFT JOIN vehicles v ON v.id = r.vehicle_id WHERE r.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function setRequestStatus(db: Db, id: string, status: RequestStatus) {
  const { rowCount } = await db.query("UPDATE contact_requests SET status = $2 WHERE id = $1", [id, status]);
  return rowCount > 0;
}

export async function deleteRequest(db: Db, id: string) {
  const { rowCount } = await db.query("DELETE FROM contact_requests WHERE id = $1", [id]);
  return rowCount > 0;
}

export async function requestStats(db: Db) {
  const { rows } = await db.query<{ total: number; new: number; in_progress: number; last30: number }>(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE status = 'new')::int AS new,
            count(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
            count(*) FILTER (WHERE created_at >= now() - interval '30 days')::int AS last30
     FROM contact_requests`,
  );
  return rows[0];
}

/** RGPD : supprime les demandes plus anciennes que la durée de conservation configurée. */
export async function purgeOldRequests(db: Db, retentionMonths: number): Promise<number> {
  const months = Math.min(Math.max(1, Math.floor(retentionMonths)), 60);
  const { rowCount } = await db.query("DELETE FROM contact_requests WHERE created_at < now() - make_interval(months => $1)", [months]);
  return rowCount;
}
