// Regras do jogo Missão Patrimônio: pontos, níveis, conquistas e ranking.
//
// Tudo é calculado no navegador a partir de duas coisas:
//  - os relatos APROVADOS, que são públicos (RPC visitas_aprovadas);
//  - o diário local do aparelho, que guarda o id de cada relato enviado.
// Pontos só valem depois da moderação: relato enviado fica "em análise".
// Não há prêmio em dinheiro nem troca de pontos nesta fase do piloto.

import type { Missao, VisitaAprovada } from "@/lib/fiscalizacao";

export type Raridade = Missao["raridade"];

// Quanto maior o contrato, mais vale conferir a obra.
export const RARIDADE: Record<Raridade, { xp: number; cor: string; faixa: string }> = {
  Lendária: { xp: 400, cor: "#E2B100", faixa: "R$ 10 milhões ou mais" },
  Épica: { xp: 250, cor: "#EE8494", faixa: "de R$ 1 milhão a R$ 10 milhões" },
  Rara: { xp: 150, cor: "#8AA2DC", faixa: "de R$ 100 mil a R$ 1 milhão" },
  Comum: { xp: 100, cor: "#B0B6C8", faixa: "até R$ 100 mil" },
};
export const BONUS_FOTO = 50;
export const BONUS_PIONEIRO = 100;

export const NIVEIS = [
  { nome: "Curioso", xp: 0 },
  { nome: "Observador", xp: 150 },
  { nome: "Fiscal de Rua", xp: 400 },
  { nome: "Guardião do Patrimônio", xp: 900 },
  { nome: "Sentinela da Cidade", xp: 1600 },
] as const;

export function nivelDe(xp: number) {
  let i = 0;
  while (i + 1 < NIVEIS.length && xp >= NIVEIS[i + 1].xp) i++;
  const atual = NIVEIS[i];
  const proximo = NIVEIS[i + 1] ?? null;
  const progresso = proximo ? (xp - atual.xp) / (proximo.xp - atual.xp) : 1;
  return { numero: i + 1, atual, proximo, progresso: Math.min(1, Math.max(0, progresso)), falta: proximo ? proximo.xp - xp : 0 };
}

// ── Diário local ────────────────────────────────────────────────────────────
export interface EntradaDiario {
  id: string;        // id do relato (gerado no aparelho e gravado no banco)
  missaoId: string;
  quando: string;    // ISO
  temFoto: boolean;
}

const CHAVE = "t10_diario_v2";
const CHAVE_ANTIGA = "t10_diario_missoes";

export function lerDiario(): EntradaDiario[] {
  try {
    const v2 = JSON.parse(localStorage.getItem(CHAVE) || "null");
    if (Array.isArray(v2)) return v2;
    // Diário da primeira versão guardava só o id da missão.
    const v1: string[] = JSON.parse(localStorage.getItem(CHAVE_ANTIGA) || "[]");
    return v1.map((missaoId, i) => ({ id: `antigo-${i}`, missaoId, quando: "", temFoto: false }));
  } catch {
    return [];
  }
}

export function gravarNoDiario(e: EntradaDiario): EntradaDiario[] {
  const novo = [...lerDiario(), e];
  try {
    localStorage.setItem(CHAVE, JSON.stringify(novo));
  } catch {
    /* navegador sem armazenamento: segue sem diário */
  }
  return novo;
}

// ── Pontuação ───────────────────────────────────────────────────────────────
// O primeiro relato aprovado de cada obra é o do pioneiro.
function pioneiros(aprovadas: VisitaAprovada[]): Set<string> {
  const primeiro = new Map<string, VisitaAprovada>();
  for (const v of aprovadas) {
    const p = primeiro.get(v.local_id);
    if (!p || v.criado_em < p.criado_em) primeiro.set(v.local_id, v);
  }
  return new Set([...primeiro.values()].map((v) => v.id));
}

export function xpBase(m: Missao | undefined): number {
  return m ? RARIDADE[m.raridade].xp : RARIDADE.Comum.xp;
}

export function xpMaximo(m: Missao, jaExplorada: boolean): number {
  return xpBase(m) + BONUS_FOTO + (jaExplorada ? 0 : BONUS_PIONEIRO);
}

export interface Conquista {
  id: string;
  nome: string;
  como: string;
  obtida: boolean;
}

export interface Perfil {
  xp: number;            // confirmado (relatos aprovados)
  xpEmAnalise: number;   // relatos enviados que ainda não passaram pela moderação
  aprovados: number;
  emAnalise: number;
  missoesFeitas: Set<string>;   // com relato aprovado
  missoesEnviadas: Set<string>; // aprovadas ou em análise
  conquistas: Conquista[];
}

export function calcularPerfil(diario: EntradaDiario[], aprovadas: VisitaAprovada[], missoes: Missao[]): Perfil {
  const porId = new Map(missoes.map((m) => [m.id, m]));
  const aprovadaPorId = new Map(aprovadas.map((v) => [v.id, v]));
  const pio = pioneiros(aprovadas);

  let xp = 0, xpEmAnalise = 0, aprovados = 0, emAnalise = 0, fotos = 0, foiPioneiro = false, lendaria = false;
  const missoesFeitas = new Set<string>();
  const missoesEnviadas = new Set<string>();

  for (const e of diario) {
    const m = porId.get(e.missaoId);
    missoesEnviadas.add(e.missaoId);
    const v = aprovadaPorId.get(e.id);
    if (v) {
      aprovados++;
      missoesFeitas.add(e.missaoId);
      xp += xpBase(m) + (v.foto_publica ? BONUS_FOTO : 0) + (pio.has(v.id) ? BONUS_PIONEIRO : 0);
      if (v.foto_publica) fotos++;
      if (pio.has(v.id)) foiPioneiro = true;
      if (m?.raridade === "Lendária") lendaria = true;
    } else {
      emAnalise++;
      xpEmAnalise += xpBase(m) + (e.temFoto ? BONUS_FOTO : 0);
    }
  }

  const conquistas: Conquista[] = [
    { id: "primeiro", nome: "Primeiro passo", como: "Envie seu primeiro relato.", obtida: diario.length >= 1 },
    { id: "confirmado", nome: "Relato confirmado", como: "Tenha um relato aprovado pela moderação.", obtida: aprovados >= 1 },
    { id: "pioneiro", nome: "Pioneiro", como: "Seja o primeiro a ter relato aprovado numa obra.", obtida: foiPioneiro },
    { id: "fotografo", nome: "Olho de fotógrafo", como: "Tenha 3 relatos aprovados com foto.", obtida: fotos >= 3 },
    { id: "lendaria", nome: "Obra lendária", como: "Tenha relato aprovado numa obra de R$ 10 milhões ou mais.", obtida: lendaria },
    {
      id: "circuito",
      nome: "Circuito completo",
      como: "Tenha relato aprovado em todas as obras do mapa.",
      obtida: missoes.length > 0 && missoes.every((m) => missoesFeitas.has(m.id)),
    },
  ];

  return { xp, xpEmAnalise, aprovados, emAnalise, missoesFeitas, missoesEnviadas, conquistas };
}

// ── Ranking da comunidade ───────────────────────────────────────────────────
export interface LinhaRanking {
  chave: string;
  nome: string;      // primeiro nome
  xp: number;
  relatos: number;
  obras: number;
}

export function calcularRanking(aprovadas: VisitaAprovada[], missoes: Missao[]): LinhaRanking[] {
  const porId = new Map(missoes.map((m) => [m.id, m]));
  const pio = pioneiros(aprovadas);
  const linhas = new Map<string, LinhaRanking & { conjunto: Set<string> }>();
  for (const v of aprovadas) {
    // Sem autor_id (versão antiga da leitura pública) cada relato conta sozinho.
    const chave = v.autor_id || v.id;
    const l = linhas.get(chave) ?? { chave, nome: v.autor, xp: 0, relatos: 0, obras: 0, conjunto: new Set<string>() };
    l.xp += xpBase(porId.get(v.local_id)) + (v.foto_publica ? BONUS_FOTO : 0) + (pio.has(v.id) ? BONUS_PIONEIRO : 0);
    l.relatos++;
    l.conjunto.add(v.local_id);
    l.obras = l.conjunto.size;
    linhas.set(chave, l);
  }
  return [...linhas.values()]
    .sort((a, b) => b.xp - a.xp || b.relatos - a.relatos)
    .map(({ conjunto: _c, ...resto }) => resto);
}

// Distância em metros entre dois pontos (para "obras perto de mim").
export function distanciaMetros(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Rumo (graus, horário a partir do norte) de um ponto até outro.
export function rumoGraus(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad);
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

// ── Estado de cada missão para quem está jogando ────────────────────────────
export type EstadoMissao = "livre" | "explorada" | "analise" | "feita";

export const ROTULO_ESTADO: Record<EstadoMissao, string> = {
  livre: "Ninguém explorou ainda",
  explorada: "Já explorada pela comunidade",
  analise: "Seu relato está em análise",
  feita: "Você concluiu esta missão",
};
// Cores frias e acesas, para se destacarem do pôr do sol do mapa.
export const COR_ESTADO: Record<EstadoMissao, string> = {
  livre: "#38E1FF",
  explorada: "#FFC23D",
  analise: "#B79CFF",
  feita: "#7CF25C",
};

// A partir de que distância o Modo Rua considera que a pessoa chegou à obra.
// Endereço aproximado no contrato pede uma folga maior.
export const raioDeChegada = (aproximado: boolean) => (aproximado ? 150 : 60);

// Posição de quem joga (GPS do aparelho).
export interface Posicao {
  lat: number;
  lon: number;
  precisao: number; // metros
}
