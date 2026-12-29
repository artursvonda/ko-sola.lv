// npm run --silent balsojums -- <YYYY-MM-DD> [meklējums] [--visi]
// → Notikuma `balsojums` YAML no Saeimas sēžu atvērtajiem datiem (data.gov.lv `saeimas-sedes`).
// meklējums: VOTING_ID vai teksta daļa no balsojuma motīva (piem., "1065/Lp14").
// Procedūras balsojumus (priekšlikumi, steidzamība, darba kārtība) izlaiž, ja nav --visi vai VOTING_ID.
// Bez meklējuma vai ar vairākiem atbilstošiem — saraksts; YAML tikai, ja atbilst tieši viens.
import { parseArgs } from "node:util";
import { balsojumaRinda, balsojumaYaml, mekletBalsojumus } from "./lib/balsojumi-avots.js";

const { values: opc, positionals } = parseArgs({ allowPositionals: true, options: { visi: { type: "boolean" } } });
const [datums, meklejums = ""] = positionals;
if (!/^\d{4}-\d{2}-\d{2}$/.test(datums ?? "")) {
  console.error("Lietošana: npm run --silent balsojums -- <YYYY-MM-DD> [VOTING_ID | motīva daļa] [--visi]");
  process.exit(2);
}

const { atrasti, faili, lidz } = await mekletBalsojumus(datums, meklejums, opc);
if (atrasti.length === 1) {
  process.stdout.write(balsojumaYaml(atrasti[0]));
} else {
  console.error(
    atrasti.length
      ? `${atrasti.length} balsojumi — precizē ar VOTING_ID vai garāku motīva daļu:`
      : `Nav balsojumu ${datums}${meklejums ? ` ar "${meklejums}"` : ""} (${faili} faili ${datums}…${lidz}).`,
  );
  for (const b of atrasti) console.error(balsojumaRinda(b));
  process.exit(1);
}
