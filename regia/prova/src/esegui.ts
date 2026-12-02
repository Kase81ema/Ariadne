// Tappa 0 · prova di scrittura. Legge da Notion, scrive bozze in output/, non scrive mai su Notion.
//   npm run contesti              solo contesto, nessuna chiamata a Claude
//   npm run bozze                 contesto + bozze + controlli + costi
//   npm run bozze -- --argomento=2   un solo argomento
import { mkdir, writeFile } from "node:fs/promises";
import { ARGOMENTI } from "./argomenti.js";
import { costruisciContesto, type Contesto } from "./contesto.js";
import { controllaBozza, contaParole, type Esito } from "./controlli.js";
import { scriviBozze, type Bozze, type Uso } from "./scrittura.js";

const args = process.argv.slice(2);
const soloContesto = args.includes("--solo-contesto");
const scelti = args.find((a) => a.startsWith("--argomento="))?.split("=")[1]?.split(",").map(Number);
const argomenti = scelti ? ARGOMENTI.filter((a) => scelti.includes(a.n)) : ARGOMENTI;

const CARTELLA = "output";
const stimaToken = (caratteri: number) => Math.round(caratteri / 3.5);

function schedaContesto(titolo: string, ctx: Contesto): string {
  const righe = ctx.sezioni.map((s) => `| ${s.nome} | ${s.caratteri} | ~${stimaToken(s.caratteri)} |`);
  return [
    `# Contesto · ${titolo}`,
    "",
    "| Blocco | Caratteri | Token stimati |",
    "| --- | --- | --- |",
    ...righe,
    "",
    ...(ctx.avvisi.length ? ["## Avvisi", ...ctx.avvisi.map((a) => `- ${a}`), ""] : []),
    "## Istruzioni stabili (system)",
    "",
    ctx.sistema,
    "",
    "## Messaggio",
    "",
    ctx.messaggio,
  ].join("\n");
}

function schedaBozze(titolo: string, bozze: Bozze, esiti: Esito[][], usi: Uso[], tentativi: number): string {
  const out = [`# Bozze · ${titolo}`, ""];
  bozze.bozze.forEach((b, i) => {
    out.push(`## ${b.canale}`, "", b.testo, "", `*Visual:* ${b.visual_suggerito}  `, `*Data proposta:* ${b.data_proposta || "—"}  `, `*Parole:* ${contaParole(b.testo)}`, "");
    const e = esiti[i] ?? [];
    out.push("**Controlli:**", ...(e.length ? e.map((x) => `- ${x.grave ? "✗" : "!"} ${x.messaggio}`) : ["- ✓ nessun problema trovato"]), "");
  });
  if (bozze.dati_mancanti.length) out.push("## Dati mancanti", ...bozze.dati_mancanti.map((d) => `- ${d}`), "");
  out.push("## Nota per il team", bozze.nota_per_il_team, "");
  out.push("## Costo", ...usi.map((u, i) => `- Tentativo ${i + 1}: ${u.modello} · input ${u.input} · output ${u.output} · cache scritta ${u.cacheScritta} · cache letta ${u.cacheLetta} · **$${u.costoUsd.toFixed(4)}** · ${u.secondi.toFixed(0)} s`));
  out.push(`- Tentativi: ${tentativi}`);
  return out.join("\n");
}

async function main() {
  if (!soloContesto && !process.env.ANTHROPIC_API_KEY) {
    console.error("Manca ANTHROPIC_API_KEY. Aggiungila nelle variabili dell'ambiente cloud «ariadne-regia» e apri una sessione nuova.\nPer provare solo la lettura da Notion: npm run contesti");
    process.exit(1);
  }
  await mkdir(`${CARTELLA}/contesti`, { recursive: true });
  await mkdir(`${CARTELLA}/bozze`, { recursive: true });
  const riepilogo: { n: number; titolo: string; costoUsd: number; tentativi: number; problemiGravi: number; avvisi: number }[] = [];

  for (const arg of argomenti) {
    const nome = `${arg.n}-${arg.slug}`;
    process.stdout.write(`\n${arg.n}. ${arg.titolo}\n   contesto… `);
    let ctx: Contesto;
    try {
      ctx = await costruisciContesto(arg);
    } catch (e) {
      console.log(`non riuscito: ${(e as Error).message}`);
      continue;
    }
    await writeFile(`${CARTELLA}/contesti/${nome}.md`, schedaContesto(arg.titolo, ctx));
    const totale = ctx.sezioni.reduce((s, x) => s + x.caratteri, 0);
    console.log(`ok (~${stimaToken(totale)} token)${ctx.avvisi.length ? ` · ${ctx.avvisi.join("; ")}` : ""}`);
    if (soloContesto) continue;

    const usi: Uso[] = [];
    let correzioni: string[] | undefined;
    let risultato: Bozze | undefined;
    let esiti: Esito[][] = [];
    for (let tentativo = 1; tentativo <= 2; tentativo++) {
      process.stdout.write(`   bozze, tentativo ${tentativo}… `);
      const { bozze, uso } = await scriviBozze(ctx, correzioni);
      usi.push(uso);
      risultato = bozze;
      esiti = bozze.bozze.map((b) => controllaBozza(b.testo, b.canale, arg.formato, ctx.dati));
      const gravi = esiti.flat().filter((e) => e.grave);
      console.log(`$${uso.costoUsd.toFixed(4)} · ${gravi.length} problemi gravi`);
      if (!gravi.length) break;
      correzioni = gravi.map((g) => g.messaggio);
    }
    await writeFile(`${CARTELLA}/bozze/${nome}.md`, schedaBozze(arg.titolo, risultato!, esiti, usi, usi.length));
    await writeFile(`${CARTELLA}/bozze/${nome}.json`, JSON.stringify({ argomento: arg, bozze: risultato, esiti, usi }, null, 2));
    riepilogo.push({
      n: arg.n,
      titolo: arg.titolo,
      costoUsd: usi.reduce((s, u) => s + u.costoUsd, 0),
      tentativi: usi.length,
      problemiGravi: esiti.flat().filter((e) => e.grave).length,
      avvisi: esiti.flat().filter((e) => !e.grave).length,
    });
  }

  if (!soloContesto && riepilogo.length) {
    const tot = riepilogo.reduce((s, r) => s + r.costoUsd, 0);
    await writeFile(`${CARTELLA}/costi.json`, JSON.stringify({ quando: new Date().toISOString(), riepilogo, totaleUsd: tot }, null, 2));
    console.log(`\nTotale: $${tot.toFixed(4)} per ${riepilogo.length} idee · media $${(tot / riepilogo.length).toFixed(4)} a idea`);
  }
}

main().catch((e) => {
  console.error(`\nErrore: ${(e as Error).message}`);
  process.exit(1);
});
