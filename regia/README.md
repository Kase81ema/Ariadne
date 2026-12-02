# Ariadne Regia

App interna del team Ariadne: pannello per il piano editoriale e per le attività di segreteria, didattica, eventi e community. Notion resta la fonte di verità dei dati della scuola.

Il resto del repository contiene una vecchia app (e-learning, FastAPI + MongoDB) non più in uso: Regia è indipendente e non la tocca.

## Decisioni prese

| Tema | Decisione | Data |
| --- | --- | --- |
| Posizione del codice | Cartella `regia/` in questo repository | 2026-12-02 |
| Hosting | Cloudflare (Workers), già collegato a GitHub | 2026-12-02 |
| Aggiornamento da Notion | Ogni 15 minuti in orario di lavoro, fermo di notte | 2026-12-02 |
| Login | Account Google Workspace della scuola | 2026-12-02 |
| Manutenzione | Team Ariadne | 2026-12-02 |
| Modello AI | Messages API di Anthropic, chiave a consumo; modelli per fasce da configurazione | 2026-12-02 |

## Tappe

0. **Prova** — script che scrive bozze da Notion via API, in sola lettura, con misura dei costi. *In corso.*
1. Fondamenta · 2. Sola lettura · 3. Approvazione · 4. Routine · 5. Processi guidati · 6. Collegamenti · 7. Analisi e foto

Specifica completa: documento «Ariadne Regia — specifica di progetto per Claude Code», v0.1 del 2 dicembre 2026.

## Mock-up

Quattro schermate (Oggi, Processo guidato, Approvazione, Calendario): artefatto Design del team.
