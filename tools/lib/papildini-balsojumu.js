// Notikuma fails ar `jautajums` "Balsojuma dati … (npm run balsojums -- <datums> "<meklējums>")" → vaicājums un papildināts teksts.
import { parse, stringify } from "yaml";

const JAUTAJUMS =
  /Balsojuma dati[^()"]*\(npm run (?:--silent )?balsojums -- (\d{4}-\d{2}-\d{2}) "([^"]+)"[^()"]*\)(?: — pievienot `balsojums` ar rīku)?\.?\s*/;
// Augšējā līmeņa atslēgas bloks līdz nākamajai atslēgai.
const bloks = (atslega) => new RegExp(`^${atslega}:.*\\n(?:[ \\t].*\\n|\\n(?=[ \\t]))*`, "m");

/** @returns {{ datums, meklejums } | null} null — balsojums jau ir vai `jautajums` to neprasa */
export function balsojumaVaicajums(teksts) {
  const { balsojums, jautajums } = parse(teksts);
  const m = !balsojums && jautajums?.match(JAUTAJUMS);
  return m ? { datums: m[1], meklejums: m[2] } : null;
}

/** Pievieno `balsojums` un no `jautajums` izņem tikai balsojuma daļu; pārējie jautājumi redaktoram paliek. */
export function pievienotBalsojumu(teksts, balsojumsYaml) {
  const t = teksts.endsWith("\n") ? teksts : `${teksts}\n`;
  const atlikums = parse(t).jautajums.replace(JAUTAJUMS, "").trim();
  const jautajums = atlikums ? stringify({ jautajums: atlikums }, { lineWidth: 110, blockQuote: "folded" }) : 'jautajums: ""\n';
  const pirms = bloks("piezimes").test(t) ? "piezimes" : "jautajums";
  return t.replace(bloks("jautajums"), () => jautajums).replace(bloks(pirms), (m) => balsojumsYaml + m);
}
