#!/usr/bin/env bash
# Valuta un rifacimento: il diff rispetto alla base, i test originali del task (presi dal suo commit) eseguiti sulla copia
# con un nome a parte, poi tolti. Uso: bash valuta.sh <Txx> <con|senza> <commit-del-task> <test-originale>…
set -uo pipefail
T="$1"; V="$2"; C="$3"; shift 3
ROOT="H:/projects/rune-graphify-t583"
REPO="H:/projects/rune/.claude/worktrees/t583"
D="$ROOT/copie/$T-$V"
OUT="$ROOT/misure/valuta-$T-$V.txt"
{
  echo "== $T-$V: file cambiati rispetto alla base"
  git -C "$D" status --short
  git -C "$D" diff --stat | tail -1
  for f in "$@"; do
    tmp="${f%.test.ts}.originale-t583.test.ts"
    git -C "$REPO" show "$C:$f" > "$D/$tmp"
    echo "== test originale $f (come $tmp)"
    (cd "$D" && timeout 900 node node_modules/vitest/vitest.mjs run "$tmp" 2>&1 | grep -E "✓|×|FAIL|Tests |Test Files|Error:|error TS|Cannot find|is not a function|not exported|SyntaxError" | head -40)
    rm -f "$D/$tmp"
  done
} > "$OUT" 2>&1
cat "$OUT"
