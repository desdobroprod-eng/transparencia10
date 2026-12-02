"use client";

// Fila de moderação do piloto. A senha é conferida na Edge Function `moderacao`
// (Supabase); aqui ela só fica na memória da aba enquanto a página está aberta.

import { useState } from "react";
import { SITUACOES, moderar, type Pendente } from "@/lib/fiscalizacao";

export default function PainelModeracao() {
  const [senha, setSenha] = useState("");
  const [logado, setLogado] = useState(false);
  const [pendentes, setPendentes] = useState<Pendente[]>([]);
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState<string | null>(null);

  async function carregar(s = senha) {
    setMsg("");
    try {
      const r = await moderar(s, "listar");
      setPendentes(r.pendentes ?? []);
      setLogado(true);
    } catch (e) {
      setLogado(false);
      setMsg(e instanceof Error && e.message === "senha" ? "Senha incorreta." : "Erro ao carregar a fila.");
    }
  }

  async function decidir(id: string, acao: "aprovar" | "recusar") {
    let motivo: string | undefined;
    if (acao === "recusar") {
      motivo = window.prompt("Motivo da recusa (fica registrado, não é publicado):") ?? undefined;
      if (motivo === undefined) return;
    }
    setOcupado(id);
    try {
      await moderar(senha, acao, id, motivo);
      setPendentes((p) => p.filter((x) => x.id !== id));
      setMsg(acao === "aprovar" ? "Relato aprovado e publicado." : "Relato recusado; a foto foi apagada.");
    } catch {
      setMsg("Não foi possível concluir. Recarregue a fila.");
    } finally {
      setOcupado(null);
    }
  }

  if (!logado) {
    return (
      <section className="pagina flex min-h-[70vh] items-center justify-center">
        <div className="cartao reveal-rise w-full max-w-sm overflow-hidden">
          <div className="faixa-tricolor" aria-hidden />
          <div className="p-6 sm:p-8">
            <p className="eyebrow flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-carmim-500" aria-hidden />
              Acesso interno
            </p>
            <h1 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight text-tinta-950">
              Moderação — Missão Patrimônio
            </h1>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                carregar();
              }}
              className="mt-6 space-y-4"
            >
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Senha de moderação"
                aria-label="Senha de moderação"
                autoFocus
                className="campo"
              />
              <button type="submit" disabled={!senha} className="btn-primario w-full">
                Entrar
              </button>
              {msg && (
                <p role="alert" className="rounded-xl border border-carmim-500/30 bg-carmim-50 px-3.5 py-2.5 text-sm text-carmim-700">
                  {msg}
                </p>
              )}
            </form>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="pagina">
      <header className="reveal-rise flex flex-col gap-5 border-b border-tinta-900/10 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-carmim-500" aria-hidden />
            Missão Patrimônio
          </p>
          <h1 className="titulo-pagina mt-3 !text-3xl sm:!text-4xl">
            Fila de moderação <span className="numero text-tinta-400">({pendentes.length})</span>
          </h1>
          <p className="subtitulo">
            Recuse foto com rosto identificável, placa de veículo, conteúdo ofensivo ou que não mostre a obra.
          </p>
        </div>
        <button type="button" onClick={() => carregar()} className="btn-contorno shrink-0 self-start sm:self-auto">
          Recarregar
        </button>
      </header>
      {msg && <p role="status" className="nota mt-6 !py-3.5">{msg}</p>}

      {pendentes.length === 0 ? (
        <p className="cartao-plano mt-8 p-10 text-center text-tinta-500">Nenhum relato pendente.</p>
      ) : (
        <ul className="mt-8 space-y-4">
          {pendentes.map((v) => {
            const s = SITUACOES.find((x) => x.valor === v.situacao);
            return (
              <li key={v.id} className="cartao grid gap-5 p-4 sm:grid-cols-[240px_minmax(0,1fr)] sm:p-5">
                {v.foto_url ? (
                  <a href={v.foto_url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.foto_url} alt="Foto enviada" className="h-52 w-full object-cover transition duration-300 hover:scale-[1.02] sm:h-full sm:min-h-[11rem]" />
                  </a>
                ) : (
                  <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-tinta-900/15 bg-papel-100 font-mono text-xs uppercase tracking-wider text-tinta-500">
                    sem foto
                  </div>
                )}
                <div className="flex min-w-0 flex-col text-sm text-tinta-800">
                  <p className="numero text-xs text-tinta-500">{new Date(v.criado_em).toLocaleString("pt-BR")}</p>
                  <p className="mt-1.5 font-display text-xl font-semibold leading-snug text-tinta-950">{v.local_nome}</p>
                  <p className="mt-2">
                    <span className="chip">
                      <span aria-hidden>{s?.icone}</span> {s?.rotulo}
                    </span>
                  </p>
                  {v.comentario && <p className="mt-3 whitespace-pre-line leading-relaxed text-tinta-700">{v.comentario}</p>}
                  <p className="mt-3 break-words text-xs leading-relaxed text-tinta-600">
                    {v.nome} · {v.email}
                    {v.latitude != null && v.longitude != null && (
                      <>
                        {" · "}
                        <a
                          className="link-fonte"
                          href={`https://www.openstreetmap.org/?mlat=${v.latitude}&mlon=${v.longitude}#map=18/${v.latitude}/${v.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          ver onde a pessoa estava ↗
                        </a>
                      </>
                    )}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-tinta-900/10 pt-4">
                    <button
                      type="button"
                      disabled={ocupado === v.id}
                      onClick={() => decidir(v.id, "aprovar")}
                      className="btn bg-cobalto-600 text-white hover:-translate-y-0.5 hover:bg-cobalto-700"
                    >
                      Aprovar e publicar
                    </button>
                    <button
                      type="button"
                      disabled={ocupado === v.id}
                      onClick={() => decidir(v.id, "recusar")}
                      className="btn-contorno !text-carmim-600 hover:!border-carmim-500"
                    >
                      Recusar
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
