import { describe, expect, it } from "vitest";
import { contaParole, verificaFatti, verificaForma, verificaLessico } from "../src/controlli.js";

const dati = {
  evento: {
    "Nome evento": "Apericoaching di Natale",
    "Data inizio": "2026-12-15",
    Orario: "18:30 – 21:00",
    Prezzo: 15,
    "Link registrazione": "https://www.jotform.com/form/262043850434048",
  },
};

describe("verifica dei fatti", () => {
  it("accetta data, orario, prezzo e link presenti nei dati", () => {
    const testo = "Il 15 dicembre · 18:30-21:00 · contributo 15 € · https://www.jotform.com/form/262043850434048";
    expect(verificaFatti(testo, dati)).toEqual([]);
  });
  it("segnala una data inventata", () => {
    const e = verificaFatti("Ci vediamo il 16 dicembre", dati);
    expect(e).toHaveLength(1);
    expect(e[0]!.messaggio).toContain("16 dicembre");
  });
  it("segnala orario, prezzo e link senza origine", () => {
    const e = verificaFatti("Alle 19:00, costo € 20, iscrizioni su https://esempio.it/x", dati);
    expect(e.map((x) => x.messaggio).join(" ")).toMatch(/19:00.*20.*esempio/s);
  });
  it("converte gli orari ISO in ora di Roma", () => {
    const e = verificaFatti("Inizio alle 18:30", { evento: { "Data inizio": "2026-11-20T17:30:00.000Z" } });
    expect(e).toEqual([]);
  });
  it("lascia passare i segnaposto", () => {
    expect(verificaFatti("Orario: [ORARIO] · Iscrizione: [LINK ISCRIZIONE]", dati)).toEqual([]);
  });
});

describe("lessico", () => {
  it("blocca il vocabolario vietato", () => {
    const e = verificaLessico("Un percorso per il tuo mindset. Non perdere l'occasione! Siamo lieti di annunciare");
    expect(e.filter((x) => x.grave)).toHaveLength(3);
  });
  it("vuole «accreditati» e «credenziali»", () => {
    expect(verificaLessico("Corsi certificati ICF").some((e) => e.grave)).toBe(true);
    expect(verificaLessico("la certificazione PCC").some((e) => e.grave)).toBe(true);
    expect(verificaLessico("il training di certificazione Core Quadrant® dura tre giorni").filter((e) => e.grave)).toEqual([]);
  });
  it("vuole Core Quadrant® con il simbolo", () => {
    expect(verificaLessico("Il Core Quadrant di Ofman").some((e) => e.grave)).toBe(true);
    expect(verificaLessico("Il Core Quadrant® di Ofman")).toEqual([]);
  });
  it("ammette solo 🔶 come emoji", () => {
    expect(verificaLessico("🔶 Iscrizione aperta")).toEqual([]);
    expect(verificaLessico("📍 Milano ⏰ 18:30").some((e) => e.grave)).toBe(true);
  });
  it("vuole gli orari con i due punti", () => {
    expect(verificaLessico("dalle 18.30").some((e) => e.grave)).toBe(true);
  });
  it("segnala senza bloccare le costruzioni per negazione", () => {
    const e = verificaLessico("Non è un corso, è un'esperienza.");
    expect(e).toHaveLength(1);
    expect(e[0]!.grave).toBe(false);
  });
  it("chiede il nome completo di ICF alla prima menzione", () => {
    expect(verificaLessico("Corsi accreditati ICF")).toHaveLength(1);
    expect(verificaLessico("International Coaching Federation (ICF). Poi ICF.")).toEqual([]);
  });
});

describe("forma", () => {
  it("conta le parole senza gli hashtag", () => {
    expect(contaParole("Una frase di prova. #coaching #Ariadne")).toBe(4);
  });
  it("segnala troppi hashtag e lunghezza fuori fascia", () => {
    const e = verificaForma("Breve. #a #b #c #d #e #f #g #h #i", "Annuncio evento");
    expect(e).toHaveLength(2);
  });
});
