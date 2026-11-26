import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const dir = mkdtempSync(join(tmpdir(), "fp-"));
process.env.CRM_DB_PATH = join(dir, "crm.sqlite");
process.env.ADMIN_PASSWORD = "correct-horse-battery";
process.env.TRUST_PROXY = "";

const { closeDb } = await import("../core/db.ts");
const { deleteThread, getThread, listThreads, saveLead, updateThread } = await import("../modules/crm/repo.ts");
const { adminPasswordConfigured, passwordMatches } = await import("../core/password.ts");

const lead = { name: "Тест Аудит", phone: "+7 (701) 000-00-01", email: "", comment: "проверка сохранения" };
const key = "11111111-1111-4111-8111-111111111111";

after(() => {
  closeDb();
  rmSync(dir, { recursive: true, force: true });
});

test("password shorter than 12 characters is not accepted", () => {
  assert.equal(passwordMatches("short-pass"), false);
  assert.equal(passwordMatches("correct-horse-battery"), true);
  const previous = process.env.ADMIN_PASSWORD;
  process.env.ADMIN_PASSWORD = "too-short";
  assert.equal(adminPasswordConfigured(), false);
  process.env.ADMIN_PASSWORD = previous;
});

test("the same submission key does not create a second lead", () => {
  const first = saveLead(lead, key);
  const second = saveLead(lead, key);
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  if (!first.ok || !second.ok) return;
  assert.equal(second.replay, true);
  assert.equal(first.threadId, second.threadId);
  assert.equal(listThreads().threads.length, 1);
});

test("a changed submission with the same key is rejected", () => {
  const conflict = saveLead({ ...lead, comment: "другой текст" }, key);
  assert.deepEqual(conflict, { ok: false, reason: "conflict" });
  assert.equal(listThreads().threads.length, 1);
});

test("status change updates the timestamp and delete removes the lead", () => {
  const saved = saveLead(lead, key);
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  const updated = updateThread(saved.threadId, { status: "done", note: "созвон" });
  assert.equal(updated?.status, "done");
  assert.notEqual(updated?.updatedAt, updated?.createdAt);
  assert.equal(deleteThread(saved.threadId), true);
  assert.equal(getThread(saved.threadId), null);
  assert.equal(listThreads().threads.length, 0);
});
