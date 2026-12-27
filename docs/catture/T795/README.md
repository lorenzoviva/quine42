# T795 — Il Concilio scrive impianti e ipogei

Kernel 0.14.74 ([ADR-0454](../../adr/0454-il-concilio-scrive-impianti-e-ipogei.md)), il 27/12/2026, da soli e offline, su due mondi nati dal banco
[`lab/banco/impianti-concilio/`](../../../lab/banco/impianti-concilio/README.md): la loro mappa e la loro bibbia nominano opere grandi, i modelli sono quelli locali.

| Foto | Che cosa si vede |
|---|---|
| `neapolis-tribuna.jpg` | «Ippodromo delle Mimose», un impianto scritto dal Concilio per la regione che lo dice: la pista, la tribuna, i cavalli in corsa col servizio di `world.precinct-service` |
| `neapolis-scuderie.jpg` | le scuderie sul bordo della stessa pista |
| `neapolis-box-senza-tavoli.jpg` | dentro le scuderie: nei box solo paglia e mangiatoie, benché la regione dia agli edifici il ruolo di una fattoria |
| `neapolis-le-gru.jpg` | «Centro commerciale Le Gru», promesso dalla bibbia: è la galleria, dove la promessa lo dice, e una sola |
| `neapolis-bocca-della-cava.jpg` | la bocca della «Cava del Monte Ferro», un ipogeo scritto dal Concilio |
| `neapolis-terzo-piano-della-cava.jpg` | il terzo piano della cava, raggiunto a piedi dalla bocca: vene, torce, carrelli |
| `aurora-la-fiera.jpg` | «Fiera», un impianto senza esempio nel seme: coi modelli locali è uno spiazzo di 2 × 2 luoghi, e il suo lotto è un edificio della libreria |
| `aurora-rocca-di-brentalta.jpg` | «Rocca di Brentalta», una difesa promessa in un mondo coi castelli: è il castello del blocco, col nome della promessa |

## A piedi

Coi passi del kernel: 145 caselle su 145 del giro della pista, e di lì nella corsia dei box; 74 caselle su 74 dalla bocca della cava al terzo piano. Nessun guasto.

## Una richiesta vera di `genesis.layouts`

Dalla coda dell'abbonamento (`claude-opus-5-5`, mai le API), per un mondo moderno, con `lab/scripts/ambienti-prova.ts`: una richiesta, 128 s, 13 682 token di prompt e 14 629 di
risposta. **È entrata al primo colpo**: 14 ambienti validi su 14, tre timbri nuovi (condominio, campetto, cascina), nessun dungeon.

- **`setting` non c'è da giudicare**: né la richiesta né lo schema lo chiedono, perché gli ambienti che il Cartografo scrive sono del loro mondo soltanto.
- Fra i 14 ci sono «Centro commerciale Le Gru» e «Ospedale Maggiore», ambienti al chiuso col nome che direbbe anche un impianto.

## Sulle copie di T743 (lette, mai scritte)

- `orichalcum`, «Ippodromo delle Mura»: riceve la sua pista, con la regione spostata di un luogo.
- `neapolis`, «Ippodromo delle Mimose»: un fiume la attraversa e attorno non c'è un 3 × 3 libero e mai visto; resta com'è.
