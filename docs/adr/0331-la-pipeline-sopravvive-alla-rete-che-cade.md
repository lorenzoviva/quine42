# ADR-0331 — La pipeline sopravvive alla rete che cade: ritenta fino a ogni 30 minuti

Data: 2026-12-02 · Stato: accettato (task T648 del backlog) · Estende: ADR-0072 (la pipeline), ADR-0079 (l'ambiente dell'orchestratore), ADR-0285 (il generatore fuori dai posti)

## Contesto

La mattina del 1/12/2026 la connessione wifi è caduta e il modem rispondeva a ogni richiesta con la propria pagina («collega il cavo»), provocando errori di connessione e di certificato SSL nelle chiamate a Claude Code: un task in corso (`T483`) è finito `ESITO: fallito (codice 1)` e la pipeline non è più ripartita fino all'intervento manuale. Lo stesso vale per i turni dell'orchestratore (`orchestra.mjs`) e per il generatore differito (`generatore.mjs`), che segnava l'universo `errore` per sei ore passando al successivo.

## Decisione

1. **Riconoscimento dei fallimenti di rete o di accesso** (`tools/pipeline/rete.mjs`, `networkError`): su ciò che dice la CLI (`cliSaid`, mai la risposta del modello) quando esce senza `ESITO:` con errore (o quando il generatore esce con `errore` o senza esito), la pipeline riconosce:
   - errori DNS / socket (`ENOTFOUND`, `EAI_AGAIN`, `ECONNRESET`, `ETIMEDOUT`, `ECONNREFUSED`, `ENETUNREACH`, `EHOSTUNREACH`, `UND_ERR_*`, …);
   - errori TLS / SSL / certificati (`SELF_SIGNED_CERT_IN_CHAIN`, `ERR_TLS_CERT_ALTNAME_INVALID`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `certificate …`, `SSL …`);
   - risposte HTML al posto dell'API (pagine captive portal del modem: `<!DOCTYPE html>`, `<html>`, `Unexpected token '<'`);
   - messaggi di connessione (`Failed to connect`, `Connection error`, `fetch failed`, `socket hang up`, gRPC `UNAVAILABLE`);
   - errori transitori upstream (`500`, `502`, `503`, `504`, `529`, `overloaded_error`, `Service Unavailable`, …).
   I limiti di quota (`usageLimit`) continuano ad avere la precedenza. Un fallimento vero del task (esplicito `ESITO: fallito` o errore della CLI non di rete) resta `fallito`; un errore vero dell'universo nel generatore resta `errore`.
2. **Stato condiviso e intervalli crescenti fino a 30 minuti senza limite di tentativi** (`.pipeline/rete.json`, `networkBackoffMs`):
   - lo stato di caduta è condiviso per famiglia di CLI/API (`claude`, `agy`) fra task, orchestratore e generatore;
   - l'attesa raddoppia a ogni tentativo fallito da 1 minuto fino a **30 minuti** (`1 → 2 → 4 → 8 → 16 → 30 → 30 …`), **senza alcun limite al numero di tentativi** (configurabile in `config.json → rete`).
3. **Sonda HTTPS leggera prima di rilanciare** (`probeNetwork`, `checkNetwork`):
   - alla scadenza dell'attesa, prima di lanciare CLI, turni o generatore, la pipeline fa una richiesta GET leggera all'API del provider (senza chiavi, senza seguire redirect verso altri host, rifiutando 5xx e pagine HTML);
   - se la sonda fallisce, l'attesa avanza senza lanciare la CLI né bruciare tentativi (e senza chiamare `/usage` bloccante).
4. **Task, orchestratore e generatore**:
   - **Task** (`pipeline.mjs`): torna `sospeso` (`motivoSospensione: 'rete'`) mantenendo la sua conversazione (`sessione`), senza scrivere `ESITO: fallito` né una riga in `consumi.jsonl` né abbassare il budget; riparte da solo al ritorno della rete.
   - **Orchestratore** (`orchestra.mjs`, `executeOrchestratorTurn`): eventi (`eventi.jsonl`) e messaggi dell'autore (`coda.json`) restano su disco e la conversazione resta intatta; il turno si ritenta al ritorno della rete.
   - **Generatore** (`generatore.mjs`, `generatorNetworkError`): l'universo non viene segnato `errore` per sei ore; attende il ritorno della rete e riprende lo stesso universo dal passo salvato.
5. **Diario pulito**: una sola riga in `orchestrazione.md` alla caduta (`rete (<chiave>): caduta (…)`) e una sola al ritorno (`rete (<chiave>): tornata (…)`), mai una per tentativo; nessuna delle due sveglia l'orchestratore (`wakes`).

## Conseguenze

- Una caduta della rete di minuti o ore non richiede più interventi manuali e non lascia falsi `ESITO: fallito` né falsi errori sugli universi.
- La coda delle prove (`npm test`) verifica il meccanismo offline con un server HTTP locale come sonda e CLI simulate, senza dipendere dalla rete reale.
