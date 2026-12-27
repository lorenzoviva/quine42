# Un task fermo per la rete mentre aspetta un comando in sottofondo

Stato: chiusa, autore 27/12/2026: **A**, `T847` approvato dalla pagina della pipeline e lanciato alle 13:41

**Contesto.** Il 26/12/2026 la rete è mancata dalle 22:50 alle 23:35. Il turno di `T830` è finito su «API Error» mentre la sua suite era in coda per il turno dei test. La CLI
di Claude resta viva finché vive il comando in sottofondo, quindi per la pipeline il task era ancora `in corso`; al ritorno della rete ha ripreso solo `T831`, il cui processo era
uscito. Se n'è accorto l'autore, e alle 23:47 l'orchestratore ha svegliato `T830` con un messaggio (`SendMessage`), senza perdere la suite.

È lo stesso caso del limite delle 5 ore, che la pipeline riconosce da `T794` (ADR-0418); per la rete manca. Le cadute di rete di Claude nel diario sono due, il 17/12 e il 26/12, di
circa mezz'ora l'una. Se il comando in sottofondo è una suite il danno è piccolo: finisce da sola e sveglia l'agente. Se è una preview, che non finisce mai, il task resta fermo e
tiene il turno del browser finché qualcuno non se ne accorge.

**I fatti nuovi (27/12, 11:20).** Fra le 23:03 del 26 e le 11:20 del 27 la rete è caduta sei volte, da pochi minuti a mezz'ora. Un task è rimasto fermo così una volta (`T830`); gli altri li ha ripresi
la pipeline. Le notti fino alla run 6 sono tre, e una preview ferma di notte può tenere il turno del browser fino al mattino.

**Domanda** (in chat il 26/12, riproposta il 27/12 col numero **15**). La pipeline deve accorgersene da sola?

- **A (raccomandata):** sì, adesso: è `T847`, già scritto, su `hydrogen`. Usa i crediti di Gemini che il 29/12 alle 06:08 si azzerano comunque, niente di Claude. Al ritorno della rete lascia finire
  una suite, e negli altri casi riprende la conversazione come fa al reset del limite. Vuole un riavvio della pipeline, che l'orchestratore dà quando i due task su Claude finiscono vicini.
- **B:** dopo la run 6.
- **C:** no, si guarda a mano: dopo una caduta di rete l'orchestratore controlla i task in corso, quando qualcosa lo sveglia, e fa ripartire chi è fermo.
