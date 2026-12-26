# Un task fermo per la rete mentre aspetta un comando in sottofondo

Stato: aperta

**Contesto.** Il 26/12/2026 la rete è mancata dalle 22:50 alle 23:35. Il turno di `T830` è finito su «API Error» mentre la sua suite era in coda per il turno dei test. La CLI
di Claude resta viva finché vive il comando in sottofondo, quindi per la pipeline il task era ancora `in corso`; al ritorno della rete ha ripreso solo `T831`, il cui processo era
uscito. Se n'è accorto l'autore, e alle 23:47 l'orchestratore ha svegliato `T830` con un messaggio (`SendMessage`), senza perdere la suite.

È lo stesso caso del limite delle 5 ore, che la pipeline riconosce da `T794` (ADR-0418); per la rete manca. Le cadute di rete di Claude nel diario sono due, il 17/12 e il 26/12, di
circa mezz'ora l'una. Se il comando in sottofondo è una suite il danno è piccolo: finisce da sola e sveglia l'agente. Se è una preview, che non finisce mai, il task resta fermo e
tiene il turno del browser finché qualcuno non se ne accorge.

**Domanda.** La pipeline deve accorgersene da sola?

- **A (raccomandata):** sì, con un task piccolo dopo la run 6 (circa 1 % della settimana di Gemini, su `hydrogen`; vuole un riavvio della pipeline). Al ritorno della rete riconosce i
  task fermi così: una suite in corso la lascia finire, negli altri casi riprende la conversazione come fa al reset del limite.
- **B:** no, si guarda a mano: dopo una caduta di rete l'orchestratore controlla i task in corso e sveglia chi è fermo.
