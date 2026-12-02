// Scrittura delle bozze con Claude. Una chiamata per idea, tutti i canali insieme.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { MODELLI, PREZZI } from "./config.js";
import type { Contesto } from "./contesto.js";

export const SchemaBozze = z.object({
  bozze: z.array(
    z.object({
      canale: z.string().describe("Uno dei canali richiesti, scritto esattamente come nella richiesta"),
      testo: z.string().describe("Il testo pronto da copiare sul canale"),
      visual_suggerito: z.string().describe("Foto o immagine consigliata, dall'archivio se possibile"),
      data_proposta: z.string().describe("Data di uscita proposta, formato AAAA-MM-GG, oppure stringa vuota"),
    }),
  ),
  dati_mancanti: z.array(z.string()).describe("Dati che servirebbero e non sono nei dati del lavoro"),
  nota_per_il_team: z.string().describe("Una o due frasi sulle scelte fatte, per chi approva"),
});
export type Bozze = z.infer<typeof SchemaBozze>;

export type Uso = {
  modello: string;
  input: number;
  output: number;
  cacheScritta: number;
  cacheLetta: number;
  costoUsd: number;
  secondi: number;
};

let client: Anthropic | undefined;
function anthropic(): Anthropic {
  client ??= new Anthropic({ maxRetries: 3 });
  return client;
}

export function costo(modello: string, u: Omit<Uso, "modello" | "costoUsd" | "secondi">): number {
  const p = PREZZI[modello];
  if (!p) return NaN;
  return (u.input * p.input + u.output * p.output + u.cacheScritta * p.cacheWrite + u.cacheLetta * p.cacheRead) / 1_000_000;
}

/** Scrive le bozze. `correzioni` si usa per la seconda e ultima prova dopo controlli falliti. */
export async function scriviBozze(ctx: Contesto, correzioni?: string[]): Promise<{ bozze: Bozze; uso: Uso }> {
  const { model, effort, maxTokens } = MODELLI.scrittura;
  const messaggio = correzioni?.length
    ? `${ctx.messaggio}\n\n<correzioni>\nLa versione precedente non ha superato i controlli. Correggi:\n${correzioni.map((c) => `- ${c}`).join("\n")}\n</correzioni>`
    : ctx.messaggio;
  const inizio = Date.now();
  const r = await anthropic().beta.messages.parse({
    model,
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort, format: betaZodOutputFormat(SchemaBozze) },
    // Le istruzioni stabili sono identiche per tutte le idee: vanno in cache.
    system: [{ type: "text", text: ctx.sistema, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: messaggio }],
  });
  if (r.stop_reason === "refusal") throw new Error("Il modello ha rifiutato la richiesta");
  if (r.stop_reason === "max_tokens") throw new Error("Risposta troncata: alzare max_tokens");
  if (!r.parsed_output) throw new Error("Risposta non conforme allo schema");
  const u = r.usage;
  const base = {
    input: u.input_tokens,
    output: u.output_tokens,
    cacheScritta: u.cache_creation_input_tokens ?? 0,
    cacheLetta: u.cache_read_input_tokens ?? 0,
  };
  return {
    bozze: r.parsed_output,
    uso: { modello: r.model, ...base, costoUsd: costo(r.model, base), secondi: (Date.now() - inizio) / 1000 },
  };
}
