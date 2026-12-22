// Boneco 3D: carrega o modelo, resolve o esqueleto e toca os movimentos.
// Todas as juntas nascem com rotação zero, então cada movimento é descrito em coordenadas do próprio boneco:
// x = direita de quem olha, y = para cima, z = para a frente do boneco.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const { sin, cos, abs, PI, min, max, exp, hypot } = Math;
const G = PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pulso = (x) => max(0, sin(x));

const carregador = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const guardados = new Map();
// tenta três vezes; se não der mesmo, quem chamou mostra o retrato no lugar do boneco
async function insistir(url) {
  for (let i = 0; ; i++) { try { return await carregador.loadAsync(url); } catch (e) { if (i >= 2) throw e; await new Promise((f) => setTimeout(f, 700 * (i + 1))); } }
}
export function baixarBoneco(url) {
  if (!guardados.has(url)) guardados.set(url, insistir(url).catch((e) => { guardados.delete(url); throw e; }));
  return guardados.get(url);
}

/* ------------------------------------------------------------- posturas */
// uma postura é um saco de números e vetores; misturar duas posturas é misturar cada campo
const braco = (l, u, f, dedos = 0.34) => ({ l, u, f, dedos, md: [f[0] * 0.6, f[1], f[2] * 1.1], mp: [-l, 0, -0.35], ik: 0, alvo: [0, 0, 0], polo: [l * 0.8, -0.7, -0.5], ref: 0, aponta: 0 });
function neutra() {
  return {
    raiz: [0, 0, 0], giro: 0,
    qp: [0, 0, 0], qr: [0, 0, 0], tr: [0.03, 0, 0], cb: [0, 0, 0], omb: [0, 0],
    be: braco(1, [0.21, -1, 0.0], [0.08, -1, 0.26]), bd: braco(-1, [-0.21, -1, 0.0], [-0.08, -1, 0.26]),
    pe: [-0.055, 0, 0], pd: [0.055, 0, 0], ape: 0, apd: 0, gpe: 7 * G, gpd: -7 * G,
    olho: [0, 0], cara: {},
  };
}
function mistura(a, b, t) {
  if (typeof a === 'number') return lerp(a, b, t);
  if (Array.isArray(a)) return a.map((v, i) => lerp(v, b[i], t));
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k] ?? (typeof b[k] === 'number' ? 0 : b[k]);
    const y = b[k] ?? (typeof a[k] === 'number' ? 0 : a[k]);
    o[k] = k === 'ref' ? (t < 0.5 ? x : y) : mistura(x, y, t);
  }
  return o;
}

/* ----------------------------------------------------------- movimentos */
// cada movimento recebe o tempo (s) e a fase do boneco e devolve uma postura
const vida = (p, t, f, forca = 1) => {
  const r = sin(t * 1.75 + f), w = sin(t * 0.62 + f * 2.1);
  p.qp[1] += -0.012 + 0.0035 * r; p.qp[0] += 0.020 * w * forca; p.qr[2] += 0.035 * w * forca; p.tr[2] -= 0.045 * w * forca; p.tr[0] += 0.014 * r;
  p.omb[0] += 0.02 * r; p.omb[1] += 0.02 * r;
  p.cb[1] += (0.16 * sin(t * 0.47 + f) + 0.08 * sin(t * 1.13 + f * 3)) * forca; p.cb[2] += 0.035 * sin(t * 0.53 + f); p.cb[0] += 0.02 * sin(t * 0.9 + f);
  return p;
};
export const MOVIMENTOS = {
  parado(t, f) {
    const p = vida(neutra(), t, f);
    p.be.u[2] += 0.03 * sin(t * 0.62 + f); p.bd.u[2] -= 0.03 * sin(t * 0.62 + f);
    p.cara = { sorriso: 0.38 };
    return p;
  },
  pensa(t, f) {
    const p = vida(neutra(), t, f, 0.45);
    p.tr[0] += 0.05; p.cb[0] += 0.10 + 0.03 * sin(t * 0.8); p.cb[2] += 0.10; p.cb[1] += -0.05; p.qr[2] += 0.05; p.qp[0] += 0.02;
    Object.assign(p.bd, { ik: 1, ref: 1, alvo: [-0.045, -0.118, -0.005], polo: [-0.55, -1, 0.1], dedos: 0.72, md: [0.20, 1, 0.12], mp: [0.45, 0.1, -1] });
    Object.assign(p.be, { ik: 1, ref: 2, alvo: [-0.075, -0.085, 0.215], polo: [0.9, -0.9, 0.1], dedos: 0.5, md: [-1, 0.12, -0.05], mp: [0, 0.35, -1] });
    const bate = pulso(t * 7) * suave(-0.2, 0.5, sin(t * 0.9)); p.ape = -0.22 * bate;
    p.olho = [0.22 * sin(t * 0.55), 0.20 + 0.05 * sin(t * 1.3)]; p.cara = { sobr_cima: 0.35 + 0.2 * sin(t * 0.7), tenso: 0.12, piscar: 0.08 };
    return p;
  },
  tenso(t, f) {
    const p = vida(neutra(), t, f, 0.3), tr = sin(t * 21) * 0.006;
    p.qp[1] -= 0.045 + 0.012 * abs(sin(t * 6.2)); p.qp[0] += 0.018 * sin(t * 3.1); p.tr[0] += 0.12; p.omb = [0.22, 0.22]; p.cb[0] += 0.06; p.cb[1] += 0.10 * sin(t * 2.3);
    Object.assign(p.bd, { ik: 1, ref: 1, alvo: [-0.062, -0.030 + tr, 0.040], polo: [-0.8, -1, 0.1], dedos: 0.8, md: [0.30, 1, 0], mp: [0.3, 0.1, -1] });
    Object.assign(p.be, { ik: 1, ref: 1, alvo: [0.062, -0.034 - tr, 0.040], polo: [0.8, -1, 0.1], dedos: 0.8, md: [-0.30, 1, 0], mp: [-0.3, 0.1, -1] });
    p.olho = [0.16 * sin(t * 5), 0]; p.cara = { tenso: 0.9, sobr_triste: 0.9, arregalado: 0.8 };
    return p;
  },
  comemora(t, f) {
    const p = neutra(), c = (t * 1.55) % 1, pula = sin(PI * suave(0.22, 0.80, c)), agacha = suave(0, 0.18, c) * (1 - suave(0.18, 0.34, c)) + suave(0.74, 0.86, c) * (1 - suave(0.86, 1, c));
    const g = sin(t * 1.55 * PI);
    p.raiz[1] = 0.23 * pula; p.qp[1] = -0.10 * agacha; p.tr[0] = 0.10 * agacha - 0.10 * pula; p.giro = 0.22 * g; p.cb[0] = -0.14 * pula; p.qr[2] = 0.05 * g;
    const sobe = 0.55 + 0.45 * pula;
    p.be.u = [0.62 - 0.25 * sobe, 0.75 * sobe, 0.30]; p.be.f = [0.18 + 0.10 * g, 1, 0.30 - 0.30 * pula]; p.bd.u = [-0.62 + 0.25 * sobe, 0.75 * sobe, 0.30]; p.bd.f = [-0.18 + 0.10 * g, 1, 0.30 - 0.30 * pula];
    p.be.dedos = p.bd.dedos = 0.95; p.be.md = p.be.f.slice(); p.bd.md = p.bd.f.slice(); p.be.mp = [-1, 0, 0.2]; p.bd.mp = [1, 0, 0.2]; p.omb = [0.42, 0.42]; p.pe[1] = 0.05 * pula; p.pd[1] = 0.09 * pula; p.pd[2] = -0.10 * pula; p.pe[2] = 0.05 * pula; p.ape = 0.55 * pula; p.apd = 0.75 * pula;
    p.cara = { sorrisao: 1, aberta: 0.25 * pula, sobr_cima: 0.7 };
    return p;
  },
  triste(t, f) {
    const p = vida(neutra(), t * 0.7, f, 0.25), m = suave(0.25, 0.9, t) * (1 - suave(2.7, 3.5, t));
    p.tr[0] += 0.20; p.cb[0] += 0.42 + 0.03 * sin(t * 1.6); p.cb[1] = 0.16 * sin(t * 2.6) * (1 - m); p.omb = [-0.10, -0.10]; p.qp[1] -= 0.03; p.qp[2] = -0.015;
    p.be.u = [0.14, -1, 0.10]; p.be.f = [0.03, -1, 0.16]; p.bd.u = [-0.14, -1, 0.10]; p.bd.f = [-0.03, -1, 0.16]; p.be.md = [0, -1, 0.15]; p.bd.md = [0, -1, 0.15];
    Object.assign(p.bd, { ik: m, ref: m > 0.01 ? 1 : 0, alvo: [-0.060, 0.075, 0.062], polo: [-0.9, -0.8, 0.1], dedos: lerp(0.34, 0.16, m), md: m > 0.5 ? [0.32, 1, -0.05] : p.bd.md, mp: m > 0.5 ? [0.1, 0, -1] : p.bd.mp });
    p.olho = [0, -0.25]; p.cara = { triste: 0.9, sobr_triste: 1, piscar: 0.25 + 0.6 * m };
    return p;
  },
  acena(t, f) {
    const p = vida(neutra(), t, f, 0.7), o = sin(t * 8.4);
    p.tr[2] -= 0.05; p.cb[2] += 0.08; p.omb = [0, 0.22]; p.bd.u = [-0.80, -0.05, 0.25]; p.bd.f = [-0.12 + 0.36 * o, 1, 0.16]; p.bd.dedos = 0.03; p.bd.md = [-0.05 + 0.5 * o, 1, 0.1]; p.bd.mp = [0, 0, 1];
    p.cara = { sorrisao: 0.75, sobr_cima: 0.5 };
    return p;
  },
  palmas(t, f) {
    const p = vida(neutra(), t, f, 0.6), a = 0.5 + 0.5 * cos(t * 15 + f), d = 0.022 + 0.085 * a;
    p.tr[0] += 0.03; p.qp[1] -= 0.012 * abs(sin(t * 7.5)); p.cb[1] += 0.1 * sin(t * 1.9);
    Object.assign(p.be, { ik: 1, ref: 2, alvo: [d, -0.045, 0.27], polo: [1, -0.8, 0], dedos: 0.06, md: [-0.25, 0.85, 0.55], mp: [-1, 0, 0] });
    Object.assign(p.bd, { ik: 1, ref: 2, alvo: [-d, -0.055, 0.27], polo: [-1, -0.8, 0], dedos: 0.06, md: [0.25, 0.85, 0.55], mp: [1, 0, 0] });
    p.cara = { sorrisao: 0.8, sobr_cima: 0.35 };
    return p;
  },
  danca(t, f) {
    const p = neutra(), b = t * 2 * PI * 1.0, s = sin(b), c = cos(b), d = abs(sin(b));
    const troca = suave(-0.25, 0.25, sin(t * PI / 4));
    p.qp = [0.065 * s, -0.045 - 0.03 * cos(2 * b), 0]; p.qr = [0, 0.22 * s, 0.10 * s]; p.tr = [0.06, -0.38 * s, -0.16 * s]; p.cb = [0.05 * cos(2 * b), 0.22 * s, 0.13 * s]; p.omb = [0.16 * s, -0.16 * s];
    p.pe[1] = 0.05 * max(0, s); p.pd[1] = 0.05 * max(0, -s); p.ape = 0.35 * max(0, s); p.apd = 0.35 * max(0, -s);
    const a = { be: [[0.50, -0.55, 0.35 + 0.3 * s], [-0.25, 0.28, 0.9]], bd: [[-0.50, -0.55, 0.35 - 0.3 * s], [0.25, 0.28, 0.9]] };
    const z = { be: [[0.55 + 0.1 * s, 0.45 + 0.35 * s, 0.35], [0.10, 1, 0.1]], bd: [[-0.55 + 0.1 * s, 0.45 - 0.35 * s, 0.35], [-0.10, 1, 0.1]] };
    for (const k of ['be', 'bd']) { p[k].u = a[k][0].map((v, i) => lerp(v, z[k][0][i], troca)); p[k].f = a[k][1].map((v, i) => lerp(v, z[k][1][i], troca)); p[k].md = p[k].f.slice(); p[k].mp = [k === 'be' ? -0.4 : 0.4, -0.6 * (1 - troca), -0.7]; p[k].dedos = 0.9; }
    p.cara = { sorrisao: 0.9, sobr_cima: 0.4 + 0.3 * d }; p.giro = 0.18 * sin(t * PI / 4);
    return p;
  },
  ri(t, f) {
    const p = vida(neutra(), t, f, 0.3), h = abs(sin(t * 11));
    p.tr[0] += 0.18 - 0.05 * h; p.qp[1] -= 0.03 + 0.012 * h; p.cb[0] += -0.10 + 0.05 * h; p.omb = [0.10 * h, 0.10 * h];
    p.bd.u = [0.15, -0.12, 1]; p.bd.f = [0.42, 0.10, 1]; p.bd.dedos = 0.9; p.bd.aponta = 1; p.bd.md = p.bd.f.slice(); p.bd.mp = [0.3, -1, 0];
    Object.assign(p.be, { ik: 1, ref: 2, alvo: [0.085, -0.17, 0.175], polo: [1, -0.4, -0.2], dedos: 0.25, md: [-1, -0.1, 0.1], mp: [0, 0, -1] });
    p.cara = { sorrisao: 1, aberta: 0.35 * h, piscar: 0.55 };
    return p;
  },
  confirma(t, f) {
    const p = vida(neutra(), t, f, 0.3), k = suave(0, 0.22, t), v = 1 - suave(0.22, 0.42, t) * 0.25;
    p.tr[1] = 0.28 * k; p.tr[0] += 0.10 * k; p.bd.u = [-0.18, lerp(-1, -0.05, k), lerp(0.02, 1, k)]; p.bd.f = [0.05, lerp(-1, 0.02, k), lerp(0.26, 1, k) * v]; p.bd.dedos = 0.95 * k; p.bd.aponta = 1; p.bd.md = p.bd.f.slice(); p.bd.mp = [lerp(1, 0.3, k), lerp(0, -1, k), 0]; p.cb[1] -= 0.1;
    p.cara = { sorriso: 0.5, sobr_brava: 0.35 };
    return p;
  },
  surpreso(t, f) {
    const p = vida(neutra(), t, f, 0.2), k = suave(0, 0.18, t);
    p.tr[0] = -0.06 * k; p.cb[0] = -0.06 * k; p.omb = [0.2 * k, 0.2 * k];
    Object.assign(p.be, { ik: k, ref: 1, alvo: [0.128, -0.010, -0.060], polo: [1, -0.6, 0.2], dedos: 0.10, md: [-0.18, 1, 0], mp: [-1, 0, -0.1] });
    Object.assign(p.bd, { ik: k, ref: 1, alvo: [-0.128, -0.010, -0.060], polo: [-1, -0.6, 0.2], dedos: 0.10, md: [0.18, 1, 0], mp: [1, 0, -0.1] });
    p.cara = { aberta: 0.75, arregalado: 1, sobr_cima: 1 };
    return p;
  },
  // caminhada e corrida: a fase vem da distância andada (ver andar())
  anda(t, f, o) { return passada(o.passo ?? t * 5.6, 0.17, 0.055, 0.42, 0); },
  corre(t, f, o) {
    const p = passada(o.passo ?? t * 9.5, 0.26, 0.12, 0.8, 0.16), a = (o.passo ?? t * 9.5);
    p.be.u = [0.55, 0.9, 0.2]; p.be.f = [0.15 + 0.3 * sin(a * 2), 1, 0.1]; p.bd.u = [-0.55, 0.9, 0.2]; p.bd.f = [-0.15 + 0.3 * sin(a * 2), 1, 0.1]; p.be.dedos = p.bd.dedos = 0.05; p.be.md = [0.3 * sin(a * 2), 1, 0]; p.bd.md = [0.3 * sin(a * 2), 1, 0]; p.be.mp = [0, 0, 1]; p.bd.mp = [0, 0, 1];
    p.cara = { aberta: 0.9, arregalado: 1, sobr_triste: 1 };
    return p;
  },
};
function passada(a, passo, altura, balanco, inclina) {
  const p = neutra(), s = sin(a), c = cos(a);
  // pé: no ar vai para a frente, no chão vai para trás
  p.pe = [-0.075, altura * max(0, c), passo * s]; p.pd = [0.075, altura * max(0, -c), -passo * s];
  p.ape = 0.55 * max(0, c) * (s < 0 ? 1 : 0.2) - 0.35 * max(0, s) * max(0, c); p.apd = 0.55 * max(0, -c) * (s > 0 ? 1 : 0.2) - 0.35 * max(0, -s) * max(0, -c);
  p.qp = [0.018 * c, -0.028 + 0.018 * cos(2 * a), 0]; p.qr = [0, 0.16 * s, 0.035 * c]; p.tr = [0.05 + inclina, -0.24 * s, -0.03 * c]; p.cb = [-inclina * 0.6, 0.10 * s, 0];
  p.be.u = [0.17, -1, -balanco * s]; p.be.f = [0.02, -1, 0.34 - balanco * 0.9 * s]; p.bd.u = [-0.17, -1, balanco * s]; p.bd.f = [-0.02, -1, 0.34 + balanco * 0.9 * s]; p.be.md = p.be.f.slice(); p.bd.md = p.bd.f.slice(); p.be.dedos = p.bd.dedos = 0.5;
  p.gpe = 3 * G; p.gpd = -3 * G; p.cara = { sorriso: 0.5 };
  return p;
}

/* -------------------------------------------------------------- boneco */
const t1 = V(), t2 = V(), t3 = V(), t4 = V(), q1 = Q(), e1 = new THREE.Euler();
function arco(de, para, q) { return q.setFromUnitVectors(t1.copy(de).normalize(), t2.copy(para).normalize()); }
const eul = (a, q = Q()) => q.setFromEuler(e1.set(a[0], a[1], a[2], 'YXZ'));
const CADEIA = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'];

export class Boneco {
  constructor(gltf, nome, { fase = Math.random() * 6, jeito = {} } = {}) {
    this.nome = nome; this.fase = fase; this.jeito = jeito;
    this.obj = new THREE.Group(); this.obj.name = nome;
    const cena = clonarComPele(gltf.scene); this.obj.add(cena); this.cena = cena;
    this.o = {}; this.r = {}; this.morfos = [];
    cena.traverse((m) => {
      if (m.isBone || /^(Root|pelvis|spine|neck|head|clavicle|upperarm|lowerarm|hand|thigh|calf|foot|ball|thumb|index|middle|ring|pinky|olho)/.test(m.name) && !m.isMesh) this.o[m.name] = m;
      if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; if (m.morphTargetDictionary) this.morfos.push(m); }
    });
    // posição de repouso de cada junta, somando as translações
    const pos = (b) => { const p = V(); for (let k = b; k && k !== cena.parent; k = k.parent) p.add(k.position); return p; };
    for (const k in this.o) this.r[k] = pos(this.o[k]);
    this.dir = {}; const d = (a, b) => (this.dir[a] = this.r[b].clone().sub(this.r[a])); this.comp = {};
    for (const s of ['l', 'r']) { d(`upperarm_${s}`, `lowerarm_${s}`); d(`lowerarm_${s}`, `hand_${s}`); d(`hand_${s}`, `middle_01_${s}`); d(`thigh_${s}`, `calf_${s}`); d(`calf_${s}`, `foot_${s}`); }
    for (const k in this.dir) this.comp[k] = this.dir[k].length();
    this.palma = {};
    for (const s of ['l', 'r']) {
      const h = this.r[`hand_${s}`], n = V().crossVectors(this.r[`index_01_${s}`].clone().sub(h), this.r[`pinky_01_${s}`].clone().sub(h)).normalize(); if (s === 'r') n.negate(); this.palma[s] = n;
    }
    this.baseMao = {}; for (const s of ['l', 'r']) { const d0 = this.dir[`hand_${s}`].clone().normalize(), n0 = this.palma[s].clone().addScaledVector(d0, -this.palma[s].dot(d0)).normalize(); this.palma[s] = n0; this.baseMao[s] = this.base(d0, n0).invert(); }
    this.Qw = {}; this.Pw = {}; for (const k in this.o) { this.Qw[k] = Q(); this.Pw[k] = V(); }
    this.chao = min(this.r.foot_l.y, this.r.foot_r.y);
    this.mov = 'parado'; this.t = 0; this.ant = null; this.tAnt = 0; this.mix = 1; this.durMix = 0.3; this.pisca = 1 + Math.random() * 3; this.extra = {};
    this.caraAtual = {}; this.olhar = null; this.olharAtual = [0, 0]; this.passo = 0; this.caminho = null; this.fila = null;
  }
  tocar(mov, { transicao = 0.32, depois = null, dur = 0, forcar = false } = {}) {
    if (this.mov === mov && !forcar) { this.fila = depois ? { mov: depois, em: this.t + dur } : this.fila; return; }
    this.congelada = this.ultima; this.mov = mov; this.t = 0; this.mix = 0; this.durMix = transicao; this.fila = depois ? { mov: depois, em: dur } : null;
  }
  // anda (ou corre) até um ponto do palco; devolve uma promessa
  andar(x, z, { vel = 1.15, mov = 'anda', olharPara = 0, depois = 'parado' } = {}) {
    if (this.caminho) this.caminho.fim(false);
    return new Promise((fim) => { this.caminho = { x, z, vel, mov, olharPara, depois, fim }; this.tocar(mov, { transicao: 0.22 }); });
  }
  por(x, z, giro = 0) { if (this.caminho) { this.caminho.fim(false); this.caminho = null; } this.obj.position.set(x, 0, z); this.obj.rotation.y = giro; this.giroAlvo = giro; }
  atualizar(dt) {
    dt = min(dt, 0.06); this.t += dt;
    if (this.fila && this.t >= this.fila.em) { const m = this.fila.mov; this.fila = null; this.tocar(m); }
    const c = this.caminho;
    if (c) {
      const p = this.obj.position, dx = c.x - p.x, dz = c.z - p.z, d = hypot(dx, dz), v = min(c.vel, 0.25 + d * 3.2) * dt;
      if (d <= max(v, 0.015)) { p.x = c.x; p.z = c.z; this.caminho = null; this.giroAlvo = c.olharPara; this.tocar(c.depois); c.fim(true); } else { p.x += dx / d * v; p.z += dz / d * v; this.passo += v / (c.mov === 'corre' ? 0.105 : 0.082) * 0.62; this.giroAlvo = Math.atan2(dx, dz); }
    }
    if (this.giroAlvo != null) { let g = (this.giroAlvo - this.obj.rotation.y) % (2 * PI); if (g > PI) g -= 2 * PI; if (g < -PI) g += 2 * PI; this.obj.rotation.y += g * (1 - exp(-dt * 9)); }
    let p = MOVIMENTOS[this.mov](this.t, this.fase, { passo: c || this.mix < 1 ? this.passo : undefined });
    if (this.mix < 1) { this.mix = min(1, this.mix + dt / this.durMix); if (this.congelada) p = mistura(this.congelada, p, suave(0, 1, this.mix)); }
    this.ultima = p; this.resolver(p); this.rosto(p, dt);
  }
  resolver(p) {
    const { o, r, Qw, Pw } = this, u = this.obj;
    // tronco
    this.o.Root.position.set(p.raiz[0], p.raiz[1], p.raiz[2]); this.cena.rotation.y = p.giro;
    eul(p.qr, Qw.pelvis); Pw.pelvis.copy(r.pelvis).add(t3.set(...p.qp));
    const tr = [p.tr[0] / 3, p.tr[1] / 3, p.tr[2] / 3], passo = eul(tr);
    let ant = 'pelvis';
    for (const b of ['spine_01', 'spine_02', 'spine_03']) { Qw[b].copy(Qw[ant]).multiply(passo); ant = b; }
    Qw.neck_01.copy(Qw.spine_03).multiply(eul([p.cb[0] * 0.35, p.cb[1] * 0.4, p.cb[2] * 0.4])); Qw.head.copy(Qw.neck_01).multiply(eul([p.cb[0] * 0.65, p.cb[1] * 0.6, p.cb[2] * 0.6]));
    for (let i = 1; i < CADEIA.length; i++) { const a = CADEIA[i - 1], b = CADEIA[i]; Pw[b].copy(r[b]).sub(r[a]).applyQuaternion(Qw[a]).add(Pw[a]); }
    o.pelvis.position.copy(Pw.pelvis).sub(r.Root); o.pelvis.quaternion.copy(Qw.pelvis);
    for (let i = 1; i < CADEIA.length; i++) this.local(CADEIA[i], CADEIA[i - 1]);
    // braços
    for (const [k, s, lado] of [['be', 'l', 1], ['bd', 'r', -1]]) {
      const b = p[k], cl = `clavicle_${s}`, up = `upperarm_${s}`, lo = `lowerarm_${s}`, ha = `hand_${s}`, om = p.omb[lado > 0 ? 0 : 1];
      Qw[cl].copy(Qw.spine_03).multiply(eul([0, 0, lado * om])); Pw[cl].copy(r[cl]).sub(r.spine_03).applyQuaternion(Qw.spine_03).add(Pw.spine_03); Pw[up].copy(r[up]).sub(r[cl]).applyQuaternion(Qw[cl]).add(Pw[cl]);
      const du = V(...b.u).normalize().applyQuaternion(Qw.spine_03), df = V(...b.f).normalize().applyQuaternion(Qw.spine_03);
      if (b.ik > 0.001) {
        const ref = b.ref === 1 ? 'head' : 'spine_03', al = V(...b.alvo).applyQuaternion(Qw[ref]).add(b.ref === 1 ? this.queixo(Pw, Qw) : t4.set(0, 0.16, 0).applyQuaternion(Qw.spine_03).add(Pw.spine_03));
        const [iu, ifo] = this.ik2(Pw[up], al, this.comp[up], this.comp[lo], V(...b.polo).applyQuaternion(Qw.spine_03)); du.lerp(iu, b.ik).normalize(); df.lerp(ifo, b.ik).normalize();
      }
      const base = t3.copy(this.dir[up]).applyQuaternion(Qw.spine_03); arco(base, du, q1); Qw[up].copy(q1).multiply(Qw.spine_03);
      arco(t3.copy(this.dir[lo]).applyQuaternion(Qw[up]), df, q1); Qw[lo].copy(q1).multiply(Qw[up]);
      // mão: direção dos dedos e lado da palma, com metade do giro feita pelo antebraço
      const frame = b.ref === 1 && b.ik > 0.5 ? 'head' : 'spine_03'; const md = V(...b.md).normalize().applyQuaternion(Qw[frame]), mp = V(...b.mp).normalize().applyQuaternion(Qw[frame]); mp.addScaledVector(md, -mp.dot(md)).normalize();
      const at = V().copy(this.palma[s]).applyQuaternion(Qw[lo]); at.addScaledVector(df, -at.dot(df)).normalize(); const al2 = mp.clone().addScaledVector(df, -mp.dot(df)).normalize(); let an = Math.atan2(V().crossVectors(at, al2).dot(df), at.dot(al2)); an = max(-2.4, min(2.4, an));
      Qw[lo].premultiply(q1.setFromAxisAngle(df, an * 0.55)); Qw[ha].copy(this.base(md, mp)).multiply(this.baseMao[s]);
      this.local(cl, 'spine_03'); this.local(up, cl); this.local(lo, up); this.local(ha, lo); this.fechar(s, b.dedos, b.aponta || 0);
    }
    // pernas: os pés mandam, os joelhos se viram
    for (const [s, off, ap, g] of [['l', p.pe, p.ape, p.gpe], ['r', p.pd, p.apd, p.gpd]]) {
      const th = `thigh_${s}`, ca = `calf_${s}`, fo = `foot_${s}`; Pw[th].copy(r[th]).sub(r.pelvis).applyQuaternion(Qw.pelvis).add(Pw.pelvis);
      const al = V(off[0], off[1], off[2]).add(r[fo]), lado = s === 'l' ? 1 : -1; if (ap > 0) { al.y += 0.075 * sin(ap); al.z += 0.03 * ap; }
      const [iu, ifo] = this.ik2(Pw[th], al, this.comp[th], this.comp[ca], V(lado * 0.16 + sin(g) * 0.6, 0, 1));
      arco(this.dir[th], iu, Qw[th]); arco(t3.copy(this.dir[ca]).applyQuaternion(Qw[th]), ifo, q1); Qw[ca].copy(q1).multiply(Qw[th]); eul([ap, g, 0], Qw[fo]); const bo = `ball_${s}`; eul([ap > 0 ? ap * 0.25 : ap, g, 0], Qw[bo]);
      this.local(th, 'pelvis'); this.local(ca, th); this.local(fo, ca); this.local(bo, fo);
    }
  }
  base(d, n) { const c = V().crossVectors(d, n); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, n, c)); }
  queixo(Pw, Qw) { return V(0, -0.11, 0.155).applyQuaternion(Qw.head).add(Pw.head); }
  local(b, pai) { this.o[b].quaternion.copy(q1.copy(this.Qw[pai]).invert().multiply(this.Qw[b])); }
  ik2(a, alvo, l1, l2, polo) {
    const d = alvo.clone().sub(a), L = min(max(d.length(), abs(l1 - l2) + 0.002), (l1 + l2) * 0.9995); d.normalize(); const ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), sa = Math.sqrt(max(0, 1 - ca * ca));
    const n = polo.clone().addScaledVector(d, -polo.dot(d)); if (n.lengthSq() < 1e-8) n.set(0, 0, 1); n.normalize(); const u = d.clone().multiplyScalar(ca).addScaledVector(n, sa); const f = d.clone().multiplyScalar(L).addScaledVector(u, -l1).normalize(); return [u, f];
  }
  fechar(s, c, aponta) {
    const n = this.palma[s];
    for (const d of ['index', 'middle', 'ring', 'pinky']) for (let i = 1; i <= 3; i++) {
      const b = `${d}_0${i}_${s}`, prox = i < 3 ? `${d}_0${i + 1}_${s}` : null; if (!this.eixo) this.eixo = {};
      if (!this.eixo[b]) { const a = prox ? this.r[prox].clone().sub(this.r[b]) : this.r[b].clone().sub(this.r[`${d}_02_${s}`]); this.eixo[b] = V().crossVectors(a, n).normalize(); }
      const k = d === 'index' ? lerp(c, 0.02, aponta) : c; this.o[b].quaternion.setFromAxisAngle(this.eixo[b], k * [1.15, 1.55, 1.1][i - 1] * (d === 'pinky' ? 1.05 : 1));
    }
    for (let i = 1; i <= 3; i++) { const b = `thumb_0${i}_${s}`; if (!this.eixo[b]) { const a = i < 3 ? this.r[`thumb_0${i + 1}_${s}`].clone().sub(this.r[b]) : this.r[b].clone().sub(this.r[`thumb_02_${s}`]); this.eixo[b] = V().crossVectors(a, V().crossVectors(this.dir[`hand_${s}`], n).multiplyScalar(s === 'l' ? 1 : -1).normalize().add(n)).normalize(); } this.o[b].quaternion.setFromAxisAngle(this.eixo[b], c * [0.25, 0.45, 0.65][i - 1]); }
  }
  rosto(p, dt) {
    this.pisca -= dt; let fecha = 0; if (this.pisca < 0.13) { fecha = sin(PI * max(0, this.pisca) / 0.13); if (this.pisca <= 0) this.pisca = Math.random() < 0.18 ? 0.28 : 1.6 + Math.random() * 3.4; }
    const alvo = { ...p.cara }, base = this.jeito; for (const k in base) alvo[k] = max(alvo[k] || 0, base[k] * (alvo.triste || alvo.tenso || alvo.aberta ? 0 : 1));
    alvo.piscar = max(alvo.piscar || 0, fecha); for (const m of this.morfos) for (const k in m.morphTargetDictionary) { const i = m.morphTargetDictionary[k]; m.morphTargetInfluences[i] = lerp(m.morphTargetInfluences[i], alvo[k] || 0, k === 'piscar' ? 1 - exp(-dt * 45) : 1 - exp(-dt * 14)); }
    const o = this.olharAtual, a = this.olhar || p.olho; o[0] += (a[0] - o[0]) * (1 - exp(-dt * 10)); o[1] += (a[1] - o[1]) * (1 - exp(-dt * 10)); for (const s of ['l', 'r']) if (this.o[`olho_${s}`]) this.o[`olho_${s}`].rotation.set(-o[1], o[0], 0, 'YXZ');
  }
  cabecaMundo(v = V()) { return this.o.head.getWorldPosition(v); }
}

// cópia de um modelo com esqueleto (cada boneco em cena tem os próprios ossos)
function clonarComPele(fonte) {
  const de = new Map(), copia = fonte.clone(); const anda = (a, b) => { de.set(a, b); a.children.forEach((c, i) => anda(c, b.children[i])); }; anda(fonte, copia);
  copia.traverse((m) => { if (!m.isSkinnedMesh) return; const f = [...de.entries()].find(([, b]) => b === m)[0]; const ossos = f.skeleton.bones.map((x) => de.get(x)); m.bind(new THREE.Skeleton(ossos, f.skeleton.boneInverses), f.bindMatrix); if (f.morphTargetInfluences) m.morphTargetInfluences = f.morphTargetInfluences.slice(); });
  return copia;
}
