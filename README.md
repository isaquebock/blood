# Blood

Três projetos para experimentar a [Blood](https://github.com/anomalyco/blood), a linguagem de sistemas da Anomaly:

| Pasta | O que é |
|---|---|
| [`cli/`](cli/main.blood) | `gastos`, um controle de despesas no terminal |
| [`api/`](api/main.blood) | `placar`, uma API de ranking com SQLite |
| [`game/`](game/main.blood) | `leucocito`, um jogo de navegador em WebAssembly |

> A Blood está em pré-alpha e muda sem compatibilidade. O projeto fixa a versão 0.0.21 em `workspace.blood`. Use para estudar, não em produção.

## Preparar

No macOS 15 ou mais novo, com Apple Silicon e as ferramentas de linha de comando do Xcode:

```sh
curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh
sh install.sh --version 0.0.21
export PATH="$HOME/.blood/bin:$PATH"
brew install llvm lld   # só para o jogo: o clang da Apple não gera WebAssembly
```

Compile tudo em `dist/`:

```sh
./build.sh
```
