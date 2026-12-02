"use client";

import { useMemo, useState } from "react";
import { useDados, type Cruzamento } from "@/hooks/useDados";
import { ENTES, NOME_ENTE } from "@/lib/config";
import KpiCard from "@/components/visao/KpiCard";
import CabecalhoPagina from "@/components/ui/CabecalhoPagina";
import DisclaimerInvestigacao from "@/components/investigacao/DisclaimerInvestigacao";
import BaseLegal from "@/components/BaseLegal";
import CardCruzamento from "@/components/investigacao/CardCruzamento";
import dynamic from "next/dynamic";

// O grafo só faz sentido no cliente (canvas). Carregado sob demanda, sem SSR.
const GrafoRede = dynamic(
  () => import("@/components/investigacao/GrafoRede"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[500px] w-full items-center justify-center rounded-2xl border border-tinta-900/10 bg-papel-50 text-sm text-tinta-500">
        Carregando grafo…
      </div>
    ),
  },
);

// Estilo dos botões de filtro (pílulas): ativo em tinta, inativo em contorno.
const PILULA = "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition";
const PILULA_ATIVA = "border-tinta-900 bg-tinta-900 text-white";
const PILULA_INATIVA = "border-tinta-900/15 bg-white text-tinta-700 hover:border-tinta-900/40 hover:text-tinta-950";

function norm(s: string): string {
  return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toUpperCase().trim();
}

export default function CruzamentosPage() {
  const { cruzamentos, loading, erro } = useDados();

  const [filtroEnte, setFiltroEnte] = useState<string>("todos");
  const [somenteExatos, setSomenteExatos] = useState(false);

  // Entes que de fato têm cruzamentos (evita filtros vazios).
  const entesComDados = useMemo(() => {
    const set = new Set(cruzamentos.map((c) => c.ente));
    return ENTES.filter((e) => set.has(e.chave));
  }, [cruzamentos]);

  // Aplica filtros.
  const filtrados = useMemo(() => {
    return cruzamentos.filter((c) => {
      if (filtroEnte !== "todos" && c.ente !== filtroEnte) return false;
      if (somenteExatos && !c.exato) return false;
      return true;
    });
  }, [cruzamentos, filtroEnte, somenteExatos]);

  // Ordenação: exatos primeiro, depois score desc.
  const ordenados = useMemo(() => {
    return [...filtrados].sort((a, b) => {
      if (a.exato !== b.exato) return a.exato ? -1 : 1;
      return (b.score ?? 0) - (a.score ?? 0);
    });
  }, [filtrados]);

  // KPIs — calculados sobre o conjunto filtrado para refletir o que está em tela.
  const kpis = useMemo(() => {
    const total = filtrados.length;
    const exatos = filtrados.filter((c) => c.exato).length;
    const empresas = new Set(filtrados.map((c) => c.cnpj || c.fornecedor)).size;
    const servidores = new Set(filtrados.map((c) => norm(c.servidor))).size;
    return { total, exatos, empresas, servidores };
  }, [filtrados]);

  return (
    <div className="pagina space-y-8">
      {/* Título */}
      <CabecalhoPagina rotulo="Coincidências de nomes · acesso restrito" titulo="Coincidências de nomes: sócio × servidor">
        Comparação entre nomes de sócios de empresas contratadas (Receita
        Federal) e nomes de servidores públicos (Portal da Transparência),
        apenas para apontar coincidências que merecem verificação.
      </CabecalhoPagina>

      {/* Disclaimer fixo e obrigatório */}
      <DisclaimerInvestigacao />

      {/* Base legal — sempre visível, explicada para o público */}
      <BaseLegal />

      {/* Estado de erro (tom neutro, sem vermelho nesta página) */}
      {erro && (
        <div role="alert" className="aviso">
          <strong className="font-semibold text-tinta-950">Erro ao carregar dados:</strong> {erro}. Os dados podem
          estar desatualizados ou indisponíveis.
        </div>
      )}

      {/* KPIs */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-tinta-900/10" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            rotulo="Cruzamentos"
            cor="cobalto"
            valor={kpis.total.toLocaleString("pt-BR")}
            detalhe="Coincidências de nome detectadas"
          />
          <KpiCard
            rotulo="Nome idêntico"
            cor="ouro"
            valor={kpis.exatos.toLocaleString("pt-BR")}
            detalhe="Nome completo igual — identidade não verificada"
          />
          <KpiCard
            rotulo="Empresas"
            cor="cobalto"
            valor={kpis.empresas.toLocaleString("pt-BR")}
            detalhe="Fornecedores distintos"
          />
          <KpiCard
            rotulo="Servidores"
            cor="cobalto"
            valor={kpis.servidores.toLocaleString("pt-BR")}
            detalhe="Servidores estaduais distintos"
          />
        </div>
      )}

      {/* Filtros */}
      <section aria-label="Filtros" className="cartao p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="rotulo-campo" id="filtro-ente">Ente</p>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-labelledby="filtro-ente">
              <button
                type="button"
                onClick={() => setFiltroEnte("todos")}
                aria-pressed={filtroEnte === "todos"}
                className={`${PILULA} ${filtroEnte === "todos" ? PILULA_ATIVA : PILULA_INATIVA}`}
              >
                Todos
              </button>
              {entesComDados.map((e) => (
                <button
                  key={e.chave}
                  type="button"
                  onClick={() => setFiltroEnte(e.chave)}
                  aria-pressed={filtroEnte === e.chave}
                  className={`${PILULA} ${filtroEnte === e.chave ? PILULA_ATIVA : PILULA_INATIVA}`}
                >
                  {e.curto}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-tinta-700 lg:pb-1.5">
            <input
              type="checkbox"
              checked={somenteExatos}
              onChange={(e) => setSomenteExatos(e.target.checked)}
              className="h-4 w-4 shrink-0 rounded border-tinta-900/30 accent-cobalto-500"
            />
            Somente nome idêntico
          </label>
        </div>
      </section>

      {/* Grafo de rede — peça central, só em telas md+ (ruim no mobile) */}
      <section className="hidden md:block">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="titulo-secao">Grafo de rede</h2>
          <p className="text-xs text-tinta-500">Arraste os nós · role para dar zoom</p>
        </div>
        {loading ? (
          <div className="h-[500px] w-full animate-pulse rounded-2xl bg-tinta-900/10" />
        ) : ordenados.length === 0 ? (
          <div className="cartao-plano flex h-[500px] w-full items-center justify-center text-sm text-tinta-600">
            Nenhum cruzamento para os filtros selecionados.
          </div>
        ) : (
          <GrafoRede cruzamentos={ordenados} />
        )}
      </section>

      {/* Lista rankeada de cards (fallback mobile + detalhe) */}
      <section>
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="titulo-secao flex flex-wrap items-center gap-3">
            Cruzamentos detalhados
            <span className="chip numero">{ordenados.length.toLocaleString("pt-BR")}</span>
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-56 animate-pulse rounded-2xl bg-tinta-900/10" />
            ))}
          </div>
        ) : ordenados.length === 0 ? (
          <div className="cartao-plano p-8 text-center text-sm text-tinta-600">
            Nenhum cruzamento para os filtros selecionados.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {ordenados.map((c, i) => (
              <CardCruzamento
                key={`${c.contrato}-${c.cnpj}-${norm(c.servidor)}-${i}`}
                c={c}
              />
            ))}
          </div>
        )}
      </section>

      {/* Nota de rodapé com as fontes */}
      <footer className="border-t border-tinta-900/10 pt-6 text-xs leading-relaxed text-tinta-600">
        <p className="max-w-3xl">
          Fontes públicas: quadro societário via Receita Federal (CNPJ) ×
          servidores estaduais via Portal da Transparência do Maranhão.
          Nome igual <strong className="font-semibold text-tinta-900">não confirma que é a mesma
          pessoa</strong>; a verificação de identidade compete aos órgãos de
          controle.
        </p>
      </footer>
    </div>
  );
}
