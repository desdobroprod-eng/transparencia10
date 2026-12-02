// Construção da cena 3D da Missão Patrimônio: o Centro de São Luís ao pôr do sol.
//
// A forma da cidade vem do OpenStreetMap (scripts/gerar-mapa-fiscalizacao.py):
// costa, quarteirões fechados pela malha de ruas, praças, prédios mapeados e o
// traçado das vias. O que é ilustrativo, e a página diz isso: a altura dos
// quarteirões, as janelas acesas, as luzes da rua, o trânsito e as palmeiras.

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import mapa from "@/lib/mapa-centro-sao-luis.json";
import cidade from "@/lib/mapa-centro-3d.json";

export const M = 100;        // metros por unidade da cena
export const EXAGERO = 2.4;  // exagero vertical, para a cidade "ler" de longe

export type Ponto = [number, number];
type Terra = { externo: Ponto[]; furos: Ponto[][] };
export type ObraGeo = { x: number; y: number; local: string; aproximado: boolean; lat: number; lon: number };
type Cidade = {
  limite: [number, number, number, number];
  quadras: Ponto[][];
  pracas: Ponto[][];
  predios: { p: Ponto[]; h: number; nome?: string }[];
  ruas: { nome: string; x: number; y: number; ang: number }[];
  vias: { p: Ponto[]; t: number }[];
};

export const TERRA = (mapa as unknown as { terra: Terra[] }).terra;
export const OBRAS = (mapa as unknown as { obras: Record<string, ObraGeo> }).obras;
export const ORIGEM = (mapa as unknown as { origem: { lat: number; lon: number } }).origem;
export const CIDADE = cidade as unknown as Cidade;

// Direção do sol: quase no horizonte, a oeste-noroeste, sobre a Baía de São Marcos.
export const SOL = new THREE.Vector3(-0.956, 0.1, -0.292).normalize();
// A luz vem um pouco mais alta que o disco do sol, para os telhados não ficarem no escuro.
const LUZ = new THREE.Vector3(-0.956, 0.26, -0.292).normalize();
export const COR_NEVOA = new THREE.Color("#4a2a5c");

// Latitude e longitude -> metros a partir da origem (x = leste, y = norte).
export function paraMetros(lat: number, lon: number): { x: number; y: number } {
  return {
    x: (lon - ORIGEM.lon) * 111_320 * Math.cos((ORIGEM.lat * Math.PI) / 180),
    y: (lat - ORIGEM.lat) * 110_574,
  };
}

// Número pseudoaleatório estável a partir de um índice (mesma cidade a cada visita).
export const acaso = (i: number, s = 1) => {
  const v = Math.sin(i * 127.1 * s + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export function dentro(p: Ponto, anel: Ponto[]): boolean {
  let d = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i], [xj, yj] = anel[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}
export const emTerra = (p: Ponto) => TERRA.some((t) => dentro(p, t.externo) && !t.furos.some((f) => dentro(p, f)));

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
    const g = new THREE.ExtrudeGeometry(forma(it.anel), { depth: it.altura, bevelEnabled: false });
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

// ── Céu e água compartilham a mesma função de cor do céu ────────────────────
const GLSL_CEU = /* glsl */ `
  uniform vec3 uSol;
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float ruido(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * ruido(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
  vec3 corDoCeu(vec3 d){
    float h = clamp(d.y, 0.0, 1.0);
    vec3 c = mix(vec3(0.98, 0.40, 0.13), vec3(0.92, 0.20, 0.36), smoothstep(0.0, 0.11, h));
    c = mix(c, vec3(0.46, 0.13, 0.55), smoothstep(0.07, 0.30, h));
    c = mix(c, vec3(0.08, 0.06, 0.26), smoothstep(0.24, 0.72, h));
    // O lado oposto ao sol é mais frio e escuro.
    float lado = dot(normalize(d.xz + 1e-5), normalize(uSol.xz)) * 0.5 + 0.5;
    c = mix(c * vec3(0.26, 0.30, 0.70), c, smoothstep(0.05, 0.85, lado));
    float s = max(dot(normalize(d), uSol), 0.0);
    c += vec3(1.0, 0.44, 0.16) * pow(s, 40.0) * 0.5;
    c += vec3(1.0, 0.30, 0.28) * pow(s, 4.0) * 0.14;
    return c;
  }
`;

function criarCeu(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { uSol: { value: SOL }, uTempo: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir; uniform float uTempo;
      ${GLSL_CEU}
      void main(){
        vec3 d = normalize(vDir);
        vec3 c = corDoCeu(d);
        float s = max(dot(d, uSol), 0.0);
        c += vec3(1.0, 0.80, 0.50) * smoothstep(0.9991, 0.9996, s) * 3.2;   // disco do sol
        // Nuvens altas, acesas por baixo pelo sol.
        vec2 p = d.xz / (d.y + 0.16) * 1.15;
        float n = fbm(p + vec2(uTempo * 0.006, 0.0));
        float nuvem = smoothstep(0.50, 0.78, n) * smoothstep(0.015, 0.16, d.y) * (1.0 - smoothstep(0.55, 0.9, d.y));
        vec3 corNuvem = mix(vec3(0.20, 0.10, 0.30), vec3(0.98, 0.42, 0.30), pow(s, 2.2));
        c = mix(c, corNuvem, nuvem * 0.82);
        // Primeiras estrelas no alto.
        vec2 e = d.xz / (d.y + 0.4) * 60.0;
        float estrela = step(0.9965, h21(floor(e))) * smoothstep(0.35, 0.8, d.y);
        c += vec3(0.8, 0.85, 1.0) * estrela * (0.6 + 0.4 * sin(uTempo * 2.0 + h21(floor(e)) * 40.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(190, 32, 16), mat);
  ceu.frustumCulled = false;
  return ceu;
}

function criarAgua(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: {
      uSol: { value: SOL },
      uTempo: { value: 0 },
      uCam: { value: new THREE.Vector3() },
      uNevoa: { value: COR_NEVOA },
    },
    vertexShader: /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      varying vec3 vW; uniform float uTempo; uniform vec3 uCam; uniform vec3 uNevoa;
      ${GLSL_CEU}
      void main(){
        vec2 p = vW.xz;
        float dist = length(uCam - vW);
        // Ondulação por ruído (sem ondas regulares, que viram listras de longe).
        float det = clamp(1.0 - dist / 60.0, 0.0, 1.0);
        vec2 q = p * vec2(1.0, 1.7);
        vec2 g = (vec2(ruido(q * 1.3 + uTempo * 0.10), ruido(q * 1.3 - uTempo * 0.08 + 31.0)) - 0.5) * 0.10;
        g += (vec2(ruido(q * 5.0 + uTempo * 0.35), ruido(q * 5.0 - uTempo * 0.30 + 5.0)) - 0.5) * 0.16 * (0.25 + 0.75 * det);
        g += (vec2(ruido(q * 17.0 + uTempo * 0.9), ruido(q * 17.0 - uTempo * 0.8 + 11.0)) - 0.5) * 0.22 * det;
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
        vec3 v = normalize(uCam - vW);
        vec3 r = reflect(-v, n); r.y = abs(r.y) + 0.02;
        float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
        vec3 c = mix(vec3(0.012, 0.022, 0.08), corDoCeu(normalize(r)) * 0.74, clamp(fres, 0.0, 1.0));
        c += vec3(1.0, 0.58, 0.26) * pow(max(dot(normalize(r), uSol), 0.0), 110.0) * 1.6;   // caminho do sol na água
        c = mix(c, uNevoa, 1.0 - exp(-dist * dist * 0.00011));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), mat);
  agua.rotation.x = -Math.PI / 2;
  agua.position.y = -0.03;
  return agua;
}

// Material dos prédios: janelas e divisões de telhado desenhadas no shader,
// a partir da posição no mundo (a malha não tem textura).
function materialCidade(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPosW; varying vec3 vNorW;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPosW = position; vNorW = normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        varying vec3 vPosW; varying vec3 vNorW;
        float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        vec3 nW = normalize(vNorW);
        vec3 luzJanela = vec3(0.0);
        if (nW.y > 0.5) {
          // Telhado: lotes com tons diferentes e a linha da cumeeira.
          vec2 lote = vPosW.xz / vec2(0.09, 0.17);
          vec2 fl = fract(lote);
          float nit = clamp(1.0 - max(fwidth(lote.x), fwidth(lote.y)) * 1.6, 0.0, 1.0);
          float tom = 0.80 + 0.36 * h21(floor(lote));
          float junta = max(step(fl.x, 0.05), step(fl.y, 0.04));
          float cume = smoothstep(0.44, 0.5, fl.x) * smoothstep(0.56, 0.5, fl.x);
          diffuseColor.rgb *= mix(1.0, tom * (1.0 - 0.4 * junta) + 0.10 * cume, nit);
        } else if (abs(nW.y) < 0.3) {
          // Parede: grade de janelas; parte delas acesa.
          float u = dot(vPosW.xz, vec2(-nW.z, nW.x));
          vec2 g = vec2(u / 0.042, vPosW.y / 0.078);
          vec2 id = floor(g) + floor(nW.xz * 4.0) * 17.0;
          vec2 f = fract(g);
          float nit = clamp(1.0 - max(fwidth(g.x), fwidth(g.y)) * 1.5, 0.0, 1.0);
          float jan = step(0.26, f.x) * step(f.x, 0.74) * step(0.20, f.y) * step(f.y, 0.80);
          float acesa = step(0.50, h21(id));
          vec3 quente = mix(vec3(1.0, 0.56, 0.22), vec3(1.0, 0.84, 0.58), h21(id + 3.1));
          if (h21(id + 9.7) > 0.93) quente = vec3(0.42, 0.72, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.035, 0.08), jan * (1.0 - acesa) * 0.85 * nit);
          diffuseColor.rgb *= 1.0 - 0.22 * step(f.y, 0.07) * nit;
          // De longe as janelas viram um brilho médio, para não cintilar.
          luzJanela = mix(vec3(1.0, 0.68, 0.36) * 0.11, quente * jan * acesa, nit) * step(0.004, vPosW.y);
        }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += luzJanela * 2.6;",
      );
  };
  return mat;
}

// Pontos de luz (postes, carros, barcos): discos suaves que somam luz.
function materialLuzes(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: { uEscala: { value: 600 } },
    vertexShader: /* glsl */ `
      attribute float aTam; attribute vec3 aCor;
      varying vec3 vCor; uniform float uEscala;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float d = -mv.z;
        gl_PointSize = clamp(aTam * uEscala / d, 1.6, 15.0);
        vCor = aCor * exp(-d * d * 0.00016);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vCor;
      void main(){
        float r = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, r);
        gl_FragColor = vec4(vCor * a * a, 1.0);
      }`,
  });
}

function pontosDeLuz(pos: number[], cor: number[], tam: number[], mat: THREE.ShaderMaterial, dinamico = false): THREE.Points {
  const g = new THREE.BufferGeometry();
  const p = new THREE.BufferAttribute(new Float32Array(pos), 3);
  if (dinamico) p.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("position", p);
  g.setAttribute("aCor", new THREE.BufferAttribute(new Float32Array(cor), 3));
  g.setAttribute("aTam", new THREE.BufferAttribute(new Float32Array(tam), 1));
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  return pts;
}

// Comprimentos acumulados de uma via, para andar ao longo dela.
function medir(p: Ponto[]): { acum: number[]; total: number } {
  const acum = [0];
  for (let i = 1; i < p.length; i++) acum.push(acum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { acum, total: acum[acum.length - 1] };
}
function naVia(p: Ponto[], acum: number[], s: number, lado: number, sai: { x: number; y: number }) {
  let i = 1;
  while (i < acum.length - 1 && acum[i] < s) i++;
  const a = p[i - 1], b = p[i];
  const seg = acum[i] - acum[i - 1] || 1;
  const k = (s - acum[i - 1]) / seg;
  const dx = (b[0] - a[0]) / seg, dy = (b[1] - a[1]) / seg;
  sai.x = a[0] + (b[0] - a[0]) * k - dy * lado;
  sai.y = a[1] + (b[1] - a[1]) * k + dx * lado;
}

export interface Mundo {
  cena: THREE.Scene;
  sol: THREE.DirectionalLight;
  atualizar: (t: number, camera: THREE.PerspectiveCamera, alturaPx: number, parado: boolean) => void;
}

export function criarMundo(opcoes: { sombras: boolean }): Mundo {
  const cena = new THREE.Scene();
  cena.fog = new THREE.FogExp2(COR_NEVOA, 0.0105);

  const ceu = criarCeu();
  const agua = criarAgua();
  cena.add(ceu, agua);

  // Luz: sol baixo e quente de um lado, céu roxo do outro.
  cena.add(new THREE.HemisphereLight("#9a86e0", "#3a1c3c", 1.45));
  const sol = new THREE.DirectionalLight("#ff9450", 3.6);
  sol.position.copy(LUZ).multiplyScalar(60).add(new THREE.Vector3(1.4, 0, 5.4));
  sol.target.position.set(1.4, 0, 5.4);
  if (opcoes.sombras) {
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 20, far: 110 });
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.02;
  }
  cena.add(sol, sol.target);

  // Terra (costa real)
  const terraMat = new THREE.MeshStandardMaterial({ color: "#2a2338", roughness: 0.96 });
  for (const t of TERRA) {
    const g = new THREE.ExtrudeGeometry(forma(t.externo, t.furos), { depth: 0.04, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(g, terraMat);
    mesh.position.y = -0.04;
    mesh.receiveShadow = true;
    cena.add(mesh);
  }

  // Praças
  const verde = new THREE.Color("#2f6b4a"), verdeEsc = new THREE.Color("#1f4a35");
  const gPracas = volumes(CIDADE.pracas.map((anel) => ({ anel, altura: 0.012, parede: verdeEsc, topo: verde })));
  if (gPracas) {
    const m = new THREE.Mesh(gPracas, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    m.receiveShadow = true;
    cena.add(m);
  }

  // Casario: paredes claras de casarão e telhado de barro.
  const paredes = ["#e9dcc4", "#d8c9a8", "#c7d3df", "#e3c6b4", "#bfd6cd", "#efe6d2", "#d9b99a"].map((c) => new THREE.Color(c));
  const telhas = ["#9a4a30", "#8a3f2a", "#a8583a", "#7e3a28", "#94523a"].map((c) => new THREE.Color(c));
  const pedra = new THREE.Color("#f3ead6"), cobre = new THREE.Color("#c98a3c"), laje = new THREE.Color("#8d8794");
  const gCidade = volumes([
    ...CIDADE.quadras.map((anel, i) => ({
      anel,
      altura: ((6.5 + acaso(i) * 6.5) * EXAGERO) / M,
      parede: paredes[Math.floor(acaso(i, 2) * paredes.length)],
      topo: telhas[Math.floor(acaso(i, 3) * telhas.length)],
    })),
    // Prédios mapeados: um pouco mais altos, para servirem de referência.
    ...CIDADE.predios.map((p) => ({ anel: p.p, altura: ((p.h + 4) * EXAGERO) / M, parede: pedra, topo: p.nome ? cobre : laje })),
  ]);
  if (gCidade) {
    const m = new THREE.Mesh(gCidade, materialCidade());
    m.castShadow = m.receiveShadow = opcoes.sombras;
    cena.add(m);
  }

  // Palmeiras nas praças.
  const lugares: Ponto[] = [];
  CIDADE.pracas.forEach((anel, i) => {
    const xs = anel.map((p) => p[0]), ys = anel.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const quantas = Math.min(9, Math.max(1, Math.round(((x1 - x0) * (y1 - y0)) / 900)));
    for (let k = 0, feitas = 0; k < quantas * 4 && feitas < quantas; k++) {
      const p: Ponto = [x0 + acaso(i * 31 + k, 5) * (x1 - x0), y0 + acaso(i * 17 + k, 7) * (y1 - y0)];
      if (dentro(p, anel)) { lugares.push(p); feitas++; }
    }
  });
  if (lugares.length) {
    const tronco = new THREE.CylinderGeometry(0.006, 0.011, 0.2, 5);
    tronco.translate(0, 0.1, 0);
    const copa = new THREE.IcosahedronGeometry(0.062, 0);
    copa.scale(1, 0.42, 1);
    copa.translate(0, 0.21, 0);
    const troncos = new THREE.InstancedMesh(tronco, new THREE.MeshStandardMaterial({ color: "#4a3327", roughness: 1 }), lugares.length);
    const copas = new THREE.InstancedMesh(copa, new THREE.MeshStandardMaterial({ color: "#1f5c3d", roughness: 0.9, flatShading: true }), lugares.length);
    const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3(), pos = new THREE.Vector3();
    lugares.forEach((p, i) => {
      const s = 0.75 + acaso(i, 11) * 0.7;
      q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, acaso(i, 13) * 6.28);
      mx.compose(pos.set(p[0] / M, 0.01, -p[1] / M), q, e.set(s, s, s));
      troncos.setMatrixAt(i, mx);
      copas.setMatrixAt(i, mx);
    });
    troncos.castShadow = copas.castShadow = opcoes.sombras;
    cena.add(troncos, copas);
  }

  // Luzes da rua: um ponto a cada trecho de via.
  const matLuzes = materialLuzes();
  const pos: number[] = [], cor: number[] = [], tam: number[] = [];
  const tmp = { x: 0, y: 0 };
  const medidas = CIDADE.vias.map((v) => ({ ...v, ...medir(v.p) }));
  medidas.forEach((v, vi) => {
    const passo = v.t ? 34 : 46;
    for (let s = passo * (0.3 + acaso(vi, 3) * 0.5); s < v.total; s += passo) {
      naVia(v.p, v.acum, s, vi % 2 ? 4.5 : -4.5, tmp);
      if (!emTerra([tmp.x, tmp.y]) && !v.t) continue;
      pos.push(tmp.x / M, 0.075, -tmp.y / M);
      const quente = 0.85 + acaso(vi + s, 9) * 0.3;
      cor.push(2.4 * quente, 1.25 * quente, 0.45);
      tam.push(v.t ? 0.15 : 0.11);
    }
  });
  // Barcos fundeados na baía e nos rios.
  [[-1500, 620], [-1900, -200], [-2400, 900], [-1300, -700], [-2900, 150], [600, 1250], [-1700, 1400], [-2200, -900]].forEach(([x, y], i) => {
    if (emTerra([x, y])) return;
    pos.push(x / M, 0.04, -y / M);
    cor.push(i % 3 ? 1.6 : 0.5, i % 3 ? 1.4 : 1.6, i % 3 ? 1.0 : 1.2);
    tam.push(0.09);
  });
  cena.add(pontosDeLuz(pos, cor, tam, matLuzes));

  // Trânsito: riscos de luz andando pelas avenidas (farol num sentido, lanterna no outro).
  const RASTRO = 3;
  const carros: { via: number; s0: number; vel: number; lado: number }[] = [];
  medidas.forEach((v, vi) => {
    if (!v.t || v.total < 80) return;
    const n = Math.max(1, Math.round(v.total / 150));
    for (let k = 0; k < n; k++) {
      for (const lado of [2.6, -2.6]) carros.push({ via: vi, s0: acaso(vi * 13 + k, lado > 0 ? 3 : 4) * v.total, vel: (9 + acaso(vi + k, 6) * 7) * Math.sign(lado), lado });
    }
  });
  const cPos = new Array(carros.length * RASTRO * 3).fill(0);
  const cCor: number[] = [], cTam: number[] = [];
  for (const c of carros) {
    for (let r = 0; r < RASTRO; r++) {
      const f = 1 - r / RASTRO;
      if (c.vel > 0) cCor.push(2.6 * f, 2.3 * f, 1.8 * f);
      else cCor.push(2.6 * f, 0.22 * f, 0.16 * f);
      cTam.push(0.1 * (0.6 + 0.4 * f));
    }
  }
  const transito = pontosDeLuz(cPos, cCor, cTam, matLuzes, true);
  cena.add(transito);
  const attrCarros = transito.geometry.getAttribute("position") as THREE.BufferAttribute;

  const matCeu = ceu.material as THREE.ShaderMaterial;
  const matAgua = agua.material as THREE.ShaderMaterial;

  const moverCarros = (t: number) => {
    carros.forEach((c, i) => {
      const v = medidas[c.via];
      for (let r = 0; r < RASTRO; r++) {
        let s = (c.s0 + c.vel * t - Math.sign(c.vel) * r * 5) % v.total;
        if (s < 0) s += v.total;
        naVia(v.p, v.acum, s, c.lado, tmp);
        attrCarros.setXYZ(i * RASTRO + r, tmp.x / M, 0.022, -tmp.y / M);
      }
    });
    attrCarros.needsUpdate = true;
  };
  moverCarros(0);

  return {
    cena,
    sol,
    atualizar(t, camera, alturaPx, parado) {
      matCeu.uniforms.uTempo.value = parado ? 0 : t;
      matAgua.uniforms.uTempo.value = parado ? 0 : t;
      matAgua.uniforms.uCam.value.copy(camera.position);
      ceu.position.copy(camera.position);
      matLuzes.uniforms.uEscala.value = alturaPx / (2 * Math.tan((camera.fov * Math.PI) / 360));
      if (!parado) moverCarros(t);
    },
  };
}
