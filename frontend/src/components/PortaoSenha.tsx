"use client";

// Tela de acesso à seção de coincidência de nomes (sócio × servidor), a única
// do painel que cita pessoas físicas. A senha decifra esses dados no navegador.

import { useState } from "react";
import Link from "next/link";
import { LogoIcon } from "@/components/Logo";
import { useAuth } from "@/lib/auth";

export default function PortaoSenha() {
  const { entrar } = useAuth();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!senha || carregando) return;
    setCarregando(true);
    setErro(false);
    const ok = await entrar(senha);
    if (!ok) {
      setErro(true);
      setSenha("");
    }
    setCarregando(false);
  }

  return (
    <div className="relative flex min-h-[75vh] items-center justify-center overflow-hidden bg-tinta-950 px-4 py-16 sm:px-6">
      {/* Textura de azulejo, bem discreta */}
      <div className="azulejo pointer-events-none absolute inset-0 opacity-[0.05]" aria-hidden />

      <div className="reveal-rise relative w-full max-w-md">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-white shadow-elevado">
          <div className="faixa-tricolor" aria-hidden />

          <div className="px-6 py-8 sm:px-8 sm:py-10">
            <div className="flex flex-col items-center text-center">
              <LogoIcon size={52} />
              <p className="eyebrow mt-6 flex items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-ouro-500" aria-hidden />
                Área com senha
              </p>
              <h1 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight text-tinta-950 sm:text-[1.75rem]">
                Coincidência de nomes — acesso restrito
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-tinta-600">
                Esta seção compara nomes de sócios das empresas contratadas com nomes de
                servidores públicos. Como envolve pessoas físicas e coincidência de nome
                não confirma identidade, o acesso é restrito. Informe a senha para
                continuar.
              </p>
            </div>

            <form onSubmit={enviar} className="mt-8 space-y-4">
              <div>
                <label htmlFor="portao-senha" className="rotulo-campo">
                  Senha de acesso
                </label>
                <input
                  id="portao-senha"
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite a senha"
                  autoFocus
                  aria-label="Senha de acesso à coincidência de nomes"
                  aria-invalid={erro}
                  aria-describedby={erro ? "portao-senha-erro" : undefined}
                  className="campo !py-3"
                />
              </div>

              {erro && (
                <p
                  id="portao-senha-erro"
                  role="alert"
                  className="rounded-xl border border-carmim-500/30 bg-carmim-50 px-3.5 py-2.5 text-sm text-carmim-700"
                >
                  Senha incorreta. Tente novamente.
                </p>
              )}

              <button type="submit" disabled={carregando || !senha} className="btn-primario w-full !py-3">
                {carregando ? "Verificando…" : "Acessar"}
              </button>
            </form>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-sm text-tinta-300 underline-offset-4 transition hover:text-white hover:underline"
          >
            ← Voltar ao painel
          </Link>
        </div>
      </div>
    </div>
  );
}
