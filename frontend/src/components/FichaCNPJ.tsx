"use client";

// Ficha do fornecedor: só fatos de fontes públicas, cada bloco com link para a
// origem. Sem pontuação nem juízo. A coincidência de nome entre sócio e
// servidor aparece ao lado do sócio apenas para quem tem a senha da seção
// Coincidências de Nomes (dado cifrado, ver hooks/useDados.ts).

import Link from "next/link";
import type { Contrato, Cruzamento, Emenda, FichaEmpresa } from "@/hooks/useDados";
import { useAuth } from "@/lib/auth";
import { NOME_ENTE, formatBRLcheio } from "@/lib/config";

function digitos(s: string): string {
  return (s || "").replace(/\D/g, "");
}

export function formatarCNPJ(cnpj: string): string {
  const d = digitos(cnpj);
  if (d.length !== 14) return cnpj || "—";
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

function dataBR(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString("pt-BR");
}

// Contrato na fonte oficial, a partir do numeroControlePNCP
// ("{cnpjOrgao}-{tipo}-{sequencial}/{ano}").
export function urlPNCP(id: string): string | null {
  const [base, ano] = (id || "").split("/");
  const partes = (base || "").split("-");
  const seq = parseInt(partes[partes.length - 1], 10);
  if (!partes[0] || !ano || Number.isNaN(seq)) return null;
  return `https://pncp.gov.br/app/contratos/${partes[0]}/${ano}/${seq}`;
}

function norm(s: string): string {
  return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toUpperCase().trim();
}

// Link para a fonte oficial de um bloco ou de uma linha.
function Fonte({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="link-fonte text-xs">
      {children} <span aria-hidden>↗</span>
    </a>
  );
}

// Bloco do dossiê: rótulo, contagem opcional e a fonte sempre à vista no topo.
function Bloco({
  titulo,
  contagem,
  fonte,
  children,
}: {
  titulo: string;
  contagem?: number;
  fonte?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="cartao overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-tinta-900/10 bg-papel-50 px-4 py-3 sm:px-5">
        <h3 className="eyebrow flex items-center gap-2 !text-tinta-700">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-carmim-500" aria-hidden />
          {titulo}
          {contagem !== undefined && (
            <span className="numero rounded-full bg-tinta-900/5 px-2 py-0.5 text-[11px] tracking-normal text-tinta-600">
              <span className="sr-only">(</span>
              {contagem.toLocaleString("pt-BR")}
              <span className="sr-only">)</span>
            </span>
          )}
        </h3>
        {fonte && (
          <p className="text-xs text-tinta-500">
            <span className="mr-1 font-mono text-[10px] uppercase tracking-wider">Fonte</span>
            {fonte}
          </p>
        )}
      </div>
      <div className="px-4 py-4 sm:px-5">{children}</div>
    </section>
  );
}

// Par rótulo/valor. `numero` põe o valor em mono tabular.
function Campo({
  rotulo,
  valor,
  numero = false,
}: {
  rotulo: string;
  valor: React.ReactNode;
  numero?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="font-mono text-[10px] font-medium uppercase tracking-wider text-tinta-500">{rotulo}</dt>
      <dd className={`mt-1 break-words text-sm leading-snug text-tinta-950 ${numero ? "numero" : ""}`}>
        {valor || "—"}
      </dd>
    </div>
  );
}

export default function FichaCNPJ({
  cnpj,
  nome,
  ficha,
  contratos,
  emendas,
  cruzamentos,
}: {
  cnpj: string;
  nome: string;
  ficha?: FichaEmpresa;
  contratos: Contrato[];
  emendas: Emenda[];
  cruzamentos: Cruzamento[];
}) {
  const { senha } = useAuth();
  const d = digitos(cnpj);
  const urlReceita = `https://www.consultacnpj.com/cnpj/${d}`;
  const totalContratos = contratos.reduce((s, c) => s + (c.valor || 0), 0);

  // Servidores com nome igual a cada sócio (só existe com senha).
  const servidoresPorSocio = new Map<string, Cruzamento[]>();
  for (const cz of cruzamentos) {
    if (digitos(cz.cnpj) !== d) continue;
    const k = norm(cz.socio);
    const lista = servidoresPorSocio.get(k) ?? [];
    // Um cruzamento por contrato: mostra cada servidor uma vez só.
    if (!lista.some((x) => norm(x.servidor) === norm(cz.servidor) && x.orgao === cz.orgao)) {
      servidoresPorSocio.set(k, [...lista, cz]);
    }
  }

  return (
    // sticky + largura da janela: a ficha fica visível mesmo quando a tabela
    // que a contém é mais larga que a tela (rolagem horizontal).
    <div className="sticky left-0 w-full max-w-[calc(100vw-2.5rem)] space-y-4 bg-papel-100 p-3 text-left text-sm font-normal text-tinta-700 sm:p-5 lg:max-w-[70rem]">
      {/* Capa do dossiê: quem é e quanto recebeu em contratos de cultura */}
      <div className="cartao-escuro relative overflow-hidden">
        <div className="faixa-tricolor" aria-hidden />
        <div className="azulejo pointer-events-none absolute inset-0 opacity-[0.04]" aria-hidden />
        <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
          <div className="min-w-0">
            <p className="eyebrow !text-ouro-300">Ficha do CNPJ</p>
            <p className="mt-2 break-words font-display text-xl font-semibold leading-tight text-white sm:text-2xl">
              {ficha?.razao_social || nome || "—"}
            </p>
            <p className="numero mt-1.5 text-xs text-tinta-300">{formatarCNPJ(cnpj)}</p>
          </div>
          <div className="shrink-0 sm:text-right">
            <p className="eyebrow !text-tinta-400">Total em contratos de cultura</p>
            <p className="numero mt-1.5 text-lg font-semibold text-white sm:text-xl">
              {formatBRLcheio(totalContratos)}
            </p>
          </div>
        </div>
      </div>

      <Bloco titulo="Dados cadastrais" fonte={<Fonte href={urlReceita}>Receita Federal</Fonte>}>
        {ficha ? (
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Campo rotulo="Razão social" valor={ficha.razao_social || nome} />
            <Campo rotulo="CNPJ" valor={formatarCNPJ(cnpj)} numero />
            <Campo rotulo="Natureza jurídica" valor={ficha.natureza_juridica} />
            <Campo rotulo="Abertura" valor={dataBR(ficha.abertura)} numero />
            <Campo rotulo="Situação cadastral" valor={ficha.situacao} />
            <Campo rotulo="Porte" valor={[ficha.porte, ficha.mei ? "MEI" : ""].filter(Boolean).join(" · ")} />
            <Campo
              rotulo="Capital social declarado"
              valor={ficha.capital_social > 0 ? formatBRLcheio(ficha.capital_social) : "—"}
              numero
            />
            <Campo rotulo="Total em contratos de cultura" valor={formatBRLcheio(totalContratos)} numero />
            <Campo rotulo="Atividade principal (CNAE)" valor={ficha.cnae} />
          </dl>
        ) : (
          <p className="text-tinta-500">
            Cadastro não disponível na consulta. Confira direto na fonte.
          </p>
        )}
      </Bloco>

      <Bloco
        titulo="Sócios e dirigentes"
        contagem={ficha?.socios.length ?? 0}
        fonte={<Fonte href={urlReceita}>Quadro societário — Receita Federal</Fonte>}
      >
        {ficha && ficha.socios.length > 0 ? (
          <ul className="-my-3 divide-y divide-tinta-900/5">
            {ficha.socios.map((s) => {
              const servidores = servidoresPorSocio.get(norm(s.nome)) ?? [];
              return (
                <li key={s.nome} className="py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <span className="font-semibold text-tinta-950">{s.nome}</span>
                    <span className="text-xs text-tinta-500">
                      {[s.qualificacao, s.desde ? `desde ${dataBR(s.desde)}` : ""]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>
                  {/* Linha neutra: tinta sobre papel, só um filete ouro discreto */}
                  {servidores.map((sv) => (
                    <p
                      key={sv.servidor + sv.orgao}
                      className="mt-2 rounded-r-lg border-l-2 border-ouro-500/60 bg-papel-50 px-3 py-2 text-xs leading-relaxed text-tinta-700"
                    >
                      {sv.exato
                        ? "Nome igual ao de servidor público: "
                        : "Mesmos sobrenomes, na mesma ordem, de servidor público: "}
                      <strong className="font-semibold text-tinta-950">{sv.servidor}</strong>
                      {sv.orgao ? ` — ${sv.orgao}` : ""}
                      {sv.cargo ? `, ${sv.cargo}` : ""}
                      {sv.situacao === "exonerado" ? " (ex-servidor)" : ""}.{" "}
                      {sv.fonte?.includes("Diário Oficial") ? (
                        <Fonte href="https://queridodiario.ok.org.br/">{sv.fonte}</Fonte>
                      ) : (
                        <Fonte href="https://www.transparencia.ma.gov.br/app/v2/servidores">
                          {sv.fonte || "Portal da Transparência do Maranhão"}
                        </Fonte>
                      )}{" "}
                      <span className="text-tinta-500">
                        {sv.exato
                          ? "Nome igual não confirma que é a mesma pessoa."
                          : "Sobrenome igual não confirma parentesco."}
                      </span>
                    </p>
                  ))}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-tinta-500">Quadro societário não informado na fonte.</p>
        )}
        {!senha && ficha && ficha.socios.length > 0 && (
          <p className="mt-6 border-t border-tinta-900/5 pt-3 text-xs leading-relaxed text-tinta-500">
            A comparação dos nomes com a base de servidores públicos fica em{" "}
            <Link href="/cruzamentos" className="link-fonte">
              Coincidências de Nomes
            </Link>{" "}
            (acesso com senha).
          </p>
        )}
      </Bloco>

      {ficha && ficha.sancoes.length > 0 && (
        <Bloco
          titulo="Sanções registradas"
          contagem={ficha.sancoes.length}
          fonte={
            <Fonte href="https://portaldatransparencia.gov.br/sancoes/consulta">
              CEIS/CNEP — CGU
            </Fonte>
          }
        >
          <ul className="-my-2.5 divide-y divide-tinta-900/5">
            {ficha.sancoes.map((s, i) => (
              <li key={i} className="py-2.5 leading-relaxed text-tinta-800">
                {[s.fonte, s.tipo, s.orgao].filter(Boolean).join(" · ")}
                <span className="numero text-xs text-tinta-600">
                  {s.data_inicio ? ` — de ${dataBR(s.data_inicio)}` : ""}
                  {s.data_fim ? ` até ${dataBR(s.data_fim)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </Bloco>
      )}

      <Bloco
        titulo="Contratos de cultura"
        contagem={contratos.length}
        fonte={<Fonte href="https://pncp.gov.br/app/contratos">PNCP</Fonte>}
      >
        <ul className="-my-2.5 divide-y divide-tinta-900/5">
          {[...contratos]
            .sort((a, b) => (b.valor || 0) - (a.valor || 0))
            .map((c) => {
              const url = urlPNCP(c.id);
              return (
                <li
                  key={c.id}
                  className="grid gap-x-4 gap-y-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto_7.5rem] sm:items-baseline"
                >
                  <span className="min-w-0 truncate text-tinta-800" title={c.objeto}>
                    <span className="font-semibold text-tinta-950">{NOME_ENTE[c.ente] ?? c.ente}</span>
                    {" · "}
                    <span className="numero text-xs text-tinta-500">{dataBR(c.data_publicacao)}</span>
                    {" · "}
                    {c.objeto}
                  </span>
                  <span className="numero whitespace-nowrap font-semibold text-tinta-950 sm:text-right">
                    {formatBRLcheio(c.valor)}
                  </span>
                  <span className="sm:text-right">{url && <Fonte href={url}>ver no PNCP</Fonte>}</span>
                </li>
              );
            })}
        </ul>
      </Bloco>

      {emendas.length > 0 && (
        <Bloco
          titulo="Emendas parlamentares recebidas"
          contagem={emendas.length}
          fonte={<Fonte href="https://transparencia.ma.gov.br/app/v2/emendasestaduais">Portal da Transparência do MA</Fonte>}
        >
          <ul className="-my-2.5 divide-y divide-tinta-900/5">
            {emendas.map((e) => (
              <li
                key={e.id}
                className="grid gap-x-4 gap-y-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline"
              >
                <span className="min-w-0 text-tinta-800">
                  <span className="numero text-xs text-tinta-500">{e.ano}</span>
                  {" · "}
                  <span className="font-semibold text-tinta-950">{e.parlamentar}</span>
                  {" · "}
                  {e.objeto || e.subfuncao}
                </span>
                <span className="numero text-xs font-semibold text-tinta-950 sm:whitespace-nowrap sm:text-right sm:text-sm">
                  {formatBRLcheio(e.valor_empenhado)} empenhado · {formatBRLcheio(e.valor_pago)} pago
                </span>
              </li>
            ))}
          </ul>
        </Bloco>
      )}
    </div>
  );
}
