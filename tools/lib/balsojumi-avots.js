// Balsojumu meklēšana data.gov.lv `saeimas-sedes` failos. Kopīgs: `npm run balsojums` un `npm run papildini-balsojumus`.
import { Document } from "yaml";
import { parsetBalsojumus, saeimaNoNosaukuma } from "./balsojums.js";

const DATU_KOPA = "https://data.gov.lv/dati/api/3/action/package_show?id=saeimas-sedes";
const UA = { "User-Agent": "ko-sola.lv (+https://github.com/artursvonda/ko-sola.lv)" };
// Fails parādās dažas dienas pēc sēdes; logs ar rezervi.
const LOGS_DIENAS = 30;

export const PROCEDURA =
  /^Par (priekšlikumu|likumprojekta atzīšanu par steidzamu)\b|^Par (likumprojekta|lēmuma projekta) .*iekļaušanu Saeimas sēdes darba kārtībā/;
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function lejupieladet(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.text();
}

// Vienā izpildē katru failu lejupielādē un parsē tikai reizi.
const kess = new Map();
const vienreiz = (url, fn) => {
  if (!kess.has(url)) kess.set(url, fn());
  return kess.get(url);
};

/** @returns {Promise<{ atrasti: object[], faili: number, lidz: string }>} hronoloģiski */
export async function mekletBalsojumus(datums, meklejums = "", { visi = false } = {}) {
  const lidz = new Date(Date.parse(datums) + LOGS_DIENAS * 864e5).toISOString().slice(0, 10);
  const { result } = await vienreiz(DATU_KOPA, async () => JSON.parse(await lejupieladet(DATU_KOPA)));
  const faili = result.resources
    .filter((r) => r.name.endsWith("-vote") && r.created.slice(0, 10) >= datums && r.created.slice(0, 10) <= lidz)
    .sort((a, b) => (a.created < b.created ? -1 : 1));

  const q = meklejums.toLowerCase();
  const pecId = ID.test(meklejums);
  const atrasti = [];
  for (const f of faili) {
    const saeima = saeimaNoNosaukuma(f.name);
    for (const b of await vienreiz(f.url, async () => parsetBalsojumus(await lejupieladet(f.url)))) {
      if (b.laiks.slice(0, 10) !== datums) continue;
      if (pecId ? b.id !== meklejums : !b.motivs.toLowerCase().includes(q)) continue;
      if (!pecId && !visi && PROCEDURA.test(b.motivs)) continue;
      atrasti.push({ saeima, ...b, datu_avots: f.url });
    }
  }
  atrasti.sort((a, b) => (a.laiks < b.laiks ? -1 : 1));
  return { atrasti, faili: faili.length, lidz };
}

/** Notikuma `balsojums` YAML bloks. */
export function balsojumaYaml({ saeima, id, laiks, motivs, datu_avots, kopa, frakcijas, komentars }) {
  const doc = new Document({ balsojums: { saeima, id, laiks, motivs, datu_avots, kopa, frakcijas, ...(komentars && { komentars }) } });
  const b = doc.get("balsojums");
  b.get("kopa").flow = true;
  for (const { value } of b.get("frakcijas").items) value.flow = true;
  return doc.toString({ lineWidth: 0 });
}

export const balsojumaRinda = (b) => `  ${b.id}  ${b.laiks.slice(11)}  ${b.kopa.par}/${b.kopa.pret}/${b.kopa.atturas}  ${b.motivs}`;
