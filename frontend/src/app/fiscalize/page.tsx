"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/barlow-condensed/800-italic.css";
import { useDados } from "@/hooks/useDados";
import { useSensores } from "@/hooks/useSensores";
import { NOME_ENTE, formatBRL, formatBRLcheio, formatBRLcurto } from "@/lib/config";
import {
  SITUACOES,
  buscarAprovadas,
  selecionarMissoes,
  urlFotoPublica,
  type Missao,
  type VisitaAprovada,
} from "@/lib/fiscalizacao";
import {
  BONUS_FOTO,
  BONUS_PIONEIRO,
  COR_ESTADO,
  NIVEIS,
  RARIDADE,
  ROTULO_ESTADO,
  calcularPerfil,
  calcularRanking,
  distanciaMetros,
  gravarNoDiario,
  lerDiario,
  nivelDe,
  xpBase,
  xpMaximo,
  type EntradaDiario,
  type EstadoMissao,
} from "@/lib/jogo-patrimonio";
import { urlPNCP } from "@/components/FichaCNPJ";
import FormVisita from "@/components/fiscalizacao/FormVisita";
import mapa from "@/lib/mapa-centro-sao-luis.json";

type ObraGeo = { local: string; aproximado: boolean; lat: number; lon: number };
const OBRAS_GEO = (mapa as unknown as { obras: Record<string, ObraGeo> }).obras;
const CENTRO = (mapa as unknown as { origem: { lat: number; lon: number } }).origem;
const BASE = "/transparencia10";

// Three.js e a câmera só no navegador.
const CenaMissoes = dynamic(() => import("@/components/fiscalizacao/CenaMissoes"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-[#1a1030]" />,
});
const ModoRua = dynamic(() => import("@/components/fiscalizacao/ModoRua"), { ssr: false });

const num = (n: number) => n.toLocaleString("pt-BR");
const doisDigitos = (n: number) => String(n).padStart(2, "0");
const metros = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`);

function Selo({ raridade }: { raridade: Missao["raridade"] }) {
  const cor = RARIDADE[raridade].cor;
  return (
    <span
      className="rounded-sm border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider"
      style={{ borderColor: `${cor}99`, color: cor, background: `${cor}14` }}
    >
      {raridade}
    </span>
  );
}

export default function FiscalizePage() {
  const { contratos, loading } = useDados();
  const missoes = useMemo(() => selecionarMissoes(contratos), [contratos]);
  const [aprovadas, setAprovadas] = useState<VisitaAprovada[]>([]);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [formAberto, setFormAberto] = useState(false);
  const [diario, setDiario] = useState<EntradaDiario[]>([]);
  const [festa, setFesta] = useState<{ missao: Missao; pontos: number } | null>(null);
  const [abertura, setAbertura] = useState(true);
  const [seguir, setSeguir] = useState(false);
  const [rua, setRua] = useState(false);
  const [fotoRua, setFotoRua] = useState<Blob | null>(null);
  const [veioDaRua, setVeioDaRua] = useState(false);
  const [qr, setQr] = useState(false);
  const [toque, setToque] = useState(false);
  const [leve, setLeve] = useState<boolean | null>(null);
  const sensores = useSensores();
  const { eu, rumo, gps } = sensores;

  useEffect(() => {
    buscarAprovadas().then(setAprovadas);
    setDiario(lerDiario());
    const dedo = window.matchMedia("(pointer: coarse)").matches;
    setToque(dedo);
    setLeve(dedo || window.innerWidth < 768);
    try {
      if (sessionStorage.getItem("t10_jogo_aberto")) setAbertura(false);
    } catch {
      /* sem armazenamento: mostra a abertura */
    }
  }, []);

  const porMissao = useMemo(() => {
    const m = new Map<string, VisitaAprovada[]>();
    for (const v of aprovadas) m.set(v.local_id, [...(m.get(v.local_id) ?? []), v]);
    return m;
  }, [aprovadas]);

  const perfil = useMemo(() => calcularPerfil(diario, aprovadas, missoes), [diario, aprovadas, missoes]);
  const nivel = nivelDe(perfil.xp);
  const ranking = useMemo(() => calcularRanking(aprovadas, missoes), [aprovadas, missoes]);

  const estados = useMemo(() => {
    const e: Record<string, EstadoMissao> = {};
    for (const m of missoes) {
      e[m.id] = perfil.missoesFeitas.has(m.id)
        ? "feita"
        : perfil.missoesEnviadas.has(m.id)
          ? "analise"
          : porMissao.has(m.id)
            ? "explorada"
            : "livre";
    }
    return e;
  }, [missoes, perfil, porMissao]);

  const xpPorMissao = useMemo(
    () => Object.fromEntries(missoes.map((m) => [m.id, xpMaximo(m, porMissao.has(m.id))])),
    [missoes, porMissao],
  );

  const distancias = useMemo(() => {
    const d: Record<string, number> = {};
    if (eu) for (const m of missoes) {
      const g = OBRAS_GEO[m.id];
      if (g) d[m.id] = distanciaMetros(eu.lat, eu.lon, g.lat, g.lon);
    }
    return d;
  }, [eu, missoes]);

  const ordenadas = useMemo(
    () => (eu ? [...missoes].sort((a, b) => (distancias[a.id] ?? 1e9) - (distancias[b.id] ?? 1e9)) : missoes),
    [missoes, eu, distancias],
  );

  const exploradas = missoes.filter((m) => porMissao.has(m.id)).length;
  const missao = missoes.find((m) => m.id === selecionada) ?? null;
  const geo = missao ? OBRAS_GEO[missao.id] : null;
  const relatos = missao ? porMissao.get(missao.id) ?? [] : [];
  const totalContratado = missoes.reduce((s, m) => s + (m.contrato.valor || 0), 0);
  const doCentro = eu ? distanciaMetros(eu.lat, eu.lon, CENTRO.lat, CENTRO.lon) : null;
  const longe = doCentro != null && doCentro > 3500;

  function jogar() {
    setAbertura(false);
    try {
      sessionStorage.setItem("t10_jogo_aberto", "1");
    } catch {
      /* segue sem lembrar */
    }
  }

  function selecionar(id: string | null) {
    setSelecionada(id);
    if (id) setSeguir(false);
  }

  function abrirNoMapa(id: string) {
    jogar();
    selecionar(id);
    document.getElementById("mapa")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function minhaPosicao() {
    if (seguir) return setSeguir(false);
    sensores.ligarGps();
    void sensores.ligarBussola();
    setSelecionada(null);
    setSeguir(true);
  }

  function abrirRua() {
    // A permissão da bússola no iPhone precisa nascer deste toque.
    sensores.ligarGps();
    void sensores.ligarBussola();
    jogar();
    setRua(true);
  }

  function registrarDaRua(id: string, foto: Blob | null) {
    setSelecionada(id);
    setFotoRua(foto);
    setVeioDaRua(true);
    setRua(false);
    setFormAberto(true);
  }

  function fecharForm() {
    setFormAberto(false);
    setFotoRua(null);
    setVeioDaRua(false);
  }

  function enviado(id: string, temFoto: boolean) {
    if (!missao) return;
    setDiario(gravarNoDiario({ id, missaoId: missao.id, quando: new Date().toISOString(), temFoto }));
    fecharForm();
    setFesta({ missao, pontos: xpBase(missao) + (temFoto ? BONUS_FOTO : 0) });
  }

  const avisoGps =
    gps === "buscando" ? "Buscando sua localização…"
    : gps === "negado" ? "Localização negada. Libere nas permissões do navegador."
    : gps === "indisponivel" ? "Este aparelho não informou a localização."
    : seguir && longe ? `Você está a ${metros(doCentro!)} do Centro Histórico. O mapa acompanha você quando estiver por lá.`
    : "";

  return (
    <div className="bg-[#0b0817] text-papel-100">
      {/* ── O jogo: cidade em tela cheia com o HUD por cima ─────────────────── */}
      <section
        id="mapa"
        aria-label="Mapa das missões"
        className="relative h-[calc(100svh-67px)] min-h-[620px] scroll-mt-[67px] overflow-hidden"
      >
        {loading || leve === null ? (
          <div className="absolute inset-0 animate-pulse bg-[#1a1030]" />
        ) : (
          <CenaMissoes
            missoes={missoes}
            estados={estados}
            xp={xpPorMissao}
            selecionada={selecionada}
            onSelecionar={selecionar}
            eu={eu}
            rumo={rumo}
            seguir={seguir && !longe}
            apresentacao={abertura}
            leve={leve}
            distancias={distancias}
          />
        )}

        {abertura ? (
          /* Abertura */
          <div
            className="absolute inset-0 z-30 flex flex-col justify-end p-6 pb-10 sm:justify-center sm:p-14"
            style={{ background: "linear-gradient(90deg, rgba(8,6,20,.9) 0%, rgba(8,6,20,.55) 42%, transparent 75%), linear-gradient(0deg, rgba(8,6,20,.85) 0%, transparent 45%)" }}
          >
            <p className="entra-letreiro font-hud text-sm font-semibold uppercase tracking-[0.32em] text-ouro-300 sm:text-base">
              Piloto · fiscalização cidadã · São Luís do Maranhão
            </p>
            <h1 className="letreiro entra-letreiro mt-3 text-[21vw] text-white sm:text-[9.5rem]" style={{ animationDelay: "90ms" }}>
              Missão
              <br />
              <span className="letreiro-ouro">Patrimônio</span>
            </h1>
            <p className="sobe-hud mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg" style={{ animationDelay: "260ms" }}>
              Cada luz no mapa é uma obra de patrimônio paga com dinheiro público. Vá até lá,
              registre o que encontrou e ganhe pontos quando o relato for aprovado.
            </p>
            <div className="sobe-hud mt-7 flex flex-wrap items-center gap-3" style={{ animationDelay: "360ms" }}>
              <button type="button" onClick={jogar} className="btn-jogo !px-10 !py-4 !text-2xl" autoFocus>
                Jogar
              </button>
              {toque && (
                <button type="button" onClick={abrirRua} className="btn-jogo btn-jogo-claro !py-4">
                  Modo Rua
                </button>
              )}
              <a href="#como-jogar" className="btn-jogo btn-jogo-fio !py-4 !text-base">
                Como funciona
              </a>
            </div>
            <dl className="sobe-hud mt-8 flex flex-wrap gap-x-8 gap-y-3 font-hud uppercase" style={{ animationDelay: "460ms" }}>
              {[
                [String(missoes.length), "obras no mapa"],
                [formatBRLcurto(totalContratado), "em contratos"],
                [`${exploradas}/${missoes.length}`, "já exploradas"],
              ].map(([v, r]) => (
                <div key={r}>
                  <dd className="text-3xl font-extrabold italic leading-none text-white">{loading ? "…" : v}</dd>
                  <dt className="mt-1 text-xs font-semibold tracking-[0.2em] text-white/60">{r}</dt>
                </div>
              ))}
            </dl>
            {!toque && (
              <div className="placa-jogo sobe-hud absolute bottom-8 right-8 hidden items-center gap-4 p-4 lg:flex" style={{ animationDelay: "560ms" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${BASE}/fiscalize/qr-missao-patrimonio.svg`} alt="Código QR para abrir a Missão Patrimônio no celular" className="h-28 w-28 rounded-sm bg-white" />
                <div className="max-w-[13rem]">
                  <p className="font-hud text-xl font-extrabold uppercase italic leading-none">Leve para a rua</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                    No celular, o Modo Rua usa a câmera, o GPS e a bússola para apontar cada obra.
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Marca do jogo */}
            <div className="sobe-hud pointer-events-none absolute left-6 top-5 z-20 hidden sm:block">
              <p className="font-hud text-xs font-semibold uppercase tracking-[0.3em] text-ouro-300">Piloto · São Luís · Centro Histórico</p>
              <h1 className="letreiro mt-1 text-5xl text-white">
                Missão <span className="letreiro-ouro">Patrimônio</span>
              </h1>
            </div>
            <h1 className="sr-only sm:hidden">Missão Patrimônio</h1>

            {/* Coluna da direita: placar e missões */}
            <div className="pointer-events-none absolute right-3 top-3 z-20 flex max-h-[calc(100%-1.5rem)] flex-col gap-2 max-sm:left-[124px] sm:right-5 sm:top-5 sm:w-[21rem]">
              <section aria-label="Seu progresso" className="placa-jogo sobe-hud pointer-events-auto p-3 sm:p-4">
                <div className="flex items-center gap-3">
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center font-hud text-2xl font-extrabold italic text-tinta-950 sm:h-12 sm:w-12"
                    style={{ background: "linear-gradient(135deg, #FFE98A, #E2B100)", clipPath: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)" }}
                    aria-hidden
                  >
                    {nivel.numero}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-hud text-[11px] font-semibold uppercase tracking-[0.2em] text-white/55">Nível {nivel.numero} de {NIVEIS.length}</p>
                    <p className="truncate font-hud text-xl font-bold uppercase leading-tight">{nivel.atual.nome}</p>
                  </div>
                  <p className="text-right font-hud leading-none">
                    <span className="block text-3xl font-extrabold italic text-ouro-300 sm:text-4xl">{num(perfil.xp)}</span>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/55">pontos</span>
                  </p>
                </div>
                <div
                  className="mt-3 h-1.5 overflow-hidden bg-white/15"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(nivel.progresso * 100)}
                  aria-label="Progresso até o próximo nível"
                >
                  <div className="h-full transition-[width] duration-700" style={{ width: `${Math.max(3, nivel.progresso * 100)}%`, background: "linear-gradient(90deg, #FF3D6E, #F0CF4D)" }} />
                </div>
                <p className="mt-1.5 text-[11px] leading-snug text-white/60">
                  {nivel.proximo ? <>Faltam <strong className="text-white">{num(nivel.falta)}</strong> para {nivel.proximo.nome}.</> : "Você chegou ao nível mais alto."}
                  {perfil.xpEmAnalise > 0 && <span style={{ color: COR_ESTADO.analise }}> +{num(perfil.xpEmAnalise)} em análise.</span>}
                </p>
              </section>

              {/* Rastreador de missões (desktop) */}
              {!missao && (
                <nav aria-label="Missões" className="placa-jogo sobe-hud pointer-events-auto hidden min-h-0 flex-col sm:flex" style={{ animationDelay: "80ms" }}>
                  <p className="flex items-baseline justify-between px-4 pt-3 font-hud uppercase">
                    <span className="text-lg font-extrabold italic">Missões</span>
                    <span className="text-xs font-semibold tracking-[0.18em] text-white/55">{exploradas}/{missoes.length} exploradas</span>
                  </p>
                  <ul className="mt-1 min-h-0 overflow-y-auto pb-2">
                    {ordenadas.map((m) => (
                      <li key={m.id}>
                        <button
                          type="button"
                          onClick={() => selecionar(m.id)}
                          className="flex w-full items-center gap-3 px-4 py-2 text-left transition hover:bg-white/10"
                        >
                          <span className="h-3 w-3 shrink-0 rotate-45" style={{ background: COR_ESTADO[estados[m.id]], boxShadow: `0 0 10px ${COR_ESTADO[estados[m.id]]}` }} aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-hud text-base font-semibold uppercase leading-tight">{doisDigitos(m.numero)} · {m.titulo}</span>
                            <span className="block truncate text-[11px] text-white/50">
                              {distancias[m.id] != null ? `a ${metros(distancias[m.id])} · ` : ""}{formatBRL(m.contrato.valor)}
                            </span>
                          </span>
                          <span className="font-hud text-base font-bold text-ouro-300">+{xpPorMissao[m.id]}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}
            </div>

            {/* Painel da missão: coluna à direita no desktop, gaveta no celular */}
            {missao && (
              <aside
                id="painel-missao"
                aria-label={`Missão ${missao.numero}`}
                style={{ ["--cor" as string]: COR_ESTADO[estados[missao.id]] }}
                className="placa-jogo sobe-hud absolute inset-x-0 bottom-0 z-30 max-h-[64%] overflow-y-auto p-5 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:top-[9.75rem] sm:max-h-none sm:w-[23rem]"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-hud text-sm font-semibold uppercase tracking-[0.2em] text-white/60">Missão {doisDigitos(missao.numero)}</span>
                    <Selo raridade={missao.raridade} />
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelecionada(null)}
                    aria-label="Fechar missão"
                    className="-mr-1 -mt-1 grid h-8 w-8 place-items-center rounded-full text-xl text-white/60 hover:bg-white/10 hover:text-white"
                  >
                    ×
                  </button>
                </div>
                <h2 className="mt-1 font-hud text-3xl font-extrabold uppercase italic leading-[0.95] text-white">{missao.titulo}</h2>
                <p className="mt-2 flex items-center gap-2 text-xs font-medium" style={{ color: COR_ESTADO[estados[missao.id]] }}>
                  <span className="h-2 w-2 rotate-45" style={{ background: COR_ESTADO[estados[missao.id]] }} />
                  {ROTULO_ESTADO[estados[missao.id]]}
                  {distancias[missao.id] != null && <span className="text-white/60">· a {metros(distancias[missao.id])} de você</span>}
                </p>

                {/* Recompensa */}
                <div className="mt-4 border border-ouro-500/40 bg-ouro-500/10 p-3.5">
                  <div className="flex items-baseline justify-between font-hud uppercase">
                    <span className="text-xs font-semibold tracking-[0.2em] text-ouro-300">Recompensa</span>
                    <span className="text-3xl font-extrabold italic leading-none text-ouro-300">até +{xpPorMissao[missao.id]}</span>
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-white/70">
                    <li className="flex justify-between"><span>Relato aprovado ({missao.raridade.toLowerCase()})</span><span className="numero">+{xpBase(missao)}</span></li>
                    <li className="flex justify-between"><span>Com foto da obra</span><span className="numero">+{BONUS_FOTO}</span></li>
                    {!porMissao.has(missao.id) && (
                      <li className="flex justify-between"><span>Primeiro relato desta obra</span><span className="numero">+{BONUS_PIONEIRO}</span></li>
                    )}
                  </ul>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormAberto(true)}
                    disabled={estados[missao.id] === "feita"}
                    className="btn-jogo col-span-2"
                  >
                    {estados[missao.id] === "feita" ? "Missão concluída" : estados[missao.id] === "analise" ? "Enviar outro relato" : "Registrar visita"}
                  </button>
                  {toque && (
                    <button type="button" onClick={abrirRua} className="btn-jogo btn-jogo-claro col-span-2 !text-base">
                      Ver no Modo Rua
                    </button>
                  )}
                  {geo && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${geo.lat},${geo.lon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-jogo btn-jogo-fio !px-2 !text-sm"
                    >
                      Como chegar ↗
                    </a>
                  )}
                  {urlPNCP(missao.id) && (
                    <a
                      href={urlPNCP(missao.id)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-jogo btn-jogo-fio !px-2 !text-sm"
                    >
                      Contrato no PNCP ↗
                    </a>
                  )}
                </div>

                <dl className="mt-5 space-y-3 border-t border-white/10 pt-4 text-sm">
                  {geo && (
                    <div>
                      <dt className="eyebrow !text-white/50">Onde fica</dt>
                      <dd className="mt-1 text-white">
                        {geo.local}
                        {geo.aproximado && (
                          <span className="mt-1 block text-xs text-white/55">
                            Local aproximado: o contrato não traz o endereço exato.
                          </span>
                        )}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="eyebrow !text-white/50">Valor contratado</dt>
                    <dd className="numero mt-1 text-lg font-semibold text-white">{formatBRLcheio(missao.contrato.valor)}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow !text-white/50">Empresa contratada</dt>
                    <dd className="mt-1 text-white">{missao.contrato.fornecedor}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow !text-white/50">Órgão</dt>
                    <dd className="mt-1 text-white">{missao.contrato.unidade || NOME_ENTE[missao.contrato.ente]}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow !text-white/50">O que foi contratado</dt>
                    <dd className="mt-1 text-xs leading-relaxed text-white/70">{missao.contrato.objeto}</dd>
                  </div>
                </dl>

                <h3 className="eyebrow mt-6 !text-white/50">Relatos da comunidade ({relatos.length})</h3>
                {relatos.length === 0 ? (
                  <p className="mt-2 text-sm text-white/60">Ninguém explorou esta obra ainda. O primeiro relato aprovado vale +{BONUS_PIONEIRO} pontos.</p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {relatos.map((v) => {
                      const s = SITUACOES.find((x) => x.valor === v.situacao);
                      return (
                        <li key={v.id} className="overflow-hidden border border-white/10 bg-black/30">
                          {v.foto_publica && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={urlFotoPublica(v.foto_publica)} alt={`Foto enviada por ${v.autor}`} className="h-44 w-full object-cover" loading="lazy" />
                          )}
                          <div className="p-3 text-sm">
                            <p className="font-semibold text-white">{s?.rotulo}</p>
                            {v.comentario && <p className="mt-1 text-white/70">{v.comentario}</p>}
                            <p className="mt-2 font-mono text-[11px] text-white/50">
                              {v.autor} · {new Date(v.criado_em).toLocaleDateString("pt-BR")}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </aside>
            )}

            {/* Base: ações e, no celular, as missões em fila */}
            {!(missao && toque) && (
              <div className="sobe-hud pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 pb-4 sm:pb-5" style={{ animationDelay: "140ms" }}>
                {avisoGps && (
                  <p className="pointer-events-auto mx-4 max-w-md bg-black/70 px-3 py-1.5 text-center text-xs text-white/90" role="status">{avisoGps}</p>
                )}
                <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-4">
                  {toque ? (
                    <button type="button" onClick={abrirRua} className="btn-jogo !px-8">Modo Rua</button>
                  ) : (
                    <button type="button" onClick={() => setQr((v) => !v)} aria-expanded={qr} className="btn-jogo !text-base">Jogar na rua pelo celular</button>
                  )}
                  <button type="button" onClick={minhaPosicao} aria-pressed={seguir} className="btn-jogo btn-jogo-fio !text-base">
                    {seguir ? "● Seguindo você" : "Minha posição"}
                  </button>
                  <a href="#quadro" className="btn-jogo btn-jogo-fio !text-base max-sm:hidden">Ranking e regras ↓</a>
                </div>
                <p className="hidden font-hud text-xs font-semibold uppercase tracking-[0.18em] text-white/45 sm:block">
                  Arraste para girar · Shift + arraste ou setas para mover · role para aproximar
                </p>
                <ul className="pointer-events-auto flex w-full gap-2 overflow-x-auto px-3 pb-1 sm:hidden" aria-label="Missões">
                  {ordenadas.map((m) => (
                    <li key={m.id} className="w-[72%] shrink-0">
                      <button
                        type="button"
                        onClick={() => selecionar(m.id)}
                        style={{ ["--cor" as string]: COR_ESTADO[estados[m.id]] }}
                        className="placa-jogo flex w-full items-center gap-3 px-3 py-2.5 text-left"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-hud text-lg font-bold uppercase leading-tight">{doisDigitos(m.numero)} · {m.titulo}</span>
                          <span className="block truncate text-[11px] text-white/55">
                            {distancias[m.id] != null ? `a ${metros(distancias[m.id])} · ` : ""}{formatBRL(m.contrato.valor)}
                          </span>
                        </span>
                        <span className="font-hud text-lg font-extrabold italic text-ouro-300">+{xpPorMissao[m.id]}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Código QR para continuar no celular */}
            {qr && !toque && (
              <div className="placa-jogo sobe-hud absolute bottom-28 left-1/2 z-30 flex -translate-x-1/2 items-center gap-4 p-4" role="dialog" aria-label="Abrir no celular">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${BASE}/fiscalize/qr-missao-patrimonio.svg`} alt="Código QR para abrir a Missão Patrimônio no celular" className="h-32 w-32 rounded-sm bg-white" />
                <div className="max-w-[15rem]">
                  <p className="font-hud text-xl font-extrabold uppercase italic leading-none">Aponte a câmera do celular</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                    No celular, o Modo Rua mostra as obras por cima da câmera, com direção e distância, e avisa quando você chega.
                  </p>
                  <button type="button" onClick={() => setQr(false)} className="mt-2 text-xs font-semibold text-ouro-300 underline">Fechar</button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <div className="relative mx-auto max-w-[88rem] px-4 pb-20 pt-12 sm:px-6">
        {/* Legenda do mapa */}
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-tinta-400">
          {(Object.keys(ROTULO_ESTADO) as EstadoMissao[]).map((e) => (
            <li key={e} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rotate-45" style={{ background: COR_ESTADO[e] }} />
              {ROTULO_ESTADO[e]}
            </li>
          ))}
          <li>Coluna de luz mais alta = contrato de maior valor</li>
          <li>Disco no chão = endereço aproximado</li>
        </ul>

        {/* Como jogar */}
        <section id="como-jogar" className="mt-10 scroll-mt-24">
          <p className="eyebrow !text-ouro-300">Como jogar</p>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Escolha uma obra", "Toque numa coluna de luz do mapa ou numa missão da lista."],
              ["Vá até o local", "No celular, o Modo Rua aponta a direção e a distância pela câmera."],
              ["Registre o que viu", "Situação da obra, foto e um comentário curto."],
              ["Ganhe pontos", "O relato passa por moderação. Aprovado, os pontos entram."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3 border border-white/10 bg-white/[0.03] p-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center bg-ouro-500 font-hud text-xl font-extrabold italic text-tinta-950" style={{ clipPath: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)" }}>
                  {i + 1}
                </span>
                <div>
                  <p className="font-hud text-lg font-bold uppercase leading-tight text-white">{t}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-tinta-400">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Lista de missões (alternativa acessível ao mapa 3D) */}
        <section id="quadro" className="mt-16 scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow !text-ouro-300">Quadro de missões</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-white">
                {missoes.length} obras para conferir
              </h2>
            </div>
            <p className="text-xs text-tinta-400">
              {eu ? "Ordenadas da mais próxima para a mais distante de você." : "Ordenadas do maior para o menor valor contratado."}
            </p>
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {ordenadas.map((m) => {
              const n = porMissao.get(m.id)?.length ?? 0;
              const estado = estados[m.id];
              const cor = RARIDADE[m.raridade].cor;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => abrirNoMapa(m.id)}
                    aria-pressed={selecionada === m.id}
                    className={`group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border p-5 text-left transition duration-200 hover:-translate-y-1 ${
                      selecionada === m.id ? "border-ouro-500 bg-ouro-500/10" : "border-white/10 bg-white/[0.035] hover:border-white/30"
                    }`}
                  >
                    <span className="absolute inset-x-0 top-0 h-1" style={{ background: cor }} aria-hidden />
                    <span className="flex items-center justify-between gap-2">
                      <span className="numero text-3xl font-semibold text-white/25">{doisDigitos(m.numero)}</span>
                      <Selo raridade={m.raridade} />
                    </span>
                    <span className="mt-3 block font-display text-lg font-semibold leading-snug text-white">{m.titulo}</span>
                    <span className="mt-1.5 block text-xs leading-relaxed text-tinta-400">
                      {OBRAS_GEO[m.id]?.local ?? "Sem localização no mapa"}
                      {distancias[m.id] != null && <span className="numero text-[#8AA2DC]"> · {metros(distancias[m.id])}</span>}
                    </span>
                    <span className="mt-auto flex items-end justify-between gap-2 pt-5">
                      <span>
                        <span className="eyebrow block !text-[9px] !text-tinta-500">Contrato</span>
                        <span className="numero text-sm font-semibold text-white">{formatBRL(m.contrato.valor)}</span>
                      </span>
                      <span className="numero rounded-full bg-ouro-500 px-2.5 py-1 text-xs font-bold text-tinta-950">
                        +{xpPorMissao[m.id]} pts
                      </span>
                    </span>
                    <span className="mt-3 flex items-center gap-1.5 border-t border-white/10 pt-3 text-[11px] font-medium" style={{ color: COR_ESTADO[estado] }}>
                      <span className="h-2 w-2 rounded-full" style={{ background: COR_ESTADO[estado] }} />
                      {estado === "explorada" ? `${n} relato${n > 1 ? "s" : ""} da comunidade` : ROTULO_ESTADO[estado]}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Conquistas e ranking */}
        <div className="mt-16 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-6">
            <p className="eyebrow !text-ouro-300">Conquistas</p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-white">
              {perfil.conquistas.filter((c) => c.obtida).length} de {perfil.conquistas.length} desbloqueadas
            </h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {perfil.conquistas.map((c) => (
                <li
                  key={c.id}
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 ${
                    c.obtida ? "border-ouro-500/50 bg-ouro-500/10" : "border-white/10 bg-black/20"
                  }`}
                >
                  <span
                    className={`grid h-11 w-11 shrink-0 rotate-45 place-items-center rounded-xl ${
                      c.obtida ? "bg-ouro-500 text-tinta-950" : "border border-white/15 text-tinta-500"
                    }`}
                    aria-hidden
                  >
                    <span className="-rotate-45 text-lg font-bold">{c.obtida ? "✓" : "?"}</span>
                  </span>
                  <span>
                    <span className={`block text-sm font-semibold ${c.obtida ? "text-white" : "text-tinta-300"}`}>{c.nome}</span>
                    <span className="block text-xs leading-snug text-tinta-400">{c.como}</span>
                    <span className="sr-only">{c.obtida ? "Conquista obtida." : "Ainda não obtida."}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-tinta-500">
              Seu progresso fica guardado neste aparelho. Se trocar de celular ou limpar o navegador, ele recomeça.
            </p>
          </section>

          <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-6">
            <p className="eyebrow !text-ouro-300">Ranking da comunidade</p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-white">Quem mais explorou</h2>
            {ranking.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-white/15 p-6 text-center">
                <p className="font-display text-lg text-white">O ranking está vazio.</p>
                <p className="mt-1 text-sm text-tinta-400">
                  O primeiro relato aprovado abre a lista. Pode ser o seu.
                </p>
              </div>
            ) : (
              <ol className="mt-5 space-y-2">
                {ranking.slice(0, 8).map((l, i) => (
                  <li key={l.chave} className="flex items-center gap-3 rounded-2xl bg-black/25 px-3.5 py-2.5">
                    <span className={`numero grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${i === 0 ? "bg-ouro-500 text-tinta-950" : "bg-white/10 text-white"}`}>
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-white">{l.nome}</span>
                      <span className="block text-[11px] text-tinta-400">
                        {l.relatos} relato{l.relatos > 1 ? "s" : ""} · {l.obras} obra{l.obras > 1 ? "s" : ""}
                      </span>
                    </span>
                    <span className="numero text-sm font-semibold text-ouro-300">{num(l.xp)}</span>
                  </li>
                ))}
              </ol>
            )}
            <p className="mt-4 text-xs text-tinta-500">Aparece só o primeiro nome. O e-mail nunca é exibido.</p>
          </section>
        </div>

        {/* Regras */}
        <section id="regras" className="mt-6 scroll-mt-24 rounded-3xl border border-white/10 bg-white/[0.035] p-6">
          <p className="eyebrow !text-ouro-300">Regras do jogo</p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-white">Como os pontos são contados</h2>
          <div className="mt-5 grid gap-6 md:grid-cols-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Por relato aprovado</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {(Object.keys(RARIDADE) as Missao["raridade"][]).map((r) => (
                  <li key={r} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-tinta-300">
                      <Selo raridade={r} />
                      <span className="text-xs">{RARIDADE[r].faixa}</span>
                    </span>
                    <span className="numero font-semibold text-white">+{RARIDADE[r].xp}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Bônus</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-tinta-300">
                <li className="flex justify-between gap-3"><span>Relato com foto da obra</span><span className="numero font-semibold text-white">+{BONUS_FOTO}</span></li>
                <li className="flex justify-between gap-3"><span>Primeiro relato aprovado de uma obra</span><span className="numero font-semibold text-white">+{BONUS_PIONEIRO}</span></li>
              </ul>
              <h3 className="mt-5 text-sm font-semibold text-white">Níveis</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-tinta-300">
                {NIVEIS.map((n, i) => (
                  <li key={n.nome} className="flex justify-between gap-3">
                    <span>{i + 1}. {n.nome}</span>
                    <span className="numero text-white">{num(n.xp)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="text-sm leading-relaxed text-tinta-300">
              <h3 className="text-sm font-semibold text-white">O que vale e o que não vale</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4">
                <li>Ponto só entra depois que a moderação aprova o relato.</li>
                <li>Fotografe a obra, não as pessoas. Foto com rosto ou placa de veículo é recusada.</li>
                <li>Os pontos não valem dinheiro nem prêmio nesta fase do piloto.</li>
                <li>Relato de cidadão não é fiscalização oficial nem acusação.</li>
              </ul>
              <h3 className="mt-5 text-sm font-semibold text-white">Modo Rua e privacidade</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4">
                <li>A imagem da câmera fica no seu aparelho. Só a foto que você decidir enviar vai para a moderação.</li>
                <li>A localização serve para mostrar a distância e a direção. Ela só é enviada junto com um relato, e você pode retirá-la no formulário.</li>
                <li>O marcador aponta a direção do endereço do contrato. O jogo não reconhece o prédio pela imagem.</li>
              </ul>
            </div>
          </div>
        </section>

        <p className="mt-8 max-w-4xl text-xs leading-relaxed text-tinta-500">
          Piloto. As obras vêm dos contratos de cultura publicados no PNCP; a localização vem do
          endereço citado no contrato, conferido no OpenStreetMap. O mapa 3D usa a costa, as ruas,
          as praças e os prédios mapeados no OpenStreetMap. São ilustrativos: a altura dos
          quarteirões, as janelas acesas, as luzes da rua, o trânsito e as palmeiras. Os relatos são
          de cidadãos e passam por moderação antes de aparecer.
        </p>
      </div>

      {rua && (
        <ModoRua
          missoes={missoes}
          estados={estados}
          xp={xpPorMissao}
          alvo={selecionada}
          onAlvo={setSelecionada}
          leitura={sensores.leitura}
          eu={eu}
          rumo={rumo}
          gps={gps}
          bussola={sensores.bussola}
          onFechar={() => setRua(false)}
          onRegistrar={registrarDaRua}
        />
      )}

      {formAberto && missao && (
        <FormVisita
          missao={missao}
          onFechar={fecharForm}
          onEnviado={enviado}
          fotoInicial={fotoRua}
          geoInicial={veioDaRua && eu ? { lat: eu.lat, lng: eu.lon } : null}
        />
      )}

      {/* Confirmação do envio */}
      {festa && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-festa"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-sm"
        >
          <div
            className="abre-faixa w-full px-6 py-9 text-center sm:py-12"
            style={{ background: "linear-gradient(90deg, transparent, rgba(200,16,46,.55) 18%, rgba(255,61,110,.6) 50%, rgba(255,138,61,.5) 82%, transparent)" }}
          >
            <p className="font-hud text-sm font-semibold uppercase tracking-[0.34em] text-white/85">
              Missão {doisDigitos(festa.missao.numero)} · {festa.missao.titulo}
            </p>
            <h2 id="titulo-festa" className="letreiro entra-letreiro mt-2 text-[17vw] text-white sm:text-9xl" style={{ animationDelay: "240ms" }}>
              Relato <span className="letreiro-ouro">enviado</span>
            </h2>
            <p className="letreiro entra-letreiro mt-4 text-5xl text-ouro-300 sm:text-6xl" style={{ animationDelay: "420ms" }}>
              +{festa.pontos} <span className="text-2xl text-white sm:text-3xl">pontos em análise</span>
            </p>
          </div>
          <p className="sobe-hud mt-6 max-w-md px-6 text-center text-sm leading-relaxed text-white/75" style={{ animationDelay: "600ms" }}>
            Seu relato foi para a moderação. Quando for aprovado, os pontos entram no seu placar e
            o relato aparece no mapa.
          </p>
          <button type="button" onClick={() => setFesta(null)} className="btn-jogo sobe-hud mt-6 !px-10" style={{ animationDelay: "700ms" }} autoFocus>
            Continuar explorando
          </button>
        </div>
      )}
    </div>
  );
}
