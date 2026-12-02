"use client";

// Aviso ético/jurídico obrigatório — fixo e visível no topo da página.
// Dado público, não acusação. Homonímia é possível.
export default function DisclaimerInvestigacao() {
  return (
    <div role="note" aria-labelledby="aviso-legal-titulo" className="aviso relative overflow-hidden !p-0">
      <span className="absolute inset-y-0 left-0 w-1 bg-ouro-500" aria-hidden />
      <div className="px-5 py-5 sm:px-8 sm:py-6">
        <p className="eyebrow flex items-center gap-2 !text-tinta-700">
          <span aria-hidden className="text-ouro-600">◆</span>
          Aviso legal
        </p>
        <p
          id="aviso-legal-titulo"
          className="mt-2 font-display text-lg font-semibold leading-snug text-tinta-950 sm:text-xl"
        >
          Comparação de nomes entre bases públicas — não é acusação e não identifica pessoas
        </p>
        <p className="mt-3 max-w-4xl text-sm leading-relaxed text-tinta-800">
          Este painel cruza <strong className="font-semibold">nomes</strong> que aparecem em bases públicas
          (quadro societário da Receita Federal × folha de servidores estaduais do
          Maranhão). O sistema{" "}
          <strong className="font-semibold text-tinta-950">
            não confirma que se trata da mesma pessoa — não há checagem de CPF.
            Coincidência ou semelhança de nome é comum e não significa parentesco,
            sociedade oculta ou qualquer irregularidade.
          </strong>{" "}
          Nenhuma das pessoas citadas é acusada de conduta ilícita. A verificação de
          identidade e de eventual irregularidade compete exclusivamente aos órgãos de
          controle (TCE-MA, CGU, MPF). Se você é uma das pessoas citadas e deseja
          esclarecer ou corrigir, use o canal de retificação no rodapé.
        </p>
      </div>
    </div>
  );
}
