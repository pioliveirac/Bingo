const $ = id => document.getElementById(id);
const L = 'BINGO', CHAVE = 'bingo75';
const letra = n => L[Math.floor((n - 1) / 15)];
let sorteados = [], som = true, girando = false, audio, armado;

try {
  const s = JSON.parse(localStorage.getItem(CHAVE));
  if (s) {
    sorteados = [...new Set(s.sorteados)].filter(n => Number.isInteger(n) && n >= 1 && n <= 75);
    som = s.som !== false;
  }
} catch (e) {}
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify({sorteados, som})); } catch (e) {} };

[...L].forEach((l, i) => {
  const col = document.createElement('div');
  col.className = 'col ' + l;
  col.innerHTML = '<b>' + l + '</b>' + Array.from({length: 15}, (_, j) => `<span id="n${i*15+j+1}">${i*15+j+1}</span>`).join('');
  $('quadro').appendChild(col);
});

function aleatorio(max) {
  const a = new Uint32Array(1), limite = 4294967296 - 4294967296 % max;
  do crypto.getRandomValues(a); while (a[0] >= limite);
  return a[0] % max;
}

function tom(freq, dur, atraso = 0, tipo = 'triangle') {
  if (!som) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + atraso;
    o.type = tipo; o.frequency.value = freq;
    g.gain.setValueAtTime(.15, t);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + dur);
  } catch (e) {}
}

function mostrar(n) {
  $('bola').className = n ? letra(n) : '';
  $('letra').textContent = n ? letra(n) : 'BINGO';
  $('letra').style.fontSize = n ? '' : 'calc(var(--u)*5)';
  $('numero').textContent = n || '?';
}

function atualizar() {
  const ultimo = sorteados[sorteados.length - 1];
  for (let n = 1; n <= 75; n++)
    $('n' + n).className = n === ultimo ? 'saiu ultimo' : sorteados.includes(n) ? 'saiu' : '';
  $('contador').textContent = sorteados.length === 75 ? '75 / 75, fim de jogo!' : sorteados.length + ' / 75';
  const r = sorteados.slice(-5).reverse();
  $('ultimos').innerHTML = Array.from({length: 5}, (_, i) =>
    r[i] ? `<div class="${letra(r[i])}">${letra(r[i])} ${r[i]}</div>` : '<div></div>').join('');
  $('sortear').textContent = (sorteados.length ? 'Próximo' : 'Sortear') + ' (Espaço)';
  $('sortear').disabled = girando || sorteados.length === 75;
  $('desfazer').disabled = girando || !sorteados.length;
  $('reiniciar').disabled = girando;
  $('som').textContent = som ? 'Som: ligado' : 'Som: desligado';
}

function sortear() {
  if (girando || sorteados.length === 75) return;
  desarmar();
  const livres = Array.from({length: 75}, (_, i) => i + 1).filter(n => !sorteados.includes(n));
  const final = livres[aleatorio(livres.length)];
  const inicio = performance.now(), DURACAO = 2800;
  let anterior;
  girando = true;
  atualizar();
  (function passo() {
    const p = (performance.now() - inicio) / DURACAO;
    if (p >= 1) return parar(final);
    let n;
    do n = 1 + aleatorio(75); while (n === anterior);
    anterior = n;
    mostrar(n);
    $('bola').classList.add('girando');
    tom(500 + aleatorio(200), .04, 0, 'square');
    setTimeout(passo, Math.min(50 + 350 * p ** 3, DURACAO * (1 - p)));
  })();
}

function parar(n) {
  girando = false;
  sorteados.push(n);
  salvar();
  mostrar(n);
  void $('bola').offsetWidth; // reinicia a animação
  $('bola').classList.add('festa');
  [523, 659, 784, 1047].forEach((f, i) => tom(f, .35, i * .09));
  atualizar();
}

function desarmar() {
  clearTimeout(armado);
  armado = null;
  $('reiniciar').textContent = 'Reiniciar';
}

$('sortear').onclick = sortear;
$('desfazer').onclick = () => {
  desarmar();
  sorteados.pop();
  salvar();
  mostrar(sorteados[sorteados.length - 1]);
  atualizar();
};
$('reiniciar').onclick = () => {
  if (!armado) {
    $('reiniciar').textContent = 'Clique de novo para apagar';
    armado = setTimeout(desarmar, 3000);
    return;
  }
  desarmar();
  sorteados = [];
  salvar();
  mostrar();
  atualizar();
};
$('som').onclick = () => { som = !som; salvar(); atualizar(); };
$('tela').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
};
document.addEventListener('fullscreenchange', () =>
  $('tela').textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia');

// evita que o botão focado seja acionado junto com a tecla Espaço
document.querySelectorAll('button').forEach(b => b.addEventListener('click', () => b.blur()));
document.addEventListener('keydown', e => {
  if (e.code !== 'Space') return;
  e.preventDefault();
  if (!e.repeat) sortear();
});
document.addEventListener('keyup', e => { if (e.code === 'Space') e.preventDefault(); });

mostrar(sorteados[sorteados.length - 1]);
atualizar();
