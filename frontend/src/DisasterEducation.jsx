import React from "react";

const handbook = {
  label: "Buku saku menghadapi bencana · BNPB",
  url: "https://bnpb.go.id/storage/app/media/Buku%20BNPB/Buku%20Saku%20Bencana%20BNPB.pdf",
};

export const guides = {
  gempa: {
    name: "Gempa bumi",
    field: "pickup",
    question: "Gempa terjadi saat jam sekolah. Setelah semua berada di tempat aman, siapa yang boleh menjemput sesuai prosedur sekolah?",
    before: [
      "Bersama keluarga, cari meja kokoh untuk berlindung di setiap ruangan. Kenali tangga darurat di sekolah atau gedung tempatmu beraktivitas.",
      "Simpan barang berat di rak bawah. Minta bantuan orang dewasa untuk mengikat lemari tinggi ke dinding.",
    ],
    during: [
      "Di dalam ruangan, merunduklah, lindungi kepala dan leher di bawah meja kokoh, lalu pegang kaki meja sampai guncangan berhenti.",
      "Di luar ruangan, jauhi dinding bangunan, pohon, dan tiang listrik. Cari tempat terbuka.",
    ],
    after: [
      "Setelah guncangan reda, keluar melalui tangga jika jalurnya aman. Waspadai gempa susulan dan hindari bangunan yang rusak.",
      "Jika berada di pesisir dan guncangannya kuat atau lama, segera menuju tempat tinggi melalui jalur evakuasi tsunami tanpa menunggu sirene.",
    ],
    sources: [
      { label: "Antisipasi gempa bumi · BMKG", url: "https://www.bmkg.go.id/gempabumi/mitigasi/antisipasi-gempabumi" },
      { label: "Kesiapsiagaan tsunami · BMKG", url: "https://gaia.bmkg.go.id/edukasi-mkg/panduan-kesiapsiagaan-gempabumi-tsunami-dan-sistem-peringatan-dini-bmkg" },
    ],
  },
  erupsi: {
    name: "Erupsi gunung api",
    field: "contact",
    question: "Saat evakuasi erupsi, keluarga kalian tiba di dua pengungsian berbeda. Siapa yang kalian sepakati sebagai penghubung untuk saling berkabar?",
    before: [
      "Kenali kawasan rawan di sekitar gunung dan jalur menuju tempat pengungsian. Periksa rekomendasi PVMBG untuk gunung di daerahmu.",
      "Siapkan masker dan kacamata pelindung di dalam tas siaga keluarga.",
    ],
    during: [
      "Jika ada perintah evakuasi, segera ikuti rute petugas. Jauhi lembah dan alur sungai yang berhulu di gunung.",
      "Saat hujan abu di tempat perlindungan, tutup pintu dan jendela. Gunakan masker dan kacamata pelindung jika harus berada di luar.",
    ],
    after: [
      "Tunggu izin petugas sebelum pulang. Saat hujan, jauhi bantaran sungai karena lahar masih dapat mengalir setelah letusan.",
    ],
    sources: [handbook],
  },
  banjir: {
    name: "Banjir",
    field: "backup",
    question: "Jalan ke titik kumpul utama tergenang banjir. Titik cadangan mana yang bisa kalian capai dengan aman tanpa menyeberangi genangan?",
    before: [
      "Tentukan rute ke tempat yang lebih tinggi. Simpan dokumen dalam wadah kedap air dan siapkan air minum bersih.",
    ],
    during: [
      "Saat air mulai naik, gunakan jalur yang masih aman menuju tempat tinggi. Hindari menyeberangi arus dengan berjalan kaki maupun berkendara.",
      "Jauhi kabel yang jatuh dan peralatan listrik yang terkena air.",
    ],
    after: [
      "Pulang setelah petugas menyatakan aman. Hindari genangan dan gunakan air bersih untuk minum karena air banjir dapat tercemar.",
    ],
    sources: [handbook],
  },
  longsor: {
    name: "Tanah longsor",
    field: "backup",
    question: "Longsor menutup akses ke titik kumpul utama. Di mana titik cadangan yang bisa dicapai tanpa mendekati lereng atau melewati timbunan longsor?",
    before: [
      "Kenali rute menjauh dari lereng. Jika retakan tanah melebar atau pohon mulai miring, tinggalkan area dan laporkan dari tempat aman.",
    ],
    during: [
      "Jika terdengar gemuruh dari lereng atau tanah mulai bergerak, segera menjauh dari jalur longsoran menuju tempat terbuka yang aman.",
    ],
    after: [
      "Tetap jauh dari lereng dan timbunan longsor, terutama saat hujan. Beri tahu petugas jika ada orang yang belum ditemukan.",
      "Tunggu arahan petugas sebelum kembali karena longsor susulan bisa terjadi.",
    ],
    sources: [{ label: "Menghadapi tanah longsor · BPBD DIY", url: "https://bpbd.jogjaprov.go.id/berita/antisipasi-bencana-tanah-longsor" }],
  },
  tsunami: {
    name: "Tsunami",
    field: "contact",
    question: "Kalian sudah tiba di tempat evakuasi tsunami yang berbeda. Siapa yang akan kalian hubungi untuk memberi kabar dari tempat aman masing-masing?",
    before: [
      "Jika tinggal atau beraktivitas di pesisir, kenali rambu evakuasi. Latih rute berjalan kaki ke dataran tinggi atau tempat evakuasi tsunami yang ditetapkan.",
    ],
    during: [
      "Jika terasa gempa kuat atau lama, segera evakuasi setelah guncangan reda. Jika laut tiba-tiba surut atau terdengar gemuruh dari laut, segera jauhi pantai.",
      "Ikuti rambu menuju tempat evakuasi. Bergerak segera saat ada tanda alam atau perintah evakuasi, tanpa menunggu gelombang terlihat.",
    ],
    after: [
      "Tetap di tempat evakuasi meski air sudah surut. Gelombang berikutnya bisa datang. Kembali hanya setelah petugas menyatakan kawasan aman.",
    ],
    sources: [
      { label: "Panduan kesiapsiagaan tsunami · BMKG", url: "https://gaia.bmkg.go.id/edukasi-mkg/panduan-kesiapsiagaan-gempabumi-tsunami-dan-sistem-peringatan-dini-bmkg" },
      handbook,
    ],
  },
};

const phases = [
  ["before", "Sebelum bencana"],
  ["during", "Saat bencana"],
  ["after", "Sesudah bencana"],
];

export default function DisasterEducation({ hazard, onHazardChange }) {
  const guide = guides[hazard];

  return <main className="wrap family-page education">
    <h1 tabIndex="-1">Panduan menghadapi bencana</h1>
    <p>Pilih jenis bencana untuk mempelajari langkah yang bisa kamu latih bersama keluarga.</p>
    <div className="feed-filter" role="group" aria-label="Jenis bencana">
      {Object.entries(guides).map(([id, topic]) =>
        <button key={id} aria-pressed={id === hazard} onClick={() => onHazardChange(id)}>{topic.name}</button>)}
    </div>
    <article className="paper" aria-labelledby="education-topic">
      <h2 id="education-topic">{guide.name}</h2>
      {phases.map(([key, label]) => <section className="education-phase" key={key}>
        <h3>{label}</h3>
        <ul>{guide[key].map(step => <li key={step}>{step}</li>)}</ul>
      </section>)}
      <a className="practice-link" href={"#keluarga/latihan/" + hazard}>Latih rencana keluarga untuk {guide.name.toLowerCase()} →</a>
      <div className="education-sources">
        <h3>Rujukan resmi</h3>
        {guide.sources.map(source => <a key={source.url} href={source.url}>{source.label}</a>)}
      </div>
    </article>
  </main>;
}
