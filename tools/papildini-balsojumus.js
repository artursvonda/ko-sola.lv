// npm run --silent papildini-balsojumus -- [<darba koks> …]
// Notikumiem, kuru `jautajums` gaida balsojuma datus, pievieno `balsojums` no data.gov.lv (noklusējums — šis darba koks).
// Ja neatbilst tieši viens balsojums, failu nemaina un izdrukā kandidātus. Lieto `.github/workflows/balsojumi.yml`.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { balsojumaRinda, balsojumaYaml, mekletBalsojumus } from "./lib/balsojumi-avots.js";
import { balsojumaVaicajums, pievienotBalsojumu } from "./lib/papildini-balsojumu.js";

const koki = process.argv.slice(2);
for (const koks of koki.length ? koki : ["."]) {
  const mape = join(koks, "data/notikumi");
  for (const f of readdirSync(mape).filter((f) => f.endsWith(".yaml"))) {
    const cels = join(mape, f);
    const teksts = readFileSync(cels, "utf8");
    const v = balsojumaVaicajums(teksts);
    if (!v) continue;
    const { atrasti } = await mekletBalsojumus(v.datums, v.meklejums);
    if (atrasti.length === 1) {
      writeFileSync(cels, pievienotBalsojumu(teksts, balsojumaYaml(atrasti[0])));
      console.log(`PIEVIENOTS ${f}\n${balsojumaRinda(atrasti[0])}`);
    } else {
      console.log(`${atrasti.length ? "VAIRĀKI" : "NAV"} ${f} (${v.datums} "${v.meklejums}")`);
      for (const b of atrasti) console.log(balsojumaRinda(b));
    }
  }
}
