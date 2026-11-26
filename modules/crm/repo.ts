import { createHash, randomUUID } from "node:crypto";
import { getDb, transaction } from "@/core/db";
import { phoneDigits } from "@/core/validation";
import type { MessageRole, ThreadDetail, ThreadMessage, ThreadSource, ThreadStatus, ThreadSummary } from "./types";

type ThreadRow = {
  id: string;
  source: string;
  status: string;
  note: string;
  created_at: string;
  updated_at: string;
  name: string;
  phone: string;
  email: string;
  last_message: string | null;
};

const statuses = new Set<ThreadStatus>(["new", "in_progress", "done"]);

function asSource(value: string): ThreadSource {
  return value === "lead" ? "lead" : "chat";
}

function asStatus(value: string): ThreadStatus {
  return statuses.has(value as ThreadStatus) ? (value as ThreadStatus) : "new";
}

function asRole(value: string): MessageRole {
  return value === "assistant" ? "assistant" : "user";
}

function toSummary(row: ThreadRow): ThreadSummary {
  return {
    id: row.id,
    source: asSource(row.source),
    status: asStatus(row.status),
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    name: row.name,
    phone: row.phone,
    email: row.email,
    lastMessage: row.last_message ?? "",
  };
}

function upsertContact(input: { name: string; phone: string; email?: string }) {
  const digits = phoneDigits(input.phone);
  if (!digits) throw new Error("Некорректный телефон");

  const now = new Date().toISOString();
  const row = getDb()
    .prepare(
      `INSERT INTO contacts (id, name, phone, phone_digits, email, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(phone_digits) DO UPDATE SET
         name = excluded.name,
         phone = excluded.phone,
         email = CASE WHEN excluded.email <> '' THEN excluded.email ELSE contacts.email END,
         updated_at = excluded.updated_at
       RETURNING id`,
    )
    .get(randomUUID(), input.name.trim(), input.phone.trim(), digits, (input.email ?? "").trim(), now, now) as
    | { id: string }
    | undefined;

  if (!row) throw new Error("Не удалось сохранить контакт");
  return row.id;
}

const idempotencyKeyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SaveLeadResult = { ok: true; threadId: string; replay: boolean } | { ok: false; reason: "conflict" };

function leadHash(lead: { name: string; phone: string; email: string; comment: string }) {
  return createHash("sha256").update(JSON.stringify([lead.name, lead.phone, lead.email, lead.comment])).digest("hex");
}

export function saveLead(
  lead: { name: string; phone: string; email: string; comment: string },
  idempotencyKey?: string,
): SaveLeadResult {
  const key = idempotencyKey && idempotencyKeyPattern.test(idempotencyKey) ? idempotencyKey.toLowerCase() : "";
  return transaction(() => {
    const hash = leadHash(lead);
    if (key) {
      const existing = getDb()
        .prepare(`SELECT thread_id, payload_hash FROM lead_receipts WHERE idempotency_key = ?`)
        .get(key) as { thread_id: string; payload_hash: string } | undefined;
      if (existing) {
        return existing.payload_hash === hash
          ? { ok: true, threadId: existing.thread_id, replay: true }
          : { ok: false, reason: "conflict" };
      }
    }

    const contactId = upsertContact(lead);
    const now = new Date().toISOString();
    const threadId = randomUUID();
    const text = lead.comment.trim() || "Заявка на консультацию без комментария.";

    getDb()
      .prepare(
        `INSERT INTO threads (id, contact_id, source, status, note, created_at, updated_at)
         VALUES (?, ?, 'lead', 'new', '', ?, ?)`,
      )
      .run(threadId, contactId, now, now);
    getDb()
      .prepare(`INSERT INTO messages (id, thread_id, role, content, created_at) VALUES (?, ?, 'user', ?, ?)`)
      .run(randomUUID(), threadId, text, now);
    if (key) {
      getDb()
        .prepare(`INSERT INTO lead_receipts (idempotency_key, payload_hash, thread_id, created_at) VALUES (?, ?, ?, ?)`)
        .run(key, hash, threadId, now);
    }

    return { ok: true, threadId, replay: false };
  });
}

const threadSelect = `
  SELECT t.id, t.source, t.status, t.note, t.created_at, t.updated_at,
         c.name, c.phone, c.email,
         (SELECT content FROM messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC LIMIT 1) AS last_message
  FROM threads t
  JOIN contacts c ON c.id = t.contact_id
`;

export function listThreads(): { threads: ThreadSummary[]; truncated: boolean } {
  const rows = getDb().prepare(`${threadSelect} ORDER BY t.updated_at DESC LIMIT 2001`).all() as unknown as ThreadRow[];
  const truncated = rows.length > 2000;
  return { threads: rows.slice(0, 2000).map(toSummary), truncated };
}

export function listThreadsByIds(ids: string[]): ThreadSummary[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    const key = id.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(id);
    if (unique.length >= 500) break;
  }
  if (unique.length === 0) return [];

  const placeholders = unique.map(() => "?").join(", ");
  const rows = getDb().prepare(`${threadSelect} WHERE t.id IN (${placeholders})`).all(...unique) as unknown as ThreadRow[];
  const byId = new Map(rows.map((row) => [row.id, toSummary(row)]));
  return unique.flatMap((id) => {
    const item = byId.get(id);
    return item ? [item] : [];
  });
}

export function getThread(id: string): ThreadDetail | null {
  const row = getDb().prepare(`${threadSelect} WHERE t.id = ?`).get(id) as ThreadRow | undefined;
  if (!row) return null;

  const messages = getDb()
    .prepare(`SELECT id, role, content, created_at FROM messages WHERE thread_id = ? ORDER BY created_at ASC`)
    .all(id) as Array<{ id: string; role: string; content: string; created_at: string }>;

  return {
    ...toSummary(row),
    messages: messages.map(
      (message): ThreadMessage => ({
        id: message.id,
        role: asRole(message.role),
        content: message.content,
        createdAt: message.created_at,
      }),
    ),
  };
}

export function updateThread(id: string, patch: { status?: string; note?: string }) {
  const current = getThread(id);
  if (!current) return null;

  const status = patch.status && statuses.has(patch.status as ThreadStatus) ? (patch.status as ThreadStatus) : current.status;
  const note = patch.note === undefined ? current.note : patch.note.trim().slice(0, 2000);
  if (status === current.status && note === current.note) return current;

  getDb()
    .prepare(`UPDATE threads SET status = ?, note = ?, updated_at = ? WHERE id = ?`)
    .run(status, note, new Date().toISOString(), id);
  return getThread(id);
}

export function deleteThread(id: string) {
  return transaction(() => {
    const row = getDb().prepare(`SELECT contact_id FROM threads WHERE id = ?`).get(id) as { contact_id: string } | undefined;
    if (!row) return false;

    getDb().prepare(`DELETE FROM messages WHERE thread_id = ?`).run(id);
    getDb().prepare(`DELETE FROM lead_receipts WHERE thread_id = ?`).run(id);
    getDb().prepare(`DELETE FROM threads WHERE id = ?`).run(id);
    const left = getDb().prepare(`SELECT COUNT(*) AS c FROM threads WHERE contact_id = ?`).get(row.contact_id) as { c: number };
    if (left.c === 0) getDb().prepare(`DELETE FROM contacts WHERE id = ?`).run(row.contact_id);
    return true;
  });
}
