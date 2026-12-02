"use client";

import { useState } from "react";

const BASE = "/transparencia10";

export interface FotoCultural {
  arquivo: string;
  manifestacao: string;
  legenda: string;
  autor: string;
  licenca: string;
}

/**
 * Galeria cultural — foto em destaque com legenda e crédito, e miniaturas que
 * trocam a foto ativa. Feita para fundo escuro. Sem dependências externas.
 */
export default function GaleriaCultural({ fotos }: { fotos: FotoCultural[] }) {
  const [ativa, setAtiva] = useState(0);

  return (
    <div>
      {/* Destaque grande */}
      <figure className="relative overflow-hidden rounded-3xl border border-white/10 bg-tinta-900 shadow-elevado">
        <img
          src={`${BASE}/cultura/${fotos[ativa].arquivo}`}
          alt={`${fotos[ativa].manifestacao} — ${fotos[ativa].legenda}`}
          className="h-[clamp(18rem,52vw,34rem)] w-full object-cover"
          loading="lazy"
        />
        <span className="numero absolute right-4 top-4 rounded-full bg-tinta-950/70 px-3 py-1 text-xs text-white backdrop-blur">
          {String(ativa + 1).padStart(2, "0")} / {String(fotos.length).padStart(2, "0")}
        </span>
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-tinta-950/95 via-tinta-950/60 to-transparent p-5 pt-20 sm:p-8 sm:pt-24">
          <p className="font-display text-2xl font-semibold tracking-tight text-white sm:text-4xl">
            {fotos[ativa].manifestacao}
          </p>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
            {fotos[ativa].legenda}
          </p>
          <p className="mt-3 font-mono text-[10px] leading-relaxed text-white/65 sm:text-[11px]">
            Imagem: {fotos[ativa].autor} — {fotos[ativa].licenca}, via Wikimedia
            Commons
          </p>
        </figcaption>
      </figure>

      {/* Miniaturas / seletor */}
      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {fotos.map((f, i) => {
          const selecionada = i === ativa;
          return (
            <li key={f.arquivo}>
              <button
                type="button"
                onClick={() => setAtiva(i)}
                aria-pressed={selecionada}
                aria-label={`Ver ${f.manifestacao}: ${f.legenda}`}
                className={`group block w-full overflow-hidden rounded-xl border-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ouro-300 focus-visible:ring-offset-2 focus-visible:ring-offset-tinta-950 ${
                  selecionada
                    ? "border-ouro-500"
                    : "border-white/10 hover:border-white/40"
                }`}
              >
                <img
                  src={`${BASE}/cultura/${f.arquivo}`}
                  alt=""
                  aria-hidden="true"
                  className={`h-20 w-full object-cover transition duration-300 sm:h-24 ${
                    selecionada
                      ? ""
                      : "opacity-70 grayscale-[35%] group-hover:opacity-100 group-hover:grayscale-0"
                  }`}
                  loading="lazy"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
