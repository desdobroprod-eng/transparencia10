import Link from "next/link";
import { LogoIcon } from "@/components/Logo";

const FONTES = [
  ["PNCP", "https://pncp.gov.br"],
  ["Portal da Transparência do Maranhão", "https://www.transparencia.ma.gov.br"],
  ["SICONFI / Tesouro Nacional", "https://siconfi.tesouro.gov.br"],
  ["CGU (CEIS e CNEP)", "https://portaldatransparencia.gov.br"],
  ["TCE-MA", "https://www.tce.ma.gov.br/portaltransparencia/"],
  ["Receita Federal, via BrasilAPI", "https://brasilapi.com.br"],
];

export default function Rodape() {
  return (
    <footer className="relative mt-20 overflow-hidden bg-tinta-950 text-tinta-300">
      <div className="azulejo pointer-events-none absolute inset-0 opacity-[0.035]" aria-hidden />
      <div className="faixa-tricolor" aria-hidden />
      <div className="relative mx-auto grid max-w-pagina gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="rounded-lg bg-papel-100 p-1">
              <LogoIcon size={26} />
            </span>
            <span className="font-display text-lg font-semibold text-white">Transparência Cultural</span>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed">
            O portal organiza <strong className="text-white">registros públicos</strong> com a fonte de cada um.
            As informações <strong className="text-white">não constituem acusação</strong>; qualquer conclusão
            depende de verificação pelos órgãos competentes (TCE-MA, CGU, MPF). Nome igual não confirma
            que é a mesma pessoa.
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed">
            <strong className="text-white">Canal de retificação:</strong> se você ou sua empresa foram
            citados e identificou erro, ou deseja exercer seus direitos (LGPD, Lei 13.709/2018), escreva para{" "}
            <a href="mailto:contato@10dobroprod.com.br" className="text-ouro-300 underline underline-offset-2">
              contato@10dobroprod.com.br
            </a>
            . Pedidos são analisados em até 7 dias úteis, com correção ou remoção imediata em caso de erro comprovado.
          </p>
        </div>

        <div>
          <p className="eyebrow !text-tinta-400">Fontes oficiais</p>
          <ul className="mt-4 space-y-2 text-sm">
            {FONTES.map(([nome, url]) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="transition hover:text-white">
                  {nome} <span aria-hidden>↗</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow !text-tinta-400">Portal</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/inicio" className="transition hover:text-white">Sobre o portal</Link></li>
            <li><Link href="/metodologia" className="transition hover:text-white">Metodologia</Link></li>
            <li><Link href="/fiscalize" className="transition hover:text-white">Missão Patrimônio</Link></li>
            <li>
              <a href="https://github.com/desdobroprod-eng/transparencia10" target="_blank" rel="noopener noreferrer" className="transition hover:text-white">
                Código aberto no GitHub <span aria-hidden>↗</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-pagina flex-col gap-2 px-4 py-5 text-xs text-tinta-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Portal Transparência Cultural do Brasil · código AGPL-3.0 · dados CC BY-NC 4.0</p>
          <p>
            Criado por Ben-Hur Real Figueiró ·{" "}
            <a href="https://10dobroprod.com.br" target="_blank" rel="noopener noreferrer" className="text-tinta-200 transition hover:text-white">
              10Dobro Prod
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
