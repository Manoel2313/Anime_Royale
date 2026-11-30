// ==========================================
// ANIME ROYALE - bot.js
// IA simples do jogador BOT
// ==========================================

let botTimer = null;

function iniciarBot() {
  if (botTimer) clearInterval(botTimer);
  botTimer = setInterval(decidirBot, 2000); // pensa a cada 2s
}

function decidirBot() {
  if (!estado.rodando) return;
  if (estado.elixir < 2) return; // sem elixir mínimo

  // ameaça: tropas do jogador no campo do bot (y < 50)
  const ameacas = estado.tropas.filter(
    t => t.lado === "jog" && t.hp > 0 && t.y < 55
  );

  let escolha = null;
  let alvoY = 25;

  if (ameacas.length > 0) {
    // DEFENDER: escolhe carta que countera a ameaça
    const ameaca = ameacas[0];
    alvoY = ameaca.y + 5;

    // se ameaça é voador, só arqueiro serve
    if (ameaca.carta.isVoador()) {
      escolha = estado.maoBot.find(c => c.tipo === TIPO.ATIRADOR && estado.elixir >= c.custo);
    } else {
      // prefere combatente/assassino barato, senão tank
      const opcoes = estado.maoBot.filter(c => estado.elixir >= c.custo && !c.isDemolidor());
      opcoes.sort((a, b) => {
        const scoreA = (a.tipo === TIPO.COMBATENTE || a.tipo === TIPO.ASSASSINO) ? -1 : 0;
        const scoreB = (b.tipo === TIPO.COMBATENTE || b.tipo === TIPO.ASSASSINO) ? -1 : 0;
        return scoreA - scoreB || a.custo - b.custo;
      });
      escolha = opcoes[0];
    }
  } else {
    // ATACAR: manda tropa ofensiva
    const opcoes = estado.maoBot.filter(c => estado.elixir >= c.custo);
    // prefere tanque/combatente se tiver elixir sobrando
    opcoes.sort((a, b) => {
      const pref = (c) => c.tipo === TIPO.TANK ? 2 : c.tipo === TIPO.COMBATENTE ? 1 : 0;
      return pref(b) - pref(a);
    });
    escolha = opcoes[0];
    alvoY = 25;
  }

  if (escolha) {
    // invoca do lado do bot
    invocarCartaBot(escolha, alvoY);
  }
}

function invocarCartaBot(carta, y) {
  if (estado.elixir < carta.custo) return;
  estado.elixir -= carta.custo;
  atualizarHUD();

  const x = 50;
  for (let i = 0; i < carta.quantidade; i++) {
    estado.tropas.push({
      id: estado.proximoId++,
      carta,
      lado: "bot",
      x: x + (i - (carta.quantidade - 1) / 2) * 8,
      y: y + (Math.random() * 6 - 3),
      hp: carta.hp,
      cooldownAtk: 0,
    });
  }
  log(`BOT invocou ${carta.nome}`);
  renderizarMao();
}

// inicia o bot junto com a partida
window.addEventListener("load", () => {
  // espera sistemas.js iniciar
  setTimeout(iniciarBot, 500);
});
