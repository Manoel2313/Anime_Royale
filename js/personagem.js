// ==========================================
// ANIME ROYALE - personagem.js (V0.1)
// ==========================================

const RARIDADE = {
  COMUM: "Comum", RARO: "Raro", EPICO: "Epico",
  EXOTICO: "Exotico", MITICO: "Mitico", LENDARIO: "Lendario",
};

const TIPO = {
  ATIRADOR: "Atirador", COMBATENTE: "Combatente",
  TANK: "Tank", ASSASSINO: "Assassino",
  DEMOLIDOR: "Demolidor", CONSTRUCAO: "Construcao", FEITICO: "Feitico",
};

const SUBTIPO = { VOADOR: "Voador", GRUPO: "Grupo" };

class Personagem {
  constructor(cfg) {
    this.nome = cfg.nome;
    this.raridade = cfg.raridade;
    this.tipo = cfg.tipo;
    this.subtipos = cfg.subtipos || [];
    this.hp = cfg.hp;
    this.hpMax = cfg.hp;
    this.dmg = cfg.dmg;
    this.alcance = cfg.alcance;
    this.velocidade = cfg.velocidade;
    this.tempoAtaque = cfg.tempoAtaque;
    this.custo = cfg.custo;
    this.quantidade = cfg.quantidade || 1;
    this.emoji = cfg.emoji || "👾";
  }
  temSubtipo(s) { return this.subtipos.includes(s); }
  isVoador() { return this.temSubtipo(SUBTIPO.VOADOR); }
  isGrupo() { return this.temSubtipo(SUBTIPO.GRUPO); }
  isDemolidor() { return this.tipo === TIPO.DEMOLIDOR; }
}

const CARTAS_FREE = [
  new Personagem({ nome: "Boxing", raridade: RARIDADE.COMUM, tipo: TIPO.COMBATENTE,
    hp: 180, dmg: 35, alcance: 1, velocidade: 3, tempoAtaque: 1.0, custo: 2, emoji: "🥊" }),
  new Personagem({ nome: "Arqueiro", raridade: RARIDADE.COMUM, tipo: TIPO.ATIRADOR,
    hp: 90, dmg: 25, alcance: 6, velocidade: 2.5, tempoAtaque: 1.2, custo: 2, emoji: "🏹" }),
  new Personagem({ nome: "Ogro", raridade: RARIDADE.COMUM, tipo: TIPO.TANK,
    hp: 700, dmg: 70, alcance: 1, velocidade: 1, tempoAtaque: 2.0, custo: 5, emoji: "👹" }),
  new Personagem({ nome: "Morcego", raridade: RARIDADE.COMUM, tipo: TIPO.ASSASSINO,
    subtipos: [SUBTIPO.VOADOR], hp: 60, dmg: 20, alcance: 1, velocidade: 5, tempoAtaque: 0.8, custo: 2, emoji: "🦇" }),
  new Personagem({ nome: "Ratos", raridade: RARIDADE.COMUM, tipo: TIPO.COMBATENTE,
    subtipos: [SUBTIPO.GRUPO], hp: 30, dmg: 10, alcance: 1, velocidade: 4, tempoAtaque: 0.7, custo: 2, quantidade: 3, emoji: "🐀" }),
  new Personagem({ nome: "Mineiro", raridade: RARIDADE.COMUM, tipo: TIPO.DEMOLIDOR,
    hp: 120, dmg: 40, alcance: 1, velocidade: 3, tempoAtaque: 1.0, custo: 2, emoji: "⛏️" }),
];

// deck do jogador (nomes). Salvo em localStorage pelo menu.js
let deckJogador = ["Boxing","Arqueiro","Ogro","Morcego","Ratos","Mineiro"];

function getDeckCartas() {
  return deckJogador
    .map(n => CARTAS_FREE.find(c => c.nome === n))
    .filter(Boolean);
}
