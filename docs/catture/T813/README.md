# T813 — Il tempo che fa (27/12/2026)

Viste in Chrome sulla build del branch (kernel 0.14.76), coi modelli locali, su una copia di `aurora` della run 5 nata prima di `sys.weather`: il modulo, il suono e la voce dell'indice le sono arrivati alla prima apertura. La luce è
tenuta a mezzogiorno nel solo disegno. Il banco: [`lab/banco/tempo/`](../../../lab/banco/tempo/README.md).

| Foto | Che cosa si vede |
|---|---|
| `1-cascina-prima.jpg`, `2-cascina-pioggia.jpg` | la Cascina dei campi, terra temperata, senza il tempo e con la pioggia a 0,8: cielo di tempesta, da 600 a 660 gocce |
| `3-pioggia-dal-chiuso.jpg` | dentro una casa della cascina: piove attorno, non nella stanza |
| `4-cascina-nebbia.jpg` | lo stesso posto tre giorni dopo, nella nebbia (0,6) |
| `5-mulinella-prima.jpg`, `6-mulinella-neve.jpg` | Mulinella, tre luoghi più a sud, dove i terreni sono in parte neve: nevica (0,6) e il suolo si imbianca |
| `7-che-tempo-fa.jpg` | «Buongiorno Bruno. Che tempo fa oggi?» a Bruno Palaferma, sotto la neve |

- **Due climi nella stessa giornata** (la 0, fra le ore 0,8 e 0,98): a sud, su terreni di neve, nevicava (Le Cripte 0,7, la terra fra le regioni 0,55); otto luoghi più a nord, su prati, pioveva (0,6).
- **Il passaggio**, ogni 13 secondi di mondo dalla fine della pioggia: 0,8 · 0,7 · 0,45 · 0,2 · 0, le nuvole ancora per un quarto di minuto, poi il sereno; le gocce a schermo 596 · 551 · 371 · 173 · 0.
- **La risposta di Bruno** è di un modello vero (Haiku 5.5, `claude -p` isolato) alla richiesta che il gioco ha scritto, rimessa a mano nella pagina, che era offline. Con «steady snow, an overcast sky»: «Neve fitta, e cielo basso come
  un coperchio di pentola. Il legno però non se ne cura: lui vuole solo asciugarsi piano sotto la tettoia». La stessa richiesta con «a clear sky, dry»: «Il cielo è sereno e asciutto, niente nuvole: il legno oggi si lascia lavorare
  bene».
- **In una cantina** (due caselle sotto, sotto una casa di Mulinella mentre fuori nevicava): `weather_here` dice `none`, la gente lì non ha la riga del tempo, il cielo non si vede.
- **Dopo la riapertura** le stesse 93 ore di tre terre danno lo stesso tempo, e nevica dal primo istante.
- **Tolto il modulo** (un commit nella copia) il cielo è sereno e non torna all'apertura; resta il guasto `seed:sys.weather`, come per ogni modulo di base che manca (ADR-0423), che dice come riprenderlo.

## Il suono della pioggia, per l'autore

Un clic nella pagina, poi dalla console, coi due aiuti del banco caricati: `TEMPO.vai(TEMPO.quando('rain', '~0', { temperate: 1 }, 0.8))` in una terra temperata, e si ascolta: quattro secondi alla volta, senza stacchi. Più
piano: lo stesso con 0,2. Da solo, senza il gioco: `npx vite-node lab/scripts/mjx-sound.ts -- sound-effect-rain` scrive i `.wav` in `lab/out/suono/`.

## Un universo nuovo coi modelli locali (T818)

`?offline&universo=nuovo-t813`, senza `?skip`: dietro il titolo il mondo è fermo (ora 0, nessun individuo, nessun luogo scritto, solo bozze); la Genesi parte dal bottone, poi in 36 secondi di mondo 32 luoghi composti. Da guardare: dopo 50
secondi attorno alla partenza c'erano boschi e rovine, e nessuna persona né animale.
