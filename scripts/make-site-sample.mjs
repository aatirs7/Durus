// Builds lib/site/quran-sample.ts for the durus.space home page.
// Run: node scripts/make-site-sample.mjs lib/site/quran-sample.ts (needs the DurusIOS checkout beside it).
// Arabic: Tanzil Uthmani (verbatim, from the iOS app's copy).
// Translation (Sahih International, id 20, the app's default), word meanings
// and transliteration: Quran.com API v4, provided by Quran Foundation.
import { readFileSync, writeFileSync } from "node:fs";

const IOS = "C:/Users/aatir/Projects/DurusIOS";
const OUT = process.argv[2];
const tanzil = JSON.parse(readFileSync(`${IOS}/assets/quran/uthmani.json`, "utf8")).text;
const meta = readFileSync(`${IOS}/src/quran/tanzil.ts`, "utf8");
const SURAHS = JSON.parse(meta.match(/export const SURAHS: SurahMeta\[\] = (\[.*?\]);/s)[1]);
const JUZ = JSON.parse(meta.match(/export const JUZ_STARTS: number\[\] = (\[.*?\]);/)[1]);
const SPLIT = new Set(JSON.parse(meta.match(/export const BASMALA_SPLIT: number\[\] = (\[.*?\]);/)[1]));

const idx = (s, a) => SURAHS[s - 1].start + a - 1;
const display = (s, a) => {
  const line = tanzil[idx(s, a)];
  return a === 1 && SPLIT.has(s) ? line.split(" ").slice(4).join(" ") : line;
};
const clean = (t) => t.replace(/<sup[^>]*>.*?<\/sup>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

async function verse(key, words = false) {
  const u = `https://api.quran.com/api/v4/verses/by_key/${key}?translations=20&words=${words}&word_fields=text_uthmani`;
  const j = await (await fetch(u)).json();
  const v = j.verse;
  return {
    translation: clean(v.translations[0].text),
    words: words ? v.words.filter((w) => w.char_type_name === "word").map((w) => ({ meaning: w.translation.text, translit: w.transliteration.text })) : undefined,
  };
}

const out = {};
// Search: the first two places of the stored answer for "i feel anxious" (server/ask-book.ts).
// The third (65:2-3) opens on divorce terms, and its point sits past the app's three line clamp.
const s94 = SURAHS[93];
out.search = {
  query: "I feel anxious",
  line: "Here are the places the Quran speaks about feeling anxious and seeking relief.",
  results: [
    { kind: "surah", n: 94, en: s94.en, ar: s94.ar, meaning: s94.meaning, ayahs: s94.ayahs, reason: "Reminds that ease consistently accompanies every period of hardship." },
    { kind: "ayah", key: "13:28", en: SURAHS[12].en, arabic: display(13, 28), english: (await verse("13:28")).translation, reason: "States that hearts find inner peace through remembrance." },
  ],
};
// Read: Al-Faatiha, every ayah with its translation, words for 1:2.
const fatiha = [];
for (let a = 1; a <= 7; a++) {
  const v = await verse(`1:${a}`, true);
  const arWords = display(1, a).split(" ");
  fatiha.push({ ayah: a, arabic: display(1, a), english: v.translation, words: arWords.length === v.words.length ? arWords.map((w, i) => ({ ar: w, ...v.words[i] })) : null });
}
out.fatiha = { en: SURAHS[0].en, ar: SURAHS[0].ar, meaning: SURAHS[0].meaning, ayahs: fatiha };
out.total = tanzil.length;
out.juzStarts = JUZ;
out.surahs = SURAHS.map((s) => ({ n: s.n, start: s.start, ayahs: s.ayahs, en: s.en }));

const header = `/*
  GENERATED for the home page's app screens by scripts/make-site-sample.mjs
  Do not edit by hand.

  Arabic: Tanzil Project, tanzil.net, Uthmani Version 1.1, copied verbatim
  from the Durus app (Creative Commons Attribution 3.0; changing the text
  is not allowed).
  Translation (Saheeh International), word meanings and transliteration:
  Quran.com, provided by Quran Foundation.
  Search answer: the first two places of the stored answer for "i feel anxious" in the app's
  server/ask-book.ts.
*/
`;
writeFileSync(OUT, `${header}\nexport const SAMPLE = ${JSON.stringify(out)} as const;\n`);
console.log("ok", fatiha.map((f) => !!f.words));
