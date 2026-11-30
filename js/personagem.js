// ==========================================
// ANIME ROYALE - personagem.js (V0.2)
// Rework dos status + escala em metros (arena 15x45)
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

// ARENA em metros (largura x altura)
const ARENA = { largura: 15, altura: 45 };

class Personagem {
  constructor(cfg) {
    this.nome = cfg.nome;
    this.raridade = cfg.raridade;
    this.tipo = cfg.tipo;
    this.subtipos = cfg.subtipos || [];
    this.hp = cfg.hp;
    this.hpMax = cfg.hp;
    this.dmg = cfg.dmg;
    this.alcance = cfg.alcance;        // em METROS
    this.velocidade = cfg.velocidade;  // 1 = base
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

// ==========================================
// STATUS REWORK V0.2
// ==========================================
const CARTAS_FREE = [
  new Personagem({ nome: "Boxing", raridade: RARIDADE.COMUM, tipo: TIPO.COMBATENTE,
    hp: 100, dmg: 30, alcance: 2, velocidade: 1, tempoAtaque: 1.0, custo: 3, emoji: "🥊" }),
  new Personagem({ nome: "Arqueiro", raridade: RARIDADE.COMUM, tipo: TIPO.ATIRADOR,
    hp: 60, dmg: 15, alcance: 10, velocidade: 1, tempoAtaque: 1.5, custo: 3, emoji: "🏹" }),
  new Personagem({ nome: "Ogro", raridade: RARIDADE.COMUM, tipo: TIPO.TANK,
    hp: 200, dmg: 60, alcance: 2, velocidade: 0.7, tempoAtaque: 2.0, custo: 6, emoji: "👹" }),
  new Personagem({ nome: "Morcego", raridade: RARIDADE.COMUM, tipo: TIPO.ASSASSINO,
    subtipos: [SUBTIPO.VOADOR], hp: 40, dmg: 15, alcance: 2, velocidade: 2, tempoAtaque: 0.8, custo: 2, emoji: "🦇" }),
  new Personagem({ nome: "Ratos", raridade: RARIDADE.COMUM, tipo: TIPO.COMBATENTE,
    subtipos: [SUBTIPO.GRUPO], hp: 35, dmg: 15, alcance: 1, velocidade: 2, tempoAtaque: 1.0, custo: 3, quantidade: 3, emoji: "🐀" }),
  new Personagem({ nome: "Mineiro", raridade: RARIDADE.COMUM, tipo: TIPO.DEMOLIDOR,
    hp: 175, dmg: 50, alcance: 2, velocidade: 2, tempoAtaque: 1.0, custo: 3, emoji: "⛏️" }),
];

let deckJogador = ["Boxing","Arqueiro","Ogro","Morcego","Ratos","Mineiro"];

function getDeckCartas() {
  return deckJogador.map(n => CARTAS_FREE.find(c => c.nome === n)).filter(Boolean);
}
