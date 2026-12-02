"use client";

const BASE = "/transparencia10";

/**
 * Quadro com vídeo de fundo (Tambor de Crioula do Maranhão): mudo, em loop e
 * com autoplay. Fica enquadrado na largura da página, com cantos arredondados;
 * a camada escura garante a leitura do texto. Fonte CC BY 3.0 (TVNBR), com
 * crédito exibido.
 */
export default function VideoCultural() {
  return (
    <section className="mx-auto w-full max-w-pagina px-4 sm:px-6">
      <div className="relative isolate overflow-hidden rounded-3xl bg-tinta-950 shadow-elevado">
        {/* Vídeo de fundo */}
        <video
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={`${BASE}/cultura/video/tambor-poster.jpg`}
          aria-hidden="true"
        >
          <source src={`${BASE}/cultura/video/tambor.webm`} type="video/webm" />
          <source src={`${BASE}/cultura/video/tambor.mp4`} type="video/mp4" />
        </video>

        {/* Camada escura para contraste */}
        <div className="absolute inset-0 bg-gradient-to-t from-tinta-950 via-tinta-950/60 to-tinta-950/75" />
        <div className="faixa-tricolor absolute inset-x-0 top-0" aria-hidden />

        {/* Conteúdo */}
        <div className="relative flex min-h-[70vh] flex-col justify-end px-6 py-12 text-papel-100 sm:min-h-[36rem] sm:px-14 sm:py-16">
          <p className="eyebrow flex items-center gap-2 !text-ouro-300">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-ouro-500" aria-hidden />
            Tambor de Crioula · Maranhão
          </p>
          <h2 className="mt-4 max-w-4xl font-display text-3xl font-semibold leading-[1.1] tracking-tight text-white sm:text-5xl">
            Cada real mal aplicado é uma saia que deixa de rodar,
            <br className="hidden sm:block" />{" "}
            <span className="italic text-ouro-300">um tambor que deixa de soar.</span>
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
            O dinheiro público da cultura sustenta a festa, o ofício e a memória do
            povo. Fiscalizar é proteger o que faz o Maranhão ser o Maranhão.
          </p>
          <p className="mt-8 max-w-3xl border-t border-white/15 pt-4 font-mono text-[10px] leading-relaxed text-white/65 sm:text-[11px]">
            Vídeo:{" "}
            <a
              href="https://commons.wikimedia.org/wiki/File:Patrim%C3%B4nio_Cultural_do_Brasil,_Tambor_de_Crioula_do_Maranh%C3%A3o_envolve_dan%C3%A7a,_canto_e_percuss%C3%A3o.webm"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-ouro-500/60 underline-offset-2 transition hover:text-white"
            >
              “Tambor de Crioula do Maranhão”
            </a>{" "}
            por <strong className="font-semibold">TVNBR</strong>, licenciado sob{" "}
            <a
              href="https://creativecommons.org/licenses/by/3.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-ouro-500/60 underline-offset-2 transition hover:text-white"
            >
              CC BY 3.0
            </a>
            , via Wikimedia Commons. Trecho recortado.
          </p>
        </div>
      </div>
    </section>
  );
}
