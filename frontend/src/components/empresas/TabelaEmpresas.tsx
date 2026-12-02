"use client";

import { Fragment, useState } from "react";
import type { Contrato, Cruzamento, Emenda, EmpresaRanking, FichaEmpresa } from "@/hooks/useDados";
import { NOME_ENTE, formatBRLcheio } from "@/lib/config";
import FichaCNPJ, { formatarCNPJ } from "@/components/FichaCNPJ";

export { formatarCNPJ };

function digitos(s: string): string {
  return (s || "").replace(/\D/g, "");
}

export default function TabelaEmpresas({
  empresas,
  fichas,
  contratos,
  emendas,
  cruzamentos,
}: {
  empresas: EmpresaRanking[];
  fichas: Record<string, FichaEmpresa>;
  contratos: Contrato[];
  emendas: Emenda[];
  cruzamentos: Cruzamento[];
}) {
  const [aberta, setAberta] = useState<string | null>(null);

  if (empresas.length === 0) {
    return (
      <div className="cartao-plano p-8 text-center text-sm text-tinta-600">
        Nenhuma empresa encontrada para o filtro informado.
      </div>
    );
  }

  return (
    <div className="cartao overflow-x-auto">
      <table className="tabela-dados min-w-[60rem]">
        <thead>
          <tr>
            <th scope="col" className="w-12">#</th>
            <th scope="col"><span className="sr-only">Ficha</span></th>
            <th scope="col">Empresa</th>
            <th scope="col" className="text-right">Contratos</th>
            <th scope="col" className="text-right">Valor total</th>
            <th scope="col" className="text-right">Capital social</th>
            <th scope="col">Porte</th>
            <th scope="col">Entes</th>
          </tr>
        </thead>
        <tbody>
          {empresas.map((e, i) => {
            const chave = e.cnpj || e.nome;
            const d = digitos(e.cnpj);
            const estaAberta = aberta === chave;
            return (
              <Fragment key={chave}>
                <tr className={estaAberta ? "!bg-papel-50" : ""}>
                  <td className="numero text-xs text-tinta-400">{String(i + 1).padStart(2, "0")}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => setAberta(estaAberta ? null : chave)}
                      aria-expanded={estaAberta}
                      aria-controls={`ficha-${d || i}`}
                      aria-label={`${estaAberta ? "Fechar" : "Ver"} ficha de ${e.razao_social || e.nome}`}
                      className={`btn-mini whitespace-nowrap ${
                        estaAberta
                          ? "!border-carmim-500 !bg-carmim-500 !text-white hover:!bg-carmim-600"
                          : ""
                      }`}
                    >
                      <span aria-hidden className={`transition-transform ${estaAberta ? "rotate-90" : ""}`}>▸</span>
                      {estaAberta ? "Fechar" : "Ficha"}
                    </button>
                  </td>
                  <td>
                    <div className="font-semibold text-tinta-950">{e.razao_social || e.nome || "—"}</div>
                    <div className="numero mt-0.5 text-xs text-tinta-500">{formatarCNPJ(e.cnpj)}</div>
                  </td>
                  <td className="numero text-right text-tinta-700">
                    {e.num_contratos.toLocaleString("pt-BR")}
                  </td>
                  <td className="numero whitespace-nowrap text-right font-semibold text-tinta-950">
                    {formatBRLcheio(e.total_valor)}
                  </td>
                  <td className="numero whitespace-nowrap text-right text-tinta-600">
                    {e.capital_social > 0 ? formatBRLcheio(e.capital_social) : "—"}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {e.porte && <span className="chip">{e.porte}</span>}
                      {e.mei && <span className="chip">MEI</span>}
                      {!e.porte && !e.mei && <span className="text-xs text-tinta-400">—</span>}
                    </div>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {e.entes.map((c) => (
                        <span key={c} className="chip !border-cobalto-500/20 !bg-cobalto-50 !text-cobalto-600">
                          {NOME_ENTE[c] ?? c}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
                {estaAberta && (
                  // A linha da ficha não muda de cor no hover; o respiro é da própria ficha.
                  <tr id={`ficha-${d || i}`} className="hover:!bg-transparent">
                    <td colSpan={8} className="!border-b-tinta-900/10 !p-0">
                      <FichaCNPJ
                        cnpj={e.cnpj}
                        nome={e.razao_social || e.nome}
                        ficha={fichas[d]}
                        contratos={contratos.filter((c) => digitos(c.cnpj) === d)}
                        emendas={emendas.filter((em) => em.cnpj_favorecido === d)}
                        cruzamentos={cruzamentos}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
