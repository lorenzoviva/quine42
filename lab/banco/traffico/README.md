# Il banco del traffico (T839, ADR-0461)

Tutto offline, sulle copie dei mondi di `T743` clonate in `universes/`. L'uso è nella prima riga di ogni file; il mondo lo apre `../gente-cammina/mondo.ts`.

- `traffico.ts`: il traffico del seme attorno a un luogo per tanti secondi: chi entra ed esce, chi si tocca, chi resta fermo, quanto costa; al primo ingorgo si ferma, racconta che cosa ha sentito ognuno e fa un disegno.
- `corriera.ts`: una corsa sulla linea come la fa chi gioca: aspetta alla palina, sale, si siede, scende alla fermata dopo.
- `disegno.ts`: la pianta delle strade con chi va, la sua traiettoria, chi cammina, ciò che c'è.
- `browser.js`: gli aiuti nella pagina (`T839.go`, `riders`, `watch`, `stops`).

Imparato (28/12/2026):

- **`neapolis` 1,0** (l'incrocio 36,0), mille secondi: duecento mezzi, al più nove insieme, nessuno si tocca, nessun ingorgo. **`orichalcum` 0,0** e **`aurora` 0,0**, dieci minuti ciascuno: senza segnali, nessun ingorgo.
- Una corsa: dalla palina 25,-4 di `neapolis` a quella del capolinea, -59,32, cento caselle in quarantacinque secondi.
- Gli ingorghi trovati così, e da dove venivano: un lampione che il bordo dello scafo passava senza vederlo (stava **sotto**); un autobus che aspettava la sua ora in mezzo alla strada; le bici sul ciglio della strada maestra;
  una coppia di vie provata senza lo spazio che ognuno lascia davanti a sé; tre che si aspettano in cerchio. Un ingorgo si capisce solo col disegno e con ciò che ha sentito ognuno: il numero dei fermi non dice niente.
- Una prova lunga sulla macchina carica va a un secondo di mondo per secondo; la città di `tests/traffico-mondo.test.ts` a sette.
