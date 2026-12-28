# Il banco del traffico (T839, ADR-0461)

Tutto offline, sulle copie dei mondi di `T743` clonate in `universes/`. L'uso è nella prima riga di ogni file; il mondo lo apre `../gente-cammina/mondo.ts`.

- `traffico.ts`: il traffico del seme attorno a un luogo per tanti secondi: chi entra ed esce, chi si tocca, chi resta fermo e dietro a chi, quanto ha aspettato chi ha aspettato di più, quanto costa; al primo ingorgo si ferma, racconta che cosa ha sentito ognuno e fa un disegno.
- `corriera.ts`: una corsa sulla linea come la fa chi gioca: aspetta alla palina, sale, si siede, scende alla fermata dopo.
- `disegno.ts`: la pianta delle strade con chi va, la sua traiettoria, chi cammina, ciò che c'è.
- `browser.js`: gli aiuti nella pagina (`T839.go`, `riders`, `watch`, `stops`, `drive`, `waitBus`, `levels`). Con la preview si copia nella cartella servita e si carica con un `<script src>`; la scheda di Claude in Chrome va a un fotogramma al secondo, `drive()` fa andare il
  mondo al suo passo.

Imparato (28/12/2026):

- **Un posto solo non basta.** `neapolis` 1,0 (l'incrocio 36,0) per mille secondi non mostrava niente; il browser, a due isolati da lì, sei mezzi fermi per cento secondi. Si guarda da `2,1`, `3,0`, `2,0`, `1,1`, `1,0` (settecento secondi l'uno) e si
  legge **quanto ha aspettato chi ha aspettato di più**, non solo se c'è un ingorgo: ora da 20 a 31 secondi, da settanta a centoventi mezzi per volta, nessuno si tocca. `orichalcum` 0,0 e `aurora` 1,0, senza segnali: 37 e 9 secondi.
- Che cosa li faceva stare fermi, in ordine: un autobus che non tornava nella sua corsia dopo un palo; un'auto parcheggiata alla bocca di un incrocio; chi aspettava in mezzo a un incrocio; chi leggeva in mezzo alla strada (il suo posto di quell'ora);
  uno scafo giudicato dalla sua scatola da chi guarda e dai suoi voxel da chi traccia; un autobus che aspettava due minuti la sua ora in strada; l'ultimo della linea, al capolinea, con qualcuno a piedi accanto.
- Una corsa: dalla palina 25,-4 di `neapolis` a quella del capolinea, -59,32, cento caselle in quarantacinque secondi.
- Gli ingorghi trovati così, e da dove venivano: un lampione che il bordo dello scafo passava senza vederlo (stava **sotto**); un autobus che aspettava la sua ora in mezzo alla strada; le bici sul ciglio della strada maestra;
  una coppia di vie provata senza lo spazio che ognuno lascia davanti a sé; tre che si aspettano in cerchio. Un ingorgo si capisce solo col disegno e con ciò che ha sentito ognuno: il numero dei fermi non dice niente.
- Chi cambia livello: `T839.levels()` accanto al tram di `neapolis` (`93, 44`), 0,33 caselle in un tick del kernel, 0,027 al più in un fotogramma. La pagina disegna anche da sé: si contano solo i fotogrammi a un tick l'uno dall'altro.
- Una prova lunga sulla macchina carica va a un secondo di mondo per secondo; la città di `tests/traffico-mondo.test.ts` a sette.
