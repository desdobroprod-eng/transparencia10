"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LogoIcon } from "@/components/Logo";

const LINKS = [
  { href: "/", label: "Visão Geral" },
  { href: "/contratos", label: "Contratos" },
  { href: "/empresas", label: "Empresas" },
  { href: "/emendas", label: "Emendas" },
  { href: "/cruzamentos", label: "Coincidências" },
  { href: "/metodologia", label: "Metodologia" },
];

const BASE = "/transparencia10";

export default function NavBar() {
  const pathname = usePathname();
  // Normaliza removendo o basePath e a barra final para comparar
  const atual = (pathname || "/").replace(BASE, "").replace(/\/$/, "") || "/";
  const [aberto, setAberto] = useState(false);

  useEffect(() => setAberto(false), [pathname]);

  const ativo = (href: string) => (href === "/" ? atual === "/" : atual.startsWith(href));

  return (
    <header className="sticky top-0 z-30 bg-tinta-950/95 text-papel-100 backdrop-blur">
      <div className="faixa-tricolor" aria-hidden />
      <div className="mx-auto flex h-16 max-w-pagina items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="rounded-lg bg-papel-100 p-1">
            <LogoIcon size={26} />
          </span>
          <span className="leading-none">
            <span className="block font-display text-[17px] font-semibold tracking-tight">Transparência Cultural</span>
            <span className="eyebrow mt-1 block !text-[9px] !text-tinta-400">Maranhão · dados públicos</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Principal">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={ativo(l.href) ? "page" : undefined}
              className={`relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                ativo(l.href) ? "bg-white/10 text-white" : "text-tinta-300 hover:text-white"
              }`}
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/fiscalize"
            aria-current={ativo("/fiscalize") ? "page" : undefined}
            className="ml-2 inline-flex items-center gap-2 rounded-full bg-ouro-500 px-4 py-2 text-sm font-bold text-tinta-950 transition hover:-translate-y-0.5 hover:bg-ouro-300"
          >
            <span aria-hidden>◆</span> Missão Patrimônio
          </Link>
        </nav>

        <button
          type="button"
          className="rounded-lg border border-white/15 px-3 py-2 text-sm font-medium lg:hidden"
          aria-expanded={aberto}
          aria-controls="menu-movel"
          onClick={() => setAberto((v) => !v)}
        >
          {aberto ? "Fechar" : "Menu"}
        </button>
      </div>

      {aberto && (
        <nav id="menu-movel" className="border-t border-white/10 px-4 pb-4 pt-2 lg:hidden" aria-label="Principal">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={ativo(l.href) ? "page" : undefined}
              className={`block rounded-xl px-3 py-3 text-base font-medium ${
                ativo(l.href) ? "bg-white/10 text-white" : "text-tinta-300"
              }`}
            >
              {l.label}
            </Link>
          ))}
          <Link href="/fiscalize" className="mt-2 block rounded-xl bg-ouro-500 px-3 py-3 text-base font-bold text-tinta-950">
            ◆ Missão Patrimônio
          </Link>
        </nav>
      )}
    </header>
  );
}
