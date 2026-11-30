// ==========================================
// ANIME ROYALE - sistemas.js (V0.1)
// Mapa com rio/pontes, coroas, 5min+prorrogação, IA com pathfinding
// ==========================================

const CONFIG = {
  elixirInicial: 5,
  elixirMax: 10,
  elixirIntervalo: 2800,
  duracaoPartida: 300,       // 5 minutos
  prorrogacao: 60,           // +1 minuto
  tickMs: 100,
  rioYMin: 46, rioYMax: 54,  // faixa do rio no campo (%)
  ponteEsqX: 20, ponteDirX: 80, // centros das pontes
  ponteLargura: 12,          // % largura
};

const estado = {
  tempoRestante: CONFIG.duracaoPartida,
  emProrrogacao: false,
  elixir: CONFIG.elixirInicial,
  rodando: false,
  tropas: [],
  torres: {},
  coroas: { jog: 0, bot: 0 },
  proximoId: 1,
};

function initTorres() {
  const mk = (lado, pos, hp, maior) => ({ lado, pos, hp, hpMax: hp, maior, viva: true });
  estado.torres = {
    "bot-esq": mk("bot","esq",2000,false),
    "bot-rei": mk("bot","rei",3000,true),
    "bot-dir": mk("bot","dir",2000,false),
    "jog-esq": mk("jog","esq",2000,false),
    "jog-rei": mk("jog","rei",3000,true),
    "jog-dir": mk("jog","dir",2000,false),
  };
  estado.coroas = { jog: 0, bot: 0 };
}

// posição de cada torre DENTRO do #campo (%)
function posicaoTorre(lado, pos) {
  const y = lado === "bot" ? 6 : 94;
  const x = pos === "esq" ? 20 : pos === "dir" ? 80 : 50;
  return { x, y };
}

// ---------- ELIXIR ----------
let elixirTimer = null;
function iniciarElixir() {
  if (elixirTimer) clearInterval(elixirTimer);
  elixirTimer = setInterval(() => {
    if (!estado.rodando) return;
    if (estado.elixir < CONFIG.elixirMax) {
      estado.elixir++;
      atualizarHUD();
      renderizarMao();
    }
  }, CONFIG.elixirIntervalo);
}

// ---------- PARTIDA ----------
function iniciarPartida() {
  initTorres();
  estado.tempoRestante = CONFIG.duracaoPartida;
  estado.emProrrogacao = false;
  estado.elixir = CONFIG.elixirInicial;
  estado.tropas = [];
  estado.rodando = true;

  // UI
  atualizarHUD();
  renderizarMao();
  atualizarTorresUI();
  limparCampo();
  document.getElementById("log").innerHTML = "";
  log("Partida iniciada! 5 minutos. Destrua a torre central para vencer!");

  iniciarElixir();
  iniciarLoop();
  if (typeof iniciarBot === "function") iniciarBot();
}

let loopTimer = null;
let acumuladorSeg = 0;
function iniciarLoop() {
  if (loopTimer) clearInterval(loopTimer);
  acumuladorSeg = 0;
  loopTimer = setInterval(tick, CONFIG.tickMs);
}

function tick() {
  if (!estado.rodando) return;
  acumuladorSeg += CONFIG.tickMs / 1000;
  if (acumuladorSeg >= 1) {
    acumuladorSeg -= 1;
    estado.tempoRestante--;
    atualizarHUD();
    if (estado.tempoRestante <= 0) aoAcabarTempo();
  }
  atualizarTropas();
  renderizarTropas();
}

// ---------- TEMPO / VITÓRIA ----------
function aoAcabarTempo() {
  if (!estado.emProrrogacao) {
    // fim dos 5 min: se empatado, prorroga
    if (estado.coroas.jog === estado.coroas.bot) {
      estado.emProrrogacao = true;
      estado.tempoRestante = CONFIG.prorrogacao;
      log("⏱️ EMPATE! Prorrogação de 1 minuto!");
    } else {
      finalizarPartida(estado.coroas.jog > estado.coroas.bot ? "jog" : "bot");
    }
  } else {
    // fim da prorrogação
    if (estado.coroas.jog === estado.coroas.bot) finalizarPartida(null);
    else finalizarPartida(estado.coroas.jog > estado.coroas.bot ? "jog" : "bot");
  }
}

function checarVitoriaImediata() {
  if (!estado.torres["bot-rei"].viva) { finalizarPartida("jog"); return true; }
  if (!estado.torres["jog-rei"].viva) { finalizarPartida("bot"); return true; }
  return false;
}

function finalizarPartida(vencedor) {
  if (!estado.rodando) return;
  estado.rodando = false;
  if (loopTimer) clearInterval(loopTimer);
  if (elixirTimer) clearInterval(elixirTimer);
  if (typeof pararBot === "function") pararBot();

  const msg = vencedor === "jog" ? "🏆 VOCÊ VENCEU!" :
              vencedor === "bot" ? "💀 BOT VENCEU!" : "🤝 EMPATE!";
  log("=== " + msg + " ===");
  document.getElementById("timer").textContent = msg;
}

// ---------- INVOCAR ----------
function invocarCarta(carta, lado, x, y) {
  if (lado === "jog") {
    if (estado.elixir < carta.custo) { log("Elixir insuficiente!"); return false; }
    estado.elixir -= carta.custo;
    atualizarHUD();
  }
  const qtd = carta.quantidade;
  for (let i = 0; i < qtd; i++) {
    estado.tropas.push({
      id: estado.proximoId++,
      carta, lado,
      x: (x ?? 50) + (i - (qtd - 1) / 2) * 6,
      y: (y ?? (lado === "jog" ? 80 : 20)) + (Math.random() * 4 - 2),
      hp: carta.hp,
      cooldownAtk: 0,
    });
  }
  log(`${lado === "jog" ? "Você" : "BOT"} invocou ${carta.nome}`);
  renderizarMao();
  return true;
}

// ---------- TROPAS ----------
function atualizarTropas() {
  const dt = CONFIG.tickMs / 1000;
  for (const t of estado.tropas) {
    if (t.hp <= 0) continue;
    const alvo = acharAlvo(t);
    if (!alvo) continue;

    const dist = distancia(t, alvo);
    const alcanceEfetivo = t.carta.alcance * 1.5 + 2;

    if (dist <= alcanceEfetivo) {
      t.cooldownAtk -= dt;
      if (t.cooldownAtk <= 0) {
        t.cooldownAtk = t.carta.tempoAtaque;
        aplicarDano(alvo, t.carta.dmg, t);
      }
    } else {
      const vel = t.carta.velocidade * dt * 8;
      moverComPathfinding(t, alvo, vel);
    }
  }
  estado.tropas = estado.tropas.filter(t => t.hp > 0);
}

// Alvo: tropa inimiga mais próxima, senão torre
function acharAlvo(t) {
  const inimigo = t.lado === "jog" ? "bot" : "jog";

  if (t.carta.isDemolidor()) return acharTorreMaisProxima(t, inimigo);

  let melhor = null, melhorDist = Infinity;
  for (const o of estado.tropas) {
    if (o.lado !== inimigo || o.hp <= 0) continue;
    if (o.carta.isVoador() && t.carta.tipo !== TIPO.ATIRADOR) continue;
    const d = distancia(t, o);
    if (d < melhorDist) { melhorDist = d; melhor = o; }
  }
  if (melhor) return melhor;
  return acharTorreMaisProxima(t, inimigo);
}

function acharTorreMaisProxima(t, lado) {
  let melhor = null, melhorDist = Infinity;
  for (const [key, torre] of Object.entries(estado.torres)) {
    if (torre.lado !== lado || !torre.viva) continue;
    const p = posicaoTorre(torre.lado, torre.pos);
    const d = Math.hypot(p.x - t.x, p.y - t.y);
    if (d < melhorDist) { melhorDist = d; melhor = { key, ...torre, x: p.x, y: p.y }; }
  }
  return melhor;
}

function distancia(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

// PATHFINDING: se precisar cruzar o rio, vai até uma ponte primeiro
function moverComPathfinding(t, alvo, vel) {
  const noRio = (y) => y > CONFIG.rioYMin && y < CONFIG.rioYMax;
  const precisaCruzar = noRio((t.y + alvo.y) / 2) && !noRio(t.y) && !noRio(alvo.y);
  const jaNaPonte = t.x > CONFIG.ponteEsqX - CONFIG.ponteLargura/2 &&
                    t.x < CONFIG.ponteEsqX + CONFIG.ponteLargura/2 ||
                    t.x > CONFIG.ponteDirX - CONFIG.ponteLargura/2 &&
                    t.x < CONFIG.ponteDirX + CONFIG.ponteLargura/2;

  if (precisaCruzar && !jaNaPonte) {
    // escolhe ponte mais próxima
    const dEsq = Math.hypot(t.x - CONFIG.ponteEsqX, t.y - 50);
    const dDir = Math.hypot(t.x - CONFIG.ponteDirX, t.y - 50);
    const alvoPonteX = dEsq < dDir ? CONFIG.ponteEsqX : CONFIG.ponteDirX;
    const meioRio = 50;
    // 1º vai até a entrada da ponte, depois atravessa
    let destX = alvoPonteX, destY = t.y < meioRio ? CONFIG.rioYMax + 2 : CONFIG.rioYMin - 2;
    if (Math.abs(t.x - alvoPonteX) < 6) {
      // já alinhado, atravessa reto
      destX = alvoPonteX;
      destY = t.y < 50 ? CONFIG.rioYMax + 3 : CONFIG.rioYMin - 3;
    }
    moverPara(t, { x: destX, y: destY }, vel);
    return;
  }

  moverPara(t, alvo, vel);
}

function moverPara(t, alvo, vel) {
  const dx = alvo.x - t.x, dy = alvo.y - t.y;
  const d = Math.hypot(dx, dy) || 1;
  const passo = Math.min(vel, d);
  t.x += (dx / d) * passo;
  t.y += (dy / d) * passo;
}

function aplicarDano(alvo, dmg, atacante) {
  if (alvo.carta) {
    alvo.hp -= dmg;
    if (alvo.hp <= 0) log(`${alvo.carta.nome} morreu`);
  } else if (alvo.key) {
    const torre = estado.torres[alvo.key];
    torre.hp -= dmg;
    if (torre.hp <= 0) {
      torre.hp = 0;
      torre.viva = false;
      if (torre.lado === "bot") estado.coroas.jog++;
      else estado.coroas.bot++;
      log(`Torre ${alvo.key} destruída! Coroas: ${estado.coroas.jog} x ${estado.coroas.bot}`);
      atualizarTorresUI();
      atualizarHUD();
      if (torre.maior) checarVitoriaImediata();
    } else {
      atualizarTorreUI(alvo.key, torre);
    }
  }
}

// ---------- RENDER ----------
function renderizarMao() {
  const mao = document.getElementById("mao");
  mao.innerHTML = "";
  for (const carta of getDeckCartas()) {
    const div = document.createElement("div");
    div.className = "carta";
    if (estado.elixir < carta.custo) div.classList.add("bloqueada");
    div.innerHTML = `
      <div class="nome">${carta.emoji} ${carta.nome}</div>
      <div class="tipo">${carta.tipo}${carta.subtipos.length ? " / " + carta.subtipos.join(",") : ""}</div>
      <div class="custo">💧 ${carta.custo}</div>
      <div style="font-size:9px">HP ${carta.hp} | DMG ${carta.dmg}</div>`;
    div.onclick = () => {
      if (!estado.rodando) return;
      if (invocarCarta(carta, "jog", 50, 80)) renderizarMao();
    };
    mao.appendChild(div);
  }
}

function renderizarTropas() {
  const campo = document.getElementById("campo");
  document.querySelectorAll(".tropa").forEach(e => e.remove());
  for (const t of estado.tropas) {
    const el = document.createElement("div");
    el.className = "tropa " + t.lado;
    el.style.left = t.x + "%";
    el.style.top = t.y + "%";
    el.innerHTML = `${t.carta.emoji}<span class="hp-mini">${Math.max(0, Math.round(t.hp))}</span>`;
    campo.appendChild(el);
  }
}

function limparCampo() {
  document.querySelectorAll(".tropa").forEach(e => e.remove());
}

function atualizarHUD() {
  const m = Math.floor(estado.tempoRestante / 60);
  const s = estado.tempoRestante % 60;
  const timerEl = document.getElementById("timer");
  if (timerEl) {
    timerEl.textContent = `${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}` +
      (estado.emProrrogacao ? " (PRORROGAÇÃO)" : "");
  }
  const elixirNum = document.getElementById("elixir-num");
  if (elixirNum) elixirNum.textContent = estado.elixir;
  const fill = document.getElementById("elixir-fill");
  if (fill) fill.style.width = (estado.elixir / CONFIG.elixirMax * 100) + "%";

  const cj = document.getElementById("coroa-jog");
  const cb = document.getElementById("coroa-bot");
  if (cj) cj.textContent = estado.coroas.jog;
  if (cb) cb.textContent = estado.coroas.bot;
}

function atualizarTorresUI() {
  const mapa = {
    "bot-esq":"torre-bot-esq","bot-rei":"torre-bot-rei","bot-dir":"torre-bot-dir",
    "jog-esq":"torre-jog-esq","jog-rei":"torre-jog-rei","jog-dir":"torre-jog-dir",
  };
  for (const [key, id] of Object.entries(mapa)) {
    const el = document.getElementById(id);
    const t = estado.torres[key];
    if (!el || !t) continue;
    el.querySelector(".hp").textContent = Math.max(0, Math.round(t.hp));
    el.style.opacity = t.viva ? 1 : 0.3;
  }
}

function atualizarTorreUI(key, torre) {
  const mapa = {
    "bot-esq":"torre-bot-esq","bot-rei":"torre-bot-rei","bot-dir":"torre-bot-dir",
    "jog-esq":"torre-jog-esq","jog-rei":"torre-jog-rei","jog-dir":"torre-jog-dir",
  };
  const el = document.getElementById(mapa[key]);
  if (!el) return;
  el.querySelector(".hp").textContent = Math.max(0, Math.round(torre.hp));
  el.style.opacity = torre.viva ? 1 : 0.3;
}

function log(msg) {
  const el = document.getElementById("log");
  if (!el) return;
  const p = document.createElement("div");
  p.textContent = "> " + msg;
  el.appendChild(p);
  el.scrollTop = el.scrollHeight;
}
