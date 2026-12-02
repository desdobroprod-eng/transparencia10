"use client";

// Sensores do aparelho para a Missão Patrimônio: GPS e bússola.
// Nada disso sai do aparelho por aqui: a página só usa os valores para mostrar
// posição, direção e distância. A localização só é enviada se a pessoa mandar
// um relato e concordar com isso no formulário.

import { useCallback, useEffect, useRef, useState } from "react";
import type { Posicao } from "@/lib/jogo-patrimonio";

export interface Leitura {
  eu: Posicao | null;
  rumo: number | null;       // para onde a traseira do aparelho aponta (graus, 0 = norte)
  elevacao: number | null;   // inclinação da câmera em relação ao horizonte (graus)
}

type EventoBussola = DeviceOrientationEvent & { webkitCompassHeading?: number };
type ComPermissao = { requestPermission?: () => Promise<"granted" | "denied"> };

export function useSensores() {
  // Leitura crua, atualizada a cada evento: quem anima lê daqui, sem re-renderizar a página.
  const leitura = useRef<Leitura>({ eu: null, rumo: null, elevacao: null });
  const [eu, setEu] = useState<Posicao | null>(null);
  const [rumo, setRumo] = useState<number | null>(null);
  const [gps, setGps] = useState<"desligado" | "buscando" | "ativo" | "negado" | "indisponivel">("desligado");
  const [bussola, setBussola] = useState<"desligada" | "ativa" | "negada" | "indisponivel">("desligada");
  const vigia = useRef<number | null>(null);
  const ouvindo = useRef(false);
  const ultimoRumo = useRef(0);

  const ligarGps = useCallback(() => {
    if (!("geolocation" in navigator)) return setGps("indisponivel");
    if (vigia.current != null) return;
    setGps("buscando");
    vigia.current = navigator.geolocation.watchPosition(
      (p) => {
        const pos = { lat: p.coords.latitude, lon: p.coords.longitude, precisao: p.coords.accuracy };
        leitura.current.eu = pos;
        setEu(pos);
        setGps("ativo");
      },
      (e) => {
        setGps(e.code === e.PERMISSION_DENIED ? "negado" : "indisponivel");
        if (vigia.current != null) navigator.geolocation.clearWatch(vigia.current);
        vigia.current = null;
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 },
    );
  }, []);

  const tratar = useCallback((ev: Event) => {
    const e = ev as EventoBussola;
    const rad = Math.PI / 180;
    let h: number | null = null, elev: number | null = null;
    if (typeof e.webkitCompassHeading === "number" && !Number.isNaN(e.webkitCompassHeading)) {
      // iPhone: o sistema já entrega o rumo em relação ao norte.
      h = e.webkitCompassHeading;
      if (e.beta != null) elev = e.beta - 90;
    } else if (e.absolute && e.alpha != null && e.beta != null && e.gamma != null) {
      // Android: calcula para onde aponta a traseira do aparelho (a câmera),
      // que é o que vale com o celular em pé.
      const a = e.alpha * rad, b = e.beta * rad, g = e.gamma * rad;
      const leste = -Math.sin(g) * Math.cos(a) - Math.cos(g) * Math.sin(b) * Math.sin(a);
      const norte = -Math.sin(g) * Math.sin(a) + Math.cos(g) * Math.sin(b) * Math.cos(a);
      const cima = -Math.cos(g) * Math.cos(b);
      if (Math.hypot(leste, norte) > 0.25) h = (Math.atan2(leste, norte) / rad + 360) % 360;
      else h = (360 - e.alpha) % 360; // aparelho deitado: usa o topo
      elev = Math.asin(Math.max(-1, Math.min(1, cima))) / rad;
    }
    if (h == null) return;
    // Suaviza o tremor da bússola (média circular).
    const ant = leitura.current.rumo;
    if (ant != null) {
      const dif = ((h - ant + 540) % 360) - 180;
      h = (ant + dif * 0.18 + 360) % 360;
    }
    leitura.current.rumo = h;
    if (elev != null) leitura.current.elevacao = leitura.current.elevacao == null ? elev : leitura.current.elevacao + (elev - leitura.current.elevacao) * 0.2;
    const agora = performance.now();
    if (agora - ultimoRumo.current > 160) {
      ultimoRumo.current = agora;
      setRumo(Math.round(h));
      setBussola("ativa");
    }
  }, []);

  // No iPhone a permissão só pode ser pedida a partir de um toque.
  const ligarBussola = useCallback(async () => {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return setBussola("indisponivel");
    const pedir = (DeviceOrientationEvent as unknown as ComPermissao).requestPermission;
    if (typeof pedir === "function") {
      try {
        if ((await pedir()) !== "granted") return setBussola("negada");
      } catch {
        return setBussola("negada");
      }
    }
    if (ouvindo.current) return;
    ouvindo.current = true;
    window.addEventListener("deviceorientationabsolute", tratar, true);
    window.addEventListener("deviceorientation", tratar, true);
  }, [tratar]);

  useEffect(
    () => () => {
      if (vigia.current != null) navigator.geolocation.clearWatch(vigia.current);
      window.removeEventListener("deviceorientationabsolute", tratar, true);
      window.removeEventListener("deviceorientation", tratar, true);
    },
    [tratar],
  );

  return { leitura, eu, rumo, gps, bussola, ligarGps, ligarBussola };
}
