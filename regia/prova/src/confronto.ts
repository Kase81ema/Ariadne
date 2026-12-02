// Prepara il confronto alla cieca: per ogni argomento, bozze dell'app e del progetto Claude in ordine casuale.
//   Input:  output/bozze/<n>-<slug>.json (dall'app) e progetto/<n>.md (dal progetto Claude, incollate dal team)
//   Output: output/confronto.html (da dare a chi giudica) e output/confronto-chiave.json (da non mostrare)
import { readFile, writeFile, readdir } from "node:fs/promises";
import { randomInt } from "node:crypto";
import { ARGOMENTI } from "./argomenti.js";
import type { Bozze } from "./scrittura.js";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

async function main() {
  const fileApp = new Set(await readdir("output/bozze").catch(() => []));
  const chiave: Record<number, { A: string; B: string }> = {};
  const sezioni: string[] = [];

  for (const arg of ARGOMENTI) {
    const nomeApp = `${arg.n}-${arg.slug}.json`;
    const progetto = await readFile(`progetto/${arg.n}.md`, "utf8").catch(() => null);
    if (!fileApp.has(nomeApp) || !progetto) {
      console.log(`${arg.n}. ${arg.titolo}: manca ${!fileApp.has(nomeApp) ? "la bozza dell'app" : "la bozza del progetto Claude"}, salto`);
      continue;
    }
    const app = JSON.parse(await readFile(`output/bozze/${nomeApp}`, "utf8")) as { bozze: Bozze };
    const testoApp = app.bozze.bozze.map((b) => `— ${b.canale} —\n\n${b.testo}`).join("\n\n\n");
    const appPrima = randomInt(2) === 0;
    chiave[arg.n] = appPrima ? { A: "app", B: "progetto" } : { A: "progetto", B: "app" };
    const [a, b] = appPrima ? [testoApp, progetto.trim()] : [progetto.trim(), testoApp];
    sezioni.push(`
<section>
  <h2>${arg.n}. ${esc(arg.titolo)}</h2>
  <p class="meta">Canali: ${esc(arg.canali.join(", "))} · Giudica: ${esc(arg.giudice)}</p>
  <div class="coppia">
    <article><h3>Versione A</h3><pre>${esc(a)}</pre></article>
    <article><h3>Versione B</h3><pre>${esc(b)}</pre></article>
  </div>
  <fieldset>
    <legend>Quale pubblicheresti con meno modifiche?</legend>
    <label><input type="radio" name="s${arg.n}" value="A"> A</label>
    <label><input type="radio" name="s${arg.n}" value="B"> B</label>
    <label><input type="radio" name="s${arg.n}" value="pari"> Si equivalgono</label>
  </fieldset>
  <label class="nota">Perché? (facoltativo)<textarea name="n${arg.n}" rows="2"></textarea></label>
</section>`);
  }

  if (!sezioni.length) {
    console.log("Nessun argomento con entrambe le versioni: niente da confrontare.");
    return;
  }

  const html = `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Confronto alla cieca</title>
<style>
:root{--bg:#FAFAF7;--card:#fff;--ink:#1F1D24;--muted:#5F5B66;--line:#E4E1DA}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,sans-serif}
main{max-width:1100px;margin:0 auto;padding:24px 16px 64px}
h1{font-size:28px;margin:0 0 6px} .intro{color:var(--muted);margin:0 0 28px}
section{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px;margin:0 0 24px}
h2{font-size:20px;margin:0} .meta{color:var(--muted);margin:4px 0 16px;font-size:14px}
.coppia{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}
article{background:var(--bg);border-radius:10px;padding:14px} h3{margin:0 0 8px;font-size:16px}
pre{white-space:pre-wrap;font:inherit;margin:0}
fieldset{border:0;padding:0;margin:16px 0 8px;display:flex;flex-wrap:wrap;gap:8px 20px} legend{font-weight:600;margin-bottom:8px}
label{display:inline-flex;gap:8px;align-items:center;min-height:44px} .nota{display:flex;flex-direction:column;align-items:stretch;gap:4px}
textarea{font:inherit;padding:10px;border:1px solid #BDB8AE;border-radius:8px}
button{font:inherit;font-weight:600;padding:12px 20px;border-radius:10px;border:0;background:var(--ink);color:#fff;min-height:44px}
#esito{width:100%;box-sizing:border-box;margin-top:12px}
</style></head><body><main>
<h1>Confronto alla cieca</h1>
<p class="intro">Per ogni argomento ci sono due versioni, in ordine casuale. Una viene dal progetto Claude, l'altra dall'app. Leggi e scegli quella che pubblicheresti con meno modifiche. Alla fine premi «Prepara i risultati» e invia il testo.</p>
${sezioni.join("\n")}
<button type="button" id="prepara">Prepara i risultati</button>
<textarea id="esito" rows="8" readonly aria-label="Risultati da inviare"></textarea>
</main>
<script>
document.getElementById("prepara").addEventListener("click", () => {
  const righe = [];
  document.querySelectorAll("section").forEach((s) => {
    const n = s.querySelector("input").name.slice(1);
    const scelta = s.querySelector("input:checked")?.value ?? "-";
    const nota = s.querySelector("textarea").value.trim();
    righe.push(n + ": " + scelta + (nota ? " · " + nota : ""));
  });
  const t = document.getElementById("esito"); t.value = righe.join("\\n"); t.select();
});
</script></body></html>`;

  await writeFile("output/confronto.html", html);
  await writeFile("output/confronto-chiave.json", JSON.stringify(chiave, null, 2));
  console.log(`Pronto: output/confronto.html (${sezioni.length} argomenti). La chiave è in output/confronto-chiave.json.`);
}

main().catch((e) => {
  console.error(`Errore: ${(e as Error).message}`);
  process.exit(1);
});
