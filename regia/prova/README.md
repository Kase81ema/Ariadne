# Tappa 0 · Prova di scrittura

Script che scrive bozze di comunicazione partendo dai dati Notion, con lo stesso contesto che userà l'app: istruzioni stabili, indicazioni apprese, esempi approvati per canale, diario, dati del lavoro. **Non scrive mai su Notion.**

## Comandi

```bash
npm install
npm run contesti        # solo lettura da Notion: mostra il contesto che riceverebbe Claude
npm run bozze           # scrive le bozze dei 5 argomenti, con controlli e costi
npm run bozze -- --argomento=1,4
npm run confronto       # prepara la pagina del confronto alla cieca
npm test                # test dei controlli sul testo
```

Servono:
- il token Notion dell'integrazione «Regia - prova» (nell'ambiente cloud lo inserisce il proxy; altrove: variabile `NOTION_TOKEN`);
- la chiave Anthropic nella variabile `ANTHROPIC_API_KEY`.

I risultati vanno in `output/` (escluso da git: contiene testi letti da Notion).

## Come funziona

| File | Cosa fa |
| --- | --- |
| `src/argomenti.ts` | I 5 argomenti della prova e i campi che possono uscire da ogni tabella |
| `src/contesto.ts` | Costruttore di contesto, dal blocco più stabile al più variabile |
| `src/scrittura.ts` | Una chiamata a Claude per idea, tutti i canali insieme, risposta strutturata |
| `src/controlli.ts` | Verifica dei fatti, lessico di Ariadne, lunghezze. Solo codice |
| `src/esegui.ts` | Esegue tutto; se i controlli trovano errori gravi, riscrive una volta |
| `src/confronto.ts` | Pagina con le due versioni in ordine casuale |

## Confronto alla cieca

1. Il team chiede al progetto Claude le bozze per i 5 argomenti (testo sotto) e le salva in `progetto/1.md` … `progetto/5.md`.
2. `npm run bozze`, poi `npm run confronto`.
3. Chi giudica apre `output/confronto.html`, sceglie e invia i risultati.

Richiesta da dare al progetto Claude, una per argomento:

> Scrivi le bozze per questa idea, una per ogni canale indicato, seguendo le tue istruzioni.
> Idea: [titolo dell'argomento] · Segnale: [segnale] · Linea: [linea] · Formato: [formato] · Canali: [canali].
> Usa solo i dati che trovi su Notion.
