import assert from "node:assert/strict";
import test from "node:test";
import { recallItems, recallRecord, recallResult, validRecall } from "../../frontend/src/recall.js";

const family = { meeting: " Lapangan RW 05 ", contact: "Bude Sari", pickup: "", backup: "Masjid Al-Ikhlas", notes: "bukan kesepakatan" };

test("coba ingat bersama hanya menanyakan kesepakatan yang sudah diisi, berurutan", () => {
  const items = recallItems(family);
  assert.deepEqual(items.map(item => item.key), ["meeting", "contact", "backup"]);
  assert.equal(items[0].answer, "Lapangan RW 05");
  assert.deepEqual(recallItems({}), []);
});

test("hasil baru ada setelah semua kesepakatan ditandai", () => {
  const items = recallItems(family);
  assert.equal(recallResult(items, { meeting: "same", contact: "same" }), null);
  assert.equal(recallResult([], {}), null);
  const result = recallResult(items, { meeting: "same", contact: "different", backup: "same" });
  assert.deepEqual(result, { total: 3, remembered: 2, review: ["contact"] });
});

test("simpan hasil atau tandai untuk dibahas lagi", () => {
  const items = recallItems(family);
  const allSame = recallResult(items, { meeting: "same", contact: "same", backup: "same" });
  const mixed = recallResult(items, { meeting: "different", contact: "same", backup: "different" });
  const at = "2026-12-13T14:00:00.000Z";
  assert.deepEqual(recallRecord(allSame, false, at), { at, total: 3, remembered: 3, review: [] });
  assert.deepEqual(recallRecord(allSame, true, at).review, ["all"]);
  assert.deepEqual(recallRecord(mixed, true, at).review, ["meeting", "backup"]);
  assert.deepEqual(recallRecord(mixed, false, at).review, []);
  assert.equal(validRecall(recallRecord(mixed, true, at)), true);
  for (const bad of [null, {}, { at, total: 0, remembered: 0, review: [] }, { at, total: 2, remembered: 3, review: [] }, { at: "x", total: 1, remembered: 1, review: [] }]) {
    assert.equal(validRecall(bad), false);
  }
});
