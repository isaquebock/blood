// Liga o módulo em Blood ao navegador: entrada, relógio, canvas e ranking.
// As regras e o desenho do jogo ficam em ../main.blood.
const LARGURA = 480, ALTURA = 640;
const FASE = 0, PONTOS = 1, VIDAS = 2, NIVEL = 3, COMBO = 5; // mesmas posições de main.blood
const JOGANDO = 1;
const ATIRAR = 1, SEGUIR = 2;

const $ = (id) => document.getElementById(id);
const canvas = $('tela');
const ctx = canvas.getContext('2d');
const teclas = new Set();
let dedo = null;
let pausado = false;
let blood, estado, st, tela;

function reservar(bytes) {
  const p = blood.blood_alloc(bytes, 16) >>> 0;
  if (!p) throw new Error('sem memória para o jogo');
  return p;
}

// A memória do WebAssembly pode crescer e invalidar as visões antigas.
const verEstado = () => (estado?.buffer === blood.memory.buffer ? estado
  : (estado = new Float64Array(blood.memory.buffer, st.p, st.n)));

const eixo = (menos, mais) => mais.some((t) => teclas.has(t)) - menos.some((t) => teclas.has(t));

function passo(dt) {
  const dx = eixo(['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']);
  const dy = eixo(['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS']);
  const botoes = (teclas.has('Space') || dedo ? ATIRAR : 0) | (dedo ? SEGUIR : 0);
  blood.jogo_passo(st.p, st.n, dx, dy, dedo?.x ?? 0, dedo?.y ?? 0, botoes, dt);
}

function desenhar() {
  blood.jogo_desenhar(st.p, st.n, tela.p, tela.n);
  const pixels = new Uint8ClampedArray(blood.memory.buffer, tela.p, tela.n * 4);
  ctx.putImageData(new ImageData(pixels, LARGURA, ALTURA), 0, 0);
  const e = verEstado();
  $('pontos').textContent = e[PONTOS];
  $('combo').textContent = `${e[COMBO]}x`;
  $('nivel').textContent = e[NIVEL];
  $('vidas').textContent = e[VIDAS];
}

let antes = 0, jogava = false;
function quadro(agora) {
  const dt = Math.min((agora - antes) / 1000, 0.05);
  antes = agora;
  if (!pausado) {
    passo(dt);
    desenhar();
    const joga = verEstado()[FASE] === JOGANDO;
    if (jogava && !joga) terminar();
    jogava = joga;
  }
  requestAnimationFrame(quadro);
}

function mostrar(titulo, texto, botao, salvar) {
  $('titulo').textContent = titulo;
  $('texto').textContent = texto;
  $('controles').hidden = salvar;
  $('jogar').textContent = botao;
  $('salvar').hidden = !salvar;
  $('painel').hidden = false;
}

function comecar() {
  if (!pausado) blood.jogo_novo(st.p, st.n, crypto.getRandomValues(new Uint32Array(1))[0]);
  pausado = false;
  $('painel').hidden = true;
  $('jogar').blur();
}

function pausar() {
  if (pausado || !blood || verEstado()[FASE] !== JOGANDO) return;
  pausado = true;
  teclas.clear();
  dedo = null;
  mostrar('Pausado', 'A partida está esperando.', 'Continuar', false);
}

function terminar() {
  const pontos = verEstado()[PONTOS];
  mostrar('Fim de jogo', `Você fez ${pontos} pontos no nível ${verEstado()[NIVEL]}.`, 'Jogar de novo', pontos > 0);
}

async function pedir(caminho, opcoes) {
  const r = await fetch(caminho, opcoes);
  if (!r.ok) throw new Error((await r.json()).message ?? `erro ${r.status}`);
  return r.json();
}

async function carregarRanking() {
  try {
    const lista = await pedir('api/pontos?limite=10');
    $('ranking').replaceChildren(...lista.map(({ nome, pontos }) => {
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = pontos;
      li.append(nome, span);
      return li;
    }));
    $('aviso').textContent = lista.length ? '' : 'Ninguém pontuou ainda.';
  } catch {
    $('aviso').textContent = 'Ranking indisponível. Dá para jogar mesmo assim.';
  }
}

$('salvar').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const botao = ev.target.querySelector('button');
  botao.disabled = true;
  try {
    const e = verEstado();
    const { posicao } = await pedir('api/pontos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: $('nome').value, pontos: e[PONTOS], nivel: e[NIVEL] }),
    });
    $('salvar').hidden = true;
    $('texto').textContent = `Pontos salvos. Você está em ${posicao}º lugar.`;
    await carregarRanking();
  } catch (erro) {
    $('texto').textContent = `Não deu para salvar: ${erro.message}`;
  } finally {
    botao.disabled = false;
  }
});

$('jogar').addEventListener('click', comecar);
addEventListener('keydown', (ev) => {
  if (!$('painel').hidden) return; // digitando o nome ou usando os botões
  if (ev.code === 'KeyP' || ev.code === 'Escape') return pausar();
  if (ev.code === 'Space' || ev.code.startsWith('Arrow')) ev.preventDefault();
  teclas.add(ev.code);
});
addEventListener('keyup', (ev) => teclas.delete(ev.code));
addEventListener('blur', pausar);
document.addEventListener('visibilitychange', () => document.hidden && pausar());

const ponto = (ev) => {
  const r = canvas.getBoundingClientRect();
  // No toque, a célula fica um pouco acima do dedo para continuar visível.
  const acima = ev.pointerType === 'touch' ? 60 : 0;
  return { x: (ev.clientX - r.left) * LARGURA / r.width, y: (ev.clientY - r.top) * ALTURA / r.height - acima };
};
canvas.addEventListener('pointerdown', (ev) => { canvas.setPointerCapture(ev.pointerId); dedo = ponto(ev); });
canvas.addEventListener('pointermove', (ev) => { if (dedo) dedo = ponto(ev); });
for (const fim of ['pointerup', 'pointercancel']) canvas.addEventListener(fim, () => { dedo = null; });

try {
  const { instance } = await WebAssembly.instantiateStreaming(fetch('leucocito.wasm'));
  blood = instance.exports;
  blood.__wasm_call_ctors?.();
  const n = blood.jogo_tamanho();
  st = { p: reservar(n * 8), n };
  tela = { p: reservar(LARGURA * ALTURA * 4), n: LARGURA * ALTURA };
  verEstado().fill(0);
  $('jogar').textContent = 'Jogar';
  $('jogar').disabled = false;
  requestAnimationFrame((t) => { antes = t; quadro(t); });
} catch (erro) {
  $('texto').textContent = `O jogo não carregou: ${erro.message}`;
  $('jogar').hidden = true;
}
carregarRanking();
