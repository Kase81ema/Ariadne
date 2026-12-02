// Configurazione della prova (tappa 0). Nessun valore segreto qui.

export const NOTION = {
  // Pagine di istruzioni (livello 1 della memoria)
  regoleComuni: "42a16efa1d0d81e49c05c2e661df7a7e",
  agenteComunicazione: "42a16efa1d0d81f0af18c0e569969903",
  // Data source
  contentCalendar: "24116efa-1d0d-828f-b287-872739f345bc",
  indicazioniApprese: "42a16efa-1d0d-81ed-9216-000b6b4bbb9c",
  diario: "42a16efa-1d0d-8142-bab9-000b37866597",
} as const;

// Modello per fascia di lavoro: si cambia qui, mai nel codice.
export const MODELLI = {
  scrittura: { model: "claude-opus-5-5", effort: "high", maxTokens: 16000 },
} as const;

// Prezzi in dollari per milione di token (verificati il 2 dicembre 2026).
export const PREZZI: Record<string, { input: number; output: number; cacheWrite: number; cacheRead: number }> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
};

// Tetti di caratteri per blocco di contesto (circa 4 caratteri = 1 token).
export const TETTI = {
  indicazioni: 30, // numero massimo di indicazioni attive
  esempiPerCanale: 5,
  caratteriPerEsempio: 2500,
  vociDiario: 5,
  caratteriCampoLungo: 3000,
};

// Canali delle Idee → valori di «Platform» nel Content calendar, per cercare gli esempi.
export const CANALE_A_PLATFORM: Record<string, string[]> = {
  LinkedIn: ["LinkedIn"],
  Newsletter: ["Newsletter"],
  "WhatsApp community": ["WhatsApp community", "Invito a community"],
  "Brevo · evento": ["brevo", "E-mail"],
  "Brevo · corso": ["brevo", "E-mail"],
  "Sito · articolo": ["Sito"],
};

// Stati del Content calendar che valgono come «approvato o pubblicato».
export const STATI_ESEMPIO = ["Pubblicato", "Programmato", "Ready to publish", "Revisionato"];

// Fasce di lunghezza in parole per formato (sezione 15 della specifica).
export const LUNGHEZZE: Record<string, [number, number]> = {
  "Annuncio evento": [200, 350],
  "Post singolo": [150, 450],
  "Serie di post": [150, 350],
  "Racconto dopo evento": [150, 300],
  Email: [120, 350],
  "Messaggio breve": [40, 150],
};
