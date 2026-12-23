#!/usr/bin/env bash
# Prepara le due copie (con e senza grafo) di un task alla sua base, fuori dal progetto.
# Uso: bash prepara.sh <Txx> <commit-base>
# Il repository git della copia traccia il codice e i file della radice (src, server, tools, tests, site, universe):
# `docs/` e `lab/` ci sono ma stanno fuori dal git della copia (in .git/info/exclude), per non scrivere 9 000 oggetti.
set -euo pipefail
T="$1"; BASE="$2"
ROOT="H:/projects/rune-graphify-t583"
REPO="H:/projects/rune/.claude/worktrees/t583"
NM="H:\\projects\\rune\\.claude\\worktrees\\step8.2A-lab3d\\node_modules"
for v in con senza; do
  D="$ROOT/copie/$T-$v"
  rm -rf "$D"; mkdir -p "$D"
  git -C "$REPO" archive --format=tar "$BASE" | tar -x -C "$D"
  WIN=$(cygpath -w "$D")
  node -e "require('fs').symlinkSync(process.argv[1], process.argv[2], 'junction')" "$NM" "$WIN\\node_modules"
  git -C "$D" init -q
  printf 'graphify-out/\n.graphifyignore\nnode_modules\n/docs/\n/lab/\n/public/\n' >> "$D/.git/info/exclude"
  git -C "$D" -c core.autocrlf=false add -A > /dev/null 2>&1
  git -C "$D" -c user.name="prova T583" -c user.email="prova@localhost" -c core.autocrlf=false commit -q -m "base di $T ($BASE)"
  echo "$T-$v pronto: $(git -C "$D" rev-parse --short HEAD), $(git -C "$D" ls-files | wc -l) file nel git della copia"
done
cp "$ROOT/script/graphifyignore-codice" "$ROOT/copie/$T-con/.graphifyignore"
node "$ROOT/script/cronometro.mjs" "$ROOT/copie/$T-con" "$ROOT/misure/grafo-$T.log" "$ROOT/venv/Scripts/graphify.exe" update .
ls -la "$ROOT/copie/$T-con/graphify-out/" | grep -E "graph.json|GRAPH_REPORT"
