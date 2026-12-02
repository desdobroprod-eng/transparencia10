"use client";

// O mundo da Missão Patrimônio: Centro de São Luís em 3D, com câmera livre,
// minimapa e os marcadores das obras. A construção da cidade está em cidade3d.ts.
// Os marcadores são botões HTML sobre o canvas, para funcionarem com teclado e
// leitor de tela; o quadro de missões da página é a alternativa sem 3D.

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { Missao } from "@/lib/fiscalizacao";
import { COR_ESTADO, type EstadoMissao, type Posicao } from "@/lib/jogo-patrimonio";
import { CIDADE, EXAGERO, M, OBRAS, TERRA, acaso, criarMundo, paraMetros } from "./cidade3d";

// Prédios que ganham nome no mapa (os mais conhecidos do Centro).
const MARCOS = [
  "Palácio dos Leões", "Catedral de Nossa Senhora da Vitória", "Mercado Central de São Luís",
  "Mercado das Tulhas", "Biblioteca Benedito Leite", "Palácio de La Ravardiére",
  "Casa do Maranhão", "Museu do Reggae Maranhão", "Igreja de Santo Antônio",
];

// Minimapa: fundo desenhado uma vez (norte para cima), depois só gira e desliza.
const MM = { px: 0.16, meio: 3200 }; // pixels por metro e meia largura coberta, em metros
function fundoDoMinimapa(): HTMLCanvasElement {
  const lado = Math.round(MM.meio * 2 * MM.px);
  const c = document.createElement("canvas");
  c.width = c.height = lado;
  const g = c.getContext("2d")!;
  const X = (x: number) => (x + MM.meio) * MM.px, Y = (y: number) => (MM.meio - y) * MM.px;
  const anel = (pts: [number, number][]) => {
    pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
    g.closePath();
  };
  g.fillStyle = "#0d1a3a";
  g.fillRect(0, 0, lado, lado);
  g.fillStyle = "#232844";
  for (const t of TERRA) {
    g.beginPath();
    anel(t.externo);
    t.furos.forEach(anel);
    g.fill("evenodd");
  }
  g.fillStyle = "#2c6a4c";
  for (const p of CIDADE.pracas) { g.beginPath(); anel(p); g.fill(); }
  g.fillStyle = "#4b527c";
  for (const q of CIDADE.quadras) { g.beginPath(); anel(q); g.fill(); }
  g.fillStyle = "#c9a56a";
  for (const p of CIDADE.predios) if (p.nome) { g.beginPath(); anel(p.p); g.fill(); }
  g.lineCap = g.lineJoin = "round";
  for (const v of CIDADE.vias) {
    if (!v.t) continue;
    g.strokeStyle = "#8f97c4";
    g.lineWidth = 1.5;
    g.beginPath();
    v.p.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
    g.stroke();
  }
  return c;
}

export default function CenaMissoes({
  missoes,
  estados,
  xp,
  selecionada,
  onSelecionar,
  eu,
  rumo,
  seguir,
  apresentacao,
  leve,
  distancias,
}: {
  missoes: Missao[];
  estados: Record<string, EstadoMissao>;
  xp: Record<string, number>;
  selecionada: string | null;
  onSelecionar: (id: string | null) => void;
  eu?: Posicao | null;
  rumo?: number | null;         // para onde o aparelho aponta (graus), quando há bússola
  seguir?: boolean;             // câmera acompanha quem joga
  apresentacao?: boolean;       // tela de abertura: câmera passeia sozinha
  leve?: boolean;               // aparelho modesto: sem sombras e com menos resolução
  distancias?: Record<string, number>;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const miniRef = useRef<HTMLCanvasElement>(null);
  const marcadores = useRef<Record<string, HTMLButtonElement | null>>({});
  const etiquetas = useRef<(HTMLSpanElement | null)[]>([]);
  const vivo = useRef({ selecionada, estados, eu, rumo, seguir, apresentacao });
  vivo.current = { selecionada, estados, eu, rumo, seguir, apresentacao };
  const controle = useRef<{ zoom: (f: number) => void; geral: () => void; girar: (d: number) => void } | null>(null);

  const noMapa = useMemo(() => missoes.filter((m) => OBRAS[m.id]), [missoes]);

  // Nomes fixos no mapa: águas, bairros e prédios conhecidos.
  const nomes = useMemo(() => {
    const lista: { x: number; y: number; alt: number; texto: string; tipo: "agua" | "marco" | "bairro" }[] = [
      { x: -1500, y: 300, alt: 0, texto: "Baía de São Marcos", tipo: "agua" },
      { x: 700, y: 950, alt: 0, texto: "Rio Anil", tipo: "agua" },
      { x: -750, y: -1000, alt: 0, texto: "Rio Bacanga", tipo: "agua" },
      { x: -330, y: 60, alt: 70, texto: "Praia Grande", tipo: "bairro" },
      { x: 560, y: -1260, alt: 70, texto: "Madre Deus", tipo: "bairro" },
    ];
    for (const p of CIDADE.predios) {
      if (!p.nome || !MARCOS.includes(p.nome)) continue;
      const cx = p.p.reduce((s, q) => s + q[0], 0) / p.p.length;
      const cy = p.p.reduce((s, q) => s + q[1], 0) / p.p.length;
      lista.push({ x: cx, y: cy, alt: (p.h + 4) * EXAGERO + 16, texto: p.nome.replace(" de São Luís", "").replace(" Maranhão", ""), tipo: "marco" });
    }
    return lista;
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduzir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const renderer = new THREE.WebGLRenderer({ antialias: !leve, alpha: false, powerPreference: "high-performance" });
    const dpr = Math.min(window.devicePixelRatio, leve ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = !leve;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;outline:none";
    host.prepend(renderer.domElement);

    const mundo = criarMundo({ sombras: !leve });
    const cena = mundo.cena;
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(dpr);
    composer.addPass(new RenderPass(cena, camera));
    const brilho = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.5, 1.0);
    composer.addPass(brilho);
    composer.addPass(new OutputPass());

    // ── Marcadores das obras: coluna de luz, cristal e anel no chão ──────────
    const feixeGeo = new THREE.CylinderGeometry(0.035, 0.12, 1, 20, 1, true);
    feixeGeo.translate(0, 0.5, 0);
    const feixeMat = () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        uniforms: { cor: { value: new THREE.Color() }, forca: { value: 1 } },
        vertexShader: "varying float h; void main(){ h = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: "uniform vec3 cor; uniform float forca; varying float h; void main(){ float a = pow(1.0 - h, 1.4) * forca; gl_FragColor = vec4(cor * 1.5 * a, 1.0); }",
      });
    const farois = noMapa.map((ms) => {
      const o = OBRAS[ms.id];
      const altura = 1.3 + Math.min(1, Math.log10(Math.max(ms.contrato.valor || 1, 1e4)) / 8) * 2.6;
      const grupo = new THREE.Group();
      grupo.position.set(o.x / M, 0, -o.y / M);
      const feixe = new THREE.Mesh(feixeGeo, feixeMat());
      feixe.scale.y = altura;
      const cristal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.2, 0),
        new THREE.MeshStandardMaterial({ color: "#ffffff", emissiveIntensity: 3.2, roughness: 0.2, metalness: 0.1, fog: false }),
      );
      cristal.scale.y = 1.5;
      const anel = new THREE.Mesh(
        new THREE.RingGeometry(0.3, 0.37, 48),
        new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
      );
      anel.rotation.x = -Math.PI / 2;
      anel.position.y = 0.025;
      // Endereço aproximado: disco translúcido mostra a área de incerteza.
      let zona: THREE.Mesh | null = null;
      if (o.aproximado) {
        zona = new THREE.Mesh(
          new THREE.CircleGeometry(1.5, 48),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.14, depthWrite: false, fog: false }),
        );
        zona.rotation.x = -Math.PI / 2;
        zona.position.y = 0.02;
        grupo.add(zona);
      }
      grupo.add(feixe, cristal, anel);
      cena.add(grupo);
      return { id: ms.id, grupo, feixe, cristal, anel, zona, altura, fase: acaso(ms.numero) * 6.28 };
    });

    // ── Quem joga: seta no chão, na posição do GPS ───────────────────────────
    const jogador = new THREE.Group();
    const seta = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.3, 4),
      new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#4ea8ff", emissiveIntensity: 2.4, roughness: 0.3, fog: false }),
    );
    seta.rotation.x = -Math.PI / 2;
    seta.scale.z = 0.35;
    seta.position.y = 0.12;
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.25, 40),
      new THREE.MeshBasicMaterial({ color: "#4ea8ff", transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.03;
    jogador.add(seta, halo);
    jogador.visible = false;
    cena.add(jogador);

    // ── Câmera em órbita ─────────────────────────────────────────────────────
    // Visão geral: de sudeste, olhando o Centro contra o pôr do sol na baía.
    const GERAL = { az: 1.02, pol: 1.33, raio: 17, alvo: new THREE.Vector3(0.2, 0, 3.2) };
    const cam = { az: GERAL.az + 0.9, pol: 1.02, raio: 40, alvo: new THREE.Vector3(1.5, 0, 6) };
    const meta = { az: GERAL.az, pol: GERAL.pol, raio: GERAL.raio, alvo: GERAL.alvo.clone() };
    const [lx0, ly0, lx1, ly1] = CIDADE.limite;
    const prender = () => {
      meta.alvo.x = THREE.MathUtils.clamp(meta.alvo.x, (lx0 - 600) / M, (lx1 + 600) / M);
      meta.alvo.z = THREE.MathUtils.clamp(meta.alvo.z, (-ly1 - 600) / M, (-ly0 + 600) / M);
    };
    let ultimoToque = performance.now();
    let selAnterior: string | null | undefined = undefined;
    let seguiaAntes = false;

    const zoom = (f: number) => {
      meta.raio = THREE.MathUtils.clamp(meta.raio * f, 3.2, 44);
      ultimoToque = performance.now();
    };
    controle.current = {
      zoom,
      girar: (d) => { meta.az += d; ultimoToque = performance.now(); },
      geral: () => {
        Object.assign(meta, { az: GERAL.az, pol: GERAL.pol, raio: GERAL.raio });
        meta.alvo.copy(GERAL.alvo);
      },
    };

    const dedos = new Map<number, { x: number; y: number }>();
    let pinca = 0;
    const el = renderer.domElement;
    el.tabIndex = 0;
    el.setAttribute("aria-label", "Mapa 3D do Centro de São Luís. Use as setas para mover, Q e E para girar, + e − para aproximar.");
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
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (e.shiftKey || e.buttons === 2) {
        // Arrastar com Shift (ou botão direito) desliza o mapa.
        const k = meta.raio * 0.0016;
        meta.alvo.x -= (Math.cos(meta.az) * dx + Math.sin(meta.az) * dy) * k;
        meta.alvo.z -= (-Math.sin(meta.az) * dx + Math.cos(meta.az) * dy) * k;
        prender();
      } else {
        meta.az -= dx * 0.006;
        meta.pol = THREE.MathUtils.clamp(meta.pol - dy * 0.004, 0.3, 1.42);
      }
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
    const semMenu = (e: Event) => e.preventDefault();
    // Teclado: setas ou WASD movem, Q e E giram, + e − aproximam.
    const teclas = new Set<string>();
    const desce = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", "q", "e", "+", "=", "-"].includes(k)) {
        teclas.add(k);
        e.preventDefault();
      }
    };
    const sobe = (e: KeyboardEvent) => teclas.delete(e.key.toLowerCase());
    const soltaTudo = () => teclas.clear();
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
    el.addEventListener("contextmenu", semMenu);
    el.addEventListener("keydown", desce);
    el.addEventListener("keyup", sobe);
    el.addEventListener("blur", soltaTudo);

    let largura = 1, altura = 1;
    const ajustar = () => {
      largura = Math.max(1, host.clientWidth);
      altura = Math.max(1, host.clientHeight);
      renderer.setSize(largura, altura, false);
      composer.setSize(largura, altura);
      camera.aspect = largura / altura;
      // Tela em pé (celular): abre mais o campo de visão para caber a cidade.
      camera.fov = camera.aspect < 0.8 ? 58 : 42;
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
      alvo.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2) * largura}px,${((1 - v.y) / 2) * altura}px)`;
    };
    // Posição na tela de um ponto da cena (null quando fora da vista).
    const projetar = (x: number, y: number, z: number): { x: number; y: number } | null => {
      v.set(x, y, z).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.1) return null;
      return { x: ((v.x + 1) / 2) * largura, y: ((1 - v.y) / 2) * altura };
    };
    const tela: Record<string, { x: number; y: number } | null> = {};

    // ── Minimapa ─────────────────────────────────────────────────────────────
    const fundo = fundoDoMinimapa();
    const mini = miniRef.current;
    const g2 = mini?.getContext("2d") ?? null;
    const desenharMinimapa = (t: number) => {
      if (!mini || !g2) return;
      const lado = mini.clientWidth;
      if (!lado) return;
      const r = Math.min(2, window.devicePixelRatio);
      if (mini.width !== Math.round(lado * r)) mini.width = mini.height = Math.round(lado * r);
      g2.setTransform(r, 0, 0, r, 0, 0);
      g2.clearRect(0, 0, lado, lado);
      const c = lado / 2, raio = c - 3;
      const alcance = THREE.MathUtils.clamp(cam.raio * 34, 260, 1500); // metros do centro à borda
      const esc = raio / alcance;                                      // pixels por metro
      const frente = -cam.az;                                          // para onde a câmera olha (rumo, em radianos)
      const cx = cam.alvo.x * M, cy = -cam.alvo.z * M;                 // centro, em metros
      g2.save();
      g2.beginPath();
      g2.arc(c, c, raio, 0, 6.2832);
      g2.clip();
      g2.fillStyle = "#0d1a3a";
      g2.fillRect(0, 0, lado, lado);
      g2.translate(c, c);
      g2.rotate(-frente);
      const k = esc / MM.px;
      g2.drawImage(fundo, -(cx + MM.meio) * MM.px * k, -(MM.meio - cy) * MM.px * k, fundo.width * k, fundo.height * k);
      g2.restore();

      // Do mundo (metros) para o minimapa, com a frente da câmera para cima.
      const sf = Math.sin(frente), cf = Math.cos(frente);
      const ponto = (x: number, y: number) => {
        const dx = x - cx, dy = y - cy;
        let px = (dx * cf - dy * sf) * esc, py = -(dx * sf + dy * cf) * esc;
        const d = Math.hypot(px, py), lim = raio - 7;
        const fora = d > lim;
        if (fora) { px *= lim / d; py *= lim / d; }
        return { x: c + px, y: c + py, fora };
      };
      // Cone de visão
      const grad = g2.createRadialGradient(c, c, 0, c, c, raio * 0.75);
      grad.addColorStop(0, "rgba(255,255,255,.26)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g2.fillStyle = grad;
      g2.beginPath();
      g2.moveTo(c, c);
      g2.arc(c, c, raio * 0.75, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42);
      g2.fill();

      const sel = vivo.current.selecionada;
      for (const f of farois) {
        const o = OBRAS[f.id];
        const p = ponto(o.x, o.y);
        const cor = COR_ESTADO[vivo.current.estados[f.id] ?? "livre"];
        const ativo = sel === f.id;
        if (ativo && !reduzir) {
          g2.strokeStyle = cor;
          g2.globalAlpha = 1 - ((t * 0.9) % 1);
          g2.lineWidth = 1.5;
          g2.beginPath();
          g2.arc(p.x, p.y, 5 + ((t * 0.9) % 1) * 9, 0, 6.2832);
          g2.stroke();
          g2.globalAlpha = 1;
        }
        g2.fillStyle = cor;
        g2.strokeStyle = "#0B0F1A";
        g2.lineWidth = 1.5;
        g2.beginPath();
        const s = p.fora ? 3.2 : ativo ? 5.5 : 4.4;
        g2.moveTo(p.x, p.y - s); g2.lineTo(p.x + s, p.y); g2.lineTo(p.x, p.y + s); g2.lineTo(p.x - s, p.y);
        g2.closePath();
        g2.fill();
        g2.stroke();
      }
      // Quem joga
      const e = vivo.current.eu;
      if (e) {
        const m = paraMetros(e.lat, e.lon);
        const p = ponto(m.x, m.y);
        const ang = vivo.current.rumo != null ? (vivo.current.rumo * Math.PI) / 180 - frente : 0;
        g2.save();
        g2.translate(p.x, p.y);
        g2.rotate(ang);
        g2.fillStyle = "#4ea8ff";
        g2.strokeStyle = "#fff";
        g2.lineWidth = 1.5;
        g2.beginPath();
        g2.moveTo(0, -7); g2.lineTo(5, 5); g2.lineTo(0, 2.5); g2.lineTo(-5, 5);
        g2.closePath();
        g2.fill();
        g2.stroke();
        g2.restore();
      }
      // Aro e o norte
      g2.strokeStyle = "rgba(255,255,255,.85)";
      g2.lineWidth = 2;
      g2.beginPath();
      g2.arc(c, c, raio, 0, 6.2832);
      g2.stroke();
      const nx = c + Math.sin(-frente) * (raio - 1), ny = c - Math.cos(-frente) * (raio - 1);
      g2.fillStyle = "#0B0F1A";
      g2.beginPath();
      g2.arc(nx, ny, 8.5, 0, 6.2832);
      g2.fill();
      g2.stroke();
      g2.fillStyle = "#fff";
      g2.font = "700 10px 'Barlow Condensed', system-ui, sans-serif";
      g2.textAlign = "center";
      g2.textBaseline = "middle";
      g2.fillText("N", nx, ny + 0.5);
    };

    let raf = 0;
    const relogio = new THREE.Clock();
    let anterior = 0;
    const quadro = () => {
      raf = requestAnimationFrame(quadro);
      const t = relogio.getElapsedTime();
      const dt = Math.min(0.05, t - anterior);
      anterior = t;
      const { selecionada: sel, eu: e, rumo: r, seguir: seg, apresentacao: apr } = vivo.current;

      // Teclado
      if (teclas.size) {
        ultimoToque = performance.now();
        const passo = meta.raio * 0.55 * dt;
        const fx = -Math.sin(meta.az), fz = -Math.cos(meta.az);
        let a = 0, l = 0;
        if (teclas.has("arrowup") || teclas.has("w")) a += 1;
        if (teclas.has("arrowdown") || teclas.has("s")) a -= 1;
        if (teclas.has("arrowright") || teclas.has("d")) l += 1;
        if (teclas.has("arrowleft") || teclas.has("a")) l -= 1;
        meta.alvo.x += (fx * a - fz * l) * passo;
        meta.alvo.z += (fz * a + fx * l) * passo;
        if (teclas.has("q")) meta.az += 1.4 * dt;
        if (teclas.has("e")) meta.az -= 1.4 * dt;
        if (teclas.has("+") || teclas.has("=")) zoom(1 - 1.2 * dt);
        if (teclas.has("-")) zoom(1 + 1.2 * dt);
        prender();
      }

      // Posição de quem joga
      const jm = e ? paraMetros(e.lat, e.lon) : null;
      const noMundo = !!jm && jm.x > lx0 - 1500 && jm.x < lx1 + 1500 && jm.y > ly0 - 1500 && jm.y < ly1 + 1500;
      jogador.visible = noMundo;
      if (jm && noMundo) {
        jogador.position.set(jm.x / M, 0, -jm.y / M);
        if (r != null) jogador.rotation.y = -(r * Math.PI) / 180;
        const p = reduzir ? 0.4 : (t * 0.8) % 1;
        halo.scale.setScalar(1 + p * 2.4);
        (halo.material as THREE.MeshBasicMaterial).opacity = 1 - p;
      }

      if (apr) {
        // Abertura: a câmera passeia devagar em volta do Centro.
        meta.alvo.copy(GERAL.alvo);
        meta.raio = 21;
        meta.pol = 1.36;
        if (!reduzir) meta.az += 0.045 * dt;
        selAnterior = undefined;
      } else if (seg && jm && noMundo) {
        // Acompanha quem joga, com a câmera atrás do rumo da bússola.
        meta.alvo.set(jm.x / M, 0.2, -jm.y / M);
        if (!seguiaAntes) { meta.raio = 5.5; meta.pol = 1.12; }
        if (r != null && performance.now() - ultimoToque > 2500) {
          const alvoAz = -(r * Math.PI) / 180;
          meta.az += Math.atan2(Math.sin(alvoAz - meta.az), Math.cos(alvoAz - meta.az)) * 0.08;
        }
        selAnterior = undefined;
      } else if (sel !== selAnterior) {
        // Mudou a missão selecionada: voa até ela (ou volta à visão geral).
        const primeira = selAnterior === undefined;
        selAnterior = sel;
        const o = sel ? OBRAS[sel] : null;
        if (o) {
          meta.alvo.set(o.x / M, 0.7, -o.y / M);
          meta.raio = 7.5;
          meta.pol = 1.2;
          // No desktop o painel da missão cobre a direita: desloca o alvo para a obra aparecer na parte livre.
          if (largura >= 640) {
            meta.alvo.x += Math.cos(meta.az) * 1.7;
            meta.alvo.z -= Math.sin(meta.az) * 1.7;
          }
        } else if (!primeira || seguiaAntes) {
          Object.assign(meta, { az: GERAL.az, pol: GERAL.pol, raio: GERAL.raio });
          meta.alvo.copy(GERAL.alvo);
        }
      }
      seguiaAntes = !!(seg && noMundo);
      // Sem ninguém mexendo, a cidade gira devagar.
      if (!reduzir && !apr && !sel && !seg && !sobre && performance.now() - ultimoToque > 7000) meta.az += 0.02 * dt;

      const k = reduzir ? 1 : 1 - Math.exp(-dt * 3.4);
      cam.az += (meta.az - cam.az) * k;
      cam.pol += (meta.pol - cam.pol) * k;
      cam.raio += (meta.raio - cam.raio) * k;
      cam.alvo.lerp(meta.alvo, k);
      camera.position.set(
        cam.alvo.x + cam.raio * Math.sin(cam.pol) * Math.sin(cam.az),
        Math.max(0.12, cam.alvo.y + cam.raio * Math.cos(cam.pol)),
        cam.alvo.z + cam.raio * Math.sin(cam.pol) * Math.cos(cam.az),
      );
      camera.lookAt(cam.alvo);

      for (const f of farois) {
        const estado = vivo.current.estados[f.id] ?? "livre";
        const cor = COR_ESTADO[estado];
        const ativo = sel === f.id;
        (f.feixe.material as THREE.ShaderMaterial).uniforms.cor.value.set(cor);
        (f.feixe.material as THREE.ShaderMaterial).uniforms.forca.value = ativo ? 1.5 : sel ? 0.35 : 0.9;
        (f.cristal.material as THREE.MeshStandardMaterial).emissive.set(cor);
        (f.anel.material as THREE.MeshBasicMaterial).color.set(cor);
        if (f.zona) (f.zona.material as THREE.MeshBasicMaterial).color.set(cor);
        const pulso = reduzir ? 0.5 : (t * 0.7 + f.fase) % 1;
        f.anel.scale.setScalar(1 + pulso * (ativo ? 4 : 2.2));
        (f.anel.material as THREE.MeshBasicMaterial).opacity = (1 - pulso) * 0.9;
        f.cristal.rotation.y = reduzir ? 0 : t * 0.9 + f.fase;
        f.cristal.position.y = f.altura + (reduzir ? 0 : Math.sin(t * 1.6 + f.fase) * 0.07);
        const s = ativo ? 1.5 : 1;
        f.cristal.scale.set(s, s * 1.5, s);
        tela[f.id] = apr ? null : projetar(f.grupo.position.x, f.altura + 0.5, f.grupo.position.z);
      }
      // Marcadores muito próximos na tela são empilhados, para nenhum cobrir o outro.
      const visiveis = farois.map((f) => ({ id: f.id, p: tela[f.id] })).filter((m) => m.p).sort((a, b) => b.p!.y - a.p!.y);
      const postos: { x: number; y: number }[] = [];
      for (const m of visiveis) {
        let y = m.p!.y;
        for (let n = 0; n < 8; n++) {
          const bate = postos.find((q) => Math.abs(q.x - m.p!.x) < 92 && Math.abs(q.y - y) < 34);
          if (!bate) break;
          y = bate.y - 34;
        }
        postos.push({ x: m.p!.x, y });
        const el2 = marcadores.current[m.id];
        if (el2) {
          el2.style.display = "";
          el2.style.transform = `translate(-50%,-100%) translate(${m.p!.x}px,${y}px)`;
        }
      }
      for (const f of farois) if (!tela[f.id] && marcadores.current[f.id]) marcadores.current[f.id]!.style.display = "none";

      nomes.forEach((n, i) => {
        if (apr) { if (etiquetas.current[i]) etiquetas.current[i]!.style.display = "none"; return; }
        posicionar(etiquetas.current[i], n.x / M, n.alt / M, -n.y / M, n.tipo === "marco" ? 11 : 60);
      });

      mundo.atualizar(t, camera, altura * dpr, reduzir);
      composer.render();
      desenharMinimapa(t);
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
      brilho.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [noMapa, nomes, leve]);

  return (
    <div ref={hostRef} className="absolute inset-0 overflow-hidden bg-[#1a1030]">
      {/* Escurece as bordas, para o HUD ler bem sobre a cidade */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(180deg, rgba(8,6,20,.5) 0%, transparent 20%, transparent 70%, rgba(8,6,20,.6) 100%)" }}
        aria-hidden
      />

      {/* Nomes de águas, bairros e prédios conhecidos */}
      {nomes.map((n, i) => (
        <span
          key={n.texto}
          ref={(el) => { etiquetas.current[i] = el; }}
          aria-hidden
          style={{ display: "none" }}
          className={`pointer-events-none absolute left-0 top-0 whitespace-nowrap ${
            n.tipo === "agua"
              ? "font-display text-sm italic text-white/60"
              : n.tipo === "bairro"
                ? "font-hud text-xs font-semibold uppercase tracking-[0.28em] text-white/60"
                : "rounded-sm bg-black/55 px-1.5 py-0.5 font-hud text-[11px] font-semibold uppercase tracking-wider text-white/90"
          }`}
        >
          {n.texto}
        </span>
      ))}

      {/* Marcadores das missões: botões de verdade */}
      {noMapa.map((m) => {
        const estado = estados[m.id] ?? "livre";
        const ativo = selecionada === m.id;
        const cor = COR_ESTADO[estado];
        const d = distancias?.[m.id];
        return (
          <button
            key={m.id}
            ref={(el) => { marcadores.current[m.id] = el; }}
            type="button"
            onClick={() => onSelecionar(ativo ? null : m.id)}
            aria-pressed={ativo}
            aria-label={`Missão ${m.numero}: ${m.titulo}. Vale até ${xp[m.id] ?? 0} pontos.`}
            style={{ display: "none", ["--cor" as string]: cor }}
            className={`marcador-missao absolute left-0 top-0 ${ativo ? "z-20" : "z-10"}`}
            data-ativo={ativo}
          >
            <span className="marcador-num">{estado === "feita" ? "✓" : m.numero}</span>
            <span className="marcador-txt">
              {d != null ? (d < 1000 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace(".", ",")} km`) : `+${xp[m.id] ?? 0}`}
            </span>
          </button>
        );
      })}

      {/* Minimapa */}
      <div className={`absolute bottom-4 left-4 z-20 transition-opacity duration-500 ${apresentacao ? "opacity-0" : "opacity-100"} max-sm:bottom-auto max-sm:left-3 max-sm:top-3`}>
        <canvas
          ref={miniRef}
          className="h-[104px] w-[104px] rounded-full shadow-[0_10px_40px_rgba(0,0,0,.6)] sm:h-[184px] sm:w-[184px]"
          role="img"
          aria-label="Minimapa: as obras aparecem como losangos coloridos e o N marca o norte."
        />
      </div>

      {/* Controles da câmera */}
      <div className={`absolute bottom-4 left-[212px] z-20 hidden gap-1.5 transition-opacity duration-500 sm:flex ${apresentacao ? "pointer-events-none opacity-0" : "opacity-100"}`}>
        {[
          ["+", "Aproximar", () => controle.current?.zoom(0.75)],
          ["−", "Afastar", () => controle.current?.zoom(1.33)],
          ["↺", "Girar para a esquerda", () => controle.current?.girar(0.5)],
          ["↻", "Girar para a direita", () => controle.current?.girar(-0.5)],
          ["⌂", "Ver a cidade inteira", () => { onSelecionar(null); controle.current?.geral(); }],
        ].map(([s, rot, fn]) => (
          <button
            key={rot as string}
            type="button"
            onClick={fn as () => void}
            aria-label={rot as string}
            title={rot as string}
            className="grid h-9 w-9 place-items-center rounded-md border border-white/20 bg-black/55 text-base font-semibold text-white backdrop-blur transition hover:border-white hover:bg-white hover:text-black"
          >
            {s as string}
          </button>
        ))}
      </div>
    </div>
  );
}
