import type { ReactNode } from "react";

// Cartão de número-chave. `destaque` usa fundo escuro para o indicador principal.
export default function KpiCard({
  rotulo,
  valor,
  detalhe,
  destaque = false,
  cor = "carmim",
}: {
  rotulo: string;
  valor: ReactNode;
  detalhe?: ReactNode;
  destaque?: boolean;
  cor?: "carmim" | "cobalto" | "ouro";
}) {
  const barra = { carmim: "bg-carmim-500", cobalto: "bg-cobalto-500", ouro: "bg-ouro-500" }[cor];
  return (
    <div className={`relative overflow-hidden p-5 sm:p-6 ${destaque ? "cartao-escuro" : "cartao"}`}>
      <span className={`absolute inset-y-0 left-0 w-1 ${barra}`} aria-hidden />
      <p className={`eyebrow ${destaque ? "!text-tinta-400" : ""}`}>{rotulo}</p>
      <p className={`numero mt-3 text-2xl font-semibold sm:text-[1.75rem] ${destaque ? "text-white" : "text-tinta-950"}`}>
        {valor}
      </p>
      {detalhe ? (
        <p className={`mt-2 text-xs leading-snug ${destaque ? "text-tinta-400" : "text-tinta-500"}`}>{detalhe}</p>
      ) : null}
    </div>
  );
}
