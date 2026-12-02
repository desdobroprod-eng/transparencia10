"use client";

// Modo Rua: a câmera do celular com as obras marcadas por cima.
// Usa GPS e bússola para pôr cada obra na direção em que ela está, com a
// distância. Não reconhece prédios pela imagem: a posição vem do endereço do
// contrato, então o marcador aponta a direção, não o prédio exato.
// A imagem da câmera não sai do aparelho; só a foto que a pessoa decidir enviar.

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import type { Missao } from "@/lib/fiscalizacao";
import { COR_ESTADO, distanciaMetros, raioDeChegada, rumoGraus, type EstadoMissao, type Posicao } from "@/lib/jogo-patrimonio";
import type { Leitura } from "@/hooks/useSensores";
import { OBRAS } from "./cidade3d";

const metros = (m: number) => (m < 1000 ? `${Math.round(m / 5) * 5} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`);
const PONTOS_CARDEAIS = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"];
const PX_POR_GRAU = 4.2;

export default function ModoRua({
  missoes,
  estados,
  xp,
  alvo,
  onAlvo,
  leitura,
  eu,
  rumo,
  gps,
  bussola,
  onFechar,
  onRegistrar,
}: {
  missoes: Missao[];
  estados: Record<string, EstadoMissao>;
  xp: Record<string, number>;
  alvo: string | null;
  onAlvo: (id: string) => void;
  leitura: MutableRefObject<Leitura>;
  eu: Posicao | null;
  rumo: number | null;
  gps: string;
  bussola: string;
  onFechar: () => void;
  onRegistrar: (missaoId: string, foto: Blob | null) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const fita = useRef<HTMLDivElement>(null);
  const balizas = useRef<Record<string, HTMLButtonElement | null>>({});
  const setas = useRef<Record<string, HTMLSpanElement | null>>({});
  const [camera, setCamera] = useState<"ligando" | "ativa" | "negada">("ligando");
  const avisados = useRef(new Set<string>());

  const noMapa = useMemo(() => missoes.filter((m) => OBRAS[m.id]), [missoes]);

  // Distância e direção de cada obra a partir de onde a pessoa está.
  const guia = useMemo(() => {
    const g: Record<string, { dist: number; rumo: number }> = {};
    if (eu) for (const m of noMapa) {
      const o = OBRAS[m.id];
      g[m.id] = { dist: distanciaMetros(eu.lat, eu.lon, o.lat, o.lon), rumo: rumoGraus(eu.lat, eu.lon, o.lat, o.lon) };
    }
    return g;
  }, [eu, noMapa]);
  const guiaRef = useRef(guia);
  guiaRef.current = guia;

  const ordenadas = useMemo(
    () => [...noMapa].sort((a, b) => (guia[a.id]?.dist ?? 1e9) - (guia[b.id]?.dist ?? 1e9)),
    [noMapa, guia],
  );
  const atual = noMapa.find((m) => m.id === alvo) ?? ordenadas[0] ?? null;
  const g = atual ? guia[atual.id] : undefined;
  const chegou = !!(atual && g && g.dist <= raioDeChegada(OBRAS[atual.id].aproximado) + Math.min(eu?.precisao ?? 0, 40));
  const alvoRef = useRef(atual?.id ?? null);
  alvoRef.current = atual?.id ?? null;

  // Câmera traseira.
  useEffect(() => {
    let fluxo: MediaStream | null = null;
    let cancelado = false;
    (async () => {
      try {
        fluxo = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (cancelado) return fluxo.getTracks().forEach((t) => t.stop());
        if (video.current) {
          video.current.srcObject = fluxo;
          await video.current.play().catch(() => {});
        }
        setCamera("ativa");
      } catch {
        setCamera("negada");
      }
    })();
    return () => {
      cancelado = true;
      fluxo?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Trava a rolagem da página e fecha com Esc.
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("keydown", tecla);
    };
  }, [onFechar]);

  // Avisa (vibração) na primeira vez que a pessoa chega a cada obra.
  useEffect(() => {
    if (chegou && atual && !avisados.current.has(atual.id)) {
      avisados.current.add(atual.id);
      navigator.vibrate?.([140, 70, 140]);
    }
  }, [chegou, atual]);

  // Posiciona os marcadores a cada quadro, lendo a bússola direto do sensor.
  useEffect(() => {
    let raf = 0;
    const quadro = () => {
      raf = requestAnimationFrame(quadro);
      const el = palco.current;
      if (!el) return;
      const W = el.clientWidth, H = el.clientHeight;
      const h = leitura.current.rumo;
      const elev = leitura.current.elevacao ?? 0;
      // Campo de visão aproximado da câmera traseira de um celular.
      const fovH = W < H ? 52 : 68;
      const fovV = fovH * (H / W);
      if (fita.current && h != null) fita.current.style.transform = `translateX(${W / 2 - (h + 360) * PX_POR_GRAU}px)`;
      const postos: { x: number; y: number }[] = [];
      const ids = Object.keys(guiaRef.current).sort((a, b) => guiaRef.current[a].dist - guiaRef.current[b].dist);
      for (const id of ids) {
        const b = balizas.current[id], s = setas.current[id];
        const gi = guiaRef.current[id];
        if (!b) continue;
        if (h == null) { b.style.display = "none"; if (s) s.style.display = "none"; continue; }
        const delta = ((gi.rumo - h + 540) % 360) - 180;
        const visivel = Math.abs(delta) < fovH / 2 + 6;
        const ativo = id === alvoRef.current;
        if (visivel) {
          const x = W / 2 + (delta / (fovH / 2)) * (W / 2);
          // Obras mais distantes ficam um pouco acima, na linha do horizonte.
          let y = H * 0.46 + (elev / (fovV / 2)) * (H / 2) - Math.min(60, Math.log10(Math.max(gi.dist, 10)) * 14);
          y = Math.max(150, Math.min(H - 300, y));
          for (let n = 0; n < 8; n++) {
            const bate = postos.find((q) => Math.abs(q.x - x) < 150 && Math.abs(q.y - y) < 64);
            if (!bate) break;
            y = bate.y - 64;
          }
          postos.push({ x, y });
          const escala = ativo ? 1 : Math.max(0.72, 1 - Math.log10(Math.max(gi.dist, 50) / 50) * 0.16);
          b.style.display = "";
          b.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) scale(${escala})`;
          b.style.zIndex = ativo ? "3" : "2";
          if (s) s.style.display = "none";
        } else {
          b.style.display = "none";
          // Fora do quadro: seta na borda, só para a obra escolhida.
          if (s) {
            s.style.display = ativo ? "" : "none";
            s.style.transform = `translate(-50%,-50%) translate(${delta < 0 ? 34 : W - 34}px,${H * 0.42}px) rotate(${delta < 0 ? 180 : 0}deg)`;
          }
        }
      }
    };
    quadro();
    return () => cancelAnimationFrame(raf);
  }, [leitura]);

  function fotografar() {
    if (!atual) return;
    const v = video.current;
    if (camera !== "ativa" || !v || !v.videoWidth) return onRegistrar(atual.id, null);
    const escala = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * escala);
    c.height = Math.round(v.videoHeight * escala);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    c.toBlob((b) => onRegistrar(atual.id, b), "image/jpeg", 0.85);
  }

  const delta = g && rumo != null ? ((g.rumo - rumo + 540) % 360) - 180 : null;
  const instrucao =
    !eu ? (gps === "negado" ? "Localização negada. Libere nas permissões do navegador." : gps === "indisponivel" ? "Este aparelho não informou a localização." : "Buscando sua localização…")
    : chegou ? "Você chegou. Fotografe a obra e registre o que encontrou."
    : delta == null ? "Sem bússola neste aparelho: use a distância e o mapa."
    : Math.abs(delta) < 12 ? "Siga em frente"
    : Math.abs(delta) > 150 ? "A obra está atrás de você"
    : delta < 0 ? "Vire à esquerda" : "Vire à direita";

  return (
    <div role="dialog" aria-modal="true" aria-label="Modo Rua" className="fixed inset-0 z-50 overflow-hidden bg-[#0b0817] text-white">
      <video ref={video} playsInline muted autoPlay className="absolute inset-0 h-full w-full object-cover" aria-hidden />
      {camera !== "ativa" && (
        <div className="absolute inset-0" style={{ background: "radial-gradient(120% 80% at 50% 100%, #5a1f52 0%, #1a1030 55%, #0b0817 100%)" }} aria-hidden />
      )}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(180deg, rgba(5,4,14,.8) 0%, transparent 24%, transparent 52%, rgba(5,4,14,.92) 100%)" }}
        aria-hidden
      />

      <div ref={palco} className="absolute inset-0">
        {noMapa.map((m) => {
          const gi = guia[m.id];
          const cor = COR_ESTADO[estados[m.id] ?? "livre"];
          const ativo = atual?.id === m.id;
          return (
            <div key={m.id}>
              <button
                ref={(el) => { balizas.current[m.id] = el; }}
                type="button"
                onClick={() => onAlvo(m.id)}
                aria-label={`Missão ${m.numero}: ${m.titulo}${gi ? `, a ${metros(gi.dist)}` : ""}`}
                style={{ display: "none", ["--cor" as string]: cor }}
                className="baliza-rua absolute left-0 top-0"
                data-ativo={ativo}
              >
                <span className="baliza-losango"><span>{m.numero}</span></span>
                <span className="baliza-nome">{m.titulo}</span>
                <span className="baliza-dist">{gi ? metros(gi.dist) : "—"} · +{xp[m.id] ?? 0}</span>
                <span className="baliza-haste" aria-hidden />
              </button>
              <span
                ref={(el) => { setas.current[m.id] = el; }}
                aria-hidden
                style={{ display: "none", color: cor }}
                className="absolute left-0 top-0 font-hud text-6xl font-extrabold drop-shadow-[0_2px_10px_rgba(0,0,0,.9)]"
              >
                ›
              </span>
            </div>
          );
        })}
      </div>

      {/* Topo: fechar, estado dos sensores e fita da bússola */}
      <div className="absolute inset-x-0 top-0 z-10 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-3">
          <p className="font-hud text-2xl font-extrabold uppercase italic leading-none tracking-wide">
            Modo <span className="text-ouro-300">Rua</span>
          </p>
          <div className="flex items-center gap-2 font-hud text-xs font-semibold uppercase tracking-wider">
            <span className={`rounded-sm px-2 py-1 ${eu ? "bg-[#7CF25C] text-black" : "bg-white/15 text-white/80"}`}>
              GPS {eu ? `±${Math.round(eu.precisao)} m` : gps === "negado" ? "negado" : "…"}
            </span>
            <span className={`rounded-sm px-2 py-1 ${rumo != null ? "bg-[#38E1FF] text-black" : "bg-white/15 text-white/80"}`}>
              {rumo != null ? `${PONTOS_CARDEAIS[Math.round(rumo / 45) % 8]} ${rumo}°` : bussola === "negada" ? "bússola negada" : "sem bússola"}
            </span>
            <button
              type="button"
              onClick={onFechar}
              aria-label="Sair do Modo Rua"
              className="grid h-9 w-9 place-items-center rounded-full bg-white text-xl font-bold leading-none text-black"
            >
              ×
            </button>
          </div>
        </div>
        {rumo != null && (
          <div className="relative mx-auto mt-3 h-9 overflow-hidden" aria-hidden style={{ maskImage: "linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent)" }}>
            <div ref={fita} className="absolute left-0 top-0 h-full will-change-transform" style={{ width: 1080 * PX_POR_GRAU }}>
              {Array.from({ length: 73 }, (_, i) => {
                const grau = i * 15;
                const cardeal = grau % 45 === 0 ? PONTOS_CARDEAIS[(grau / 45) % 8] : null;
                return (
                  <span key={i} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: grau * PX_POR_GRAU }}>
                    <span className={`w-px bg-white ${cardeal ? "h-3" : "h-1.5 opacity-60"}`} />
                    {cardeal && <span className={`mt-0.5 font-hud text-sm font-bold ${cardeal === "N" ? "text-[#FF5C7A]" : "text-white"}`}>{cardeal}</span>}
                  </span>
                );
              })}
              {noMapa.flatMap((m) =>
                guia[m.id]
                  ? [0, 360, 720].map((volta) => (
                      <span
                        key={m.id + volta}
                        className="absolute top-4 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border border-black"
                        style={{ left: (guia[m.id].rumo + volta) * PX_POR_GRAU, background: COR_ESTADO[estados[m.id] ?? "livre"] }}
                      />
                    ))
                  : [],
              )}
            </div>
            <span className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-ouro-300" />
          </div>
        )}
      </div>

      {/* Base: obra escolhida, instrução e ação */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {camera === "negada" && (
          <p className="mb-2 rounded-md bg-black/60 px-3 py-2 text-xs text-white/85">
            Câmera indisponível ou sem permissão. A bússola e a distância continuam funcionando; a foto pode ser anexada no formulário.
          </p>
        )}
        {atual && (
          <div className="placa-jogo p-4" style={{ ["--cor" as string]: COR_ESTADO[estados[atual.id] ?? "livre"] }}>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="font-hud text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                  Missão {String(atual.numero).padStart(2, "0")} · {OBRAS[atual.id].local}
                </p>
                <p className="mt-0.5 truncate font-hud text-2xl font-extrabold uppercase italic leading-tight">{atual.titulo}</p>
              </div>
              <p className="shrink-0 text-right font-hud font-extrabold italic leading-none">
                <span className="block text-4xl" style={{ color: chegou ? "#7CF25C" : "#fff" }}>{g ? metros(g.dist) : "—"}</span>
                <span className="text-xs font-semibold uppercase not-italic tracking-wider text-ouro-300">até +{xp[atual.id] ?? 0} pts</span>
              </p>
            </div>
            <p className={`mt-2 text-sm ${chegou ? "font-semibold text-[#7CF25C]" : "text-white/85"}`} role="status">{instrucao}</p>
            {OBRAS[atual.id].aproximado && (
              <p className="mt-1 text-xs text-white/55">Local aproximado: o contrato não traz o endereço exato.</p>
            )}
            <button type="button" onClick={fotografar} className="btn-jogo mt-3 w-full">
              {camera === "ativa" ? "Fotografar e registrar" : "Registrar visita"}
            </button>
            {!chegou && g && (
              <p className="mt-1.5 text-center text-[11px] text-white/50">
                Você pode registrar daqui, mas o relato vale mais para a moderação quando feito no local.
              </p>
            )}
          </div>
        )}
        <ul className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Trocar de obra">
          {ordenadas.map((m) => (
            <li key={m.id} className="shrink-0">
              <button
                type="button"
                onClick={() => onAlvo(m.id)}
                aria-pressed={atual?.id === m.id}
                className={`flex items-center gap-2 rounded-sm border px-2.5 py-1.5 font-hud text-sm font-semibold uppercase tracking-wide ${
                  atual?.id === m.id ? "border-white bg-white text-black" : "border-white/25 bg-black/55 text-white"
                }`}
              >
                <span className="h-2.5 w-2.5 rotate-45" style={{ background: COR_ESTADO[estados[m.id] ?? "livre"] }} />
                {String(m.numero).padStart(2, "0")}
                <span className="font-normal normal-case tracking-normal opacity-75">{guia[m.id] ? metros(guia[m.id].dist) : ""}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
