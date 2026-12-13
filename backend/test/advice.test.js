import assert from "node:assert/strict";
import test from "node:test";
import { adviceItems, everydayWording, sourceHighlights, withSafetyItems } from "../../frontend/src/advice.js";
import { levelLabel, levelNumber } from "../../frontend/src/level.js";
import { changesFor } from "../notifications.js";

// Teks rekomendasi MAGMA, Semeru 13 Desember 2026 (diawali baris judul).
const semeru = "Rekomendasi\n1. Tidak melakukan aktivitas apapun di sektor tenggara di sepanjang Besuk Kobokan, sejauh 13 km dari puncak (pusat erupsi). Di luar jarak tersebut, masyarakat tidak melakukan aktivitas pada jarak 500 meter dari tepi sungai (sempadan sungai) di sepanjang Besuk Kobokan karena berpotensi terlanda perluasan awan panas hingga jarak 17 km dari puncak dan aliran lahar.\n2. Tidak beraktivitas dalam radius 5 Km dari kawah/puncak Gunung Api Semeru karena rawan terhadap bahaya lontaran batu (pijar).\n3. Mewaspadai potensi awan panas, guguran lava, dan lahar di sepanjang aliran sungai/lembah yang berhulu di puncak Gunung Api Semeru, terutama sepanjang Besuk Kobokan, Besuk Bang, Besuk Kembar, dan Besuk Sat serta potensi lahar pada sungai-sungai kecil yang merupakan anak sungai dari Besuk Kobokan.";

// Teks rekomendasi MAGMA, Merapi 13 Desember 2026.
const merapi = "1. Potensi bahaya saat ini berupa guguran lava dan awanpanas pada sektor selatan-barat daya meliputi Sungai Boyong sejauh maksimal 5 km, Sungai Bedog, Krasak, Bebeng sejauh maksimal 7 km. Pada sektor tenggara meliputi Sungai Woro sejauh maksimal 3 km dan Sungai Gendol 5 km. Sedangkan lontaran material vulkanik bila terjadi letusan eksplosif dapat menjangkau radius 3 km dari puncak.\n2. Data pemantauan menunjukkan suplai magma masih berlangsung yang dapat memicu terjadinya awanpanas guguran di dalam daerah potensi bahaya.\n3. Masyarakat agar tidak melakukan kegiatan apapun di daerah potensi bahaya.\n4. Masyarakat agar mewaspadai bahaya lahar dan awanpanas guguran [ APG ] terutama saat terjadi hujan di seputar Gunung Merapi.\n5. Masyarakat agar mengantisipasi gangguan akibat abu vulkanik dari erupsi Gunung Merapi.\n6. Jika terjadi perubahan aktivitas yang signifikan, maka tingkat aktivitas Gunung Merapi akan segera ditinjau kembali.";

function shown(advice) {
  return sourceHighlights(adviceItems(advice)).map(everydayWording).join("\n");
}

test("judul Rekomendasi bukan butir dan semua batas Semeru tetap tampil", () => {
  const items = adviceItems(semeru);
  assert.equal(items.length, 3);
  assert.ok(!items.some(item => /^rekomendasi$/i.test(item)));
  const text = shown(semeru);
  for (const part of ["13 km", "500 meter", "17 km", "radius 5 Km", "Besuk Kobokan", "Besuk Bang", "Besuk Kembar", "Besuk Sat", "sektor tenggara", "anak sungai"]) {
    assert.ok(text.includes(part), "hilang: " + part);
  }
});

test("ringkasan Merapi menyimpan semua jarak, sungai, dan larangan", () => {
  const text = shown(merapi);
  for (const part of ["Sungai Boyong hingga 5 km", "Bedog", "Krasak", "Bebeng hingga 7 km", "Sungai Woro hingga 3 km", "Sungai Gendol 5 km",
    "radius 3 km", "selatan-barat daya", "sektor tenggara", "tidak berkegiatan", "terutama saat terjadi hujan", "abu vulkanik"]) {
    assert.ok(text.includes(part), "hilang: " + part);
  }
  assert.ok(!text.includes("Data pemantauan"));
});

test("pilihan AI tidak dapat menyembunyikan butir keselamatan", () => {
  const items = adviceItems(semeru);
  assert.deepEqual(withSafetyItems([0], items), [0, 1, 2]);
});

test("tingkat aktivitas memakai label resmi PVMBG", () => {
  assert.equal(levelLabel(3), "Level III (Siaga)");
  assert.equal(levelLabel("1"), "Level I (Normal)");
  assert.equal(levelLabel("II"), "Level II (Waspada)");
  assert.equal(levelLabel("Level IV (Awas)"), "Level IV (Awas)");
  assert.equal(levelNumber("iii"), 3);
  for (const value of [0, 5, 2.5, "", "V", null, undefined]) assert.equal(levelLabel(value), null);
  const result = changesFor({ code: "MER", status: 2, since: "2026-12-12T00:00:00.000Z" }, { value: [{ ga_code: "MER", ga_status: 3 }] }, null);
  assert.deepEqual(result.messages, ["Tingkat aktivitas menurut PVMBG: Level III (Siaga)."]);
});
