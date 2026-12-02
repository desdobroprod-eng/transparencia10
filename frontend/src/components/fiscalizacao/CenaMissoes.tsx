"use client";

// Cena 3D da Missão Patrimônio: o Centro de São Luís ao entardecer.
// Tudo o que aparece vem do OpenStreetMap (scripts/gerar-mapa-fiscalizacao.py):
// costa e rios, quarteirões formados pela malha de ruas, praças e os prédios
// mapeados. Cada obra contratada é um farol no endereço do contrato.
// Os marcadores das missões são botões HTML sobre o canvas, para funcionarem
// com teclado e leitor de tela; a lista de missões da página é a alternativa.

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Missao } from "@/lib/fiscalizacao";
import mapa from "@/lib/mapa-centro-sao-luis.json";
import cidade from "@/lib/mapa-centro-3d.json";

export type EstadoMissao = "livre" | "explorada" | "analise" | "feita";

const M = 100;      // metros por unidade da cena
const EXAGERO = 2.4; // exagero vertical dos prédios, para a cidade "ler" de longe

type Ponto = [number, number];
type Terra = { externo: Ponto[]; furos: Ponto[][] };
type ObraGeo = { x: number; y: number; local: string; aproximado: boolean; lat: number; lon: number };
type Cidade = {
  quadras: Ponto[][];
  pracas: Ponto[][];
  predios: { p: Ponto[]; h: number; nome?: string }[];
  ruas: { nome: string; x: number; y: number; ang: number }[];
};
const TERRA = (mapa as unknown as { terra: Terra[] }).terra;
const OBRAS = (mapa as unknown as { obras: Record<string, ObraGeo> }).obras;
const ORIGEM = (mapa as unknown as { origem: { lat: number; lon: number } }).origem;
const CIDADE = cidade as unknown as Cidade;

const COR: Record<EstadoMissao, string> = {
  livre: "#FF4D6A",
  explorada: "#F0CF4D",
  analise: "#8AA2DC",
  feita: "#6EE7B7",
};

// Prédios que ganham nome no mapa (os mais conhecidos do Centro).
const MARCOS = [
  "Palácio dos Leões", "Catedral de Nossa Senhora da Vitória", "Mercado Central de São Luís",
  "Mercado das Tulhas", "Biblioteca Benedito Leite", "Palácio de La Ravardiére",
  "Casa do Maranhão", "Museu do Reggae Maranhão", "Igreja de Santo Antônio",
];

function forma(anel: Ponto[], furos: Ponto[][] = []): THREE.Shape {
  const s = new THREE.Shape(anel.map(([x, y]) => new THREE.Vector2(x / M, y / M)));
  for (const f of furos) s.holes.push(new THREE.Path(f.map(([x, y]) => new THREE.Vector2(x / M, y / M))));
  return s;
}

// Extruda vários polígonos e junta tudo numa geometria só, com cor por vértice:
// uma cor para as paredes e outra para o topo de cada volume.
function volumes(
  itens: { anel: Ponto[]; altura: number; parede: THREE.Color; topo: THREE.Color }[],
): THREE.BufferGeometry | null {
  const partes: THREE.BufferGeometry[] = [];
  for (const it of itens) {
    if (it.anel.length < 3) continue;
    const g = new THREE.ExtrudeGeometry(forma(it.anel), { depth: it.altura, bevelEnabled: false }).toNonIndexed();
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    const n = g.getAttribute("normal");
    const cores = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) {
      const c = n.getY(i) > 0.5 ? it.topo : it.parede;
      cores.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(cores, 3));
    g.deleteAttribute("uv");
    partes.push(g);
  }
  return partes.length ? mergeGeometries(partes, false) : null;
}

// Número pseudoaleatório estável a partir de um índice (mesma cidade a cada visita).
const acaso = (i: number, s = 1) => {
  const v = Math.sin(i * 127.1 * s + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export default function CenaMissoes({
  missoes,
  estados,
  xp,
  selecionada,
  onSelecionar,
  eu,
}: {
  missoes: Missao[];
  estados: Record<string, EstadoMissao>;
  xp: Record<string, number>;
  selecionada: string | null;
  onSelecionar: (id: string | null) => void;
  eu?: { lat: number; lon: number } | null;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const marcadores = useRef<Record<string, HTMLButtonElement | null>>({});
  const etiquetas = useRef<(HTMLSpanElement | null)[]>([]);
  const euRef = useRef<HTMLSpanElement>(null);
  const selRef = useRef(selecionada);
  const estadosRef = useRef(estados);
  const euPos = useRef(eu);
  const controle = useRef<{ zoom: (f: number) => void; geral: () => void } | null>(null);
  selRef.current = selecionada;
  estadosRef.current = estados;
  euPos.current = eu;

  const noMapa = useMemo(() => missoes.filter((m) => OBRAS[m.id]), [missoes]);

  // Nomes fixos no mapa: águas, bairro e prédios conhecidos.
  const nomes = useMemo(() => {
    const lista: { x: number; y: number; alt: number; texto: string; tipo: "agua" | "marco" | "bairro" }[] = [
      { x: -1300, y: 500, alt: 0, texto: "Baía de São Marcos", tipo: "agua" },
      { x: 700, y: 900, alt: 0, texto: "Rio Anil", tipo: "agua" },
      { x: -700, y: -900, alt: 0, texto: "Rio Bacanga", tipo: "agua" },
      { x: -330, y: 60, alt: 60, texto: "Praia Grande", tipo: "bairro" },
      { x: 560, y: -1260, alt: 60, texto: "Madre Deus", tipo: "bairro" },
    ];
    for (const p of CIDADE.predios) {
      if (!p.nome || !MARCOS.includes(p.nome)) continue;
      const cx = p.p.reduce((s, q) => s + q[0], 0) / p.p.length;
      const cy = p.p.reduce((s, q) => s + q[1], 0) / p.p.length;
      lista.push({ x: cx, y: cy, alt: p.h * EXAGERO + 14, texto: p.nome.replace(" de São Luís", "").replace(" Maranhão", ""), tipo: "marco" });
    }
    return lista;
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduzir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab";
    host.prepend(renderer.domElement);

    const cena = new THREE.Scene();
    const NEVOA = new THREE.Color("#0f1b38");
    cena.background = NEVOA;
    cena.fog = new THREE.Fog(NEVOA, 38, 96);

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);

    // Luz de fim de tarde: sol baixo a oeste, sobre a Baía de São Marcos.
    cena.add(new THREE.HemisphereLight("#a9b9f5", "#1b1830", 1.5));
    const sol = new THREE.DirectionalLight("#ffc7a1", 2.4);
    sol.position.set(-17, 13, 8);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -16, right: 16, top: 18, bottom: -18, near: 1, far: 60 });
    sol.target.position.set(1, 0, 3);
    cena.add(sol.target);
    sol.shadow.bias = -0.0008;
    cena.add(sol);

    // Água
    const agua = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardMaterial({ color: "#12366f", roughness: 0.55, metalness: 0.15 }),
    );
    agua.rotation.x = -Math.PI / 2;
    agua.position.y = -0.03;
    cena.add(agua);

    // Terra (costa real)
    const terraMat = new THREE.MeshStandardMaterial({ color: "#2e3960", roughness: 0.95 });
    for (const t of TERRA) {
      const g = new THREE.ExtrudeGeometry(forma(t.externo, t.furos), { depth: 0.04, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(g, terraMat);
      mesh.position.y = -0.04;
      mesh.receiveShadow = true;
      cena.add(mesh);
    }

    // Praças
    const verde = new THREE.Color("#2f7d5c"), verdeEsc = new THREE.Color("#245f47");
    const gPracas = volumes(CIDADE.pracas.map((anel) => ({ anel, altura: 0.012, parede: verdeEsc, topo: verde })));
    if (gPracas) {
      const m = new THREE.Mesh(gPracas, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
      m.receiveShadow = true;
      cena.add(m);
    }

        // Cidade em tons de ardósia azulada, para os faróis coloridos se destacarem.
    const paredes = ["#3b4873", "#35416a", "#414f7d", "#2f3a61"].map((c) => new THREE.Color(c));
    const telhas = ["#5a6aa0", "#4f5e92", "#6474ab", "#55649a", "#6b6f9c"].map((c) => new THREE.Color(c));
    const gQuadras = volumes(
      CIDADE.quadras.map((anel, i) => ({
        anel,
        altura: ((6.5 + acaso(i) * 5.5) * EXAGERO) / M,
        parede: paredes[Math.floor(acaso(i, 2) * paredes.length)],
        topo: telhas[Math.floor(acaso(i, 3) * telhas.length)],
      })),
    );
    const matCidade = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
    if (gQuadras) {
      const m = new THREE.Mesh(gQuadras, matCidade);
      m.castShadow = m.receiveShadow = true;
      cena.add(m);
    }

    // Prédios mapeados: mais altos e mais claros, para servirem de referência.
    const pedra = new THREE.Color("#e9e2d2"), cobre = new THREE.Color("#d9a441"), claro = new THREE.Color("#c9cfe6");
    const gPredios = volumes(
      CIDADE.predios.map((p) => ({ anel: p.p, altura: ((p.h + 4) * EXAGERO) / M, parede: pedra, topo: p.nome ? cobre : claro })),
    );
    if (gPredios) {
      const m = new THREE.Mesh(gPredios, matCidade);
      m.castShadow = m.receiveShadow = true;
      cena.add(m);
    }

    // Faróis das missões
    const feixeGeo = new THREE.CylinderGeometry(0.07, 0.2, 1, 24, 1, true);
    feixeGeo.translate(0, 0.5, 0);
    const feixeMat = (cor: string) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { cor: { value: new THREE.Color(cor) }, forca: { value: 1 } },
        vertexShader: "varying float h; void main(){ h = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: "uniform vec3 cor; uniform float forca; varying float h; void main(){ float a = pow(1.0 - h, 1.6) * 0.85 * forca; gl_FragColor = vec4(cor * 1.6, a); }",
      });
    const farois = noMapa.map((ms) => {
      const o = OBRAS[ms.id];
      const altura = 1.1 + Math.min(1, Math.log10(Math.max(ms.contrato.valor || 1, 1e4)) / 8) * 2.4;
      const grupo = new THREE.Group();
      grupo.position.set(o.x / M, 0, -o.y / M);
      const feixe = new THREE.Mesh(feixeGeo, feixeMat(COR.livre));
      feixe.scale.y = altura;
      const cristal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: COR.livre, emissiveIntensity: 2.2, roughness: 0.25, metalness: 0.2 }),
      );
      cristal.position.y = altura;
      const anel = new THREE.Mesh(
        new THREE.RingGeometry(0.28, 0.36, 48),
        new THREE.MeshBasicMaterial({ color: COR.livre, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }),
      );
      anel.rotation.x = -Math.PI / 2;
      anel.position.y = 0.02;
      // Endereço aproximado: disco translúcido mostra a área de incerteza.
      let zona: THREE.Mesh | null = null;
      if (o.aproximado) {
        zona = new THREE.Mesh(
          new THREE.CircleGeometry(1.5, 48),
          new THREE.MeshBasicMaterial({ color: COR.livre, transparent: true, opacity: 0.1, depthWrite: false }),
        );
        zona.rotation.x = -Math.PI / 2;
        zona.position.y = 0.015;
        grupo.add(zona);
      }
      grupo.add(feixe, cristal, anel);
      cena.add(grupo);
      return { id: ms.id, grupo, feixe, cristal, anel, zona, altura, fase: acaso(ms.numero) * 6.28 };
    });

    // Câmera em órbita: arrastar gira, roda ou pinça aproxima, seleção voa até a obra.
    const GERAL = { az: -0.5, pol: 0.86, raio: 27, alvo: new THREE.Vector3(1.4, 0, 5.4) };
    const cam = { az: GERAL.az - 0.6, pol: 0.55, raio: 44, alvo: GERAL.alvo.clone() };
    const meta = { az: GERAL.az, pol: GERAL.pol, raio: GERAL.raio, alvo: GERAL.alvo.clone() };
    let ultimoToque = performance.now();
    let selAnterior: string | null | undefined = undefined;

    const zoom = (f: number) => {
      meta.raio = THREE.MathUtils.clamp(meta.raio * f, 4.5, 46);
      ultimoToque = performance.now();
    };
    controle.current = {
      zoom,
      geral: () => {
        Object.assign(meta, { az: GERAL.az, pol: GERAL.pol, raio: GERAL.raio });
        meta.alvo.copy(GERAL.alvo);
      },
    };

    const dedos = new Map<number, { x: number; y: number }>();
    let pinca = 0;
    const el = renderer.domElement;
    const baixo = (e: PointerEvent) => {
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
      if (dedos.size === 2) {
        const [a, b] = [...dedos.values()];
        pinca = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const move = (e: PointerEvent) => {
      const d = dedos.get(e.pointerId);
      if (!d) return;
      ultimoToque = performance.now();
      if (dedos.size === 2) {
        dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const [a, b] = [...dedos.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinca) zoom(pinca / dist);
        pinca = dist;
        return;
      }
      meta.az -= (e.clientX - d.x) * 0.006;
      meta.pol = THREE.MathUtils.clamp(meta.pol - (e.clientY - d.y) * 0.004, 0.35, 1.32);
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const cima = (e: PointerEvent) => {
      dedos.delete(e.pointerId);
      pinca = 0;
      el.style.cursor = "grab";
    };
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      zoom(e.deltaY > 0 ? 1.1 : 0.9);
    };
    // Com o ponteiro sobre o mapa a cidade para de girar, para os marcadores não fugirem do clique.
    let sobre = false;
    const entrou = () => { sobre = true; };
    const saiu = () => { sobre = false; ultimoToque = performance.now(); };
    host.addEventListener("pointerenter", entrou);
    host.addEventListener("pointerleave", saiu);
    el.addEventListener("pointerdown", baixo);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", cima);
    el.addEventListener("pointercancel", cima);
    el.addEventListener("wheel", roda, { passive: false });

    const ajustar = () => {
      const w = host.clientWidth, h = host.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(ajustar);
    ro.observe(host);
    ajustar();

    const v = new THREE.Vector3();
    const posicionar = (alvo: HTMLElement | null, x: number, y: number, z: number, limite = 60) => {
      if (!alvo) return;
      v.set(x, y, z);
      const dist = v.distanceTo(camera.position);
      v.project(camera);
      const fora = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05 || dist > limite;
      alvo.style.display = fora ? "none" : "";
      if (fora) return;
      alvo.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2) * host.clientWidth}px,${((1 - v.y) / 2) * host.clientHeight}px)`;
    };

    // Posição na tela de um ponto da cena (null quando fora da vista).
    const projetar = (x: number, y: number, z: number): { x: number; y: number } | null => {
      v.set(x, y, z).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.1) return null;
      return { x: ((v.x + 1) / 2) * host.clientWidth, y: ((1 - v.y) / 2) * host.clientHeight };
    };
    const tela: Record<string, { x: number; y: number } | null> = {};

    let raf = 0;
    const relogio = new THREE.Clock();
    const quadro = () => {
      raf = requestAnimationFrame(quadro);
      const t = relogio.getElapsedTime();
      const sel = selRef.current;

      // Mudou a missão selecionada: voa até ela (ou volta à visão geral).
      if (sel !== selAnterior) {
        selAnterior = sel;
        const o = sel ? OBRAS[sel] : null;
        if (o) {
          meta.alvo.set(o.x / M, 0.9, -o.y / M);
          meta.raio = 12;
          meta.pol = 0.92;
          // No desktop o painel da missão cobre a esquerda do mapa: desloca o
          // alvo para a obra aparecer na parte livre.
          if (host.clientWidth >= 900) {
            meta.alvo.x -= Math.cos(meta.az) * 2.6;
            meta.alvo.z += Math.sin(meta.az) * 2.6;
          }
        } else if (sel === null) {
          meta.alvo.copy(GERAL.alvo);
          meta.raio = GERAL.raio;
        }
      }
      // Sem ninguém mexendo, a cidade gira devagar.
      if (!reduzir && !sel && !sobre && performance.now() - ultimoToque > 6000) meta.az += 0.0009;

      const k = reduzir ? 1 : 0.07;
      cam.az += (meta.az - cam.az) * k;
      cam.pol += (meta.pol - cam.pol) * k;
      cam.raio += (meta.raio - cam.raio) * k;
      cam.alvo.lerp(meta.alvo, k);
      camera.position.set(
        cam.alvo.x + cam.raio * Math.sin(cam.pol) * Math.sin(cam.az),
        cam.alvo.y + cam.raio * Math.cos(cam.pol),
        cam.alvo.z + cam.raio * Math.sin(cam.pol) * Math.cos(cam.az),
      );
      camera.lookAt(cam.alvo);

      for (const f of farois) {
        const estado = estadosRef.current[f.id] ?? "livre";
        const cor = COR[estado];
        const ativo = sel === f.id;
        (f.feixe.material as THREE.ShaderMaterial).uniforms.cor.value.set(cor);
        (f.feixe.material as THREE.ShaderMaterial).uniforms.forca.value = ativo ? 1.5 : sel ? 0.45 : 1;
        (f.cristal.material as THREE.MeshStandardMaterial).emissive.set(cor);
        (f.anel.material as THREE.MeshBasicMaterial).color.set(cor);
        if (f.zona) (f.zona.material as THREE.MeshBasicMaterial).color.set(cor);
        const pulso = reduzir ? 0.5 : (t * 0.7 + f.fase) % 1;
        f.anel.scale.setScalar(1 + pulso * (ativo ? 4 : 2.2));
        (f.anel.material as THREE.MeshBasicMaterial).opacity = (1 - pulso) * 0.9;
        f.cristal.rotation.y = reduzir ? 0 : t * 0.9 + f.fase;
        f.cristal.position.y = f.altura + (reduzir ? 0 : Math.sin(t * 1.6 + f.fase) * 0.07);
        f.cristal.scale.setScalar(ativo ? 1.5 : 1);
        tela[f.id] = projetar(f.grupo.position.x, f.altura + 0.55, f.grupo.position.z);
      }
      // Marcadores muito próximos na tela são empilhados, para nenhum cobrir o outro.
      const visiveis = farois.map((f) => ({ id: f.id, p: tela[f.id] })).filter((m) => m.p).sort((a, b) => b.p!.y - a.p!.y);
      const postos: { x: number; y: number }[] = [];
      for (const m of visiveis) {
        let y = m.p!.y;
        for (let n = 0; n < 8; n++) {
          const bate = postos.find((q) => Math.abs(q.x - m.p!.x) < 74 && Math.abs(q.y - y) < 30);
          if (!bate) break;
          y = bate.y - 30;
        }
        postos.push({ x: m.p!.x, y });
        const el2 = marcadores.current[m.id];
        if (el2) {
          el2.style.display = "";
          el2.style.transform = `translate(-50%,-100%) translate(${m.p!.x}px,${y}px)`;
        }
      }
      for (const f of farois) if (!tela[f.id] && marcadores.current[f.id]) marcadores.current[f.id]!.style.display = "none";

      nomes.forEach((n, i) => posicionar(etiquetas.current[i], n.x / M, n.alt / M, -n.y / M, n.tipo === "marco" ? 15 : 70));

      // Posição de quem está jogando, quando a localização foi permitida.
      const e = euPos.current;
      if (euRef.current) {
        if (e) {
          const x = (e.lon - ORIGEM.lon) * 111_320 * Math.cos((ORIGEM.lat * Math.PI) / 180);
          const y = (e.lat - ORIGEM.lat) * 110_574;
          posicionar(euRef.current, x / M, 0.05, -y / M);
        } else euRef.current.style.display = "none";
      }
      renderer.render(cena, camera);
    };
    quadro();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointerenter", entrou);
      host.removeEventListener("pointerleave", saiu);
      controle.current = null;
      cena.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [noMapa, nomes]);

  return (
    <div
      ref={hostRef}
      className="relative h-[68vh] min-h-[440px] w-full overflow-hidden rounded-3xl border border-white/10 bg-[#131a2e] sm:min-h-[560px]"
    >
      {/* Vinheta para dar foco no centro e legibilidade às bordas */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse at 50% 55%, transparent 45%, rgba(11,15,26,.72) 100%)" }}
        aria-hidden
      />

      {/* Nomes de águas, bairros e prédios conhecidos */}
      {nomes.map((n, i) => (
        <span
          key={n.texto}
          ref={(el) => { etiquetas.current[i] = el; }}
          aria-hidden
          className={`pointer-events-none absolute left-0 top-0 whitespace-nowrap ${
            n.tipo === "agua"
              ? "font-display text-sm italic text-[#8AA2DC]/80"
              : n.tipo === "bairro"
                ? "font-mono text-[10px] uppercase tracking-[0.2em] text-white/55"
                : "rounded bg-[#0B0F1A]/70 px-1.5 py-0.5 text-[10px] font-medium text-white/85"
          }`}
        >
          {n.texto}
        </span>
      ))}

      <span ref={euRef} aria-hidden className="pointer-events-none absolute left-0 top-0" style={{ display: "none" }}>
        <span className="relative -mb-2 block h-4 w-4">
          <span className="absolute inset-0 animate-ping rounded-full bg-sky-400/70" />
          <span className="absolute inset-0.5 rounded-full border-2 border-white bg-sky-500" />
        </span>
      </span>

      {/* Marcadores das missões: botões de verdade */}
      {noMapa.map((m) => {
        const estado = estados[m.id] ?? "livre";
        const ativo = selecionada === m.id;
        return (
          <button
            key={m.id}
            ref={(el) => { marcadores.current[m.id] = el; }}
            type="button"
            onClick={() => onSelecionar(ativo ? null : m.id)}
            aria-pressed={ativo}
            aria-label={`Missão ${m.numero}: ${m.titulo}. Vale até ${xp[m.id] ?? 0} pontos.`}
            className={`absolute left-0 top-0 flex items-center gap-1.5 rounded-full border px-2 py-1 font-mono text-[11px] font-bold shadow-lg backdrop-blur transition-[background,box-shadow,border-color] ${
              ativo ? "z-20 bg-white text-[#0B0F1A]" : "z-10 bg-[#0B0F1A]/80 text-white hover:bg-[#0B0F1A]"
            }`}
            style={{ borderColor: COR[estado], boxShadow: ativo ? `0 0 0 4px ${COR[estado]}55, 0 8px 24px ${COR[estado]}66` : undefined }}
          >
            <span
              className="grid h-5 w-5 place-items-center rounded-full text-[10px] text-[#0B0F1A]"
              style={{ background: COR[estado] }}
            >
              {estado === "feita" ? "✓" : m.numero}
            </span>
            <span>+{xp[m.id] ?? 0}</span>
          </button>
        );
      })}

      {/* Controles */}
      <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1.5">
        {[
          ["+", "Aproximar", () => controle.current?.zoom(0.78)],
          ["−", "Afastar", () => controle.current?.zoom(1.28)],
          ["⌂", "Ver a cidade inteira", () => { onSelecionar(null); controle.current?.geral(); }],
        ].map(([s, rot, fn]) => (
          <button
            key={rot as string}
            type="button"
            onClick={fn as () => void}
            aria-label={rot as string}
            title={rot as string}
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-[#0B0F1A]/80 text-lg font-semibold text-white backdrop-blur transition hover:bg-white hover:text-[#0B0F1A]"
          >
            {s as string}
          </button>
        ))}
      </div>

      <p className="pointer-events-none absolute bottom-3 left-4 z-10 font-mono text-[10px] text-white/45">
        Mapa: © colaboradores do OpenStreetMap
      </p>
    </div>
  );
}
