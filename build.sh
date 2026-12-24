#!/bin/sh
# Gera dist/: a CLI, a API e o jogo. Um build por vez: a Blood trava o workspace enquanto compila.
set -eu
cd "$(dirname "$0")"
export PATH="$HOME/.blood/bin:$PATH"
mkdir -p dist/jogo

blood build gastos.main -o dist/gastos
blood build placar.main -o dist/placar
