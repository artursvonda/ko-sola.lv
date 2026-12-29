import { test } from "node:test";
import assert from "node:assert/strict";
import { parse } from "yaml";
import { PROCEDURA } from "../lib/balsojumi-avots.js";
import { balsojumaVaicajums, pievienotBalsojumu } from "../lib/papildini-balsojumu.js";

const notikums = (jautajums) => `id: x\npiezimes: >-\n  Pirmā rinda.\n  Otrā rinda.\njautajums: ${jautajums}\n`;
const B = "balsojums:\n  id: a1\n";

test("papildini: tikai balsojuma jautājums → jautajums tukšs, balsojums pirms piezimes", () => {
  const t = notikums(`"Balsojuma dati vēl nav publicēti (npm run --silent balsojums -- 2026-10-08 \\"1372/Lp14), 3.lasījums\\")."`);
  assert.deepEqual(balsojumaVaicajums(t), { datums: "2026-10-08", meklejums: "1372/Lp14), 3.lasījums" });
  assert.equal(pievienotBalsojumu(t, B), `id: x\n${B}piezimes: >-\n  Pirmā rinda.\n  Otrā rinda.\njautajums: ""\n`);
});

test("papildini: pārējie jautājumi paliek", () => {
  const t = notikums(
    `>-\n  Vai virziens ir "par"? Balsojuma dati nav pieejami routine vidē (npm run balsojums -- 2026-12-17 "Grozījumi\n  Darba likumā": getaddrinfo ENOTFOUND data.gov.lv). Un Statuss?`,
  );
  assert.equal(balsojumaVaicajums(t).meklejums, "Grozījumi Darba likumā");
  const r = parse(pievienotBalsojumu(t, B));
  assert.equal(r.jautajums, 'Vai virziens ir "par"? Un Statuss?');
  assert.equal(r.balsojums.id, "a1");
});

test("papildini: cits jautājums vai esošs balsojums → null", () => {
  assert.equal(balsojumaVaicajums(notikums('"Kāds Statuss?"')), null);
  assert.equal(balsojumaVaicajums(notikums('""')), null);
  assert.equal(balsojumaVaicajums(B + notikums(`'Balsojuma dati (npm run balsojums -- 2026-10-08 "x")'`)), null);
});

test("balsojumu meklēšana: procedūras balsojumi atpazīti, balsojums par pašu lēmumu — nē", () => {
  assert.match("Par likumprojekta Grozījumi Darba likumā (77/Lp15), 1.lasījums iekļaušanu Saeimas sēdes darba kārtībā", PROCEDURA);
  assert.match("Par lēmuma projekta Par Saeimas piekrišanu (35/Lm15) iekļaušanu Saeimas sēdes darba kārtībā", PROCEDURA);
  assert.doesNotMatch("Par Saeimas piekrišanu valsts galvojuma sniegšanai (35/Lm15)", PROCEDURA);
  assert.doesNotMatch("Grozījumi Darba likumā (77/Lp15), 1.lasījums", PROCEDURA);
});
