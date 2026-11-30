# ADR-0310 — L'ambientazione del mondo si dice in `universe.json`, non si indovina dal tema

- **Stato**: accettato
- **Data**: 2026-11-29
- **Task**: T620 (D5 A di T596)
- **Estende**: ADR-0297 (il complesso nel gioco, `universe.json → complexes`), ADR-0136 e ADR-0152 (la versione del kernel e le migrazioni)

## Contesto

Un mondo che costruisce complessi li tesse dal modulo del set strutturale della sua ambientazione (`bricks.aurora`, `bricks.neapolis`,
`bricks.steampunk`). Fino a T620 il kernel la ricavava ogni volta (`complexModuleOf`): dal nome dell'universo, se è quello di un set, o dal
testo del tema, se è parola per parola uno di quelli della Genesi (`themeOfText`, `THEME_SETTINGS`). Un universo di prima non ci arriva:
il tema di `orichalcum` è il suo testo italiano («# Tema: Le Città del Vapore»), non quello inglese del seme, e coi complessi accesi non
avrebbe complessi; la prova pagata di T596 l'ha preso per nome. L'autore ha scelto l'opzione A di D5: l'ambientazione detta una volta.

## Decisione

- `universe.json → setting` dice l'ambientazione, il `setting` di un set strutturale (`aurora`, `neapolis`, `steampunk`, un nome semplice;
  il resto non si legge). `complexes` resta l'interruttore dei complessi, accanto.
- La **Genesi** lo scrive con `complexes` per un tema dell'elenco che ha un set (`chooseNature`); un tema scritto a mano non lo dice.
- Il **contratto 0.13** (kernel 0.13.0): la migrazione `0.12 → 0.13` (`src/kernel/migrations.ts`, `settingFor0_13`) lo scrive una volta per un
  universo che non lo dice, dal nome se è un'ambientazione, o dal titolo del tema: quello inglese del seme o quello italiano di prima
  (Valmora → `aurora`, le Città del Vapore → `steampunk`, la Grande Città → `neapolis`). La tabella è del passo, ferma: un tema o un set che
  verranno non cambiano ciò che ha scritto. Non tocca `complexes` né i piani, né i programmi (`PROGRAM_STEPS` porta una carta fatta a mano
  di 0.12 com’è). Senza nome né titolo riconosciuto non scrive niente.
- Il **master** lo sceglie fra le ambientazioni dei moduli del mondo, o lo toglie (`Kernel.setSetting`, `Kernel.complexSettings`; la riga
  «Ambientazione» della console): un commit; mai su uno specchio né su un universo che si legge soltanto.
- `complexModuleOf` legge `setting` prima del nome e del testo del tema; un'ambientazione detta che nessun modulo ha non ne prende un'altra.
  Senza il campo il kernel la ricava come prima.

## Conseguenze

- `orichalcum`, portato, è `steampunk`: coi complessi accesi li tesse da `bricks.steampunk` (`tests/ambientazione.test.ts`).
- Un universo del contratto 0.13 su un kernel 0.12 si legge soltanto, come ogni contratto nuovo; gli universi di 0.12 si portano al caricamento.
- Il campo non va ai client (`UNIVERSE_FIELDS` non lo nomina): un client tesse i complessi dall'id del modello, che dice già l'ambientazione.
