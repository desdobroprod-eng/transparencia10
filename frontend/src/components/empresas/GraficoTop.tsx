"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { type EmpresaRanking } from "@/hooks/useDados";
import { formatBRLcheio } from "@/lib/config";

function truncar(texto: string, max = 32): string {
  if (!texto) return "—";
  return texto.length > max ? texto.slice(0, max).trimEnd() + "…" : texto;
}

interface LinhaGrafico {
  cnpj: string;
  rotulo: string;
  nomeCompleto: string;
  valor: number;
}

// Só apresentação: em tela estreita o eixo de nomes encolhe para sobrar barra.
function useTelaEstreita(): boolean {
  const [estreita, setEstreita] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const atualizar = () => setEstreita(mq.matches);
    atualizar();
    mq.addEventListener("change", atualizar);
    return () => mq.removeEventListener("change", atualizar);
  }, []);
  return estreita;
}

export default function GraficoTop({ empresas }: { empresas: EmpresaRanking[] }) {
  const estreita = useTelaEstreita();
  const dados: LinhaGrafico[] = empresas.map((e) => ({
    cnpj: e.cnpj || e.nome,
    rotulo: truncar(e.razao_social || e.nome),
    nomeCompleto: e.razao_social || e.nome,
    valor: e.total_valor,
  }));

  return (
    <div className="cartao p-4 sm:p-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Ranking</p>
          <h2 className="titulo-secao mt-2">Top 20 por valor contratado</h2>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-tinta-500 sm:text-right">
          Abra a ficha de cada fornecedor na tabela abaixo para ver os dados e as fontes.
        </p>
      </div>
      <div className="mt-6" style={{ width: "100%", height: 600 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={dados}
            layout="vertical"
            margin={{ top: 8, right: estreita ? 8 : 24, bottom: 8, left: estreita ? 0 : 8 }}
          >
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="rotulo"
              width={estreita ? 124 : 220}
              tick={{ fontSize: 11, fill: "#646D8A" }}
              tickFormatter={(v) => (estreita ? truncar(String(v), 17) : String(v))}
              axisLine={false}
              tickLine={false}
              interval={0}
            />
            <Tooltip
              formatter={(v) => [formatBRLcheio(Number(v)), "Valor contratado"]}
              labelFormatter={(_, payload) =>
                payload?.[0]?.payload?.nomeCompleto ?? ""
              }
              cursor={{ fill: "rgba(20,26,43,.05)" }}
              contentStyle={{
                borderRadius: 12,
                border: "1px solid rgba(20,26,43,.1)",
                boxShadow: "0 8px 24px -12px rgba(20,26,43,.2)",
                fontSize: 12,
                maxWidth: "min(22rem, 80vw)",
                whiteSpace: "normal",
              }}
              labelStyle={{ color: "#141A2B", fontWeight: 600, marginBottom: 2 }}
              itemStyle={{ color: "#1B3A8B" }}
            />
            <Bar dataKey="valor" fill="#1B3A8B" radius={[0, 6, 6, 0]} barSize={16} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-3 border-t border-tinta-900/10 pt-3 text-xs text-tinta-500">
        Eixo proporcional ao valor total — passe o mouse para o valor exato.
      </p>
    </div>
  );
}
