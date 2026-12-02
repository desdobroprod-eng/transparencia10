"use client";

import { useEffect, useState } from "react";
import { SITUACOES, enviarVisita, reduzirFoto, type Missao, type Situacao } from "@/lib/fiscalizacao";
import { BONUS_FOTO, xpBase } from "@/lib/jogo-patrimonio";

export default function FormVisita({
  missao,
  onFechar,
  onEnviado,
  fotoInicial,
  geoInicial,
}: {
  missao: Missao;
  onFechar: () => void;
  onEnviado: (id: string, temFoto: boolean) => void;
  // Quando a pessoa vem do Modo Rua: a foto tirada ali e a posição do GPS.
  fotoInicial?: Blob | null;
  geoInicial?: { lat: number; lng: number } | null;
}) {
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  const [comentario, setComentario] = useState("");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [foto, setFoto] = useState<Blob | null>(fotoInicial ?? null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(geoInicial ?? null);
  const [geoMsg, setGeoMsg] = useState(geoInicial ? "Localização registrada pelo Modo Rua." : "");

  useEffect(() => {
    if (!fotoInicial) return;
    const url = URL.createObjectURL(fotoInicial);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [fotoInicial]);
  const [consentimento, setConsentimento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const valido = situacao && nome.trim().length >= 2 && /\S+@\S+\.\S+/.test(email) && consentimento;

  function escolherFoto(f: File | null) {
    setFoto(f);
    if (previa && foto !== fotoInicial) URL.revokeObjectURL(previa);
    setPrevia(f ? URL.createObjectURL(f) : null);
  }

  function pegarLocalizacao() {
    if (!navigator.geolocation) return setGeoMsg("Seu navegador não informa localização.");
    setGeoMsg("Obtendo localização…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setGeo({ lat: p.coords.latitude, lng: p.coords.longitude });
        setGeoMsg("Localização registrada.");
      },
      () => setGeoMsg("Não foi possível obter a localização (permissão negada?)."),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!valido || enviando || !situacao) return;
    setEnviando(true);
    setErro("");
    try {
      const id = await enviarVisita({
        missao,
        situacao,
        comentario,
        nome,
        email,
        // A foto do Modo Rua já sai reduzida da câmera.
        foto: foto ? (foto instanceof File ? await reduzirFoto(foto) : foto) : null,
        latitude: geo?.lat ?? null,
        longitude: geo?.lng ?? null,
      });
      onEnviado(id, !!foto);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao enviar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-form-visita"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-6"
    >
      <form
        onSubmit={enviar}
        className="surgir max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-tinta-900 p-6 text-papel-100 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow !text-ouro-300">
              Missão {String(missao.numero).padStart(2, "0")} · registrar visita
            </p>
            <h2 id="titulo-form-visita" className="mt-1.5 font-display text-2xl font-semibold leading-tight text-white">
              {missao.titulo}
            </h2>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xl leading-none text-tinta-400 hover:bg-white/10 hover:text-white"
          >
            ×
          </button>
        </div>

        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">O que você encontrou?</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {SITUACOES.map((s) => (
              <button
                key={s.valor}
                type="button"
                aria-pressed={situacao === s.valor}
                onClick={() => setSituacao(s.valor)}
                className={`flex items-center gap-2.5 rounded-2xl border px-3 py-3 text-left text-sm transition ${
                  situacao === s.valor
                    ? "border-ouro-500 bg-ouro-500/15 text-white"
                    : "border-white/15 bg-white/5 text-tinta-200 hover:border-white/40"
                }`}
              >
                <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 font-mono text-xs">{s.icone}</span>
                {s.rotulo}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="mt-5 block text-sm font-semibold">
          Foto da obra <span className="numero ml-1 rounded-full bg-ouro-500 px-2 py-0.5 text-[11px] font-bold text-tinta-950">+{BONUS_FOTO} pts</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => escolherFoto(e.target.files?.[0] ?? null)}
            className="mt-2 block w-full text-sm text-tinta-300 file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:font-semibold file:text-tinta-950"
          />
        </label>
        {previa && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previa} alt="Prévia da foto escolhida" className="mt-3 max-h-48 rounded-2xl object-cover" />
        )}
        <p className="mt-1.5 text-xs text-tinta-400">
          Fotografe a obra, não as pessoas. Evite rostos e placas de veículos.
        </p>

        <label className="mt-5 block text-sm font-semibold">
          Comentário
          <textarea
            value={comentario}
            onChange={(e) => setComentario(e.target.value.slice(0, 1500))}
            rows={3}
            placeholder="Ex.: obra com tapume, sem trabalhadores no local."
            className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm font-normal text-white placeholder-white/35 focus:border-ouro-500 focus:outline-none"
          />
        </label>

        <div className="mt-4">
          {geo ? (
            <button
              type="button"
              onClick={() => { setGeo(null); setGeoMsg("A localização não será enviada."); }}
              className="rounded-full border border-white/20 px-4 py-2 text-sm hover:border-white/50"
            >
              Não enviar minha localização
            </button>
          ) : (
            <button
              type="button"
              onClick={pegarLocalizacao}
              className="rounded-full border border-white/20 px-4 py-2 text-sm hover:border-white/50"
            >
              Registrar minha localização (opcional)
            </button>
          )}
          {geoMsg && <p className="mt-1.5 text-xs text-tinta-400" role="status">{geoMsg}</p>}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Seu nome
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value.slice(0, 120))}
              autoComplete="name"
              className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm font-normal text-white focus:border-ouro-500 focus:outline-none"
            />
          </label>
          <label className="block text-sm font-semibold">
            Seu e-mail
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value.slice(0, 200))}
              autoComplete="email"
              className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm font-normal text-white focus:border-ouro-500 focus:outline-none"
            />
          </label>
        </div>

        <label className="mt-5 flex items-start gap-2.5 rounded-2xl bg-black/25 p-3.5 text-xs leading-relaxed text-tinta-300">
          <input
            type="checkbox"
            checked={consentimento}
            onChange={(e) => setConsentimento(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-ouro-500"
          />
          <span>
            Autorizo o uso destes dados para a verificação cidadã desta obra. Guardamos nome,
            e-mail, foto, comentário e, se eu permitir, a localização. Nada é publicado antes da
            moderação; quando publicado, aparecem só a foto, a situação, o comentário e o meu
            primeiro nome — o e-mail nunca é exibido e serve apenas para contato sobre este
            relato. Posso pedir a exclusão a qualquer momento em contato@10dobroprod.com.br.
          </span>
        </label>

        {erro && <p className="mt-3 text-sm text-carmim-300" role="alert">{erro}</p>}

        <button
          type="submit"
          disabled={!valido || enviando}
          className="btn-primario mt-5 w-full !py-3 text-base"
        >
          {enviando ? "Enviando…" : `Enviar relato · +${xpBase(missao) + (foto ? BONUS_FOTO : 0)} pontos em análise`}
        </button>
      </form>
    </div>
  );
}
