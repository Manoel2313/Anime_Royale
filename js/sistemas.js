// ==========================================
// ANIME ROYALE - sistemas.js (V0.2)
// Torres no campo, elixir separado, moedas, escala metros
// ==========================================

const CONFIG = {
  elixirInicial: 5,
  elixirMax: 10,
  elixirIntervalo: 2800,
  duracaoPartida: 300,
  prorrogacao: 60,
  tickMs: 100,
  rioYMin: 46, rioYMax: 54,   // % do campo (faixa do rio)
  ponteEsqX: 20, ponteDirX: 80,
  ponteLargura: 12,
};

const estado = {
  tempoRestante: CONFIG.duracaoPartida,
  emProrrogacao: false,
  elixirJog: CONFIG.elixirInicial,   // ELIXIR SEPARADO!
  elixirBot: CONFIG.elixirInicial,
  rodando: false,
  tropas: [],
  torres: {},
  coroas: { jog: 0, bot: 0 },
  proximoId: 1,
  moedasGanhasPartida: 0,
};

// ---------- CONVERSÃO % <-> METROS ----------
// posição % (0-100) → metros reais na arena 15x45
function pctParaMetros(xPct, yPct) {
  return { x: (xPct / 100) * ARENA.largura, y: (yPct / 100) * ARENA.altura };
}
// distância real em metros entre dois pontos (x,y em %)
function distanciaMetros(a, b) {
  const pa = pctParaMetros(a.x, a.y);
  const pb = pctParaMetros(b.x, b.y);
  return Math.hypot(pa.x - pb.x, pa.y - pb.y);
}

// ---------- TORRES ----------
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

function posicaoTorre(lado, pos) {
  const y = lado === "bot" ? 6 : 94;
  const x = pos === "esq" ? 20 : pos === "dir" ? 80 : 50;
  return { x, y };
}

// ---------- ELIXIR (separado!) ----------
let elixirTimer = null;
function iniciarElixir() {
  if (elixirTimer) clearInterval(elixirTimer);
  elixirTimer = setInterval(() => {
    if (!estado.rodando) return;
    if (estado.elixirJog < CONFIG.elixirMax) estado.elixirJog++;
    if (estado.elixirBot < CONFIG.elixirMax) estado.elixirBot++;
    atualizarHUD();
    renderizarMao();
  }, CONFIG.elixirIntervalo);
}

// ---------- PARTIDA ----------
function iniciarPartida() {
  initTorres();
  estado.tempoRestante = CONFIG.duracaoPartida;
  estado.emProrrogacao = false;
  estado.elixirJog = CONFIG.elixirInicial;
  estado.elixirBot = CONFIG.elixirInicial;
  estado.tropas = [];
  estado.rodando = true;
  estado.moedasGanhasPartida = 0;

  atualizarHUD();
  renderizarMao();
  atualizarTorresUI();
  limparCampo();
  document.getElementById("log").innerHTML = "";
  log("Partida iniciada! 5 minutos. Destrua a torre central!");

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
    if (estado.coroas.jog === estado.coroas.bot) {
      estado.emProrrogacao = true;
      estado.tempoRestante = CONFIG.prorrogacao;
      log("⏱️ EMPATE! Prorrogação de 1 minuto!");
    } else {
      finalizarPartida(estado.coroas.jog > estado.coroas.bot ? "jog" : "bot");
    }
  } else {
    if (estado.coroas.jog === estado.coroas.bot) finalizarPartida(null);
    else finalizarPartida(estado.coroas.jog > estado.coroas.bot ? "jog" : "bot");
  }
}

function checarVitoriaImediata() {
  if (!estado.torres["bot-rei"].viva) { finalizarPartida("jog"); return true; }
  if (!estado.torres["jog-rei"].viva) { finalizarPartida("bot"); return true; }
  return false;
}

// ---------- MOEDAS ----------
function calcularMoedas(vencedor) {
  let moedas = 10; // base
  if (vencedor === "jog") moedas += 10;
  else if (vencedor === null) moedas += 5;
  // coroas do jogador
  moedas += estado.coroas.jog * 10;
  return moedas;
}

function adicionarMoedas(qtd) {
  try {
    const atual = parseInt(localStorage.getItem("animeRoyaleMoedas") || "0", 10);
    localStorage.setItem("animeRoyaleMoedas", String(atual + qtd));
  } catch(e) {}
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

  // MOEDAS
  const moedas = calcularMoedas(vencedor);
  estado.moedasGanhasPartida = moedas;
  adicionarMoedas(moedas);
  log(`💰 +${moedas} moedas (base 10 + bônus + ${estado.coroas.jog} coroas)`);

  const timerEl = document.getElementById("timer");
  if (timerEl) timerEl.textContent = msg;
  if (typeof atualizarMoedasMenu === "function") atualizarMoedasMenu();
}

// ---------- INVOCAR ----------
function invocarCarta(carta, lado, x, y) {
  if (lado === "jog") {
    if (estado.elixirJog < carta.custo) { log("Elixir insuficiente!"); return false; }
    estado.elixirJog -= carta.custo;
  }
  const qtd = carta.quantidade;
  for (let i = 0; i < qtd; i++) {
    estado.tropas.push({
      id: estado.proximoId++,
      carta, lado,
      x: (x ?? 50) + (i - (qtd - 1) / 2) * 3,
      y: (y ?? (lado === "jog" ? 80 : 20)) + (Math.random() * 2 - 1),
      hp: carta.hp,
      cooldownAtk: 0,
    });
  }
  log(`${lado === "jog" ? "Você" : "BOT"} invocou ${carta.nome}`);
  atualizarHUD();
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

    const distM = distanciaMetros(t, alvo);
    if (distM <= t.carta.alcance) {
      t.cooldownAtk -= dt;
      if (t.cooldownAtk <= 0) {
        t.cooldownAtk = t.carta.tempoAtaque;
        aplicarDano(alvo, t.carta.dmg, t);
      }
    } else {
      // velocidade: 1 base = X %/s. Escala pra metros: 1 base ≈ 3 m/s
      const velMs = t.carta.velocidade * 3; // m/s
      // converter m/s pra %/s (considerando eixos diferentes)
      const passoMetros = velMs * dt;
      moverComPathfinding(t, alvo, passoMetros);
    }
  }
  estado.tropas = estado.tropas.filter(t => t.hp > 0);
}

function acharAlvo(t) {
  const inimigo = t.lado === "jog" ? "bot" : "jog";

  if (t.carta.isDemolidor()) return acharTorreMaisProxima(t, inimigo);

  let melhor = null, melhorDist = Infinity;
  for (const o of estado.tropas) {
    if (o.lado !== inimigo || o.hp <= 0) continue;
    if (o.carta.isVoador() && t.carta.tipo !== TIPO.ATIRADOR) continue;
    const d = distanciaMetros(t, o);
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
    const d = distanciaMetros(t, p);
    if (d < melhorDist) { melhorDist = d; melhor = { key, ...torre, x: p.x, y: p.y }; }
  }
  return melhor;
}

// PATHFINDING em metros
function moverComPathfinding(t, alvo, passoMetros) {
  const noRio = (y) => y > CONFIG.rioYMin && y < CONFIG.rioYMax;
  const precisaCruzar = noRio((t.y + alvo.y) / 2) && !noRio(t.y) && !noRio(alvo.y);
  const naPonteEsq = Math.abs(t.x - CONFIG.ponteEsqX) < CONFIG.ponteLargura/2;
  const naPonteDir = Math.abs(t.x - CONFIG.ponteDirX) < CONFIG.ponteLargura/2;
  const jaNaPonte = naPonteEsq || naPonteDir;

  let dest = { x: alvo.x, y: alvo.y };
  if (precisaCruzar && !jaNaPonte) {
    const dEsq = Math.hypot(t.x - CONFIG.ponteEsqX, t.y - 50);
    const dDir = Math.hypot(t.x - CONFIG.ponteDirX, t.y - 50);
    const alvoPonteX = dEsq < dDir ? CONFIG.ponteEsqX : CONFIG.ponteDirX;
    if (Math.abs(t.x - alvoPonteX) < 6) {
      dest = { x: alvoPonteX, y: t.y < 50 ? CONFIG.rioYMax + 3 : CONFIG.rioYMin - 3 };
    } else {
      dest = { x: alvoPonteX, y: t.y < 50 ? CONFIG.rioYMax + 2 : CONFIG.rioYMin - 2 };
    }
  }

  // mover em direção ao destino, convertendo metros→%
  const dxM = (dest.x - t.x) / 100 * ARENA.largura;
  const dyM = (dest.y - t.y) / 100 * ARENA.altura;
  const distM = Math.hypot(dxM, dyM) || 1;
  const passo = Math.min(passoMetros, distM);
  const fator = passo / distM;
  t.x += (dest.x - t.x) * fator;
  t.y += (dest.y - t.y) * fator;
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
  if (!mao) return;
  mao.innerHTML = "";
  for (const carta of getDeckCartas()) {
    const div = document.createElement("div");
    div.className = "carta";
    if (estado.elixirJog < carta.custo) div.classList.add("bloqueada");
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
  if (!campo) return;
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
      (estado.emProrrogacao ? " (PROR.)" : "");
  }
  const nj = document.getElementById("elixir-num-jog");
  const nb = document.getElementById("elixir-num-bot");
  const fj = document.getElementById("elixir-fill-jog");
  const fb = document.getElementById("elixir-fill-bot");
  if (nj) nj.textContent = estado.elixirJog;
  if (nb) nb.textContent = estado.elixirBot;
  if (fj) fj.style.width = (estado.elixirJog / CONFIG.elixirMax * 100) + "%";
  if (fb) fb.style.width = (estado.elixirBot / CONFIG.elixirMax * 100) + "%";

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
