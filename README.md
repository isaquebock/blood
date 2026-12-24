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

## CLI

```sh
dist/gastos add 25,90 almoço -c comida
dist/gastos add 100 ônibus -c transporte -d 2026-12-01
dist/gastos list -m 2026-12
dist/gastos resumo
dist/gastos rm 1
```

Os dados ficam em `gastos.json`, na pasta atual. `GASTOS_ARQUIVO` escolhe outro arquivo.

## API e jogo

A API também serve o jogo. Rode na raiz do repositório e abra http://127.0.0.1:3000:

```sh
dist/placar
```

| Rota | O que faz |
|---|---|
| `GET /api/saude` | Diz se a API está no ar |
| `GET /api/pontos?limite=10` | Lista os melhores, de 1 a 100 |
| `POST /api/pontos` | Registra `{"nome": "Ana", "pontos": 120, "nivel": 3}` |
| `DELETE /api/pontos/{id}` | Apaga um registro |

| Variável | Padrão |
|---|---|
| `PORTA` | `3000` |
| `PLACAR_DB` | `placar.db` |
| `JOGO_DIR` | `dist/jogo` |

A API não tem login e confia na pontuação que o navegador envia. Por isso ela só escuta em `127.0.0.1`.

No jogo, setas ou WASD movem, espaço atira e P pausa. No celular, arraste o dedo.

## Testes

```sh
blood check
blood test
```

## O que aprendi sobre a Blood

- **Um build por vez.** Dois `blood build` simultâneos no mesmo workspace fazem um deles falhar.
- **Dependências não têm permissão por padrão.** Rede, arquivos e relógio são liberados um a um em `package.blood` e `workspace.blood`.
- **Testes sem mocks.** `std.sys.MemFs` e `sql.sqlite.Memory` trocam disco e banco por versões em memória.
- **Funções com `@export` não podem ser chamadas de dentro da Blood.** Por isso `game/exports.blood` só repassa para `game/main.blood`.
