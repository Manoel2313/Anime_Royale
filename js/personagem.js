// ==========================================
// ANIME ROYALE - personagem.js
// Cartas, enums, atributos
// ==========================================

// Raridades
const RARIDADE = {
  COMUM: "Comum",
  RARO: "Raro",
  EPICO: "Epico",
  EXOTICO: "Exotico",
  MITICO: "Mitico",
  LENDARIO: "Lendario",
};

// Tipos
const TIPO = {
  ATIRADOR: "Atirador",
  COMBATENTE: "Combatente",
  TANK: "Tank",
  ASSASSINO: "Assassino",
  DEMOLIDOR: "Demolidor",
  CONSTRUCAO: "Construcao",
  FEITICO: "Feitico",
};

// Sub-tipos
const SUBTIPO = {
  VOADOR: "Voador",
  GRUPO: "Grupo",
};

// Classe Personagem
class Personagem {
  constructor(cfg) {
    this.nome = cfg.nome;
    this.raridade = cfg.raridade;
    this.tipo = cfg.tipo;
    this.subtipos = cfg.subtipos || [];
    this.hp = cfg.hp;
    this.hpMax = cfg.hp;
    this.dmg = cfg.dmg;
    this.alcance = cfg.alcance;       // 1 = melee, >1 = ranged
    this.velocidade = cfg.velocidade;  // unidades por tick
    this.tempoAtaque = cfg.tempoAtaque; // segundos entre ataques
    this.custo = cfg.custo;
    this.quantidade = cfg.quantidade || 1; // para Grupo
    this.emoji = cfg.emoji || "👾";
  }

  temSubtipo(s) { return this.subtipos.includes(s); }
  isVoador() { return this.temSubtipo(SUBTIPO.VOADOR); }
  isGrupo() { return this.temSubtipo(SUBTIPO.GRUPO); }
  isDemolidor() { return this.tipo === TIPO.DEMOLIDOR; }
}

// ==========================================
// AS 6 CARTAS COMUNS FREE (deck inicial)
// ==========================================

const CARTAS_FREE = [
  new Personagem({
    nome: "Boxing",
    raridade: RARIDADE.COMUM,
    tipo: TIPO.COMBATENTE,
    subtipos: [],
    hp: 180, dmg: 35, alcance: 1,
    velocidade: 3, tempoAtaque: 1.0, custo: 2,
    emoji: "🥊",
  }),
  new Personagem({
    nome: "Arqueiro",
    raridade: RARIDADE.COMUM,
    tipo: TIPO.ATIRADOR,
    subtipos: [],
    hp: 90, dmg: 25, alcance: 6,
    velocidade: 2.5, tempoAtaque: 1.2, custo: 2,
    emoji: "🏹",
  }),
  new Personagem({
    nome: "Ogro",
    raridade: RARIDADE.COMUM,
    tipo: TIPO.TANK,
    subtipos: [],
    hp: 700, dmg: 70, alcance: 1,
    velocidade: 1, tempoAtaque: 2.0, custo: 5,
    emoji: "👹",
  }),
  new Personagem({
    nome: "Morcego",
    raridade: RARIDADE.COMUM,
    tipo: TIPO.ASSASSINO,
    subtipos: [SUBTIPO.VOADOR],
    hp: 60, dmg: 20, alcance: 1,
    velocidade: 5, tempoAtaque: 0.8, custo: 2,
    emoji: "🦇",
  }),
  new Personagem({
    nome: "Ratos",
    raridade: RARIDADE.COMUM,
    tipo: TIPO.COMBATENTE,
    subtipos: [SUBTIPO.GRUPO],
    hp: 30, dmg: 10, alcance: 1,
    velocidade: 4, tempoAtaque: 0.7, custo: 2,
    quantidade: 3,
    emoji: "🐀",
  }),
  new Personagem({
    nome: "Mineiro",
    raridade: RARIDADE.COMUM,
    tipo: TIPO.DEMOLIDOR,
    subtipos: [],
    hp: 120, dmg: 40, alcance: 1,
    velocidade: 3, tempoAtaque: 1.0, custo: 2,
    emoji: "⛏️",
  }),
];
