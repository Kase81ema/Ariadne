// Controlli sul testo generato (sezione 9.1). Solo codice, nessun modello.
import { LUNGHEZZE } from "./config.js";

export type Esito = { tipo: "fatti" | "lessico" | "forma"; grave: boolean; messaggio: string };

const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const RE_DATA_PAROLE = new RegExp(`\\b(\\d{1,2})\\s+(${MESI.join("|")})(?:\\s+(\\d{4}))?\\b`, "gi");
const RE_DATA_ISO = /\b(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?[^\s"]*/g;
const RE_ORA = /\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/g;
const RE_PREZZO = /(?:€\s?(\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?))|(?:(\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?)\s?(?:€|euro\b))/gi;
const RE_URL = /https?:\/\/[^\s)\]>"]+/g;

function numero(s: string): number {
  return Number(s.replace(/[.\s]/g, "").replace(",", "."));
}

function oraRoma(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "numeric", minute: "2-digit" }).format(d);
}

/** Tutti i fatti verificabili presenti nei dati di origine. */
export function fattiDiOrigine(dati: unknown): { date: Set<string>; ore: Set<string>; prezzi: Set<number>; url: string[] } {
  const testo = JSON.stringify(dati);
  const date = new Set<string>();
  const ore = new Set<string>();
  const prezzi = new Set<number>();
  for (const m of testo.matchAll(RE_DATA_ISO)) {
    date.add(`${m[2]}-${m[3]}`);
    if (m[4]) ore.add(oraRoma(m[0].replace(/[→\s].*$/, "")));
  }
  for (const m of testo.matchAll(RE_DATA_PAROLE)) {
    date.add(`${String(MESI.indexOf(m[2]!.toLowerCase()) + 1).padStart(2, "0")}-${m[1]!.padStart(2, "0")}`);
  }
  for (const m of testo.matchAll(RE_ORA)) ore.add(`${Number(m[1])}:${m[2]}`);
  for (const m of testo.matchAll(RE_PREZZO)) prezzi.add(numero(m[1] ?? m[2]!));
  // Campi numerici dei prezzi (es. "Prezzo": 80)
  for (const m of testo.matchAll(/"Prezz[^"]*":\s*(\d+(?:\.\d+)?)/g)) prezzi.add(Number(m[1]));
  const url = [...testo.matchAll(RE_URL)].map((m) => m[0].replace(/\\$/, ""));
  return { date, ore, prezzi, url };
}

/** Verifica dei fatti: ogni data, orario, prezzo e link della bozza deve avere origine nei dati. */
export function verificaFatti(bozza: string, dati: unknown): Esito[] {
  const origine = fattiDiOrigine(dati);
  const esiti: Esito[] = [];
  for (const m of bozza.matchAll(RE_DATA_PAROLE)) {
    const chiave = `${String(MESI.indexOf(m[2]!.toLowerCase()) + 1).padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
    if (!origine.date.has(chiave)) esiti.push({ tipo: "fatti", grave: true, messaggio: `Data «${m[0]}» senza origine nei dati` });
  }
  for (const m of bozza.matchAll(RE_ORA)) {
    if (!origine.ore.has(`${Number(m[1])}:${m[2]}`)) esiti.push({ tipo: "fatti", grave: true, messaggio: `Orario «${m[0]}» senza origine nei dati` });
  }
  for (const m of bozza.matchAll(RE_PREZZO)) {
    const v = numero(m[1] ?? m[2]!);
    if (!origine.prezzi.has(v)) esiti.push({ tipo: "fatti", grave: true, messaggio: `Prezzo «${m[0].trim()}» senza origine nei dati` });
  }
  for (const m of bozza.matchAll(RE_URL)) {
    const u = m[0].replace(/[.,;:]+$/, "");
    if (!origine.url.some((o) => o.startsWith(u) || u.startsWith(o))) esiti.push({ tipo: "fatti", grave: true, messaggio: `Link «${u}» senza origine nei dati` });
  }
  return esiti;
}

type Regola = { re: RegExp; grave: boolean; messaggio: string; eccezione?: RegExp };

const REGOLE: Regola[] = [
  // Coaching-pop
  { re: /\bmindset\b|\bresilien\w*|\bsbloccar\w*|\bjourney\b|game[- ]changer|cambia(re)? la tua vita|potenzia(re)? il tuo potenziale/gi, grave: true, messaggio: "Vocabolario coaching-pop" },
  // Urgenza commerciale
  { re: /non perdere|iscriviti ora|ultimi posti|offerta limitata|last call|affrettati/gi, grave: true, messaggio: "Urgenza commerciale" },
  // Autocelebrazione
  { re: /siamo (lieti|orgogliosi|felici) di/gi, grave: true, messaggio: "Autocelebrazione" },
  // Lessico obbligatorio
  { re: /\bcertificat[oiae]\b/gi, grave: true, messaggio: "I corsi ICF sono «accreditati», non «certificati»" },
  { re: /\bcertificazion[ei]\b/gi, grave: true, messaggio: "ACC, PCC, MCC, ACTC sono «credenziali». Unica eccezione: «training di certificazione Core Quadrant®»", eccezione: /training di certificazione Core Quadrant/gi },
  { re: /\bdocent[ei]\b/gi, grave: true, messaggio: "«trainer», mai «docenti»" },
  { re: /\b(ex[- ])?alliev[oiae]\b/gi, grave: true, messaggio: "«partecipanti» o «alumni», mai «allievi»" },
  { re: /\bcoachee\b/gi, grave: true, messaggio: "«cliente», mai «coachee»" },
  { re: /esperienziale[- ]creativ\w*|creativo\s+esperienziale|creativo–esperienziale/gi, grave: true, messaggio: "Si scrive «creativo-esperienziale», con il trattino e in quest'ordine" },
  { re: /Core Quadrant(?!®)/g, grave: true, messaggio: "«Core Quadrant®» sempre con ®" },
  { re: /\b([01]?\d|2[0-3])\.([0-5]\d)\b/g, grave: true, messaggio: "Orari con i due punti (18:30), non con il punto" },
  // Costruzioni da evitare: segnalate, non bloccanti (possono avere usi legittimi)
  { re: /(?<!\p{L})non è(?!\p{L})[^.!?\n]{1,60}?[,;:—–-]\s*(ma\s+)?è(?!\p{L})/giu, grave: false, messaggio: "Costruzione per negazione «non è X, è Y»" },
  { re: /(?<!\p{L})(non solo|più che|piuttosto che)(?!\p{L})/giu, grave: false, messaggio: "Costruzione per comparazione" },
];

export function verificaLessico(testo: string): Esito[] {
  const esiti: Esito[] = [];
  for (const r of REGOLE) {
    const ripulito = r.eccezione ? testo.replace(r.eccezione, "") : testo;
    const trovati = [...ripulito.matchAll(r.re)].map((m) => m[0]);
    if (trovati.length) esiti.push({ tipo: "lessico", grave: r.grave, messaggio: `${r.messaggio}: ${[...new Set(trovati)].map((t) => `«${t}»`).join(", ")}` });
  }
  // Emoji: unica ammessa 🔶. ® © ™ non sono emoji.
  const emoji = [...testo.matchAll(/\p{Extended_Pictographic}/gu)].map((m) => m[0]).filter((e) => !["🔶", "®", "©", "™"].includes(e));
  if (emoji.length) esiti.push({ tipo: "lessico", grave: true, messaggio: `Emoji non ammesse: ${[...new Set(emoji)].join(" ")} (unica ammessa: 🔶)` });
  // ICF: nome completo alla prima menzione
  const primaIcf = testo.search(/\bICF\b/);
  const nomeCompleto = testo.search(/International Coaching Federation/);
  if (primaIcf >= 0 && (nomeCompleto < 0 || nomeCompleto > primaIcf)) {
    esiti.push({ tipo: "lessico", grave: false, messaggio: "Alla prima menzione: «International Coaching Federation (ICF)»" });
  }
  return esiti;
}

export function formatoPerCanale(canale: string, formatoIdea: string): string {
  if (canale.startsWith("WhatsApp")) return "Messaggio breve";
  if (canale.startsWith("Brevo") || canale === "Newsletter") return "Email";
  return formatoIdea;
}

export function contaParole(testo: string): number {
  return testo.split(/\s+/).filter((p) => p && !p.startsWith("#") && /\p{L}/u.test(p)).length;
}

export function verificaForma(testo: string, formato: string): Esito[] {
  const esiti: Esito[] = [];
  const fascia = LUNGHEZZE[formato];
  const parole = contaParole(testo);
  if (fascia && (parole < fascia[0] * 0.85 || parole > fascia[1] * 1.15)) {
    esiti.push({ tipo: "forma", grave: false, messaggio: `${parole} parole: per «${formato}» la fascia è ${fascia[0]}-${fascia[1]}` });
  }
  const hashtag = testo.match(/#[\p{L}\d_]+/gu) ?? [];
  if (hashtag.length > 8) esiti.push({ tipo: "forma", grave: false, messaggio: `${hashtag.length} hashtag: massimo 7-8` });
  return esiti;
}

export function controllaBozza(testo: string, canale: string, formatoIdea: string, dati: unknown): Esito[] {
  return [...verificaFatti(testo, dati), ...verificaLessico(testo), ...verificaForma(testo, formatoPerCanale(canale, formatoIdea))];
}
