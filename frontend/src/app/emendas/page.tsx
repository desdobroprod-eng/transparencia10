"use client";

import { useMemo, useState } from "react";
import { useDados, type Emenda } from "@/hooks/useDados";
import { formatBRL, formatBRLcurto } from "@/lib/config";
import KpiCard from "@/components/visao/KpiCard";
import CabecalhoPagina from "@/components/ui/CabecalhoPagina";

// Estilo dos botões de filtro (pílulas): ativo em tinta, inativo em contorno.
const PILULA = "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition";
const PILULA_ATIVA = "border-tinta-900 bg-tinta-900 text-white";
const PILULA_INATIVA = "border-tinta-900/15 bg-white text-tinta-700 hover:border-tinta-900/40 hover:text-tinta-950";

function norm(s: string): string {
  return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toUpperCase().trim();
}

function fmtCnpj(c: string): string {
  const d = (c || "").replace(/\D/g, "");
  if (d.length !== 14) return c || "—";
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

export default function EmendasPage() {
  const { emendas, loading, erro } = useDados();

  const [esfera, setEsfera] = useState<"todas" | "estadual" | "federal">("todas");
  const [busca, setBusca] = useState("");
  const [soFornecedor, setSoFornecedor] = useState(false);

  const filtradas = useMemo(() => {
    const q = norm(busca);
    return emendas
      .filter((e) => (esfera === "todas" ? true : e.esfera === esfera))
      .filter((e) => (soFornecedor ? e.fornecedor_contratado : true))
      .filter((e) =>
        !q
          ? true
          : norm(e.parlamentar).includes(q) ||
            norm(e.objeto).includes(q) ||
            norm(e.beneficiada).includes(q),
      )
      .sort((a, b) => (b.valor_empenhado || 0) - (a.valor_empenhado || 0));
  }, [emendas, esfera, busca, soFornecedor]);

  const kpis = useMemo(() => {
    const total = emendas.length;
    const empenhado = emendas.reduce((s, e) => s + (e.valor_empenhado || 0), 0);
    const comCnpj = emendas.filter((e) => e.cnpj_favorecido).length;
    const fornecedor = emendas.filter((e) => e.fornecedor_contratado).length;
    return { total, empenhado, comCnpj, fornecedor };
  }, [emendas]);

  return (
    <div className="pagina space-y-8">
      <CabecalhoPagina rotulo="Emendas parlamentares" titulo="Emendas parlamentares para a cultura">
        Emendas destinadas à função Cultura no Maranhão, conforme o Portal da
        Transparência do Estado. Mostra qual parlamentar indicou o recurso,
        para qual objeto e quem foi o favorecido — permitindo acompanhar o
        caminho do dinheiro da emenda até a ponta.
      </CabecalhoPagina>

      {erro && (
        <div role="alert" className="rounded-2xl border border-carmim-500/30 bg-carmim-50 p-5 text-sm text-carmim-700">
          <strong className="font-semibold">Erro ao carregar dados:</strong> {erro}.
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          rotulo="Emendas de cultura"
          valor={kpis.total.toLocaleString("pt-BR")}
          detalhe="Estaduais + federais (MA)"
        />
        <KpiCard
          rotulo="Valor empenhado"
          destaque
          cor="ouro"
          valor={<span title={formatBRL(kpis.empenhado)}>{formatBRLcurto(kpis.empenhado)}</span>}
          detalhe="Soma das emendas"
        />
        <KpiCard
          rotulo="Com favorecido (CNPJ)"
          cor="cobalto"
          valor={kpis.comCnpj.toLocaleString("pt-BR")}
          detalhe="Beneficiário identificado"
        />
        <KpiCard
          rotulo="CNPJ com emenda e contrato"
          cor="ouro"
          valor={kpis.fornecedor.toLocaleString("pt-BR")}
          detalhe="Mesmo CNPJ consta em emenda e em contrato público"
        />
      </div>

      {/* Destaque do cruzamento emenda × contrato */}
      {kpis.fornecedor > 0 && (
        <p className="aviso">
          <strong className="numero font-semibold text-tinta-950">{kpis.fornecedor}</strong> emenda(s) apresentam o mesmo CNPJ
          registrado tanto como beneficiário de emenda parlamentar quanto como
          parte de contrato público. Trata-se de fato verificável nos dados oficiais;
          receber emenda e ter contrato público são instrumentos legais independentes
          e não constituem, por si só, irregularidade.
        </p>
      )}

      {/* Filtros */}
      <section aria-label="Filtros" className="cartao p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="rotulo-campo" id="filtro-esfera">Esfera</p>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-labelledby="filtro-esfera">
              {([["todas", "Todas"], ["estadual", "Estaduais"], ["federal", "Federais"]] as const).map(
                ([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setEsfera(k)}
                    aria-pressed={esfera === k}
                    className={`${PILULA} ${esfera === k ? PILULA_ATIVA : PILULA_INATIVA}`}
                  >
                    {label}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-tinta-700 sm:pb-2.5">
              <input
                type="checkbox"
                checked={soFornecedor}
                onChange={(e) => setSoFornecedor(e.target.checked)}
                className="h-4 w-4 shrink-0 rounded border-tinta-900/30 accent-cobalto-500"
              />
              Só CNPJ com emenda e contrato
            </label>
            <div className="sm:w-72">
              <label htmlFor="busca-emendas" className="rotulo-campo">Buscar</label>
              <input
                id="busca-emendas"
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar parlamentar, objeto…"
                className="campo"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Tabela */}
      <section>
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="titulo-secao flex items-center gap-3">
            Emendas
            <span className="chip numero">{filtradas.length.toLocaleString("pt-BR")}</span>
          </h2>
          <p className="hidden text-xs text-tinta-500 sm:block">Ordenadas pelo valor empenhado</p>
        </div>

        {loading ? (
          <div className="h-64 animate-pulse rounded-2xl bg-tinta-900/10" />
        ) : filtradas.length === 0 ? (
          <div className="cartao-plano p-8 text-center text-sm text-tinta-600">
            Nenhuma emenda para os filtros selecionados.
          </div>
        ) : (
          <div className="cartao overflow-hidden">
            <div className="overflow-x-auto">
              <table className="tabela-dados min-w-[60rem]">
                <thead>
                  <tr>
                    <th scope="col">Parlamentar</th>
                    <th scope="col">Ano</th>
                    <th scope="col">Objeto / Beneficiado</th>
                    <th scope="col">Favorecido</th>
                    <th scope="col" className="text-right">Empenhado</th>
                    <th scope="col" className="text-right">Pago</th>
                  </tr>
                </thead>
                <tbody>
                  {filtradas.slice(0, 400).map((e, i) => (
                    <LinhaEmenda key={`${e.id}-${i}`} e={e} />
                  ))}
                </tbody>
              </table>
            </div>
            {filtradas.length > 400 && (
              <p className="border-t border-tinta-900/10 bg-papel-50 px-4 py-3 text-xs text-tinta-600">
                Exibindo as 400 maiores de <span className="numero">{filtradas.length.toLocaleString("pt-BR")}</span>. Refine a busca para ver outras.
              </p>
            )}
          </div>
        )}
      </section>

      <footer className="border-t border-tinta-900/10 pt-6 text-xs leading-relaxed text-tinta-600">
        <p className="max-w-3xl">
          Fonte:{" "}
          <a
            href="https://www.transparencia.ma.gov.br"
            target="_blank"
            rel="noopener noreferrer"
            className="link-fonte"
          >
            Portal da Transparência do Maranhão ↗
          </a>{" "}
          — Emendas Estaduais e Federais (export oficial), recorte da função
          Cultura. Os valores refletem o que consta na fonte na data da coleta.
        </p>
      </footer>
    </div>
  );
}

function LinhaEmenda({ e }: { e: Emenda }) {
  return (
    <tr>
      <td>
        <div className="font-semibold text-tinta-950">{e.parlamentar || "—"}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span
            className={`chip ${
              e.esfera === "federal" ? "!border-cobalto-500/20 !bg-cobalto-50 !text-cobalto-600" : ""
            }`}
          >
            {e.esfera === "federal" ? "Federal" : "Estadual"}
          </span>
          {e.unidade && <span className="text-xs text-tinta-500">{e.unidade}</span>}
        </div>
      </td>
      <td className="numero text-tinta-600">{e.ano || "—"}</td>
      <td className="max-w-md text-tinta-700">
        <div className="line-clamp-3">{e.objeto || e.beneficiada || "—"}</div>
        {e.subfuncao && <div className="mt-1 text-xs text-tinta-500">{e.subfuncao}</div>}
      </td>
      <td>
        {e.cnpj_favorecido ? (
          <a
            href={`https://www.consultacnpj.com/cnpj/${e.cnpj_favorecido}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Consultar dados públicos deste CNPJ"
            className="link-fonte numero whitespace-nowrap text-[13px]"
          >
            {fmtCnpj(e.cnpj_favorecido)}
          </a>
        ) : (
          <span className="text-tinta-500">—</span>
        )}
        {e.fornecedor_contratado && (
          <span className="mt-1.5 block w-fit rounded-full border border-ouro-500/40 bg-ouro-50 px-2.5 py-0.5 text-[11px] font-semibold text-tinta-800">
            CNPJ com contrato público
          </span>
        )}
        {e.detalhe_url && (
          <a
            href={e.detalhe_url}
            target="_blank"
            rel="noopener noreferrer"
            className="link-fonte mt-1.5 block w-fit text-xs"
          >
            ver no Portal Federal →
          </a>
        )}
      </td>
      <td className="numero whitespace-nowrap text-right font-semibold text-tinta-950">
        {formatBRL(e.valor_empenhado || 0)}
      </td>
      <td className="numero whitespace-nowrap text-right text-tinta-600">{formatBRL(e.valor_pago || 0)}</td>
    </tr>
  );
}
