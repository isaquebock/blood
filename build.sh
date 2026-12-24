#!/bin/sh
# Gera dist/: a CLI, a API e o jogo. Um build por vez: a Blood trava o workspace enquanto compila.
set -eu
cd "$(dirname "$0")"
export PATH="$HOME/.blood/bin:$PATH"
mkdir -p dist/jogo

blood build gastos.main -o dist/gastos
blood build placar.main -o dist/placar

# O clang da Apple não gera WebAssembly; no macOS usamos o LLVM do Homebrew.
if command -v brew >/dev/null 2>&1; then
  : "${BLOOD_CC:=$(brew --prefix llvm)/bin/clang}"
  : "${BLOOD_WASM_LD:=$(brew --prefix lld)/bin/wasm-ld}"
  export BLOOD_CC BLOOD_WASM_LD
fi
blood build leucocito.raiz --emit cdylib --target wasm32-unknown-unknown -o dist/jogo/leucocito.wasm
cp game/web/index.html game/web/jogo.js dist/jogo/
