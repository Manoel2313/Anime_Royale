// ==========================================
// ANIME ROYALE - menu.js (V0.2)
// ==========================================

const CORES_FUNDO = [
  "#1a1a2e", "#1a2e1a", "#2e1a1a", "#1a1a3e",
  "#2e1a2e", "#1a2e2e", "#2e2e1a", "#1a1a2e",
];

function rodarLoading() {
  const tela = document.getElementById("tela-loading");
  tela.classList.add("ativa");
  const fill = document.getElementById("barra-fill");
  const pct = document.getElementById("loading-pct");
  let progresso = 0;
  const totalMs = 10000, passoMs = 50;
  const passoPct = 100 / (totalMs / passoMs);
  let corIdx = 0;

  const timer = setInterval(() => {
    progresso += passoPct;
    if (progresso >= 100) progresso = 100;
    fill.style.width = progresso + "%";
    pct.textContent = Math.floor(progresso) + "%";
    if (Math.floor(progresso) % 12 === 0) {
      corIdx = (corIdx + 1) % CORES_FUNDO.length;
      tela.style.background = CORES_FUNDO[corIdx];
    }
    if (progresso >= 100) {
      clearInterval(timer);
      setTimeout(irParaMenu, 400);
    }
  }, passoMs);
}

function irParaMenu() {
  document.getElementById("tela-loading").classList.remove("ativa");
  document.getElementById("tela-menu").classList.add("ativa");
  atualizarContadorDeck();
  atualizarMoedasMenu();
}

function atualizarMoedasMenu() {
  const el = document.getElementById("moedas-valor");
  if (el) {
    const m = parseInt(localStorage.getItem("animeRoyaleMoedas") || "0", 10);
    el.textContent = m;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btn-jogar").onclick = tentarJogar;
  document.getElementById("btn-deck").onclick = abrirDeck;
  document.getElementById("btn-quest").onclick = () => alert("QUEST: em breve!");
  document.getElementById("btn-bau").onclick = () => alert("BAU: em breve!");
  document.getElementById("btn-voltar-deck").onclick = voltarMenu;
  document.getElementById("btn-sair-partida").onclick = sairPartida;

  carregarDeckSalvo();
  rodarLoading();
});

function tentarJogar() {
  const aviso = document.getElementById("menu-aviso");
  if (deckJogador.length !== 6) {
    aviso.textContent = "Seu deck precisa ter 6/6 cartas!";
    return;
  }
  aviso.textContent = "";
  document.getElementById("tela-menu").classList.remove("ativa");
  document.getElementById("tela-partida").classList.add("ativa");
  iniciarPartida();
}

function abrirDeck() {
  document.getElementById("tela-menu").classList.remove("ativa");
  document.getElementById("tela-deck").classList.add("ativa");
  renderizarDeckUI();
}

function voltarMenu() {
  document.getElementById("tela-deck").classList.remove("ativa");
  document.getElementById("tela-menu").classList.add("ativa");
  atualizarContadorDeck();
  salvarDeck();
}

function sairPartida() {
  estado.rodando = false;
  if (typeof loopTimer !== "undefined" && loopTimer) clearInterval(loopTimer);
  if (typeof elixirTimer !== "undefined" && elixirTimer) clearInterval(elixirTimer);
  if (typeof pararBot === "function") pararBot();
  document.querySelectorAll(".tropa").forEach(e => e.remove());
  document.getElementById("tela-partida").classList.remove("ativa");
  document.getElementById("tela-menu").classList.add("ativa");
  atualizarContadorDeck();
  atualizarMoedasMenu();
}

function renderizarDeckUI() {
  const slots = document.getElementById("deck-slots");
  slots.innerHTML = "";
  for (let i = 0; i < 6; i++) {
    const nome = deckJogador[i];
    const div = document.createElement("div");
    if (nome) {
      const carta = CARTAS_FREE.find(c => c.nome === nome);
      div.className = "slot-deck preenchido";
      div.innerHTML = `
        <div>
          <div class="nome">${carta.emoji} ${carta.nome}</div>
          <div class="tipo">${carta.tipo}</div>
          <div class="custo">💧 ${carta.custo}</div>
          <div style="font-size:9px;color:#f55">Clique p/ remover</div>
        </div>`;
      div.onclick = () => removerDoDeck(nome);
    } else {
      div.className = "slot-deck";
      div.textContent = "vazio";
    }
    slots.appendChild(div);
  }

  const col = document.getElementById("colecao");
  col.innerHTML = "";
  for (const carta of CARTAS_FREE) {
    const usada = deckJogador.includes(carta.nome);
    const div = document.createElement("div");
    div.className = "carta-colecao" + (usada ? " usada" : "");
    div.innerHTML = `
      <div class="nome">${carta.emoji} ${carta.nome}</div>
      <div class="tipo">${carta.tipo}</div>
      <div class="custo">💧 ${carta.custo}</div>
      <div style="font-size:9px">HP ${carta.hp} | DMG ${carta.dmg}</div>
      ${usada ? '<div style="font-size:9px;color:#f55">No deck</div>' : '<div style="font-size:9px;color:#0f0">Clique p/ adicionar</div>'}`;
    if (!usada) div.onclick = () => adicionarAoDeck(carta.nome);
    col.appendChild(div);
  }
  document.getElementById("deck-contador").textContent = `${deckJogador.length}/6`;
}

function adicionarAoDeck(nome) {
  if (deckJogador.length >= 6) return;
  if (deckJogador.includes(nome)) return;
  deckJogador.push(nome);
  renderizarDeckUI();
}
function removerDoDeck(nome) {
  deckJogador = deckJogador.filter(n => n !== nome);
  renderizarDeckUI();
}
function atualizarContadorDeck() {
  const el = document.getElementById("deck-contador");
  if (el) el.textContent = `${deckJogador.length}/6`;
}

function salvarDeck() {
  try { localStorage.setItem("animeRoyaleDeck", JSON.stringify(deckJogador)); } catch(e) {}
}
function carregarDeckSalvo() {
  try {
    const s = localStorage.getItem("animeRoyaleDeck");
    if (s) {
      const arr = JSON.parse(s);
      if (Array.isArray(arr) && arr.length <= 6) deckJogador = arr;
    }
  } catch(e) {}
}
