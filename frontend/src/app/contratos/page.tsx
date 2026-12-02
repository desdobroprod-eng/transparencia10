"use client";

import { Fragment, useMemo, useState } from "react";
import {
  type ColumnDef,
  type SortingState,
  type ExpandedState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import Fuse from "fuse.js";

import { useDados, type Contrato } from "@/hooks/useDados";
import { NOME_ENTE, ENTES, formatBRLcheio } from "@/lib/config";
import DetalheContrato from "@/components/contratos/DetalheContrato";
import PainelContratos from "@/components/contratos/PainelContratos";
import CabecalhoPagina from "@/components/ui/CabecalhoPagina";

function truncar(texto: string, max = 80): string {
  if (!texto) return "—";
  return texto.length > max ? texto.slice(0, max).trimEnd() + "…" : texto;
}

function formatarData(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-BR");
}

export default function ContratosPage() {
  const { loading, erro, contratos, anosDisponiveis, explicacoes, fichas, emendas, cruzamentos, stats } = useDados();

  // Filtros
  const [busca, setBusca] = useState("");
  const [ente, setEnte] = useState("");
  const [ano, setAno] = useState("");

  // Estado da tabela
  // Abre sempre do maior para o menor valor contratado.
  const [sorting, setSorting] = useState<SortingState>([{ id: "valor", desc: true }]);
  const [expanded, setExpanded] = useState<ExpandedState>({});

  // Índice fuzzy (recriado quando a lista de contratos muda)
  const fuse = useMemo(
    () =>
      new Fuse(contratos, {
        keys: ["fornecedor", "objeto"],
        threshold: 0.4,
        ignoreLocation: true,
      }),
    [contratos]
  );

  // Aplica todos os filtros
  const filtrados = useMemo(() => {
    let base = contratos;

    const termo = busca.trim();
    if (termo) {
      base = fuse.search(termo).map((r) => r.item);
    }
    if (ente) base = base.filter((c) => c.ente === ente);
    if (ano) base = base.filter((c) => String(c.ano) === ano);
    return base;
  }, [contratos, fuse, busca, ente, ano]);

  const colunas = useMemo<ColumnDef<Contrato>[]>(
    () => [
      {
        id: "expand",
        header: () => <span className="sr-only">Detalhes</span>,
        enableSorting: false,
        cell: ({ row }) => {
          const aberto = row.getIsExpanded();
          return (
            <button
              type="button"
              onClick={() => row.toggleExpanded()}
              aria-expanded={aberto}
              aria-controls={`detalhe-${row.id}`}
              aria-label={`${aberto ? "Fechar" : "Ver"} detalhes do contrato de ${row.original.fornecedor || "fornecedor não informado"}`}
              className={`btn-mini whitespace-nowrap ${
                aberto
                  ? "border-carmim-500 bg-carmim-500 text-white hover:border-carmim-600 hover:bg-carmim-600 hover:text-white"
                  : ""
              }`}
            >
              <span aria-hidden className={`text-[10px] transition-transform ${aberto ? "rotate-90" : ""}`}>▸</span>
              {aberto ? "Fechar" : "Detalhes"}
            </button>
          );
        },
      },
      {
        accessorFn: (c) => NOME_ENTE[c.ente] ?? c.ente,
        id: "ente",
        header: "Ente",
        cell: (info) => <span className="chip whitespace-nowrap">{info.getValue<string>()}</span>,
      },
      {
        accessorKey: "fornecedor",
        header: "Fornecedor",
        cell: (info) => (
          <span className="block max-w-[16rem] truncate font-semibold text-tinta-900" title={info.getValue<string>()}>
            {info.getValue<string>() || "—"}
          </span>
        ),
      },
      {
        accessorKey: "objeto",
        header: "Objeto",
        enableSorting: false,
        cell: (info) => (
          <span className="block min-w-[14rem] max-w-[22rem] leading-snug text-tinta-600" title={info.getValue<string>()}>
            {truncar(info.getValue<string>())}
          </span>
        ),
      },
      {
        accessorKey: "valor",
        header: "Valor",
        cell: (info) => (
          <span className="numero block whitespace-nowrap text-right font-semibold text-tinta-950">
            {formatBRLcheio(info.getValue<number>())}
          </span>
        ),
        sortingFn: "basic",
      },
      {
        accessorKey: "modalidade",
        header: "Modalidade",
        cell: (info) => (
          <span className="whitespace-nowrap text-tinta-600">{info.getValue<string>() || "—"}</span>
        ),
      },
      {
        accessorKey: "data_publicacao",
        header: "Data",
        cell: (info) => (
          <span className="numero whitespace-nowrap text-[13px] text-tinta-600">
            {formatarData(info.getValue<string>())}
          </span>
        ),
        sortingFn: "datetime",
      },
    ],
    []
  );

  const table = useReactTable({
    data: filtrados,
    columns: colunas,
    state: { sorting, expanded },
    onSortingChange: setSorting,
    onExpandedChange: setExpanded,
    getRowCanExpand: () => true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 25 } },
  });

  // --- Estados de carregamento / erro ---
  if (loading) {
    return (
      <section className="pagina" aria-busy="true">
        <p className="sr-only" role="status">Carregando contratos…</p>
        <div className="animate-pulse space-y-4" aria-hidden>
          <div className="h-4 w-32 rounded-full bg-tinta-900/10" />
          <div className="h-12 w-full max-w-md rounded-2xl bg-tinta-900/10" />
          <div className="h-24 rounded-2xl bg-tinta-900/10" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-tinta-900/10" />
            ))}
          </div>
          <div className="h-96 rounded-2xl bg-tinta-900/10" />
        </div>
      </section>
    );
  }
  if (erro) {
    return (
      <section className="pagina">
        <div className="rounded-2xl border border-carmim-500/30 bg-carmim-50 p-6" role="alert">
          <h2 className="font-display text-lg font-semibold text-carmim-700">
            Não foi possível carregar os contratos
          </h2>
          <p className="mt-1 text-sm text-carmim-700">{erro}</p>
        </div>
      </section>
    );
  }

  const totalFiltrado = filtrados.length;
  const totalGeral = contratos.length;
  const classeBotaoPagina =
    "btn-mini disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-tinta-900/15 disabled:hover:text-tinta-800";

  return (
    <section className="pagina">
      <CabecalhoPagina rotulo="Contratos" titulo="Contratos de cultura">
        <p aria-live="polite">
          {totalFiltrado === totalGeral ? (
            <>
              <span className="numero font-semibold text-tinta-950">{totalGeral.toLocaleString("pt-BR")}</span>{" "}
              contratos.
            </>
          ) : (
            <>
              <span className="numero font-semibold text-tinta-950">{totalFiltrado.toLocaleString("pt-BR")}</span>{" "}
              de <span className="numero">{totalGeral.toLocaleString("pt-BR")}</span> contratos.
            </>
          )}
        </p>
      </CabecalhoPagina>

      {/* Filtros */}
      <div className="cartao mt-8 p-5 sm:p-6" role="search" aria-label="Filtrar contratos">
        <p className="eyebrow">Filtrar</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="filtro-busca" className="rotulo-campo">Busca</label>
            <input
              id="filtro-busca"
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Fornecedor ou objeto…"
              className="campo"
            />
          </div>

          <div>
            <label htmlFor="filtro-ente" className="rotulo-campo">Ente</label>
            <select
              id="filtro-ente"
              value={ente}
              onChange={(e) => setEnte(e.target.value)}
              className="campo"
            >
              <option value="">Todos os entes</option>
              {ENTES.map((e) => (
                <option key={e.chave} value={e.chave}>
                  {NOME_ENTE[e.chave]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filtro-ano" className="rotulo-campo">Ano</label>
            <select
              id="filtro-ano"
              value={ano}
              onChange={(e) => setAno(e.target.value)}
              className="campo"
            >
              <option value="">Todos os anos</option>
              {anosDisponiveis.map((a) => (
                <option key={a} value={String(a)}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Painel visual — acompanha os filtros */}
      <div className="mt-4">
        <PainelContratos
          contratos={filtrados}
          empenhadoEstado={stats["maranhao_estado"]?.base_gasto === "empenhos_estado_ma" ? stats["maranhao_estado"].total_gasto : 0}
        />
      </div>

      {/* Tabela */}
      <div className="mt-10 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Lista completa</p>
          <h2 className="titulo-secao mt-2">Contrato a contrato</h2>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-tinta-500 sm:text-right">
          Clique no título de uma coluna para ordenar. Em “Detalhes” estão o objeto completo, o link
          para o PNCP e a ficha do fornecedor.
        </p>
      </div>

      <div className="cartao mt-5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="tabela-dados min-w-full">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => {
                    const podeOrdenar = header.column.getCanSort();
                    const dir = header.column.getIsSorted();
                    const alinharDir = header.column.id === "valor";
                    return (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={
                          podeOrdenar
                            ? dir === "asc"
                              ? "ascending"
                              : dir === "desc"
                                ? "descending"
                                : "none"
                            : undefined
                        }
                        className={`whitespace-nowrap ${alinharDir ? "text-right" : "text-left"}`}
                      >
                        {header.isPlaceholder ? null : podeOrdenar ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className={`inline-flex items-center gap-1.5 uppercase tracking-wider transition hover:text-tinta-950 ${
                              dir ? "text-tinta-950" : ""
                            }`}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            <span aria-hidden className={dir ? "text-carmim-500" : "text-tinta-300"}>
                              {dir === "asc" ? "▲" : dir === "desc" ? "▼" : "↕"}
                            </span>
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={colunas.length} className="!px-4 !py-14 text-center text-tinta-500">
                    Nenhum contrato encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <Fragment key={row.id}>
                    <tr className={row.getIsExpanded() ? "bg-papel-50" : ""}>
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="text-tinta-700">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                    {row.getIsExpanded() && (
                      <tr id={`detalhe-${row.id}`}>
                        {/* !p-0: o detalhe ocupa a célula inteira e cuida do próprio espaçamento */}
                        <td colSpan={row.getVisibleCells().length} className="!p-0">
                          <DetalheContrato
                            contrato={row.original}
                            ficha={fichas[row.original.cnpj.replace(/\D/g, "")]}
                            contratosFornecedor={contratos.filter(
                              (c) => c.cnpj && c.cnpj === row.original.cnpj
                            )}
                            emendas={emendas}
                            cruzamentos={cruzamentos}
                            explicacao={explicacoes?.contratos?.[row.original.id]}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginação */}
        <nav
          aria-label="Paginação dos contratos"
          className="flex flex-col items-center justify-between gap-3 border-t border-tinta-900/10 bg-papel-50 px-4 py-4 sm:flex-row sm:px-6"
        >
          <p className="text-sm text-tinta-600">
            Página{" "}
            <span className="numero font-semibold text-tinta-950">
              {table.getState().pagination.pageIndex + 1}
            </span>{" "}
            de <span className="numero font-semibold text-tinta-950">{table.getPageCount() || 1}</span>
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              aria-label="Primeira página"
              className={classeBotaoPagina}
            >
              <span aria-hidden>«</span>
            </button>
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className={classeBotaoPagina}
            >
              Anterior
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className={classeBotaoPagina}
            >
              Próxima
            </button>
            <button
              type="button"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              aria-label="Última página"
              className={classeBotaoPagina}
            >
              <span aria-hidden>»</span>
            </button>
          </div>
        </nav>
      </div>
    </section>
  );
}
