"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useDados } from "@/hooks/useDados";
import { NOME_ENTE, formatBRL, formatBRLcheio } from "@/lib/config";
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
  NIVEIS,
  RARIDADE,
  calcularPerfil,
  calcularRanking,
  distanciaMetros,
  gravarNoDiario,
  lerDiario,
  nivelDe,
  xpBase,
  xpMaximo,
  type EntradaDiario,
} from "@/lib/jogo-patrimonio";
import { urlPNCP } from "@/components/FichaCNPJ";
import FormVisita from "@/components/fiscalizacao/FormVisita";
import type { EstadoMissao } from "@/components/fiscalizacao/CenaMissoes";
import mapa from "@/lib/mapa-centro-sao-luis.json";

type ObraGeo = { local: string; aproximado: boolean; lat: number; lon: number };
const OBRAS_GEO = (mapa as unknown as { obras: Record<string, ObraGeo> }).obras;

// Three.js só no navegador.
const CenaMissoes = dynamic(() => import("@/components/fiscalizacao/CenaMissoes"), {
  ssr: false,
  loading: () => <div className="h-[68vh] min-h-[440px] animate-pulse rounded-3xl bg-white/5 sm:min-h-[560px]" />,
});

const ROTULO_ESTADO: Record<EstadoMissao, string> = {
  livre: "Ninguém explorou ainda",
  explorada: "Já explorada pela comunidade",
  analise: "Seu relato está em análise",
  feita: "Você concluiu esta missão",
};
const COR_ESTADO: Record<EstadoMissao, string> = {
  livre: "#FF4D6A",
  explorada: "#F0CF4D",
  analise: "#8AA2DC",
  feita: "#6EE7B7",
};

const num = (n: number) => n.toLocaleString("pt-BR");
const doisDigitos = (n: number) => String(n).padStart(2, "0");
const metros = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`);

function Selo({ raridade }: { raridade: Missao["raridade"] }) {
  const cor = RARIDADE[raridade].cor;
  return (
    <span
      className="rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider"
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
  const [eu, setEu] = useState<{ lat: number; lon: number } | null>(null);
  const [geoMsg, setGeoMsg] = useState("");

  useEffect(() => {
    buscarAprovadas().then(setAprovadas);
    setDiario(lerDiario());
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

  function selecionar(id: string | null) {
    setSelecionada(id);
    if (id && window.matchMedia("(max-width: 1023px)").matches) {
      setTimeout(() => document.getElementById("painel-missao")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    }
  }

  function abrirNoMapa(id: string) {
    setSelecionada(id);
    document.getElementById("mapa")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function pertoDeMim() {
    if (!navigator.geolocation) return setGeoMsg("Seu navegador não informa localização.");
    setGeoMsg("Buscando sua localização…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setEu({ lat: p.coords.latitude, lon: p.coords.longitude });
        setGeoMsg("");
      },
      () => setGeoMsg("Não foi possível obter a localização. Verifique a permissão do navegador."),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  function enviado(id: string, temFoto: boolean) {
    if (!missao) return;
    setDiario(gravarNoDiario({ id, missaoId: missao.id, quando: new Date().toISOString(), temFoto }));
    setFormAberto(false);
    setFesta({ missao, pontos: xpBase(missao) + (temFoto ? BONUS_FOTO : 0) });
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-tinta-950 text-papel-100">
      <div className="azulejo pointer-events-none absolute inset-0 opacity-[0.03]" aria-hidden />
      <div
        className="pointer-events-none absolute -top-60 left-1/2 h-[40rem] w-[70rem] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, #1B3A8B 0%, transparent 65%)" }}
        aria-hidden
      />

      <div className="relative mx-auto max-w-[88rem] px-4 pb-20 pt-10 sm:px-6">
        {/* Abertura + painel do jogador */}
        <header className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow reveal-rise !text-ouro-300">◆ Piloto · fiscalização cidadã em São Luís</p>
            <h1 className="reveal-rise-1 mt-4 font-display text-5xl font-semibold leading-[0.98] tracking-tight text-white sm:text-7xl">
              Missão <span className="italic text-ouro-300">Patrimônio</span>
            </h1>
            <p className="reveal-rise-2 mt-5 max-w-xl text-base leading-relaxed text-tinta-300 sm:text-lg">
              Cada farol no mapa é uma obra de patrimônio paga com dinheiro público. Vá até lá,
              registre o que encontrou e ganhe pontos quando o relato for aprovado.
            </p>
          </div>

          {/* Painel do jogador */}
          <section
            aria-label="Seu progresso"
            className="reveal-rise-2 rounded-3xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur sm:p-6"
          >
            <div className="flex items-center gap-4">
              <div
                className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl font-display text-3xl font-semibold text-tinta-950"
                style={{ background: "linear-gradient(135deg, #F0CF4D, #E2B100)" }}
                aria-hidden
              >
                {nivel.numero}
              </div>
              <div className="min-w-0 flex-1">
                <p className="eyebrow !text-tinta-400">Nível {nivel.numero} de {NIVEIS.length}</p>
                <p className="truncate font-display text-xl font-semibold text-white">{nivel.atual.nome}</p>
              </div>
              <div className="text-right">
                <p className="numero text-3xl font-semibold text-ouro-300">{num(perfil.xp)}</p>
                <p className="eyebrow !text-tinta-400">pontos</p>
              </div>
            </div>
            <div
              className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(nivel.progresso * 100)}
              aria-label="Progresso até o próximo nível"
            >
              <div
                className="h-full rounded-full transition-[width] duration-700"
                style={{ width: `${Math.max(3, nivel.progresso * 100)}%`, background: "linear-gradient(90deg, #C8102E, #E2B100)" }}
              />
            </div>
            <p className="mt-2 text-xs text-tinta-400">
              {nivel.proximo ? (
                <>Faltam <strong className="numero text-white">{num(nivel.falta)}</strong> pontos para <strong className="text-white">{nivel.proximo.nome}</strong>.</>
              ) : (
                "Você chegou ao nível mais alto."
              )}
              {perfil.xpEmAnalise > 0 && (
                <> <span className="text-[#8AA2DC]">+{num(perfil.xpEmAnalise)} em análise</span> ({perfil.emAnalise} relato{perfil.emAnalise > 1 ? "s" : ""}).</>
              )}
            </p>
            <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center">
              {[
                ["Missões concluídas", `${perfil.missoesFeitas.size}/${missoes.length}`],
                ["Conquistas", `${perfil.conquistas.filter((c) => c.obtida).length}/${perfil.conquistas.length}`],
                ["Relatos aprovados", perfil.aprovados],
              ].map(([r, v]) => (
                <div key={r as string}>
                  <dd className="numero text-xl font-semibold text-white">{v}</dd>
                  <dt className="mt-0.5 text-[11px] leading-tight text-tinta-400">{r}</dt>
                </div>
              ))}
            </dl>
          </section>
        </header>

        {/* Como jogar */}
        <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Escolha uma obra", "Toque num farol do mapa ou numa missão da lista."],
            ["Vá até o local", "O endereço vem do próprio contrato. Use “Como chegar”."],
            ["Registre o que viu", "Situação da obra, foto e um comentário curto."],
            ["Ganhe pontos", "O relato passa por moderação. Aprovado, os pontos entram."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <span className="numero grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ouro-500 text-sm font-bold text-tinta-950">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-semibold text-white">{t}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-tinta-400">{d}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* Mapa + painel da missão */}
        <section id="mapa" className="mt-8 scroll-mt-24" aria-label="Mapa das missões">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="eyebrow !text-tinta-400">Cidade explorada</span>
              <div className="h-2 w-40 overflow-hidden rounded-full bg-white/10 sm:w-56">
                <div
                  className="h-full rounded-full bg-ouro-500 transition-[width] duration-700"
                  style={{ width: `${missoes.length ? (exploradas / missoes.length) * 100 : 0}%` }}
                />
              </div>
              <span className="numero text-sm font-semibold text-white">{exploradas}/{missoes.length} obras</span>
            </div>
            <div className="flex items-center gap-3">
              {geoMsg && <span className="text-xs text-tinta-400" role="status">{geoMsg}</span>}
              <button
                type="button"
                onClick={pertoDeMim}
                className="btn border border-white/20 !py-2 text-white hover:border-white/60"
              >
                {eu ? "● Localização ativa" : "Obras perto de mim"}
              </button>
            </div>
          </div>

          <div className="relative">
            {loading ? (
              <div className="h-[68vh] min-h-[440px] animate-pulse rounded-3xl bg-white/5 sm:min-h-[560px]" />
            ) : (
              <CenaMissoes
                missoes={missoes}
                estados={estados}
                xp={xpPorMissao}
                selecionada={selecionada}
                onSelecionar={selecionar}
                eu={eu}
              />
            )}

            {/* Painel da missão: sobre o mapa no desktop, abaixo dele no celular */}
            {missao && (
              <aside
                id="painel-missao"
                aria-label={`Missão ${missao.numero}`}
                className="surgir mt-4 scroll-mt-24 rounded-3xl border border-white/15 bg-tinta-950/90 p-5 shadow-2xl backdrop-blur-md lg:absolute lg:bottom-4 lg:left-4 lg:top-4 lg:mt-0 lg:w-[25rem] lg:overflow-y-auto"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="eyebrow !text-tinta-400">Missão {doisDigitos(missao.numero)}</span>
                    <Selo raridade={missao.raridade} />
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelecionada(null)}
                    aria-label="Fechar missão"
                    className="-mr-1 -mt-1 grid h-8 w-8 place-items-center rounded-full text-xl text-tinta-400 hover:bg-white/10 hover:text-white"
                  >
                    ×
                  </button>
                </div>
                <h2 className="mt-2 font-display text-2xl font-semibold leading-tight text-white">{missao.titulo}</h2>
                <p className="mt-2 flex items-center gap-2 text-xs font-medium" style={{ color: COR_ESTADO[estados[missao.id]] }}>
                  <span className="h-2 w-2 rounded-full" style={{ background: COR_ESTADO[estados[missao.id]] }} />
                  {ROTULO_ESTADO[estados[missao.id]]}
                </p>

                {/* Recompensa */}
                <div className="mt-4 rounded-2xl border border-ouro-500/30 bg-ouro-500/10 p-4">
                  <div className="flex items-baseline justify-between">
                    <span className="eyebrow !text-ouro-300">Recompensa</span>
                    <span className="numero text-2xl font-semibold text-ouro-300">até +{xpPorMissao[missao.id]}</span>
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-tinta-300">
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
                    className="btn-primario col-span-2 !py-3 text-base"
                  >
                    {estados[missao.id] === "feita" ? "Missão concluída" : estados[missao.id] === "analise" ? "Enviar outro relato" : "Registrar visita"}
                  </button>
                  {geo && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${geo.lat},${geo.lon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn border border-white/20 !px-3 text-white hover:border-white/60"
                    >
                      Como chegar ↗
                    </a>
                  )}
                  {urlPNCP(missao.id) && (
                    <a
                      href={urlPNCP(missao.id)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn border border-white/20 !px-3 text-white hover:border-white/60"
                    >
                      Contrato no PNCP ↗
                    </a>
                  )}
                </div>

                <dl className="mt-5 space-y-3 border-t border-white/10 pt-4 text-sm">
                  {geo && (
                    <div>
                      <dt className="eyebrow !text-tinta-400">Onde fica</dt>
                      <dd className="mt-1 text-white">
                        {geo.local}
                        {distancias[missao.id] != null && <span className="numero ml-2 text-xs text-[#8AA2DC]">a {metros(distancias[missao.id])} de você</span>}
                        {geo.aproximado && (
                          <span className="mt-1 block text-xs text-tinta-400">
                            Local aproximado: o contrato não traz o endereço exato.
                          </span>
                        )}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="eyebrow !text-tinta-400">Valor contratado</dt>
                    <dd className="numero mt-1 text-lg font-semibold text-white">{formatBRLcheio(missao.contrato.valor)}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow !text-tinta-400">Empresa contratada</dt>
                    <dd className="mt-1 text-white">{missao.contrato.fornecedor}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow !text-tinta-400">Órgão</dt>
                    <dd className="mt-1 text-white">{missao.contrato.unidade || NOME_ENTE[missao.contrato.ente]}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow !text-tinta-400">O que foi contratado</dt>
                    <dd className="mt-1 text-xs leading-relaxed text-tinta-300">{missao.contrato.objeto}</dd>
                  </div>
                </dl>

                <h3 className="eyebrow mt-6 !text-tinta-400">Relatos da comunidade ({relatos.length})</h3>
                {relatos.length === 0 ? (
                  <p className="mt-2 text-sm text-tinta-400">Ninguém explorou esta obra ainda. O primeiro relato aprovado vale +{BONUS_PIONEIRO} pontos.</p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {relatos.map((v) => {
                      const s = SITUACOES.find((x) => x.valor === v.situacao);
                      return (
                        <li key={v.id} className="overflow-hidden rounded-2xl border border-white/10 bg-black/30">
                          {v.foto_publica && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={urlFotoPublica(v.foto_publica)} alt={`Foto enviada por ${v.autor}`} className="h-44 w-full object-cover" loading="lazy" />
                          )}
                          <div className="p-3 text-sm">
                            <p className="font-semibold text-white">{s?.rotulo}</p>
                            {v.comentario && <p className="mt-1 text-tinta-300">{v.comentario}</p>}
                            <p className="mt-2 font-mono text-[11px] text-tinta-400">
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
          </div>

          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-tinta-400">
            {(Object.keys(ROTULO_ESTADO) as EstadoMissao[]).map((e) => (
              <li key={e} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: COR_ESTADO[e] }} />
                {ROTULO_ESTADO[e]}
              </li>
            ))}
            <li>Farol mais alto = contrato de maior valor</li>
            <li>Disco no chão = endereço aproximado</li>
            <li>Arraste para girar · role ou use + e − para aproximar</li>
          </ul>
        </section>

        {/* Lista de missões (alternativa acessível ao mapa 3D) */}
        <section className="mt-16">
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
        <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.035] p-6">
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
            </div>
          </div>
        </section>

        <p className="mt-8 max-w-4xl text-xs leading-relaxed text-tinta-500">
          Piloto. As obras vêm dos contratos de cultura publicados no PNCP; a localização vem do
          endereço citado no contrato, conferido no OpenStreetMap. O mapa 3D usa a costa, as ruas,
          as praças e os prédios mapeados no OpenStreetMap; a altura dos quarteirões é ilustrativa.
          Os relatos são de cidadãos e passam por moderação antes de aparecer.
        </p>
      </div>

      {formAberto && missao && (
        <FormVisita missao={missao} onFechar={() => setFormAberto(false)} onEnviado={enviado} />
      )}

      {/* Confirmação do envio */}
      {festa && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-festa"
          className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-6 backdrop-blur-sm"
        >
          <div className="surgir w-full max-w-sm rounded-3xl border border-ouro-500/40 bg-tinta-900 p-8 text-center shadow-2xl">
            <div
              className="mx-auto grid h-20 w-20 rotate-45 place-items-center rounded-2xl"
              style={{ background: "linear-gradient(135deg, #F0CF4D, #E2B100)" }}
              aria-hidden
            >
              <span className="-rotate-45 text-3xl font-bold text-tinta-950">✓</span>
            </div>
            <p className="eyebrow mt-7 !text-ouro-300">Missão {doisDigitos(festa.missao.numero)} · relato enviado</p>
            <h2 id="titulo-festa" className="numero mt-2 text-5xl font-semibold text-white">+{festa.pontos}</h2>
            <p className="mt-1 text-sm font-medium text-[#8AA2DC]">pontos em análise</p>
            <p className="mt-4 text-sm leading-relaxed text-tinta-300">
              Seu relato foi para a moderação. Quando for aprovado, os pontos entram no seu placar e
              o relato aparece no mapa.
            </p>
            <button type="button" onClick={() => setFesta(null)} className="btn-primario mt-6 w-full" autoFocus>
              Continuar explorando
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
