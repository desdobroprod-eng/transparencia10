"use client";

import { useMemo } from "react";
import { useDados } from "@/hooks/useDados";
import { ENTES, OBSERVACOES_ENTE, formatBRL, formatBRLcurto } from "@/lib/config";
import Link from "next/link";
import KpiCard from "@/components/visao/KpiCard";

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-tinta-900/10 ${className}`} />;
}

export default function VisaoGeralPage() {
  const { loading, erro, stats, meta, cruzamentos, empresas, emendas, contratos, explicacoes, ultimaAtualizacao } = useDados();

  const emendasResumo = useMemo(() => {
    const total = emendas.length;
    const valor = emendas.reduce((s, e) => s + (e.valor_empenhado || 0), 0);
    const fornecedor = emendas.filter((e) => e.fornecedor_contratado).length;
    return { total, valor, fornecedor };
  }, [emendas]);

  const dadosBarras = useMemo(
    () =>
      ENTES.map((e) => {
        const s = stats[e.chave];
        return {
          chave: e.chave,
          nome: e.curto,
          gasto: s?.total_gasto ?? 0,
          contratos: s?.total_contratos ?? 0,
        };
      }),
    [stats]
  );

  // Dois números que NÃO se somam: empenhado pelo Estado (tudo o que a
  // secretaria compromete) e contratos publicados no PNCP (todos os entes).
  const estado = stats["maranhao_estado"];
  const empenhadoEstado = estado?.base_gasto === "empenhos_estado_ma" ? estado.total_gasto : 0;
  const contratadoPncp = useMemo(
    () => contratos.reduce((acc, c) => acc + (c.valor || 0), 0),
    [contratos]
  );
  const maiorGasto = Math.max(1, ...dadosBarras.map((d) => d.gasto));

  const dataFmt = ultimaAtualizacao
    ? ultimaAtualizacao.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "—";

  // Início do período coletado: 1º de janeiro do primeiro ano de meta.anos_coletados
  // (o coletor consulta o PNCP a partir de AAAA0101).
  const anosColetados = meta?.anos_coletados;
  const anoInicio = Array.isArray(anosColetados)
    ? anosColetados.map(Number).filter(Boolean).sort((a, b) => a - b)[0]
    : Number(String(anosColetados ?? "").slice(0, 4)) || null;
  const inicioFmt = anoInicio ? `1º de janeiro de ${anoInicio}` : null;

  // ----- Estado de erro -----
  if (erro) {
    return (
      <section className="pagina">
        <div className="rounded-2xl border border-carmim-500/30 bg-carmim-50 p-6">
          <h2 className="font-display text-lg font-semibold text-carmim-700">Não foi possível carregar os dados</h2>
          <p className="mt-1 text-sm text-carmim-700">{erro}</p>
        </div>
      </section>
    );
  }

  // ----- Estado de carregamento -----
  if (loading) {
    return (
      <>
        <div className="bg-tinta-950 pb-28 pt-12">
          <div className="mx-auto max-w-pagina px-4 sm:px-6">
            <Skeleton className="h-4 w-40 !bg-white/10" />
            <Skeleton className="mt-4 h-14 w-full max-w-2xl !bg-white/10" />
            <Skeleton className="mt-4 h-5 w-96 max-w-full !bg-white/10" />
          </div>
        </div>
        <section className="mx-auto -mt-20 max-w-pagina px-4 sm:px-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 !bg-white" />
            ))}
          </div>
          <Skeleton className="mt-8 h-80 w-full" />
        </section>
      </>
    );
  }

  return (
    <>
      {/* Abertura */}
      <div className="relative overflow-hidden bg-tinta-950 pb-32 pt-12 text-papel-100 sm:pt-16">
        <div className="azulejo pointer-events-none absolute inset-0 opacity-[0.04]" aria-hidden />
        <div
          className="pointer-events-none absolute -right-40 -top-40 h-[32rem] w-[32rem] rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(circle, #C8102E 0%, transparent 65%)" }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-pagina px-4 sm:px-6">
          <p className="eyebrow reveal-rise flex items-center gap-2 !text-ouro-300">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-ouro-500" aria-hidden />
            Dinheiro público da cultura · Maranhão
          </p>
          <h1 className="reveal-rise-1 mt-4 max-w-4xl font-display text-4xl font-semibold leading-[1.02] tracking-tight text-white sm:text-6xl">
            Para onde vai o dinheiro <span className="italic text-ouro-300">da cultura</span>.
          </h1>
          <p className="reveal-rise-2 mt-5 max-w-2xl text-base leading-relaxed text-tinta-300 sm:text-lg">
            Contratos, empresas e emendas do Estado e de cinco prefeituras, reunidos de fontes
            oficiais. Cada número tem link para o documento de origem.
          </p>
          <div className="reveal-rise-3 mt-7 flex flex-wrap items-center gap-3">
            <Link href="/contratos" className="btn-primario">Ver os contratos →</Link>
            <Link href="/fiscalize" className="btn bg-ouro-500 text-tinta-950 hover:-translate-y-0.5 hover:bg-ouro-300">
              ◆ Fiscalizar uma obra
            </Link>
            <Link href="/inicio" className="btn border border-white/20 text-white hover:border-white/50">
              Sobre o portal
            </Link>
          </div>
          <p className="mt-7 font-mono text-xs text-tinta-400">
            {inicioFmt ? <>Período coletado: {inicioFmt} a {dataFmt}</> : <>Atualizado em {dataFmt}</>}
          </p>
        </div>
      </div>

      <section className="mx-auto max-w-pagina px-4 pb-8 sm:px-6">
        {/* Números-chave */}
        <div className="relative -mt-20 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            rotulo="Contratos publicados"
            valor={<span title={formatBRL(contratadoPncp)}>{formatBRLcurto(contratadoPncp)}</span>}
            detalhe={`${(meta?.total_contratos ?? contratos.length).toLocaleString("pt-BR")} contratos no PNCP, todos os entes`}
          />
          <KpiCard
            rotulo="Empenhado pelo Estado"
            cor="cobalto"
            valor={empenhadoEstado ? <span title={formatBRL(empenhadoEstado)}>{formatBRLcurto(empenhadoEstado)}</span> : "—"}
            detalhe="Secretaria de Cultura e FUNDECMA. Inclui pessoal, convênios, editais e eventos."
          />
          <KpiCard
            rotulo="Fornecedores"
            cor="ouro"
            valor={empresas.length.toLocaleString("pt-BR")}
            detalhe="Cada um com ficha própria"
          />
          <KpiCard
            rotulo="Emendas para a cultura"
            valor={emendasResumo.total.toLocaleString("pt-BR")}
            detalhe={`${formatBRLcurto(emendasResumo.valor)} empenhados`}
          />
        </div>

        <p className="nota mt-4">
          <strong>Por que dois valores?</strong> O Estado publica poucos contratos no PNCP, mas empenha
          muito mais em cultura, porque o empenho inclui pessoal, convênios, editais, patrocínios e
          eventos. Os dois números medem coisas diferentes e não devem ser somados.{" "}
          <a href="https://www.transparencia.ma.gov.br" target="_blank" rel="noopener noreferrer" className="link-fonte">
            Fonte dos empenhos: Portal da Transparência do MA ↗
          </a>
        </p>

        {/* Gasto por ente */}
        <div className="cartao mt-10 p-6 sm:p-8">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Por ente</p>
              <h2 className="titulo-secao mt-2">Quanto cada um gastou</h2>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-tinta-500 sm:text-right">
              Estado: valor empenhado. Prefeituras: soma dos contratos publicados no PNCP.
            </p>
          </div>
          <ul className="mt-8 space-y-5">
            {dadosBarras.map((d) => {
              const ehEstado = d.chave === "maranhao_estado";
              return (
                <li key={d.chave}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-sm font-semibold text-tinta-900">
                      {d.nome}
                      <span className="ml-2 font-mono text-[11px] font-normal text-tinta-400">
                        {d.contratos.toLocaleString("pt-BR")} contratos
                      </span>
                    </span>
                    <span className="numero text-sm font-semibold text-tinta-950">
                      {d.gasto > 0 ? formatBRL(d.gasto) : "sem dados no PNCP"}
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-tinta-900/5">
                    <div
                      className={`h-full rounded-full ${ehEstado ? "bg-cobalto-500" : "bg-carmim-500"}`}
                      style={{ width: `${d.gasto > 0 ? Math.max(0.6, (d.gasto / maiorGasto) * 100) : 0}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Observações de cobertura por ente */}
        {ENTES.some((e) => OBSERVACOES_ENTE[e.chave]) && (
          <div className="aviso mt-4">
            <h2 className="font-semibold text-tinta-950">Observação sobre os dados</h2>
            <ul className="mt-2 space-y-2">
              {ENTES.map((e) =>
                OBSERVACOES_ENTE[e.chave] ? (
                  <li key={e.chave}>
                    <strong className="font-semibold">{e.curto}:</strong> {OBSERVACOES_ENTE[e.chave]}
                  </li>
                ) : null
              )}
            </ul>
          </div>
        )}

        {/* Caminhos */}
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <Link href="/emendas" className="cartao group p-6 transition hover:-translate-y-1 hover:shadow-elevado">
            <p className="eyebrow">Emendas parlamentares</p>
            <p className="numero mt-3 text-3xl font-semibold text-tinta-950">{emendasResumo.total.toLocaleString("pt-BR")}</p>
            <p className="mt-2 text-sm leading-relaxed text-tinta-600">
              {formatBRL(emendasResumo.valor)} empenhados.{" "}
              <strong className="text-tinta-900">{emendasResumo.fornecedor}</strong> beneficiários também
              têm contrato público no mesmo CNPJ.
            </p>
            <p className="mt-4 text-sm font-semibold text-carmim-500 group-hover:underline">Ver emendas →</p>
          </Link>
          <Link href="/empresas" className="cartao group p-6 transition hover:-translate-y-1 hover:shadow-elevado">
            <p className="eyebrow">Fichas de fornecedores</p>
            <p className="numero mt-3 text-3xl font-semibold text-tinta-950">{empresas.length.toLocaleString("pt-BR")}</p>
            <p className="mt-2 text-sm leading-relaxed text-tinta-600">
              Dados da Receita, sócios e dirigentes, sanções na CGU, contratos e emendas de cada empresa.
            </p>
            <p className="mt-4 text-sm font-semibold text-carmim-500 group-hover:underline">Ver empresas →</p>
          </Link>
          <Link href="/cruzamentos" className="cartao group p-6 transition hover:-translate-y-1 hover:shadow-elevado">
            <p className="eyebrow">Coincidências de nomes · acesso com senha</p>
            <p className="numero mt-3 text-3xl font-semibold text-tinta-950">
              {(meta?.total_cruzamentos ?? cruzamentos.length).toLocaleString("pt-BR")}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-tinta-600">
              Sócios de fornecedores com nome igual ao de servidores públicos, com a fonte de cada registro.
            </p>
            <p className="mt-4 text-sm font-semibold text-carmim-500 group-hover:underline">Abrir →</p>
          </Link>
        </div>

        {/* Missão Patrimônio */}
        <Link
          href="/fiscalize"
          className="group relative mt-4 block overflow-hidden rounded-2xl bg-tinta-950 p-8 text-papel-100 transition hover:shadow-elevado sm:p-10"
        >
          <div className="azulejo pointer-events-none absolute inset-0 opacity-[0.05]" aria-hidden />
          <div
            className="pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full opacity-40 blur-3xl"
            style={{ background: "radial-gradient(circle, #E2B100 0%, transparent 65%)" }}
            aria-hidden
          />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="eyebrow !text-ouro-300">◆ Piloto · fiscalização cidadã</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Missão Patrimônio
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-tinta-300 sm:text-base">
                As obras de patrimônio contratadas aparecem no mapa 3D do Centro Histórico de São Luís.
                Vá até uma delas, registre o que encontrou e some pontos.
              </p>
            </div>
            <span className="btn shrink-0 bg-ouro-500 text-tinta-950 group-hover:bg-ouro-300">Abrir o mapa →</span>
          </div>
        </Link>

        {/* Entenda os números */}
        {explicacoes?.entes && (
          <div className="cartao-plano mt-10 p-6 sm:p-8">
            <p className="eyebrow">Em linguagem simples</p>
            <h2 className="titulo-secao mt-2">Entenda os números</h2>
            <ul className="mt-5 grid gap-x-10 gap-y-4 md:grid-cols-2">
              {ENTES.map((e) =>
                explicacoes.entes[e.chave] ? (
                  <li key={e.chave} className="border-l-2 border-carmim-500/40 pl-4 text-sm leading-relaxed text-tinta-700">
                    <strong className="block font-semibold text-tinta-950">{e.curto}</strong>
                    {explicacoes.entes[e.chave]}
                  </li>
                ) : null
              )}
            </ul>
            {explicacoes.fonte_ia && (
              <p className="mt-5 text-xs text-tinta-500">
                Explicações geradas automaticamente a partir dos dados oficiais.
              </p>
            )}
          </div>
        )}
      </section>
    </>
  );
}
