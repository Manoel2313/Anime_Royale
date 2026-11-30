// ==========================================
// ANIME ROYALE - bot.js (V0.2)
// Usa elixirBot (separado!)
// ==========================================

let botTimer = null;

function iniciarBot() {
  if (botTimer) clearInterval(botTimer);
  botTimer = setInterval(decidirBot, 1800);
}

function pararBot() {
  if (botTimer) clearInterval(botTimer);
  botTimer = null;
}

function decidirBot() {
  if (!estado.rodando) return;
  if (estado.elixirBot < 2) return;

  const deck = CARTAS_FREE;
  const ameacas = estado.tropas.filter(t => t.lado === "jog" && t.hp > 0 && t.y < 60);

  let escolha = null, alvoY = 25, alvoX = 50;

  if (ameacas.length > 0) {
    const ameaca = ameacas[0];
    alvoY = Math.max(15, ameaca.y - 8);
    alvoX = ameaca.x;

    if (ameaca.carta.isVoador()) {
      escolha = deck.find(c => c.tipo === TIPO.ATIRADOR && estado.elixirBot >= c.custo);
    } else {
      const opcoes = deck.filter(c => estado.elixirBot >= c.custo && !c.isDemolidor());
      opcoes.sort((a,b) => prioridadeDefesa(b) - prioridadeDefesa(a) || a.custo - b.custo);
      escolha = opcoes[0];
    }
  } else {
    const opcoes = deck.filter(c => estado.elixirBot >= c.custo);
    opcoes.sort((a,b) => prioridadeAtaque(b) - prioridadeAtaque(a));
    escolha = opcoes[0];
    alvoY = 25;
    alvoX = Math.random() < 0.5 ? 20 : 80;
  }

  if (escolha) invocarCartaBot(escolha, alvoX, alvoY);
}

function prioridadeDefesa(c) {
  if (c.tipo === TIPO.COMBATENTE) return 3;
  if (c.tipo === TIPO.ASSASSINO) return 2;
  if (c.tipo === TIPO.TANK) return 1;
  return 0;
}
function prioridadeAtaque(c) {
  if (c.tipo === TIPO.TANK) return 3;
  if (c.tipo === TIPO.COMBATENTE) return 2;
  if (c.tipo === TIPO.ATIRADOR) return 1;
  return 0;
}

function invocarCartaBot(carta, x, y) {
  if (estado.elixirBot < carta.custo) return;
  estado.elixirBot -= carta.custo;
  atualizarHUD();
  const qtd = carta.quantidade;
  for (let i = 0; i < qtd; i++) {
    estado.tropas.push({
      id: estado.proximoId++,
      carta, lado: "bot",
      x: (x ?? 50) + (i - (qtd-1)/2) * 3,
      y: (y ?? 25) + (Math.random()*2 - 1),
      hp: carta.hp,
      cooldownAtk: 0,
    });
  }
  log(`BOT invocou ${carta.nome}`);
  renderizarMao();
}
