# I treni e le corse nel browser (T738, C16 della catena delle scale)

Data: 2026-12-23 · kernel 0.14.31 · Decisione: [ADR-0411](../../../docs/adr/0411-il-treno-di-piu-carrozze-e-il-servizio-a-orario.md) ·
Dettagli: [`docs/architettura/reti-del-mondo.md`](../../../docs/architettura/reti-del-mondo.md#i-treni-e-le-corse-di-linea) · Studio:
[`docs/design/catena-delle-scale.md`](../../../docs/design/catena-delle-scale.md) §§ 6.5, 8.2; prima di questa:
[`lab/banco/binario/`](../binario/README.md)

Il «Fatto quando» di T738 chiede di **prendere un treno a tre vagoni in curva da una fermata all'altra**. Qui ci sono le schermate e ciò che
si è letto dalla console.

## L'universo della prova

Nessun universo sul disco ha un mezzo su rotaia, quindi è fatto dal seme, senza chiamate ai modelli: [`prepara.mjs`](prepara.mjs) copia
`universe/` e ne fa il mondo delle colline del seme 42 (lo stesso di `tests/corsa.test.ts`), con la ferrovia di riferimento che **dice un
servizio** (`net.service`: una motrice e due carrozze, una corsa ogni 160 secondi, dodici a una fermata) e i due mezzi dei test
(`tests/fixtures/motrice-prova.xml`, `tests/fixtures/carrozza-prova.xml`). I treni li mette il kernel. [`browser.js`](browser.js) sono gli
aiuti da caricare in console (`T738.runs()`, `T738.stand(x, y)`, `T738.until(…)`, `T738.menu(id)`).

```sh
node lab/banco/treno/prepara.mjs universes/treno            # la cartella non deve esistere
node tools/pipeline/pipeline.mjs turno browser -- node node_modules/vite/bin/vite.js --port 4738 --strictPort
# http://localhost:4738/?skip&offline&universo=treno
```

## Nel browser, da soli

Dieci secondi dopo l'avvio il kernel ha letto le prime due linee attorno alla partenza e i loro treni sono nel mondo; quello della
percorrenza `net.rail:0:0:0` (tre fermate: (29,8, 0), (101,8, 36) e (150,2, 36)) arriva alla prima dopo una trentina di secondi. Il tappeto è
acceso, il viandante è portato come nel gioco.

1. **La corsa arriva.** Il viandante aspetta accanto al binario; i cancelletti (gialli) sono chiusi, le tre carrozze sul rettilineo, in ritardo
   di zero secondi.
   ![La corsa arriva alla fermata](browser/01-la-corsa-arriva-alla-fermata.jpg)
2. **Ferma, si apre.** Dopo mezzo secondo i cancelletti spariscono dai varchi (`run: open`, `done: ["open"]`); il menu dice «Sali». A bordo
   dice «Mettiti ai comandi» spento, «È una corsa di linea: segue il suo orario, non si guida.», e «Scendi».
   ![Ferma, i cancelletti aperti, il viandante a bordo](browser/02-ferma-i-cancelletti-aperti-il-viandante-a-bordo.jpg)
3. **La curva.** «La corsa riparte.»: «Scendi» è spento («si scende quando è ferma»). Ottanta caselle più in là la via gira due volte su archi di
   raggio sei: ogni carrozza sulla sua parte di arco (le prue a 0, 0,14 e 0,76 rad), nessuna fuori dalle rotaie, i varchi fra l'una e l'altra
   sempre uguali lungo il binario.
   ![I tre vagoni entrano nella curva](browser/03-i-tre-vagoni-entrano-nella-curva.jpg)
   ![I tre vagoni sulla curva](browser/04-i-tre-vagoni-sulla-curva.jpg)
4. **L'altra fermata.** Dopo 27 secondi, un luogo a est e due a sud: «La corsa è ferma: si sale e si scende.», «Scendi.»; ripartita, il
   viandante resta dov'è sceso e il menu della corsa in marcia dice «si sale quando è ferma».
   ![Sceso alla fermata dopo](browser/05-sceso-alla-fermata-dopo.jpg)
5. **Il proprio treno.** Una motrice e due carrozze ferme sul binario (messe dalla console): «Aggancia la carrozza» due volte, i varchi si
   stringono, «Mettiti ai comandi»; col tasto «destra» il treno va alla curva e la percorre senza cambiare tasto.
   ![Due carrozze agganciate, ai comandi della motrice](browser/06-due-carrozze-agganciate-ai-comandi-della-motrice.jpg)
   ![Il proprio treno guidato nella curva](browser/07-il-proprio-treno-guidato-nella-curva.jpg)
6. **Sul binario di una corsa.** Il treno lasciato sulla curva ferma la corsa che torna (`run:held`), che dopo venti secondi torna indietro
   (`run:back`) e serve le fermate che raggiunge.
   ![La corsa ferma davanti al treno sul suo binario](browser/08-la-corsa-ferma-davanti-al-treno-sul-suo-binario.jpg)
7. **Riaperto.** Ricaricata la pagina il treno è agganciato com'era (`trail` 3,7), il viandante a bordo; la corsa è dove l'ora la vuole.

Nessun guasto del kernel, nessun errore del gioco in console (solo messaggi di un'estensione del browser al caricamento).

## Che cosa ha trovato la prova

**La corsa si fermava di colpo** davanti a ciò che ingombrava il binario, da quattro caselle al secondo a zero. Ora guarda avanti quanto le
serve per fermarsi, frena e si accosta: nella seconda prova 4 → 3,6 → 3,1 → … → 0,6 in due secondi, poi ferma a contatto
(`tests/corsa.test.ts` lo afferma).

## Che cosa non è provato nel browser

In molti (due client nei test: `tests/treno-molti.test.ts`), una corsa in galleria o su un viadotto, il tocco, un servizio scritto dal Concilio
vero.
