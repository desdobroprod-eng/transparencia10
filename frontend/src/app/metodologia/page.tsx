"use client";

import type { ReactNode } from "react";
import { useDados } from "@/hooks/useDados";
import CabecalhoPagina from "@/components/ui/CabecalhoPagina";

function formatarData(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

const fontes = [
  {
    nome: "PNCP — Portal Nacional de Contratações Públicas",
    url: "https://pncp.gov.br",
    uso: "Contratos públicos, filtrados pelo CNPJ de cada órgão.",
  },
  {
    nome: "Portal da Transparência do Maranhão",
    url: "https://www.transparencia.ma.gov.br",
    uso: "Empenhos da execução da SECMA e do FUNDECMA, além da base de servidores estaduais.",
  },
  {
    nome: "SICONFI / Tesouro Nacional",
    url: "https://siconfi.tesouro.gov.br",
    uso: "Execução orçamentária da função Cultura (função 13).",
  },
  {
    nome: "Receita Federal (via BrasilAPI)",
    url: "https://brasilapi.com.br",
    uso: "Quadro societário (sócios), data de abertura e situação cadastral de CNPJ.",
  },
];

const ficha = [
  {
    nome: "Dados cadastrais",
    fonte: "Receita Federal (via BrasilAPI)",
    desc: "Razão social, natureza jurídica, data de abertura, situação cadastral, porte, capital social declarado e atividade principal (CNAE).",
  },
  {
    nome: "Sócios e dirigentes",
    fonte: "Quadro societário (QSA) — Receita Federal",
    desc: "Nome, qualificação (sócio-administrador, presidente, diretor etc.) e data de entrada de cada pessoa no quadro da empresa ou entidade.",
  },
  {
    nome: "Contratos de cultura",
    fonte: "PNCP",
    desc: "Cada contrato do fornecedor com os entes monitorados, com valor, data, número de retificações e link para o registro no PNCP.",
  },
  {
    nome: "Emendas parlamentares recebidas",
    fonte: "Portal da Transparência do Maranhão",
    desc: "Emendas de cultura em que o fornecedor aparece como favorecido, com parlamentar, objeto e valores empenhado e pago.",
  },
  {
    nome: "Sanções",
    fonte: "CEIS/CNEP — Controladoria-Geral da União",
    desc: "Registro do fornecedor em cadastros de empresas sancionadas, quando houver, com órgão e período.",
  },
  {
    nome: "Nome igual ao de servidor público (acesso com senha)",
    fonte: "Portal da Transparência do Maranhão e Diário Oficial de São Luís",
    desc: "Ao lado de cada sócio, indica servidor com nome completo idêntico ou com os mesmos sobrenomes na mesma ordem. Nome igual não confirma que é a mesma pessoa.",
  },
];

// Seções da página, na ordem de leitura. O índice lateral e a numeração saem daqui.
const SECOES = [
  { id: "o-que-e", titulo: "O que é" },
  { id: "fontes", titulo: "Fontes de dados" },
  { id: "recorte", titulo: "Como funciona o recorte de Cultura" },
  { id: "excluidos", titulo: "Contratos excluídos manualmente" },
  { id: "ficha", titulo: "O que aparece na ficha do fornecedor" },
  { id: "fundamento", titulo: "Fundamento legal do cruzamento sócio × servidor" },
  { id: "limitacoes", titulo: "Limitações e ressalvas" },
  { id: "aviso-legal", titulo: "Aviso legal" },
];

const PARAGRAFO = "text-base leading-[1.75] text-tinta-700 sm:text-[17px]";

// Seção numerada: rótulo em mono, título em serifa e âncora para o índice.
function Secao({
  id,
  numero,
  titulo,
  children,
}: {
  id: string;
  numero: string;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-24 border-t border-tinta-900/10 pt-10 first:border-t-0 first:pt-0">
      <p className="eyebrow !text-carmim-600">{numero}</p>
      <h2 id={`${id}-titulo`} className="titulo-secao mt-2 sm:text-3xl">
        {titulo}
      </h2>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

// Lista com marcador em losango, no lugar do disco padrão.
function Lista({ children }: { children: ReactNode }) {
  return <ul className={`space-y-4 ${PARAGRAFO}`}>{children}</ul>;
}
function Item({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-[0.2em] shrink-0 text-xs text-carmim-500" aria-hidden>
        ◆
      </span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

export default function MetodologiaPage() {
  const { meta, loading } = useDados();

  const temExcluidos = !!meta?.contratos_excluidos && meta.contratos_excluidos.length > 0;
  // A seção de excluídos só existe quando há registros; a numeração acompanha.
  const secoes = SECOES.filter((s) => s.id !== "excluidos" || temExcluidos);
  const numero = (id: string) =>
    String(secoes.findIndex((s) => s.id === id) + 1).padStart(2, "0");
  const titulo = (id: string) => SECOES.find((s) => s.id === id)?.titulo ?? "";

  return (
    <div className="pagina">
      <CabecalhoPagina rotulo="Método e fontes" titulo={<>Metodologia &amp; Sobre</>}>
        Como o Portal Transparência Cultural do Brasil reúne, organiza e
        analisa os dados públicos de gastos com cultura no Maranhão.
      </CabecalhoPagina>

      {!loading && meta && (
        <dl className="cartao mt-8 grid grid-cols-2 divide-tinta-900/10 overflow-hidden sm:grid-cols-4 sm:divide-x">
          <div className="p-5">
            <dt className="eyebrow">Última coleta</dt>
            <dd className="numero mt-2 text-lg font-semibold text-tinta-950">
              {formatarData(meta.ultima_coleta)}
            </dd>
          </div>
          <div className="p-5">
            <dt className="eyebrow">Contratos</dt>
            <dd className="numero mt-2 text-lg font-semibold text-tinta-950">
              {meta.total_contratos?.toLocaleString("pt-BR") ?? "—"}
            </dd>
          </div>
          <div className="p-5">
            <dt className="eyebrow">Fornecedores</dt>
            <dd className="numero mt-2 text-lg font-semibold text-tinta-950">
              {meta.total_fornecedores?.toLocaleString("pt-BR") ?? "—"}
            </dd>
          </div>
          <div className="p-5">
            <dt className="eyebrow">Fonte</dt>
            <dd className="mt-2 text-sm font-semibold leading-snug text-tinta-950">
              {meta.fonte ?? "Dados públicos"}
            </dd>
          </div>
        </dl>
      )}

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:mt-14 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
        {/* Índice: cartão no topo no celular, coluna fixa no desktop */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav aria-label="Índice da página" className="cartao-plano p-5 lg:border-0 lg:bg-transparent lg:p-0">
            <p className="eyebrow">Nesta página</p>
            <ol className="mt-4 space-y-1 lg:border-l lg:border-tinta-900/10">
              {secoes.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="group -ml-px flex gap-3 rounded-lg py-1.5 text-sm leading-snug text-tinta-600 transition hover:text-carmim-600 lg:rounded-none lg:border-l lg:border-transparent lg:pl-4 lg:hover:border-carmim-500"
                  >
                    <span className="numero shrink-0 text-xs leading-5 text-tinta-400 group-hover:text-carmim-500">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {s.titulo}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className="max-w-3xl space-y-12">
          <Secao id="o-que-e" numero={numero("o-que-e")} titulo={titulo("o-que-e")}>
            <p className="font-display text-xl leading-relaxed text-tinta-800 sm:text-2xl sm:leading-relaxed">
              O Portal Transparência Cultural do Brasil acompanha os gastos com
              cultura das secretarias do Maranhão — Estado (SECMA), São Luís,
              Raposa, São José de Ribamar, Paço do Lumiar e Pinheiro. A plataforma
              reúne dados públicos de diferentes fontes oficiais, cruza essas
              informações e organiza tudo com link para a fonte de cada registro,
              para que o cidadão acompanhe para onde vai o dinheiro da cultura.
            </p>
          </Secao>

          <Secao id="fontes" numero={numero("fontes")} titulo={titulo("fontes")}>
            <p className={PARAGRAFO}>
              Todos os dados utilizados são públicos e obtidos de fontes oficiais. As
              principais são:
            </p>
            <div className="cartao overflow-hidden">
              <div className="overflow-x-auto">
                <table className="tabela-dados min-w-[30rem]">
                  <thead>
                    <tr>
                      <th scope="col">Fonte</th>
                      <th scope="col">O que fornece</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fontes.map((f) => (
                      <tr key={f.nome}>
                        <td className="w-2/5">
                          <a href={f.url} target="_blank" rel="noopener noreferrer" className="link-fonte">
                            {f.nome} ↗
                          </a>
                        </td>
                        <td className="leading-relaxed text-tinta-700">{f.uso}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Secao>

          <Secao id="recorte" numero={numero("recorte")} titulo={titulo("recorte")}>
            <p className={PARAGRAFO}>
              Nem todo contrato de um município é cultural. O recorte prioriza
              precisão: é melhor deixar de fora um caso duvidoso do que publicar
              obra ou serviço de outra área como gasto com cultura. A decisão segue
              esta ordem:
            </p>
            <ol className="cartao divide-y divide-tinta-900/10">
              {[
                <>
                  Objeto de obra urbana ou esporte (asfalto, pavimentação, iluminação
                  pública, drenagem, quadra ou espaço esportivo) fica <strong>fora</strong>,
                  qualquer que seja a secretaria.
                </>,
                <>
                  Contrato de secretaria exclusivamente de cultura ou de patrimônio
                  histórico <strong>entra</strong>, inclusive o custeio da própria pasta.
                </>,
                <>
                  Secretaria mista (por exemplo, &quot;Cultura, Esportes e Lazer&quot;)
                  só entra quando o objeto do contrato é cultural.
                </>,
                <>
                  Secretaria de outro setor (Saúde, Educação, Obras, Urbanismo,
                  Desporto…) fica <strong>fora</strong>.
                </>,
                <>
                  Unidade genérica (Prefeitura, Gabinete, Administração) entra quando o
                  objeto cita termo cultural inequívoco — show, apresentação artística,
                  festejo junino, carnaval, teatro, entre outros. As palavras são
                  comparadas inteiras, para que &quot;cultura&quot; não case com
                  &quot;puericultura&quot; nem &quot;teatro&quot; com o nome de uma rua.
                </>,
              ].map((regra, i) => (
                <li key={i} className="flex gap-4 p-5">
                  <span
                    className="numero flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tinta-950 text-sm font-semibold text-ouro-300"
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 text-[15px] leading-relaxed text-tinta-700 sm:text-base">
                    {regra}
                  </span>
                </li>
              ))}
            </ol>
          </Secao>

          {temExcluidos && meta?.contratos_excluidos && (
            <Secao id="excluidos" numero={numero("excluidos")} titulo={titulo("excluidos")}>
              <p className={PARAGRAFO}>
                Registros publicados no PNCP com erro comprovado são retirados do
                painel para não distorcer os totais. Cada exclusão fica
                listada aqui, com o motivo:
              </p>
              <ul className="cartao-plano divide-y divide-tinta-900/10">
                {meta.contratos_excluidos.map((x) => (
                  <li key={x.id} className="p-4 text-sm leading-relaxed text-tinta-700">
                    <code className="numero mr-1 break-all rounded-md bg-tinta-900/5 px-1.5 py-0.5 text-xs text-tinta-900">
                      {x.id}
                    </code>{" "}
                    — {x.motivo}
                  </li>
                ))}
              </ul>
            </Secao>
          )}

          <Secao id="ficha" numero={numero("ficha")} titulo={titulo("ficha")}>
            <p className={PARAGRAFO}>
              Cada fornecedor tem uma ficha, aberta pelo botão &quot;Ficha&quot; em
              Empresas ou pelo detalhe de um contrato. A ficha mostra apenas fatos
              dos registros oficiais, sem pontuação nem classificação, e cada
              bloco aponta para a fonte:
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {ficha.map((f) => (
                <div key={f.nome} className="cartao flex flex-col p-5">
                  <h3 className="font-display text-lg font-semibold leading-snug text-tinta-950">
                    {f.nome}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-tinta-700">{f.desc}</p>
                  <p className="mt-4 border-t border-tinta-900/10 pt-3 text-xs leading-relaxed text-cobalto-600">
                    <span className="eyebrow mr-1.5">Fonte:</span>
                    {f.fonte}
                  </p>
                </div>
              ))}
            </div>
          </Secao>

          <Secao id="fundamento" numero={numero("fundamento")} titulo={titulo("fundamento")}>
            <p className={PARAGRAFO}>
              Por que comparar sócios de empresas contratadas com servidores
              públicos? Porque a lei estabelece limites objetivos para a relação
              entre o agente público e contratos com a Administração. Em resumo:
            </p>
            <Lista>
              <Item>
                <strong>Servidor pode ser sócio, não administrador.</strong> Pela
                legislação (por exemplo, o art. 117 da Lei nº 8.112/1990, para
                federais), o servidor pode ser acionista, cotista ou sócio
                investidor, mas <strong>não pode exercer a gerência ou a
                administração</strong> de sociedade privada. Por isso fica
                impedido de figurar como administrador no contrato social e de ser
                MEI, Empresário Individual (EI) ou Sociedade Limitada Unipessoal
                (SLU).
              </Item>
              <Item>
                <strong>Vedação de contratar com a própria esfera.</strong> O
                art. 14 da Lei nº 14.133/2021 (Nova Lei de Licitações) veda
                expressamente a participação, direta ou indireta, de agente
                público do órgão contratante como licitante ou contratado. A
                contratação da Administração com empresa de servidor da mesma
                esfera pode configurar <strong>conflito de interesses</strong>.
              </Item>
              <Item>
                Para participar de licitações, o servidor sócio deve afastar-se da
                gestão da empresa e transferir a administração a terceiro,
                evitando contratos com o setor público para não incorrer em
                vedações previstas no estatuto de carreira.
              </Item>
            </Lista>
            <div className="nota !text-[15px]">
              <p>
                <strong>Como isso se aplica aqui:</strong> quando o nome de um sócio
                coincide com o de um servidor, esse é exatamente o cenário que a lei
                manda observar — e por isso o nome igual é <strong>mostrado ao lado
                do sócio, com a fonte</strong>. O portal <strong>não afirma</strong> que houve
                vedação, conflito de interesses ou irregularidade em nenhum caso
                concreto: a coincidência de nome não confirma identidade, e a
                verificação (inclusive de quem administra a empresa e de CPF)
                compete aos órgãos de controle.
              </p>
            </div>
          </Secao>

          <Secao id="limitacoes" numero={numero("limitacoes")} titulo={titulo("limitacoes")}>
            <p className={PARAGRAFO}>
              A transparência também exige honestidade sobre os limites da análise.
              Considere os seguintes pontos ao interpretar os resultados:
            </p>
            <Lista>
              <Item>
                A base de servidores cobre servidores <strong>estaduais</strong> do
                Maranhão e, quando disponível, servidores <strong>municipais</strong> dos
                municípios monitorados.
              </Item>
              <Item>
                A comparação por nome pode juntar pessoas diferentes (homonímia).
                Um <strong>nome completo idêntico</strong> é uma coincidência mais
                estreita; <strong>sobrenomes em comum</strong>, bem mais ampla.
              </Item>
              <Item>
                Os valores de contrato refletem o momento da{" "}
                <strong>assinatura</strong> e podem diferir do que foi efetivamente
                executado. O gasto do Estado é medido pelos empenhos.
              </Item>
              <Item>
                Alguns contratos têm objeto genérico e podem acabar escapando do
                recorte de cultura.
              </Item>
            </Lista>
          </Secao>

          <Secao id="aviso-legal" numero={numero("aviso-legal")} titulo={titulo("aviso-legal")}>
            <div className="aviso space-y-3 !text-[15px]">
              <p>
                O portal reúne <strong>registros públicos</strong> e mostra cada um
                com a fonte. As informações <strong>não constituem acusação</strong>{" "}
                nem comprovação de irregularidade. Qualquer conclusão depende de
                verificação documental pelos órgãos competentes — como o TCE-MA, a
                CGU e o MPF.
              </p>
              <p>
                Encontrou uma informação incorreta ou deseja contestar um registro?
                Entre em contato conosco para solicitar correção. Avaliaremos todos os
                pedidos e atualizaremos os dados quando cabível.
              </p>
            </div>
          </Secao>
        </article>
      </div>
    </div>
  );
}
