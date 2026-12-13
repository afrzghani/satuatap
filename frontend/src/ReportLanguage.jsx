import React from "react";

const glossary = [
  [/\bKRB\b|kawasan rawan bencana gunung/i, "Kawasan rawan bencana (KRB)", "Wilayah yang pada peta diperkirakan dapat terdampak bahaya gunung api."],
  [/awan\s*panas|\bAPG\b/i, "Awan panas", "Campuran gas panas, abu, dan pecahan batu yang mengalir menuruni lereng."],
  [/\blahar\b/i, "Lahar", "Aliran air bercampur material gunung api, seperti pasir dan batu, yang dapat mengalir lewat sungai."],
  [/\blava\b/i, "Lava", "Batuan cair yang sudah keluar ke permukaan."],
  [/\bMMI\b/i, "Intensitas (MMI)", "Ukuran seberapa kuat guncangan gempa dirasakan atau terlihat dampaknya di suatu tempat."],
  [/\bradius\b/i, "Radius", "Jarak ke segala arah dari titik yang disebut di laporan. Baca juga batas untuk arah atau aliran sungai tertentu."],
  [/\berupsi\b/i, "Erupsi", "Peristiwa keluarnya material atau gas dari gunung api."]
];

export default function ReportLanguage({ profile }) {
  const source = [profile.volcano?.report?.value?.advice, ...profile.hazards.map(h => h.detail)].join(" ");
  const terms = glossary.filter(([pattern]) => pattern.test(source));
  if (!terms.length) return null;
  return <section className="reading-guide"><h3>Arti istilah di laporanmu</h3>
    <dl>{terms.map(([, term, meaning]) => <div key={term}><dt>{term}</dt><dd>{meaning}</dd></div>)}</dl>
    <a className="meta" href="https://magma.esdm.go.id/v1/edukasi/glossary">Glosarium MAGMA Indonesia ↗</a>
  </section>;
}
