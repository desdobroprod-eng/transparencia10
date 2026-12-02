"use client";

import { useMemo, useState } from "react";

import { useDados } from "@/hooks/useDados";
import CabecalhoPagina from "@/components/ui/CabecalhoPagina";
import GraficoTop from "@/components/empresas/GraficoTop";
import TabelaEmpresas from "@/components/empresas/TabelaEmpresas";

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-tinta-900/10 ${className}`} />;
}

export default function EmpresasPage() {
  const { loading, erro, empresas, fichas, contratos, emendas, cruzamentos } = useDados();
  const [busca, setBusca] = useState("");

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return empresas;
    return empresas.filter((e) =>
      `${e.razao_social} ${e.nome}`.toLowerCase().includes(termo)
    );
  }, [empresas, busca]);

  const top20 = useMemo(() => empresas.slice(0, 20), [empresas]);

  const linhasTabela = useMemo(
    () => filtradas.slice(0, 50),
    [filtradas]
  );

  // ----- Erro -----
  if (erro) {
    return (
      <section className="pagina">
        <div className="rounded-2xl border border-carmim-500/30 bg-carmim-50 p-6" role="alert">
          <h2 className="font-display text-lg font-semibold text-carmim-700">
            Não foi possível carregar os dados
          </h2>
          <p className="mt-1 text-sm text-carmim-700">{erro}</p>
        </div>
      </section>
    );
  }

  // ----- Carregamento -----
  if (loading) {
    return (
      <section className="pagina" aria-busy="true">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-4 h-12 w-full max-w-md" />
        <Skeleton className="mt-4 h-5 w-full max-w-xl" />
        <Skeleton className="mt-10 h-[600px] w-full" />
        <Skeleton className="mt-10 h-96 w-full" />
      </section>
    );
  }

  return (
    <section className="pagina">
      <CabecalhoPagina
        rotulo="Fornecedores"
        titulo="Maiores Fornecedores"
        acoes={
          <p className="text-left sm:text-right">
            <span className="numero block text-3xl font-semibold text-tinta-950">
              {empresas.length.toLocaleString("pt-BR")}
            </span>
            <span className="eyebrow mt-1 block">empresas fornecedoras identificadas</span>
          </p>
        }
      >
        Ranking das empresas que mais receberam em contratos públicos de cultura.
      </CabecalhoPagina>

      {/* Gráfico Top 20 */}
      <div className="mt-8">
        <GraficoTop empresas={top20} />
      </div>

      {/* Busca + Tabela */}
      <div className="mt-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Tabela</p>
            <h2 className="titulo-secao mt-2">Ranking de fornecedores</h2>
            <p className="mt-1 text-xs text-tinta-500">
              Top <span className="numero">{linhasTabela.length}</span> por valor total contratado.
            </p>
          </div>
          <div className="w-full sm:w-80">
            <label htmlFor="busca-empresa" className="rotulo-campo">
              Buscar empresa
            </label>
            <input
              id="busca-empresa"
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome da empresa…"
              className="campo"
            />
          </div>
        </div>

        <div className="mt-6">
          <TabelaEmpresas
            empresas={linhasTabela}
            fichas={fichas}
            contratos={contratos}
            emendas={emendas}
            cruzamentos={cruzamentos}
          />
        </div>

        <p className="mt-4 max-w-3xl text-xs leading-relaxed text-tinta-500">
          Abra a ficha de cada fornecedor para ver os dados da Receita Federal, o
          quadro de sócios e dirigentes, os contratos no PNCP e as emendas
          recebidas, com link para cada fonte.
        </p>
      </div>
    </section>
  );
}
