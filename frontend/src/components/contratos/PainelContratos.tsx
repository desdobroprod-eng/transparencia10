"use client";

// Painel-resumo da página de Contratos. Recebe a lista JÁ FILTRADA, então todos
// os números e gráficos acompanham busca, ente e ano.

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { Contrato } from "@/hooks/useDados";
import { NOME_ENTE, ENTES, formatBRL, formatBRLcheio, formatBRLcurto } from "@/lib/config";
import KpiCard from "@/components/visao/KpiCard";

// Cores da marca usadas nos gráficos
const COR = "#C8102E";
const COR_SUAVE = "#1B3A8B";
const COR_EIXO = "#646D8A";
const COR_GRADE = "rgba(20,26,43,.08)";
const COR_CURSOR = "rgba(20,26,43,.04)";

function TooltipBRL({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number; payload: { n?: number; nomeCompleto?: string } }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div
      className="max-w-[16rem] bg-white px-3.5 py-2.5 text-xs"
      style={{
        borderRadius: 12,
        border: "1px solid rgba(20,26,43,.1)",
        boxShadow: "0 8px 24px -12px rgba(20,26,43,.2)",
        fontSize: 12,
      }}
    >
      <div className="font-semibold leading-snug text-tinta-950">{p.payload.nomeCompleto ?? label}</div>
      <div className="numero mt-1 font-semibold text-tinta-800">{formatBRLcheio(p.value)}</div>
      {p.payload.n !== undefined && (
        <div className="mt-0.5 font-mono text-[11px] text-tinta-500">
          {p.payload.n} contrato{p.payload.n === 1 ? "" : "s"}
        </div>
      )}
    </div>
  );
}

// Unidade que é o próprio órgão de cultura (secretaria ou fundação de patrimônio).
// O resto entra pelo objeto do contrato (evento cultural ou obra em bem tombado).
const ORGAO_CULTURA = /cultur|patrim[oô]nio hist/i;

export default function PainelContratos({
  contratos,
  empenhadoEstado = 0,
}: {
  contratos: Contrato[];
  // Total empenhado pelo Estado em cultura (Portal da Transparência do MA).
  empenhadoEstado?: number;
}) {
  const resumo = useMemo(() => {
    const total = contratos.reduce((s, c) => s + (c.valor || 0), 0);
    const fornecedores = new Set(contratos.map((c) => c.cnpj || c.fornecedor)).size;

    const porFornecedor = new Map<string, { valor: number; n: number }>();
    for (const c of contratos) {
      const k = c.fornecedor || "—";
      const v = porFornecedor.get(k) ?? { valor: 0, n: 0 };
      v.valor += c.valor || 0;
      v.n += 1;
      porFornecedor.set(k, v);
    }
    const topFornecedores = [...porFornecedor.entries()]
      .sort((a, b) => b[1].valor - a[1].valor)
      .slice(0, 8)
      .map(([nome, v]) => ({
        nome: nome.length > 26 ? nome.slice(0, 25) + "…" : nome,
        nomeCompleto: nome,
        valor: v.valor,
        n: v.n,
      }));

    const porAno = new Map<number, { valor: number; n: number }>();
    for (const c of contratos) {
      if (!c.ano) continue;
      const v = porAno.get(c.ano) ?? { valor: 0, n: 0 };
      v.valor += c.valor || 0;
      v.n += 1;
      porAno.set(c.ano, v);
    }
    const anos = [...porAno.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([ano, v]) => ({ ano: String(ano), valor: v.valor, n: v.n }));

    const entes = ENTES.map((e) => {
      const lista = contratos.filter((c) => c.ente === e.chave);
      return {
        nome: e.curto,
        nomeCompleto: NOME_ENTE[e.chave] ?? e.curto,
        chave: e.chave,
        valor: lista.reduce((s, c) => s + (c.valor || 0), 0),
        // parte contratada pelo próprio órgão de cultura
        valorOrgao: lista.filter((c) => ORGAO_CULTURA.test(c.unidade || "")).reduce((s, c) => s + (c.valor || 0), 0),
        n: lista.length,
      };
    })
      .filter((e) => e.n > 0)
      .sort((a, b) => b.valor - a.valor);

    return { total, fornecedores, topFornecedores, anos, entes };
  }, [contratos]);

  const n = contratos.length;
  if (n === 0) return null;
  const media = resumo.total / n;

  return (
    <section aria-label="Resumo dos contratos filtrados" className="space-y-4">
      {/* Números-chave */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard rotulo="Total contratado" valor={<span title={formatBRL(resumo.total)}>{formatBRLcurto(resumo.total)}</span>} destaque />
        <KpiCard rotulo="Contratos" cor="cobalto" valor={n.toLocaleString("pt-BR")} />
        <KpiCard rotulo="Valor médio" cor="ouro" valor={<span title={formatBRL(media)}>{formatBRLcurto(media)}</span>} />
        <KpiCard rotulo="Fornecedores" valor={resumo.fornecedores.toLocaleString("pt-BR")} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Maiores fornecedores */}
        <div className="cartao min-w-0 p-5 sm:p-6 lg:col-span-3">
          <p className="eyebrow">Por fornecedor</p>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight text-tinta-950">
            Maiores fornecedores por valor contratado
          </h2>
          <div className="mt-5 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={resumo.topFornecedores}
                layout="vertical"
                margin={{ top: 0, left: 0, right: 12, bottom: 0 }}
                barCategoryGap="28%"
              >
                <CartesianGrid horizontal={false} stroke={COR_GRADE} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatBRLcurto(v)}
                  tick={{ fontSize: 11, fill: COR_EIXO }}
                  axisLine={false}
                  tickLine={false}
                  tickCount={4}
                />
                <YAxis
                  type="category"
                  dataKey="nome"
                  width={132}
                  tick={{ fontSize: 11, fill: "#323A55" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<TooltipBRL />} cursor={{ fill: COR_CURSOR }} />
                <Bar dataKey="valor" fill={COR} radius={[0, 6, 6, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          {/* Por ano */}
          <div className="cartao p-5 sm:p-6">
            <p className="eyebrow">Por ano</p>
            <h2 className="mt-2 font-display text-xl font-semibold tracking-tight text-tinta-950">
              Valor contratado por ano
            </h2>
            <div className="mt-4 h-36">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={resumo.anos} margin={{ top: 4, left: 0, right: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={COR_GRADE} />
                  <XAxis
                    dataKey="ano"
                    tick={{ fontSize: 12, fill: COR_EIXO }}
                    axisLine={{ stroke: COR_GRADE }}
                    tickLine={false}
                  />
                  <YAxis hide />
                  <Tooltip content={<TooltipBRL />} cursor={{ fill: COR_CURSOR }} />
                  <Bar dataKey="valor" fill={COR_SUAVE} radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Por ente */}
          <div className="cartao flex-1 p-5 sm:p-6">
            <p className="eyebrow">Por ente</p>
            <h2 className="mt-2 font-display text-xl font-semibold tracking-tight text-tinta-950">
              Contratos publicados no PNCP, por ente
            </h2>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-tinta-600">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-carmim-500" /> Órgão de cultura</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-carmim-300" /> Outras unidades, por objeto cultural ou obra em bem tombado</span>
            </p>
            <ul className="mt-5 space-y-4">
              {resumo.entes.map((e) => (
                <li key={e.nome}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 text-sm font-semibold text-tinta-900">
                      {e.nome}
                      <span className="ml-2 whitespace-nowrap font-mono text-[11px] font-normal text-tinta-500">
                        {e.n} contrato{e.n === 1 ? "" : "s"}
                      </span>
                    </span>
                    <span className="numero shrink-0 text-sm font-semibold text-tinta-950">
                      {formatBRL(e.valor)}
                    </span>
                  </div>
                  <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-tinta-900/5">
                    <div
                      className="h-full bg-carmim-500"
                      style={{ width: `${resumo.total ? (e.valorOrgao / resumo.total) * 100 : 0}%` }}
                    />
                    <div
                      className="h-full bg-carmim-300"
                      style={{ width: `${resumo.total ? ((e.valor - e.valorOrgao) / resumo.total) * 100 : 0}%` }}
                    />
                  </div>
                  {e.valor - e.valorOrgao > 0 && e.valorOrgao > 0 && (
                    <p className="mt-1 text-[11px] text-tinta-500">
                      <span className="numero">{formatBRL(e.valorOrgao)}</span> do órgão de cultura ·{" "}
                      <span className="numero">{formatBRL(e.valor - e.valorOrgao)}</span> de outras unidades
                    </p>
                  )}
                  {e.valorOrgao === 0 && (
                    <p className="mt-1 text-[11px] text-tinta-500">
                      Sem secretaria de cultura identificada no PNCP; os contratos entram pelo objeto.
                    </p>
                  )}
                  {e.chave === "maranhao_estado" && empenhadoEstado > 0 && (
                    <p className="mt-1 text-[11px] text-tinta-500">
                      A Secretaria de Cultura do Estado empenhou{" "}
                      <strong className="numero text-tinta-800">{formatBRLcurto(empenhadoEstado)}</strong> no período; só
                      esta parte virou contrato no PNCP.
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <p className="nota mt-5 !p-3.5 text-xs">
              <strong>Este gráfico não mede o gasto total com cultura.</strong> Ele soma só os
              contratos publicados no PNCP. Convênios, editais, fomento e pessoal não passam por
              contrato no PNCP e ficam de fora.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
