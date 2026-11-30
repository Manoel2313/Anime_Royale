// ==========================================
// ANIME ROYALE - sistemas.js
// Elixir, arena, torres, turnos, combate
// ==========================================

const CONFIG = {
  elixirInicial: 5,
  elixirMax: 10,
  elixirIntervalo: 2800,   // ms por +1 elixir
  duracaoPartida: 180,     // segundos
  tickMs: 100,             // loop do jogo
  larguraCampo: 100,       // % normalizado
  alturaCampo: 100,
};

const estado = {
  tempoRestante: CONFIG.duracaoPartida,
  elixir: CONFIG.elixirInicial,
  rodando: false,
  tropas: [],          // {personagem, lado, x, y, hp, cooldownAtk}
  torres: {},          // preenchido em initTorres
  maoJogador: [],      // cartas disponíveis
  maoBot: [],
  proximoId: 1,
};

// ---------- TORRES ----------
function initTorres() {
  const mk = (lado, pos, hp, principal) => ({
    lado, pos, hp, hpMax: hp, principal, viva: true
  });
  estado.torres = {
    "bot-esq": mk("bot", "esq", 2000, false),
    "bot-rei": mk("bot", "rei", 3000, true),
    "bot-dir": mk("bot", "dir", 2000, false),
    "jog-esq": mk("jog", "esq", 2000, false),
    "jog-rei": mk("jog", "rei", 3000, true),
    "jog-dir": mk("jog", "dir", 2000, false),
  };
}

// Posição (x%, y%) de cada torre no campo
function posicaoTorre(lado, pos) {
  const y = lado === "bot" ? 8 : 92;
  const x = pos === "esq" ? 20 : pos === "dir" ? 80 : 50;
  return { x, y };
}

// ---------- ELIXIR ----------
let elixirTimer = null;
function iniciarElixir() {
  elixirTimer = setInterval(() => {
    if (!estado.rodando) return;
    if (estado.elixir < CONFIG.elixirMax) {
      estado.elixir++;
      atualizarHUD();
      renderizarMao();
    }
  }, CONFIG.elixirIntervalo);
}

// ---------- INICIAR PARTIDA ----------
function iniciarPartida() {
  initTorres();
  estado.tempoRestante = CONFIG.duracaoPartida;
  estado.elixir = CONFIG.elixirInicial;
  estado.tropas = [];
  estado.rodando = true;

  estado.maoJogador = [...CARTAS_FREE];
  estado.maoBot = [...CARTAS_FREE];

  renderizarMao();
  atualizarHUD();
  iniciarElixir();
  iniciarLoop();
  log("Partida iniciada! Anime Royale V0");
}

// ---------- LOOP PRINCIPAL ----------
let loopTimer = null;
function iniciarLoop() {
  if (loopTimer) clearInterval(loopTimer);
  loopTimer = setInterval(tick, CONFIG.tickMs);
}

let acumuladorSeg = 0;
function tick() {
  if (!estado.rodando) return;

  // tempo
  acumuladorSeg += CONFIG.tickMs / 1000;
  if (acumuladorSeg >= 1) {
    acumuladorSeg -= 1;
    estado.tempoRestante--;
    atualizarHUD();
    if (estado.tempoRestante <= 0) finalizarPartida();
  }

  // movimento e combate
  atualizarTropas();
  renderizarTropas();
  checarVitoria();
}

// ---------- INVOCAR CARTA ----------
function invocarCarta(carta, lado) {
  if (estado.elixir < carta.custo && lado === "jog") {
    log("Elixir insuficiente!");
    return false;
  }
  if (lado === "jog") {
    estado.elixir -= carta.custo;
    atualizarHUD();
  }

  const baseX = lado === "jog" ? 50 : 50;
  const baseY = lado === "jog" ? 75 : 25;

  for (let i = 0; i < carta.quantidade; i++) {
    estado.tropas.push({
      id: estado.proximoId++,
      carta,
      lado,
      x: baseX + (i - (carta.quantidade - 1) / 2) * 8,
      y: baseY + (Math.random() * 6 - 3),
      hp: carta.hp,
      cooldownAtk: 0,
    });
  }
  log(`${lado === "jog" ? "Você" : "BOT"} invocou ${carta.nome}`);
  renderizarMao();
  return true;
}

// ---------- MOVIMENTO E COMBATE ----------
function atualizarTropas() {
  const dt = CONFIG.tickMs / 1000;

  for (const t of estado.tropas) {
    if (t.hp <= 0) continue;

    // alvo prioritário
    const alvo = acharAlvo(t);
    if (!alvo) continue;

    const dist = distancia(t, alvo);
    const alcanceEfetivo = t.carta.alcance; // distância em % do campo

    if (dist <= alcanceEfetivo) {
      // atacar
      t.cooldownAtk -= dt;
      if (t.cooldownAtk <= 0) {
        t.cooldownAtk = t.carta.tempoAtaque;
        aplicarDano(alvo, t.carta.dmg, t);
      }
    } else {
      // mover
      const vel = t.carta.velocidade * dt * 2; // escala
      moverPara(t, alvo, vel);
    }
  }

  // remover mortos
  estado.tropas = estado.tropas.filter(t => t.hp > 0);
}

function acharAlvo(t) {
  const ladoInimigo = t.lado === "jog" ? "bot" : "jog";

  // Demolidor: só torres/construções
  if (t.carta.isDemolidor()) {
    return acharTorreMaisProxima(t, ladoInimigo);
  }

  // tropas inimigas primeiro
  let melhor = null, melhorDist = Infinity;
  for (const o of estado.tropas) {
    if (o.lado !== ladoInimigo || o.hp <= 0) continue;
    // voador só pode ser alvo se atacante for Atirador
    if (o.carta.isVoador() && t.carta.tipo !== TIPO.ATIRADOR) continue;
    const d = distancia(t, o);
    if (d < melhorDist) { melhorDist = d; melhor = o; }
  }
  if (melhor) return melhor;

  // senão, torre
  return acharTorreMaisProxima(t, ladoInimigo);
}

function acharTorreMaisProxima(t, lado) {
  let melhor = null, melhorDist = Infinity;
  for (const [key, torre] of Object.entries(estado.torres)) {
    if (torre.lado !== lado || !torre.viva) continue;
    const p = posicaoTorre(torre.lado, torre.pos);
    const d = Math.hypot(p.x - t.x, p.y - t.y);
    if (d < melhorDist) { melhorDist = d; melhor = { ...torre, key, ...p }; }
  }
  return melhor;
}

function distancia(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function moverPara(t, alvo, vel) {
  const dx = alvo.x - t.x;
  const dy = alvo.y - t.y;
  const d = Math.hypot(dx, dy) || 1;
  t.x += (dx / d) * vel;
  t.y += (dy / d) * vel;
}

function aplicarDano(alvo, dmg, atacante) {
  if (alvo.carta) {
    // tropa
    alvo.hp -= dmg;
    if (alvo.hp <= 0) log(`${alvo.carta.nome} morreu`);
  } else if (alvo.key) {
    // torre
    const torre = estado.torres[alvo.key];
    torre.hp -= dmg;
    if (torre.hp <= 0) {
      torre.hp = 0;
      torre.viva = false;
      log(`Torre ${alvo.key} destruída!`);
      atualizarTorreUI(alvo.key, torre);
    } else {
      atualizarTorreUI(alvo.key, torre);
    }
  }
}

// ---------- VITÓRIA ----------
function checarVitoria() {
  const reiBot = estado.torres["bot-rei"].viva;
  const reiJog = estado.torres["jog-rei"].viva;
  if (!reiBot) { finalizarPartida("jog"); return; }
  if (!reiJog) { finalizarPartida("bot"); return; }
}

function finalizarPartida(vencedor) {
  if (!estado.rodando) return;
  estado.rodando = false;
  clearInterval(loopTimer);
  clearInterval(elixirTimer);

  if (!vencedor) {
    // contar torres
    const tJog = Object.values(estado.torres).filter(t => t.lado === "jog" && t.viva).length;
    const tBot = Object.values(estado.torres).filter(t => t.lado === "bot" && t.viva).length;
    if (tJog > tBot) vencedor = "jog";
    else if (tBot > tJog) vencedor = "bot";
  }

  const msg = vencedor === "jog" ? "🏆 VOCÊ VENCEU!" :
              vencedor === "bot" ? "💀 BOT VENCEU!" : "🤝 EMPATE!";
  log("=== " + msg + " ===");
  document.getElementById("timer").textContent = msg;
}

// ---------- RENDER ----------
function renderizarMao() {
  const mao = document.getElementById("mao");
  mao.innerHTML = "";
  for (const carta of estado.maoJogador) {
    const div = document.createElement("div");
    div.className = "carta";
    const bloqueada = estado.elixir < carta.custo;
    if (bloqueada) div.classList.add("bloqueada");
    div.innerHTML = `
      <div class="nome">${carta.emoji} ${carta.nome}</div>
      <div class="tipo">${carta.tipo}${carta.subtipos.length ? " / " + carta.subtipos.join(",") : ""}</div>
      <div class="custo">💧 ${carta.custo}</div>
      <div style="font-size:9px">HP ${carta.hp} | DMG ${carta.dmg}</div>
    `;
    div.onclick = () => {
      if (!estado.rodando) return;
      if (invocarCarta(carta, "jog")) renderizarMao();
    };
    mao.appendChild(div);
  }
}

function renderizarTropas() {
  const campo = document.getElementById("campo");
  // limpa tropas antigas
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

function atualizarHUD() {
  const m = Math.floor(estado.tempoRestante / 60);
  const s = estado.tempoRestante % 60;
  document.getElementById("timer").textContent =
    `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;

  document.getElementById("elixir-num").textContent = estado.elixir;
  document.getElementById("elixir-fill").style.width =
    (estado.elixir / CONFIG.elixirMax * 100) + "%";
}

function atualizarTorreUI(key, torre) {
  const mapa = {
    "bot-esq": "torre-bot-esq",
    "bot-rei": "torre-bot-rei",
    "bot-dir": "torre-bot-dir",
    "jog-esq": "torre-jog-esq",
    "jog-rei": "torre-jog-rei",
    "jog-dir": "torre-jog-dir",
  };
  const el = document.getElementById(mapa[key]);
  if (!el) return;
  el.querySelector(".hp").textContent = torre.hp;
  if (!torre.viva) el.style.opacity = 0.3;
}

function log(msg) {
  const el = document.getElementById("log");
  const p = document.createElement("div");
  p.textContent = "> " + msg;
  el.appendChild(p);
  el.scrollTop = el.scrollHeight;
}

// ---------- START ----------
window.addEventListener("load", () => {
  iniciarPartida();
});
