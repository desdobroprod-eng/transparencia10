"use client";

import type { Contrato, Cruzamento, Emenda, FichaEmpresa } from "@/hooks/useDados";
import { NOME_ENTE, formatBRLcheio } from "@/lib/config";
import FichaCNPJ, { urlPNCP } from "@/components/FichaCNPJ";

// Detalhe exibido quando uma linha de contrato é aberta: dados do contrato com
// link para o PNCP e, abaixo, a ficha do fornecedor (só fatos, com fonte).
export default function DetalheContrato({
  contrato,
  ficha,
  contratosFornecedor,
  emendas,
  cruzamentos,
  explicacao,
}: {
  contrato: Contrato;
  ficha?: FichaEmpresa;
  contratosFornecedor: Contrato[];
  emendas: Emenda[];
  cruzamentos: Cruzamento[];
  explicacao?: string;
}) {
  const linkOficial = urlPNCP(contrato.id);
  const cnpj = (contrato.cnpj || "").replace(/\D/g, "");

  return (
    <div className="surgir border-l-[3px] border-carmim-500 bg-papel-50 text-sm text-tinta-700">
      {/* sticky + largura da janela: o detalhe fica visível mesmo com a tabela rolando na horizontal */}
      <div className="sticky left-0 max-w-[calc(100vw-2.5rem)] space-y-5 px-4 pt-5 lg:max-w-[70rem]">
        {/* Identificação do contrato e valor */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="eyebrow">Contrato</p>
            <p className="mt-2 break-words font-display text-xl font-semibold leading-snug tracking-tight text-tinta-950">
              {contrato.fornecedor || "Fornecedor não informado"}
            </p>
          </div>
          <div className="shrink-0 sm:text-right">
            <p className="eyebrow">Valor</p>
            <p className="numero mt-2 text-xl font-semibold text-tinta-950">{formatBRLcheio(contrato.valor)}</p>
          </div>
        </div>

        {explicacao && (
          <div className="nota !p-4">
            <p className="eyebrow !text-cobalto-600">Em linguagem simples</p>
            <p className="mt-1.5 leading-relaxed text-tinta-800">{explicacao}</p>
          </div>
        )}

        <dl className="grid gap-x-6 gap-y-4 border-y border-tinta-900/10 py-4 sm:grid-cols-3">
          <div>
            <dt className="eyebrow">Ente</dt>
            <dd className="mt-1 text-tinta-900">{NOME_ENTE[contrato.ente] ?? contrato.ente}</dd>
          </div>
          <div>
            <dt className="eyebrow">Unidade</dt>
            <dd className="mt-1 text-tinta-900">{contrato.unidade || "—"}</dd>
          </div>
          <div>
            <dt className="eyebrow">Modalidade</dt>
            <dd className="mt-1 text-tinta-900">{contrato.modalidade || "—"}</dd>
          </div>
          {contrato.retificacoes > 0 && (
            <div>
              <dt className="eyebrow">Retificações no PNCP</dt>
              <dd className="numero mt-1 text-tinta-900">{contrato.retificacoes}</dd>
            </div>
          )}
        </dl>

        <div>
          <p className="eyebrow">Objeto</p>
          <p className="mt-1.5 max-w-prose whitespace-pre-line leading-relaxed text-tinta-800">
            {contrato.objeto || "—"}
          </p>
        </div>

        {linkOficial && (
          <a
            href={linkOficial}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-cobalto-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-cobalto-600"
          >
            Ver contrato na fonte oficial (PNCP) <span aria-hidden>↗</span>
          </a>
        )}

        <div className="flex items-center gap-3 pt-2">
          <h3 className="font-display text-lg font-semibold tracking-tight text-tinta-950">Ficha do fornecedor</h3>
          <span className="h-px flex-1 bg-tinta-900/10" aria-hidden />
        </div>
      </div>
      {/* FichaCNPJ é de outro arquivo e traz o próprio contêiner fixo e espaçamento */}
      <FichaCNPJ
        cnpj={contrato.cnpj}
        nome={contrato.razao_social || contrato.fornecedor}
        ficha={ficha}
        contratos={contratosFornecedor}
        emendas={emendas.filter((e) => e.cnpj_favorecido === cnpj)}
        cruzamentos={cruzamentos}
      />
    </div>
  );
}
