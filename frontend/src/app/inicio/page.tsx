"use client";

import { useEffect, useState } from "react";
import CountUp from "@/components/landing/CountUp";
import BlurText from "@/components/landing/BlurText";
import ScrollReveal from "@/components/landing/ScrollReveal";
import SpotlightCard from "@/components/landing/SpotlightCard";
import GaleriaCultural, {
  type FotoCultural,
} from "@/components/landing/GaleriaCultural";
import VideoCultural from "@/components/landing/VideoCultural";
import { LogoIcon } from "@/components/Logo";
import BaseLegal from "@/components/BaseLegal";
import creditosData from "../../../public/cultura/CREDITOS.json";

// As fontes (Fraunces, Inter, JetBrains Mono) já vêm do globals.css.
const BASE = "/transparencia10";
// ?painel=1 sinaliza entrada intencional no painel — a raiz "nua" segue
// redirecionando para a landing pública; com o parâmetro, mostra o portão.
const PAINEL = "/transparencia10/?painel=1";

const FISCALIZE = "/transparencia10/fiscalize/";

// ── Créditos das imagens (lidos de public/cultura/CREDITOS.json) ────────────
interface Credito {
  arquivo: string;
  titulo: string;
  autor: string;
  licenca: string;
  fonte: string;
}
const creditos = (creditosData as { creditos: Credito[] }).creditos;
const creditoDe = (arquivo: string) =>
  creditos.find((c) => c.arquivo === arquivo);

// Manifestações culturais destacadas na galeria.
const FOTOS_GALERIA: FotoCultural[] = [
  {
    arquivo: "bumba-1.jpg",
    manifestacao: "Bumba meu boi",
    legenda: "Pandeirões do Bumba meu Boi do Maranhão.",
    autor: creditoDe("bumba-1.jpg")?.autor ?? "",
    licenca: creditoDe("bumba-1.jpg")?.licenca ?? "",
  },
  {
    arquivo: "tambor-1.jpg",
    manifestacao: "Tambor de Crioula",
    legenda: "Roda de Tambor de Crioula do Maranhão.",
    autor: creditoDe("tambor-1.jpg")?.autor ?? "",
    licenca: creditoDe("tambor-1.jpg")?.licenca ?? "",
  },
  {
    arquivo: "cacuria-1.jpg",
    manifestacao: "Cacuriá",
    legenda: "Dança e tambores do Cacuriá.",
    autor: creditoDe("cacuria-1.jpg")?.autor ?? "",
    licenca: creditoDe("cacuria-1.jpg")?.licenca ?? "",
  },
  {
    arquivo: "bumba-2.jpg",
    manifestacao: "Bumba meu boi",
    legenda: "Brincantes e bordados do boi.",
    autor: creditoDe("bumba-2.jpg")?.autor ?? "",
    licenca: creditoDe("bumba-2.jpg")?.licenca ?? "",
  },
  {
    arquivo: "tambor-2.jpg",
    manifestacao: "Tambor de Crioula",
    legenda: "Casa do Tambor de Crioula.",
    autor: creditoDe("tambor-2.jpg")?.autor ?? "",
    licenca: creditoDe("tambor-2.jpg")?.licenca ?? "",
  },
  {
    arquivo: "cacuria-2.jpg",
    manifestacao: "Cacuriá",
    legenda: "Tambor do Cacuriá.",
    autor: creditoDe("cacuria-2.jpg")?.autor ?? "",
    licenca: creditoDe("cacuria-2.jpg")?.licenca ?? "",
  },
];

// ── Faixa de impacto ────────────────────────────────────────────────────────
// Fallback exibido até os JSONs do pipeline carregarem (2 KB); os valores
// reais vêm de meta.json + stats.json para a landing nunca ficar defasada.
const ESTATISTICAS_FALLBACK = [
  {
    valor: 1.5,
    decimals: 1,
    prefixo: "R$ ",
    sufixo: " bi",
    rotulo: "acompanhados em recursos públicos",
  },
  { valor: 1067, decimals: 0, prefixo: "", sufixo: "", rotulo: "contratos reunidos" },
  { valor: 6, decimals: 0, prefixo: "", sufixo: "", rotulo: "entes federativos" },
  {
    valor: 467,
    decimals: 0,
    prefixo: "",
    sufixo: "",
    rotulo: "fornecedores identificados",
  },
];

function useEstatisticas() {
  const [stats, setStats] = useState(ESTATISTICAS_FALLBACK);
  useEffect(() => {
    const BASE = "/transparencia10/data";
    Promise.all([
      fetch(`${BASE}/meta.json`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${BASE}/stats.json`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([meta, st]) => {
        if (!meta || !st) return;
        const entes = Object.keys(st.stats ?? {});
        const gasto = entes.reduce(
          (soma, k) => soma + (Number(st.stats[k]?.total_gasto) || 0),
          0,
        );
        setStats([
          {
            valor: Math.round((gasto / 1e9) * 10) / 10,
            decimals: 1,
            prefixo: "R$ ",
            sufixo: " bi",
            rotulo: "acompanhados em recursos públicos",
          },
          {
            valor: Number(meta.total_contratos) || ESTATISTICAS_FALLBACK[1].valor,
            decimals: 0,
            prefixo: "",
            sufixo: "",
            rotulo: "contratos reunidos",
          },
          {
            valor: entes.length || 6,
            decimals: 0,
            prefixo: "",
            sufixo: "",
            rotulo: "entes federativos",
          },
          {
            valor: Number(meta.total_fornecedores) || ESTATISTICAS_FALLBACK[3].valor,
            decimals: 0,
            prefixo: "",
            sufixo: "",
            rotulo: "fornecedores identificados",
          },
        ]);
      })
      .catch(() => {});
  }, []);
  return stats;
}

// ── O que fazemos ───────────────────────────────────────────────────────────
const O_QUE_FAZEMOS = [
  {
    titulo: "Reúne dados oficiais",
    texto:
      "Coletamos contratos, empenhos e fornecedores diretamente dos portais de transparência e diários oficiais dos entes públicos.",
  },
  {
    titulo: "Monta a ficha de cada fornecedor",
    texto:
      "Para cada CNPJ, reunimos os dados da Receita Federal, o quadro de sócios e dirigentes, os contratos e as emendas recebidas, cada um com link para a fonte.",
  },
  {
    titulo: "Cruza informações públicas",
    texto:
      "Comparamos os nomes de sócios com bases públicas de servidores e mostramos onde há nome igual, com a fonte de cada registro.",
  },
  {
    titulo: "Publica para o cidadão",
    texto:
      "Tudo fica disponível em painéis navegáveis, com a fonte de cada dado registrada para consulta e reuso.",
  },
];

// ── Como funciona ───────────────────────────────────────────────────────────
const PASSOS = [
  {
    n: "01",
    titulo: "Coleta de fontes oficiais",
    texto:
      "Buscamos dados em portais de transparência, diários oficiais e bases públicas de cada ente monitorado.",
  },
  {
    n: "02",
    titulo: "Análise e cruzamento",
    texto:
      "Padronizamos os registros, separamos o que é gasto com cultura e cruzamos fornecedores, sócios e emendas entre as bases.",
  },
  {
    n: "03",
    titulo: "Publicação para o cidadão",
    texto:
      "Organizamos os resultados em painéis abertos, com fonte linkada, para que qualquer pessoa possa conferir.",
  },
];

// Cabeçalho de seção: rótulo em mono, título em serifa e texto de apoio.
function TituloSecao({
  rotulo,
  titulo,
  children,
  escuro = false,
}: {
  rotulo: string;
  titulo: string;
  children?: React.ReactNode;
  escuro?: boolean;
}) {
  return (
    <ScrollReveal>
      <p className={`eyebrow flex items-center gap-2 ${escuro ? "!text-ouro-300" : ""}`}>
        <span
          className={`inline-block h-1.5 w-1.5 rounded-full ${escuro ? "bg-ouro-500" : "bg-carmim-500"}`}
          aria-hidden
        />
        {rotulo}
      </p>
      <h2
        className={`mt-3 max-w-3xl font-display text-3xl font-semibold leading-[1.08] tracking-tight sm:text-5xl ${
          escuro ? "text-white" : "text-tinta-950"
        }`}
      >
        {titulo}
      </h2>
      {children && (
        <p
          className={`mt-4 max-w-2xl text-base leading-relaxed sm:text-lg ${
            escuro ? "text-tinta-300" : "text-tinta-600"
          }`}
        >
          {children}
        </p>
      )}
    </ScrollReveal>
  );
}

const CONTEINER = "mx-auto w-full max-w-pagina px-4 sm:px-6";

export default function LandingInicio() {
  const ESTATISTICAS = useEstatisticas();
  const creditoHero = creditoDe("bumba-1.jpg");
  return (
    <div className="min-h-screen bg-papel-100 font-sans text-tinta-900 antialiased">
      {/* ╔══ HEADER PRÓPRIO ══╗ */}
      <header className="absolute inset-x-0 top-0 z-30">
        <div className="faixa-tricolor" aria-hidden />
        <div className={`${CONTEINER} flex items-center justify-between gap-3 py-4`}>
          <a
            href="#topo"
            className="flex min-w-0 items-center gap-2.5 text-white"
            aria-label="Transparência Cultural — início"
          >
            <LogoIcon size={30} />
            <span className="truncate font-display text-lg font-semibold tracking-tight">
              Transparência Cultural
            </span>
          </a>
          <nav aria-label="Atalhos" className="flex shrink-0 items-center gap-2">
            <a
              href={FISCALIZE}
              className="hidden rounded-full px-4 py-2 text-sm font-semibold text-ouro-300 transition hover:text-ouro-100 sm:inline-flex"
            >
              ◆ Missão Patrimônio
            </a>
            <a
              href={PAINEL}
              className="btn border border-white/25 !px-4 !py-2 text-white hover:border-white/60"
            >
              Ver o painel
            </a>
          </nav>
        </div>
      </header>

      {/* ╔══ HERO ══╗ */}
      <section id="topo" className="relative overflow-hidden bg-tinta-950 pb-36 pt-28 text-papel-100 sm:pt-36">
        <div className="azulejo pointer-events-none absolute inset-0 opacity-[0.04]" aria-hidden />
        <div
          className="pointer-events-none absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(circle, #C8102E 0%, transparent 65%)" }}
          aria-hidden
        />
        <div className={`${CONTEINER} relative grid items-center gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]`}>
          <div>
            <p className="eyebrow reveal-rise flex items-center gap-2 !text-ouro-300">
              <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-ouro-500" aria-hidden />
              Portal Transparência Cultural do Brasil
            </p>

            <h1 className="mt-5 font-display text-[clamp(2.5rem,6.4vw,5rem)] font-semibold leading-[1.02] tracking-tight text-white">
              <BlurText text="A cultura do Maranhão é pública." />
              <span className="mt-1 block italic text-ouro-300">
                <BlurText text="A fiscalização também." delay={520} />
              </span>
            </h1>

            <p className="reveal-rise-2 mt-6 max-w-xl text-base leading-relaxed text-tinta-300 sm:text-lg">
              Reunimos contratos, empresas e indicadores dos gastos públicos com
              cultura e organizamos tudo num painel aberto. Começando pelo
              Maranhão — para que o cidadão acompanhe, confira e cobre.
            </p>

            <div className="reveal-rise-3 mt-8 flex flex-wrap items-center gap-3">
              <a href={PAINEL} className="btn-primario">
                Explorar o painel →
              </a>
              <a
                href="#como-funciona"
                className="btn border border-white/20 text-white hover:border-white/50"
              >
                Como funciona
              </a>
            </div>
          </div>

          {/* Foto enquadrada, com crédito na legenda */}
          <figure className="reveal-rise-2 relative mx-auto w-full max-w-md lg:max-w-none">
            <div
              className="absolute -bottom-3 -right-3 h-full w-full rounded-3xl border border-ouro-500/40"
              aria-hidden
            />
            <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-elevado">
              <img
                src={`${BASE}/cultura/bumba-1.jpg`}
                alt="Pandeirões do Bumba meu Boi do Maranhão durante apresentação."
                className="aspect-[4/3] w-full object-cover lg:aspect-[4/5]"
                fetchPriority="high"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-tinta-950/90 to-transparent p-5 pt-16">
                <p className="font-display text-xl font-semibold text-white">Bumba meu boi</p>
                {creditoHero && (
                  <p className="mt-1 font-mono text-[10px] leading-relaxed text-white/70">
                    Imagem: {creditoHero.autor} — {creditoHero.licenca}, via Wikimedia Commons
                  </p>
                )}
              </figcaption>
            </div>
          </figure>
        </div>
      </section>

      {/* ╔══ FAIXA DE IMPACTO (CountUp) ══╗ */}
      <section id="numeros" aria-labelledby="numeros-titulo" className={`${CONTEINER} relative -mt-20 scroll-mt-8`}>
        <h2 id="numeros-titulo" className="eyebrow mb-4 !text-tinta-300">
          O que já está sob acompanhamento
        </h2>
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {ESTATISTICAS.map((e, i) => (
            <ScrollReveal key={e.rotulo} delay={i * 90} className="h-full">
              <div className="cartao relative flex h-full flex-col-reverse justify-end overflow-hidden p-5 sm:p-6">
                <span
                  className={`absolute inset-x-0 top-0 h-1 ${
                    ["bg-carmim-500", "bg-cobalto-500", "bg-ouro-500", "bg-tinta-900"][i % 4]
                  }`}
                  aria-hidden
                />
                <dt className="mt-3 text-sm leading-snug text-tinta-600">{e.rotulo}</dt>
                <dd className="numero text-[clamp(1.5rem,4.6vw,2.6rem)] font-semibold leading-none text-tinta-950">
                  <CountUp
                    to={e.valor}
                    decimals={e.decimals}
                    prefix={e.prefixo}
                    suffix={e.sufixo}
                    duration={2}
                  />
                </dd>
              </div>
            </ScrollReveal>
          ))}
        </dl>
      </section>

      {/* ╔══ O QUE FAZEMOS (SpotlightCard) ══╗ */}
      <section className="py-20 sm:py-28">
        <div className={CONTEINER}>
          <TituloSecao rotulo="O portal" titulo="O que fazemos">
            Trabalhamos só com dado público e fonte linkada. Mostramos os
            fatos como estão nos registros oficiais, para que qualquer pessoa
            confira na origem.
          </TituloSecao>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 sm:gap-6">
            {O_QUE_FAZEMOS.map((c, i) => (
              <ScrollReveal key={c.titulo} delay={i * 80} className="h-full">
                <SpotlightCard className="cartao h-full p-6 sm:p-8">
                  <span className="numero text-sm font-semibold text-carmim-500">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 font-display text-2xl font-semibold leading-snug tracking-tight text-tinta-950">
                    {c.titulo}
                  </h3>
                  <p className="mt-3 leading-relaxed text-tinta-600">{c.texto}</p>
                </SpotlightCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ╔══ FAIXA DE VÍDEO (TAMBOR DE CRIOULA) ══╗ */}
      <VideoCultural />

      {/* ╔══ GALERIA CULTURAL ══╗ */}
      <section className="relative mt-20 overflow-hidden bg-tinta-950 py-20 sm:mt-28 sm:py-28">
        <div className="azulejo pointer-events-none absolute inset-0 opacity-[0.04]" aria-hidden />
        <div className={`${CONTEINER} relative`}>
          <TituloSecao escuro rotulo="Patrimônio vivo" titulo="A cultura que esses recursos sustentam">
            Bumba meu boi, Tambor de Crioula e Cacuriá: manifestações que
            fazem do Maranhão um dos centros mais ricos da cultura popular
            brasileira. Fiscalizar é, antes de tudo, cuidar delas.
          </TituloSecao>

          <div className="mt-10">
            <GaleriaCultural fotos={FOTOS_GALERIA} />
          </div>
        </div>
      </section>

      {/* ╔══ COMO FUNCIONA ══╗ */}
      <section id="como-funciona" className="scroll-mt-8 py-20 sm:py-28">
        <div className={CONTEINER}>
          <TituloSecao rotulo="Método" titulo="Como funciona" />

          <ol className="mt-12 grid gap-4 md:grid-cols-3 md:gap-6">
            {PASSOS.map((p, i) => (
              <ScrollReveal key={p.n} delay={i * 100} as="li" className="h-full">
                <div className="cartao-plano h-full border-t-2 !border-t-cobalto-500 p-6 sm:p-7">
                  <span className="numero block text-4xl font-semibold leading-none text-cobalto-500 sm:text-5xl">
                    {p.n}
                  </span>
                  <h3 className="mt-5 font-display text-xl font-semibold leading-snug text-tinta-950">
                    {p.titulo}
                  </h3>
                  <p className="mt-2 leading-relaxed text-tinta-600">{p.texto}</p>
                </div>
              </ScrollReveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ╔══ BASE LEGAL (explicada para o público) ══╗ */}
      <section className="pb-20 sm:pb-28">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <ScrollReveal>
            <BaseLegal compacto />
          </ScrollReveal>
        </div>
      </section>

      {/* ╔══ CTA FINAL ══╗ */}
      <section className={`${CONTEINER} pb-20 sm:pb-28`}>
        <ScrollReveal>
          <div className="relative overflow-hidden rounded-3xl bg-tinta-950 px-6 py-14 text-papel-100 shadow-elevado sm:px-14 sm:py-20">
            <div className="azulejo pointer-events-none absolute inset-0 opacity-[0.05]" aria-hidden />
            <div
              className="pointer-events-none absolute -bottom-48 -right-32 h-[30rem] w-[30rem] rounded-full opacity-30 blur-3xl"
              style={{ background: "radial-gradient(circle, #C8102E 0%, transparent 65%)" }}
              aria-hidden
            />
            <div className="relative max-w-3xl">
              <p className="eyebrow flex items-center gap-2 !text-ouro-300">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-ouro-500" aria-hidden />
                Comece por aqui
              </p>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl">
                Os dados são públicos.{" "}
                <span className="italic text-ouro-300">Agora estão organizados.</span>
              </h2>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-tinta-300 sm:text-lg">
                Explore os contratos, as empresas e os cruzamentos por conta
                própria. Cada número leva à sua fonte oficial.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href={PAINEL} className="btn-primario">
                  Explorar o painel →
                </a>
                <a
                  href={FISCALIZE}
                  className="btn bg-ouro-500 text-tinta-950 hover:-translate-y-0.5 hover:bg-ouro-300"
                >
                  ◆ Missão Patrimônio
                </a>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ╔══ DISCLAIMER + CRÉDITOS + RODAPÉ ══╗ */}
      <footer className="bg-tinta-950 text-papel-100">
        <div className="faixa-tricolor" aria-hidden />
        <div className={`${CONTEINER} py-14`}>
          {/* Disclaimer */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <p className="eyebrow !text-ouro-300">Dado público, não acusação</p>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-tinta-300">
              Este portal reúne e organiza registros públicos, com link para a
              fonte de cada um. Não faz juízo sobre pessoas ou empresas. Nome
              igual não confirma que se trata da mesma pessoa, e qualquer
              conclusão depende de verificação documental pelos órgãos
              competentes.
            </p>
          </div>

          {/* Créditos das imagens */}
          <div className="mt-10">
            <h3 className="eyebrow !text-tinta-400">Créditos das imagens</h3>
            <ul className="mt-4 grid gap-x-8 gap-y-2 text-sm text-tinta-300 sm:grid-cols-2">
              {creditos.map((c) => (
                <li key={c.arquivo}>
                  <a
                    href={c.fonte}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-white/20 underline-offset-2 transition hover:text-white hover:decoration-white/60"
                  >
                    Imagem: {c.autor} — {c.licenca}, via Wikimedia Commons
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Linha final */}
          <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 font-mono text-xs leading-relaxed text-tinta-400 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © 2026 10Dobro Prod · Portal Transparência Cultural do Brasil
            </p>
            <p>
              Código sob licença AGPL-3.0 · Imagens sob licenças Creative
              Commons (CC BY / CC BY-SA)
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
