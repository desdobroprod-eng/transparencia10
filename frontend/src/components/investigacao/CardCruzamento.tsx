"use client";

import { NOME_ENTE } from "@/lib/config";
import type { Cruzamento } from "@/hooks/useDados";

// Card de um cruzamento sócio × servidor.
// Visual neutro de propósito: selo ouro discreto para "nome idêntico",
// selo papel para "sobrenomes coincidentes". Nunca vermelho.
export default function CardCruzamento({ c }: { c: Cruzamento }) {
  const exato = c.exato;
  const sobrenomes = (c.sobrenomes_comuns ?? []).filter(Boolean);
  const enteNome = NOME_ENTE[c.ente] ?? c.ente;

  return (
    <article
      className={`cartao flex flex-col overflow-hidden ${exato ? "!border-ouro-500/50" : ""}`}
    >
      <div className="flex-1 p-5 sm:p-6">
        {/* Selo de classificação + similaridade */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          {exato ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ouro-500/50 bg-ouro-50 px-3 py-1 text-xs font-semibold text-tinta-800">
              <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-ouro-500" aria-hidden />
              Nome idêntico — identidade não verificada
            </span>
          ) : (
            <span className="inline-flex flex-wrap items-center gap-x-1 rounded-2xl border border-tinta-900/10 bg-papel-100 px-3 py-1 text-xs font-medium text-tinta-700">
              Sobrenomes coincidentes — sem vínculo confirmado
              {sobrenomes.length > 0 && (
                <span className="font-normal text-tinta-600">
                  : {sobrenomes.join(", ")}
                </span>
              )}
            </span>
          )}
          <span
            className="numero shrink-0 rounded-full border border-tinta-900/10 bg-white px-2.5 py-1 text-[11px] text-tinta-600"
            title="Grau de similaridade textual entre os nomes"
          >
            sim. {Number(c.score ?? 0).toFixed(2)}
          </span>
        </div>

        {/* Sócio × Servidor */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-start sm:gap-3">
          <div className="min-w-0">
            <p className="eyebrow">Sócio da empresa</p>
            <p className="mt-1.5 break-words font-display text-lg font-semibold leading-snug text-tinta-950">
              {c.socio || "—"}
            </p>
          </div>
          <span aria-hidden className="hidden pt-6 text-center text-tinta-300 sm:block">
            ↔
          </span>
          <div className="min-w-0 border-t border-tinta-900/10 pt-4 sm:border-0 sm:pt-0 sm:text-right">
            <p className="eyebrow">Servidor estadual</p>
            <p className="mt-1.5 break-words font-display text-lg font-semibold leading-snug text-tinta-950">
              {c.servidor || "—"}
            </p>
          </div>
        </div>

        {/* Empresa, ente, órgão e cargo */}
        <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-tinta-900/10 pt-4 text-sm sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-xs text-tinta-500">Empresa</dt>
            <dd className="mt-0.5 break-words font-medium text-tinta-900">
              {c.fornecedor || "—"}
              {c.cnpj && (
                <span className="numero mt-0.5 block text-xs font-normal text-tinta-500">{c.cnpj}</span>
              )}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-tinta-500">Ente / contrato</dt>
            <dd className="mt-0.5 break-words font-medium text-tinta-900">
              {enteNome}
              {c.contrato && (
                <span className="numero mt-0.5 block text-xs font-normal text-tinta-500">{c.contrato}</span>
              )}
            </dd>
          </div>
          {c.orgao && (
            <div className="min-w-0">
              <dt className="text-xs text-tinta-500">Órgão</dt>
              <dd className="mt-0.5 break-words text-tinta-700">{c.orgao}</dd>
            </div>
          )}
          {c.cargo && (
            <div className="min-w-0">
              <dt className="text-xs text-tinta-500">Cargo</dt>
              <dd className="mt-0.5 break-words text-tinta-700">{c.cargo}</dd>
            </div>
          )}
        </dl>

        {/* Situação do servidor */}
        {c.situacao === "exonerado" ? (
          <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-tinta-600">
            <span className="chip font-semibold">Ex-servidor</span>
            <span>
              {c.situacao_fonte
                ? `— ${c.situacao_fonte}`
                : "— ato de exoneração localizado no Diário Oficial"}
            </span>
          </p>
        ) : null}
      </div>

      {/* Fonte do dado: sempre visível no pé do cartão */}
      <p className="border-t border-tinta-900/10 bg-papel-50 px-5 py-3 text-xs leading-relaxed text-tinta-600 sm:px-6">
        <span className="eyebrow mr-2 !text-cobalto-600">Fonte</span>
        {c.fonte || "Portal da Transparência MA (servidores estaduais)"}
        {c.situacao === "exonerado" && c.situacao_fonte
          ? ` · ${c.situacao_fonte}`
          : c.situacao === "ativo" && c.situacao_fonte
          ? ` · situação confirmada: ${c.situacao_fonte}`
          : null}
      </p>
    </article>
  );
}
