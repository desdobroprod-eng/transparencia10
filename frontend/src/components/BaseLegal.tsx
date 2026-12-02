import Link from "next/link";

/**
 * Bloco "Base legal" — sempre visível, em linguagem clara para o cidadão.
 * Explica POR QUE o cruzamento sócio × servidor é fiscalizado, citando a lei,
 * sempre em abstrato e com a ressalva de que não afirma irregularidade.
 *
 * `compacto` reduz o texto para uso em espaços menores.
 */
export default function BaseLegal({ compacto = false }: { compacto?: boolean }) {
  return (
    <section
      aria-label="Base legal do cruzamento sócio e servidor"
      className="cartao overflow-hidden text-left"
    >
      {/* Cabeçalho */}
      <div className="relative border-b border-tinta-900/10 bg-cobalto-50 px-5 py-5 sm:px-8 sm:py-6">
        <span className="absolute inset-y-0 left-0 w-1 bg-cobalto-500" aria-hidden />
        <p className="eyebrow !text-cobalto-600">Base legal</p>
        <h2 className="mt-2 font-display text-xl font-semibold leading-snug tracking-tight text-tinta-950 sm:text-2xl">
          Por que isto é fiscalizado? A lei explica.
        </h2>
        <p className="mt-1.5 text-sm text-tinta-600">
          Servidor público e contrato com a Administração têm limites legais claros.
        </p>
      </div>

      {/* Corpo */}
      <div className="px-5 py-6 sm:px-8 sm:py-8">
        <p className="max-w-3xl text-sm leading-relaxed text-tinta-700 sm:text-[15px]">
          Um servidor público pode investir e ser sócio de uma empresa. Mas a lei
          impõe dois limites importantes — e é por isso que comparar os nomes de
          sócios com os de servidores ajuda o cidadão a saber o que merece um
          olhar mais atento:
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="cartao-plano p-5">
            <p className="numero text-xs font-medium text-cobalto-500" aria-hidden>
              01
            </p>
            <p className="mt-2 font-display text-lg font-semibold leading-snug text-tinta-950">
              <span className="sr-only">1. </span>Pode ser sócio, não pode administrar
            </p>
            <p className="mt-2 text-sm leading-relaxed text-tinta-600">
              O servidor pode ser acionista, cotista ou sócio investidor, mas{" "}
              <strong className="font-semibold text-tinta-900">não pode gerenciar ou administrar</strong> a empresa
              (art. 117 da Lei nº 8.112/1990 e estatutos equivalentes). Por isso
              também não pode ser MEI, Empresário Individual (EI) nem Sociedade
              Limitada Unipessoal (SLU).
            </p>
          </div>
          <div className="cartao-plano p-5">
            <p className="numero text-xs font-medium text-cobalto-500" aria-hidden>
              02
            </p>
            <p className="mt-2 font-display text-lg font-semibold leading-snug text-tinta-950">
              <span className="sr-only">2. </span>Não pode contratar com a própria esfera
            </p>
            <p className="mt-2 text-sm leading-relaxed text-tinta-600">
              O art. 14 da Lei nº 14.133/2021 (Nova Lei de Licitações){" "}
              <strong className="font-semibold text-tinta-900">proíbe</strong> que o agente público participe, direta ou
              indiretamente, como licitante ou contratado do próprio órgão.
              Fornecer à Administração da mesma esfera pode gerar{" "}
              <strong className="font-semibold text-tinta-900">conflito de interesses</strong>.
            </p>
          </div>
        </div>

        {!compacto && (
          <p className="mt-6 max-w-3xl border-l-2 border-cobalto-500/40 pl-4 text-sm leading-relaxed text-tinta-700">
            A saída prevista em lei: o servidor que é sócio deve afastar-se da
            gestão e transferir a administração a outra pessoa antes de a empresa
            contratar com o poder público.
          </p>
        )}

        {/* Ressalva — sempre acompanha a menção à lei */}
        <div className="aviso mt-6">
          <p>
            <strong className="font-semibold text-tinta-950">Importante:</strong> uma coincidência de nome{" "}
            <strong className="font-semibold text-tinta-950">não prova</strong> que isso aconteceu. O portal não afirma que
            houve irregularidade em nenhum caso — apenas mostra o que, segundo a
            lei, merece ser verificado. Confirmar identidade (CPF) e quem
            administra a empresa cabe aos órgãos de controle (TCE-MA, CGU, MPF).{" "}
            <Link href="/metodologia" className="link-fonte">
              Ver metodologia completa
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
