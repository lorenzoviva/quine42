# L'arricchimento della libreria: una prova pagata

Data: 2026-12-04 · universo `neapolis` (una copia in memoria, niente scritto sul disco) · Gemini diretto, `gemini-3.1-flash-lite` · manopola dei luoghi 1, le altre a 0 · al più 12 contenuti · tetto $1.000

Le mancanze all'inizio, vicino al centro: distribution:rione-lavandaie, names:rione-lavandaie, people:rione-lavandaie, distribution:cantiere-linea-2, distribution:centro-direzionale, distribution:commons, distribution:corso-partenope, distribution:mercato-del-pendino, names:cantiere-linea-2, names:centro-direzionale, names:commons, names:corso-partenope, names:mercato-del-pendino, people:commons, distribution:colle-dei-gelsi, distribution:lungomare-rondini, distribution:porto-di-neapolis, names:colle-dei-gelsi, names:lungomare-rondini, names:porto-di-neapolis, distribution:officine-dei-granili, distribution:stazione-centrale, names:officine-dei-granili, names:stazione-centrale, people:officine-dei-granili.

| # | Mancanza | Scritto | Chiamate (compito: prompt / cache / risposta) | Dollari |
|---|---|---|---|---|
| 1 | `distribution:rione-lavandaie` | sì | library.region: 6619 / 0 / 1011 | $0.0032 |
| 2 | `names:rione-lavandaie` | sì | library.names: 6780 / 3799 / 1900 | $0.0037 |
| 3 | `people:rione-lavandaie` | sì | library.people: 11227 / 0 / 5332; library.people: 11273 / 8621 / 3224 | $0.017 |
| 4 | `interiors:civic` | sì | library.interiors: 2851 / 0 / 1439 | $0.0029 |
| 5 | `interiors:dwelling` | sì | library.interiors: 2838 / 0 / 1680 | $0.0032 |
| 6 | `interiors:shop` | sì | library.interiors: 2839 / 0 / 1522 | $0.0030 |
| 7 | `interiors:worship` | sì | library.interiors: 2840 / 0 / 235 | $0.0011 |
| 8 | `distribution:cantiere-linea-2` | sì | library.region: 6641 / 3679 / 1080 | $0.0025 |
| 9 | `distribution:centro-direzionale` | sì | library.region: 6651 / 3674 / 355 | $0.0014 |
| 10 | `distribution:commons` | sì | library.region: 6910 / 3714 / 330 | $0.0014 |
| 11 | `distribution:corso-partenope` | sì | library.region: 6657 / 3671 / 368 | $0.0014 |
| 12 | `distribution:mercato-del-pendino` | sì | library.region: 6672 / 3669 / 323 | $0.0013 |

| Compito | Chiamate | Prompt medio | Cache media | Risposta media | Stima del censimento (prompt / risposta) | Dollari a chiamata |
|---|---|---|---|---|---|---|
| `library.interiors` | 4 | 2842 | 0 | 1219 | 2600 / 220 | $0.0025 |
| `library.names` | 1 | 6780 | 3799 | 1900 | 7000 / 1400 | $0.0037 |
| `library.people` | 2 | 11250 | 4311 | 4278 | 9000 / 5000 | $0.0083 |
| `library.region` | 6 | 6692 | 3068 | 578 | 6800 / 500 | $0.0018 |

In tutto: 12 contenuti chiesti, 12 scritti, 13 chiamate, $0.041.
- `library.interiors`: in media 9033 caratteri di sistema e 626 di richiesta.
- `library.names`: in media 21649 caratteri di sistema e 1822 di richiesta.
- `library.people`: in media 31485 caratteri di sistema e 8074 di richiesta.
- `library.region`: in media 21649 caratteri di sistema e 1530 di richiesta.

## Che cosa dice

- Dodici contenuti, tutti scritti e validati, per 0,041 $: un contenuto costa da 0,1 a 1,7 centesimi con Flash-Lite. Ai 12 contenuti
  all'ora del tetto predefinito l'arricchimento costa sui 4-5 centesimi l'ora con questo modello: meno di un decimo dei 200 piani l'ora che
  il Cartografo scriveva (0,8 $, lo studio § 3.4).
- L'ordine è quello voluto: la regione sotto i piedi del viandante per prima (i pesi, i nomi, la gente), poi gli interni dei ruoli che i suoi
  pesi hanno appena nominato (stessa distanza: zero), poi i pesi delle regioni attorno, la più vicina prima.
- I nuclei sono la cosa più cara (una risposta di 3-5 000 token) e la sola che è tornata indietro una volta col motivo.
- Gli interni di un ruolo pensano cinque volte quello che scrivono (Flash-Lite col ragionamento basso): 1 200 token di risposta per 200 di regole.
- La struttura di un ruolo non c'è: con la manopola dei modelli a zero lo Scultore non lavora, e il direttore la lascia in attesa.
- I token misurati sono in `CALL_TOKENS` (`src/kernel/coefficients.ts`), segnati come misurati.
