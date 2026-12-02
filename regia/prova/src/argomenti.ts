// I 5 argomenti della prova di qualità, scelti dai dati reali del 2 dicembre 2026.

// Campi che possono uscire da ogni tabella verso il modello (minimizzazione, sezione 10).
// Note operative, compensi, ricavi e margini restano fuori.
export const CAMPI_AMMESSI = {
  Eventi: [
    "Nome evento", "Tipologia", "Stato evento", "Data inizio", "Data fine", "Orario", "Sede",
    "Modalità", "Prezzo", "A pagamento", "Pubblico", "CTA", "Descrizione breve", "Testo pagina",
    "Trainer/Relatori", "Link pagina evento", "Link registrazione", "Link Tally", "Capienza massima",
    "Percorso collegato",
  ],
  Edizioni: [
    "Codice edizione", "Stato edizione", "Stato iscrizioni", "Modulo1", "Modulo2", "Modulo3", "Modulo4",
    "Early bird fino al", "Orari", "Incontri online", "Sede", "Prezzo edizione", "Posti totali",
    "Trainer principali", "Link Tally", "Percorso",
  ],
  Percorsi: [
    "Nome percorso", "Tipo", "Descrizione breve", "Presentazione (testata)", "Per chi è", "Rivolto a",
    "Cosa è incluso", "Struttura", "Capacità apprese", "Valori", "Prerequisiti", "Credenziale ICF in vista",
    "Ore di formazione", "Durata (mesi)", "Formati", "Prezzo standard", "Prezzo early bird",
    "Prezzo entro 1 mese", "Pagamento e rate", "Max partecipanti", "Link pagina web",
  ],
} as const;

export type Tabella = keyof typeof CAMPI_AMMESSI;

export type Argomento = {
  n: number;
  slug: string;
  titolo: string;
  segnale: string;
  linea: "B · Crescita" | "A · Community";
  canali: string[];
  formato: string;
  record: { tabella: Tabella; pageId: string };
  /** Esempi del calendario che parlano dello stesso argomento: esclusi, per non copiare. */
  escludiEsempiCon: string[];
  giudice: string;
};

export const ARGOMENTI: Argomento[] = [
  {
    n: 1,
    slug: "apericoaching-natale",
    titolo: "Apericoaching di Natale, 15 dicembre",
    segnale: "Nuovo evento aperto",
    linea: "A · Community",
    canali: ["LinkedIn", "WhatsApp community", "Brevo · evento"],
    formato: "Annuncio evento",
    record: { tabella: "Eventi", pageId: "37216efa1d0d81b1a723f59a66e4b570" },
    escludiEsempiCon: ["apericoaching di natale", "apericoaching 15 dic"],
    giudice: "Emanuele Casero",
  },
  {
    n: 2,
    slug: "team-coaching-early-bird",
    titolo: "Team Coaching Program, early bird fino al 25 dicembre",
    segnale: "Early bird in scadenza",
    linea: "B · Crescita",
    canali: ["Brevo · corso", "LinkedIn"],
    formato: "Post singolo",
    record: { tabella: "Edizioni", pageId: "3fe16efa1d0d807eb7cce874db3571ed" },
    escludiEsempiCon: ["team coaching"],
    giudice: "Arianna Perrone",
  },
  {
    n: 3,
    slug: "core-coaching-gennaio-2027",
    titolo: "Core Coaching Program, edizione da gennaio 2027",
    segnale: "Edizione con iscrizioni aperte",
    linea: "B · Crescita",
    canali: ["LinkedIn", "Newsletter"],
    formato: "Post singolo",
    record: { tabella: "Edizioni", pageId: "40616efa1d0d80a1a1d4cf9d293ccfff" },
    escludiEsempiCon: ["core coaching"],
    giudice: "Arianna Perrone",
  },
  {
    n: 4,
    slug: "lab-quadrante-maschera",
    titolo: "Lab online «Attraverso lo specchio del Quadrante Maschera», 11 dicembre",
    segnale: "Nuovo evento aperto",
    linea: "B · Crescita",
    canali: ["LinkedIn", "WhatsApp community"],
    formato: "Annuncio evento",
    record: { tabella: "Eventi", pageId: "37216efa1d0d8136aa9bd8ed69424e9d" },
    escludiEsempiCon: ["maschera"],
    giudice: "Emanuele Casero",
  },
  {
    n: 5,
    slug: "coaching-day-rho",
    titolo: "Coaching Day a Rho Fiera, 21 ottobre",
    segnale: "Evento concluso",
    linea: "A · Community",
    canali: ["LinkedIn"],
    formato: "Racconto dopo evento",
    record: { tabella: "Eventi", pageId: "37216efa1d0d8148a1cbcf486106a6cc" },
    escludiEsempiCon: ["coaching day"],
    giudice: "Emanuele Casero",
  },
];
