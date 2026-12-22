// O palco 3D: cortina, holofote, lâmpadas e os bonecos. Quem está na berlinda anda até o centro da luz.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { baixarBoneco, Boneco } from './boneco.js';

const { sin, cos, PI, max, min, abs, exp, random } = Math;
const JEITO = { rafa: { sorriso: 0.75, sorrisao: 0.12 }, juninho: { sorriso: 0.22 }, luquinha: { sorriso: 0.3, piscar: 0.12 }, jhonny: { sorriso: 0.2 }, caio: { sorriso: 0.35 }, bia: { sorriso: 0.4 } };
const FASE = { juninho: 0.4, luquinha: 1.7, rafa: 3.1, jhonny: 4.6, caio: 5.5, bia: 2.4 };
const CENTRO = { x: 0, z: 0.72 };

// lugares do fundo do palco: ninguém fica bem atrás de quem está na berlinda
const LUGARES = { 1: [0], 2: [-0.85, 0.85], 3: [-1.15, -0.52, 0.85], 4: [-1.16, -0.53, 0.53, 1.16] };
function assentos(n) {
  if (n <= 1) return [[0, -0.55]];
  if (n <= 4) return LUGARES[n].map((x) => [x, -0.72 + 0.14 * abs(x)]);
  return Array.from({ length: n }, (_, i) => { const t = i / (n - 1) * 2 - 1; return [t * 1.62 + (abs(t) < 0.3 ? 0.42 * Math.sign(t || 1) : 0), -0.72 + 0.16 * abs(t) - (i % 2 ? 0.5 : 0)]; });
}
const PODIO = [[0, -0.15, 0.62], [-0.92, 0.0, 0.40], [0.92, 0.0, 0.24], [-1.66, 0.4, 0], [1.66, 0.4, 0], [-1.1, 0.95, 0], [1.1, 0.95, 0], [0, 1.1, 0]];

export class Palco {
  constructor(tela, { base = './3d/', qualidade = 'alta' } = {}) {
    this.base = base; this.tela = tela; this.gente = new Map(); this.modo = 'jogo'; this.ativo = null; this.relogio = 0; this.apagado = 0; this.alvoApagado = 0; this.fr = 1; this.aviso = false;
    const r = (this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: false, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.dpr = min(window.devicePixelRatio || 1, 2);
    const c = (this.cena = new THREE.Scene()); c.background = new THREE.Color('#5c0d2c');
    const pm = new THREE.PMREMGenerator(r); c.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; c.environmentIntensity = 0.42; pm.dispose();
    this.cam = new THREE.PerspectiveCamera(27, 1, 0.1, 30); this.camPos = new THREE.Vector3(0, 1.5, 6); this.camAlvo = new THREE.Vector3(0, 0.9, 0);
    this.montar(); this.medir();
  }
  montar() {
    const c = this.cena, m = (cor, o = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.8, ...o });
    // cortina com dobras
    const g = new THREE.PlaneGeometry(9, 4.2, 220, 6), p = g.attributes.position; const cor = new Float32Array(p.count * 3), a = new THREE.Color('#d2204f'), b = new THREE.Color('#6d0c2b'), k = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), w = sin(x * 7.4 + 0.7 * sin(x * 1.3)) + 0.35 * sin(x * 15.1 + 1); p.setZ(i, w * (0.085 + 0.012 * (2.1 - y))); k.copy(b).lerp(a, 0.5 + 0.42 * w).toArray(cor, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); g.computeVertexNormals(); const cort = new THREE.Mesh(g, m('#ffffff', { vertexColors: true, roughness: 0.92 })); cort.position.set(0, 2.0, -1.95); cort.receiveShadow = true; c.add(cort);
    // bambolina: arcos no alto
    for (let i = -4; i <= 4; i++) { const s = new THREE.Shape(); s.moveTo(-0.52, 0.5); s.lineTo(0.52, 0.5); s.lineTo(0.52, 0.06); s.quadraticCurveTo(0, -0.42, -0.52, 0.06); const q = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), m(i % 2 ? '#c01b48' : '#a3143a', { roughness: 0.9 })); q.position.set(i * 1.0, 2.75, -1.55 + (i % 2 ? 0.04 : 0)); c.add(q); const f = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.52, 0.06, 0.06), new THREE.Vector3(0, -0.44, 0.06), new THREE.Vector3(0.52, 0.06, 0.06)), 18, 0.028, 6), m('#f0b63d', { roughness: 0.5 })); f.position.copy(q.position); c.add(f); }
    // palco redondo com degrau
    const piso = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.62, 0.14, 72), m('#5a1040', { roughness: 0.42 })); piso.position.set(0, -0.07, -0.25); piso.receiveShadow = true; c.add(piso);
    const chao = new THREE.Mesh(new THREE.CircleGeometry(9, 48), m('#2a0719', { roughness: 0.75 })); chao.rotation.x = -PI / 2; chao.position.y = -0.14; chao.receiveShadow = true; c.add(chao);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.035, 8, 96), m('#17b3a3', { roughness: 0.4, metalness: 0.2 })); aro.rotation.x = PI / 2; aro.position.set(0, -0.012, -0.25); c.add(aro);
    // a berlinda: o disco do centro
    this.disco = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 0.035, 48), m('#fff3dc', { roughness: 0.5 })); this.disco.position.set(CENTRO.x, 0.0, CENTRO.z); this.disco.receiveShadow = true; c.add(this.disco);
    this.anel = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.022, 8, 64), new THREE.MeshBasicMaterial({ color: '#19d3bf' })); this.anel.rotation.x = PI / 2; this.anel.position.set(CENTRO.x, 0.012, CENTRO.z); c.add(this.anel);
    // lâmpadas na beira do palco: marcam o tempo
    this.nl = 30; this.lamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.043, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), this.nl); const M = new THREE.Matrix4();
    for (let i = 0; i < this.nl; i++) { const t = PI * (0.13 + 0.74 * i / (this.nl - 1)); M.makeTranslation(-cos(t) * 2.66, -0.055, -0.25 + sin(t) * 2.66); this.lamp.setMatrixAt(i, M); this.lamp.setColorAt(i, new THREE.Color('#ffd873')); } c.add(this.lamp);
    // luzes
    c.add(new THREE.HemisphereLight('#ffe2d6', '#4b1033', 0.8));
    const s = (this.foco = new THREE.SpotLight('#fff0d2', 62, 9, 0.285, 0.55, 1.5)); s.position.set(0.55, 4.6, 3.4); s.target.position.set(CENTRO.x, 0.55, CENTRO.z); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.02; s.shadow.camera.near = 1.5; s.shadow.camera.far = 8; c.add(s, s.target);
    const geral = (this.geral = new THREE.DirectionalLight('#ffe9dc', 1.2)); geral.position.set(-1.8, 3.4, 4); c.add(geral); const tq = (this.contra1 = new THREE.DirectionalLight('#38e0d0', 0.9)); tq.position.set(-3.2, 2.2, -2.2); c.add(tq); const rs = (this.contra2 = new THREE.DirectionalLight('#ff8fb0', 1.1)); rs.position.set(3.4, 2.6, -2.0); c.add(rs);
    // facho visível do holofote
    const topo = new THREE.Vector3(0.18, 3.6, 1.55), pe = new THREE.Vector3(CENTRO.x, 0.02, CENTRO.z), h = topo.distanceTo(pe); const cone = (this.cone = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.62, h, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { f: { value: 0.30 } }, vertexShader: 'varying float a;varying vec3 n;varying vec3 v;void main(){a=uv.y;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float f;varying float a;varying vec3 n;varying vec3 v;void main(){float b=pow(abs(dot(n,v)),1.8);gl_FragColor=vec4(1.,.93,.76,1.)*f*b*(.10+.55*a*a);}' }))); cone.position.copy(topo).add(pe).multiplyScalar(0.5); cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), topo.clone().sub(pe).normalize()); c.add(cone);
    // pódio (fica escondido até o fim)
    this.podioG = new THREE.Group(); const alt = [0.62, 0.40, 0.24], cr = ['#f0b63d', '#d9dde6', '#d0854a']; for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.86, alt[i], 0.72), m(cr[i], { roughness: 0.45, metalness: 0.15 })); q.position.set(PODIO[i][0], alt[i] / 2, PODIO[i][1]); q.castShadow = q.receiveShadow = true; this.podioG.add(q); const n = placaNumero(i + 1); n.position.set(PODIO[i][0], alt[i] / 2, PODIO[i][1] + 0.366); this.podioG.add(n); } this.podioG.visible = false; c.add(this.podioG);
    // confete
    this.nc = 150; const cg = new THREE.PlaneGeometry(0.045, 0.07); this.conf = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), this.nc); this.conf.frustumCulled = false; const pal = ['#19d3bf', '#ffd043', '#ff5c7a', '#ffffff', '#8a6fe0', '#ef7d22']; for (let i = 0; i < this.nc; i++) this.conf.setColorAt(i, new THREE.Color(pal[i % pal.length])); this.papel = Array.from({ length: this.nc }, () => ({ v: 0 })); this.conf.visible = false; c.add(this.conf);
  }
  medir() {
    const w = this.tela.clientWidth || 390, h = this.tela.clientHeight || 300; if (w === this.w && h === this.h && this.dprUsado === this.dpr) return; this.w = w; this.h = h; this.dprUsado = this.dpr;
    this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.enquadrar(true);
  }
  // letreiro: deixa um respiro no alto da tela para o nome do jogo
  letreiro(sim) { if (this.comLetreiro !== sim) { this.comLetreiro = sim; this.enquadrar(); } }
  enquadrar(ja) {
    // distância que cabe a turma toda, em tela estreita ou larga
    const a = this.cam.aspect, t = Math.tan(this.cam.fov * PI / 360), n = max(this.gente.size, 2), pod = this.modo === 'podio';
    const largura = pod ? (n > 3 ? 4.6 : 3.1) : n <= 2 ? 2.6 : n <= 4 ? 3.1 : 4.1, z0 = pod ? 0 : -0.55, alto = pod ? 2.62 : this.comLetreiro ? 2.95 : 2.5, base = pod ? -0.2 : -0.46;
    const d = max(largura / (2 * t * a) + z0, alto / (2 * t) + (pod ? 0.2 : 0.1)), meio = max(base + alto / 2, pod ? 1.05 : 0.8);
    this.camDest = new THREE.Vector3(0, meio + 0.42 + 0.03 * d, d); this.alvoDest = new THREE.Vector3(0, meio, 0); if (ja) { this.camPos.copy(this.camDest); this.camAlvo.copy(this.alvoDest); }
  }
  async jogadores(lista) {
    // lista: [{id, avatar}] na ordem dos lugares
    const vagas = assentos(lista.length); const ids = new Set(lista.map((x) => x.id));
    for (const [id, b] of this.gente) if (!ids.has(id)) { this.cena.remove(b.obj); this.gente.delete(id); if (this.ativo === id) this.ativo = null; }
    await Promise.all(lista.map(async (j, i) => {
      const [x, z] = vagas[i], giro = Math.atan2(CENTRO.x - x, 5.5 - z) * 0.9; let b = this.gente.get(j.id);
      if (b && b.nome !== j.avatar) { this.cena.remove(b.obj); this.gente.delete(j.id); b = null; }
      if (!b) {
        const gltf = await baixarBoneco(`${this.base}${j.avatar}.glb`); if (this.gente.has(j.id)) return;
        b = new Boneco(gltf, j.avatar, { fase: FASE[j.avatar] ?? random() * 6, jeito: JEITO[j.avatar] || {} }); this.gente.set(j.id, b); this.cena.add(b.obj); b.por(x + Math.sign(x || 1) * 1.6, z, 0); b.lugar = { x, z, giro };
        if (this.modo === 'podio') return; if (this.ativo === j.id) { b.andar(CENTRO.x, CENTRO.z, { vel: 1.7, olharPara: 0 }); return; } b.andar(x, z, { vel: 1.7, olharPara: giro, depois: 'acena' }).then((ok) => { if (ok && b.mov === 'acena') b.fila = { mov: 'parado', em: 1.9 }; });
      } else { const mudou = abs(b.lugar.x - x) > 0.05 || abs(b.lugar.z - z) > 0.05; b.lugar = { x, z, giro }; if (mudou && this.ativo !== j.id && this.modo !== 'podio') b.andar(x, z, { olharPara: giro }); }
    }));
    this.enquadrar();
  }
  vez(id) {
    if (this.modo === 'podio') this.sairDoPodio(); if (this.ativo === id) return; const ant = this.gente.get(this.ativo); this.ativo = id;
    if (ant) { const l = ant.lugar, foi = abs(ant.obj.position.x) > 2.4; ant.andar(l.x, l.z, { vel: foi ? 1.9 : 1.35, olharPara: l.giro }); }
    const b = this.gente.get(id); if (b) return b.andar(CENTRO.x, CENTRO.z, { vel: 1.45, olharPara: 0 });
  }
  humor(id, mov, o) { const b = this.gente.get(id); if (b && !(b.caminho && mov === 'parado')) { if (b.caminho && mov !== 'parado') { b.caminho.depois = mov; } else b.tocar(mov, o); } }
  plateia(mov, dur = 2.6, chance = 1) { for (const [id, b] of this.gente) if (id !== this.ativo && !b.caminho && random() <= chance) { const at = random() * 0.35; b.tocar(mov, { transicao: 0.25 + at, depois: 'parado', dur: dur + random() * 0.8 }); } }
  fugir(id) { const b = this.gente.get(id); if (!b) return; const lado = (b.lugar?.x ?? 1) < 0 ? -1 : 1; b.andar(lado * 3.4, 0.35, { vel: 3.0, mov: 'corre', olharPara: 0 }); }
  podio(ids) {
    this.modo = 'podio'; this.ativo = null; this.podioG.visible = true; this.cone.visible = false; this.disco.visible = this.anel.visible = false; this.foco.target.position.set(0, 1.2, -0.1); this.foco.angle = 0.36;
    ids.forEach((id, i) => { const b = this.gente.get(id); if (!b) return; const [x, z, y] = PODIO[i] || [0, 1.2, 0]; b.por(x, z, x * -0.10); b.obj.position.y = y; b.tocar(i === 0 ? 'danca' : i === 1 ? 'palmas' : i === 2 ? 'palmas' : 'triste', { forcar: true }); b.podio = i; if (i > 2) b.fila = { mov: 'palmas', em: 3.8 }; });
    this.enquadrar(); this.festa(6);
  }
  sairDoPodio() { this.modo = 'jogo'; this.podioG.visible = false; this.cone.visible = true; this.disco.visible = this.anel.visible = true; this.foco.target.position.set(CENTRO.x, 0.55, CENTRO.z); this.foco.angle = 0.285; for (const b of this.gente.values()) { b.obj.position.y = 0; b.por(b.lugar.x, b.lugar.z, b.lugar.giro); b.tocar('parado', { forcar: true }); } this.festaAte = 0; this.enquadrar(); }
  festa(seg = 1.6) { this.festaAte = this.relogio + seg; this.conf.visible = true; }
  tempo(frac, aviso) { this.fr = frac; this.aviso = aviso; }
  apagar(sim) { this.alvoApagado = sim ? 1 : 0; }
  // posição na tela (px) logo acima da cabeça ou no pé
  onde(id, pe = false) { const b = this.gente.get(id); if (!b) return null; const v = pe ? b.obj.getWorldPosition(new THREE.Vector3()) : b.cabecaMundo().add(new THREE.Vector3(0, 0.40, 0)); v.project(this.cam); return { x: (v.x * 0.5 + 0.5) * this.w, y: (0.5 - v.y * 0.5) * this.h, visivel: v.z < 1 && abs(v.x) < 1.15 }; }
  passo(dt) {
    this.relogio += dt; const t = this.relogio; for (const b of this.gente.values()) b.atualizar(dt);
    const e = 1 - exp(-dt * 3.2); this.camPos.lerp(this.camDest, e); this.camAlvo.lerp(this.alvoDest, e); this.cam.position.copy(this.camPos); this.cam.position.x += 0.06 * sin(t * 0.23); this.cam.lookAt(this.camAlvo);
    this.apagado += (this.alvoApagado - this.apagado) * (1 - exp(-dt * 9)); const L = 1 - this.apagado; this.foco.intensity = 62 * L; this.geral.intensity = 1.2 * (0.25 + 0.75 * L); this.cone.material.uniforms.f.value = 0.30 * L; this.anel.material.color.set(this.aviso && sin(t * 12) > 0 ? '#ff4d5e' : '#19d3bf');
    const k = Palco.cor ||= { on: new THREE.Color('#ffd873'), off: new THREE.Color('#5a2a3c'), al: new THREE.Color('#ff4d5e') }, ac = Math.ceil(this.fr * this.nl);
    for (let i = 0; i < this.nl; i++) { const lig = i < ac && L > 0.5; this.lamp.setColorAt(i, !lig ? k.off : this.aviso ? k.al : k.on); } this.lamp.instanceColor.needsUpdate = true;
    if (this.conf.visible) this.papeis(dt);
  }
  papeis(dt) {
    const M = (this._m ||= new THREE.Matrix4()), E = (this._e ||= new THREE.Euler()), Q = (this._q ||= new THREE.Quaternion()), P = (this._p ||= new THREE.Vector3()), S = (this._s ||= new THREE.Vector3()); let vivos = 0; const cai = this.relogio < this.festaAte;
    this.papel.forEach((p, i) => {
      if (p.v <= 0 && cai && random() < 0.10) Object.assign(p, { v: 1, x: (random() - 0.5) * 4.4, y: 2.7 + random() * 0.5, z: (random() - 0.5) * 2.2 + 0.4, vy: -0.55 - random() * 0.6, f: random() * 6, g: 3 + random() * 6 });
      if (p.v > 0) { p.y += p.vy * dt; p.f += dt; if (p.y < 0.01) { p.y = 0.01; p.vy = 0; p.v -= dt * 0.5; } vivos++; }
      const s = max(0, min(1, p.v)); P.set((p.x || 0) + 0.16 * sin((p.f || 0) * 2.1), p.y ?? -5, p.z || 0); E.set((p.f || 0) * (p.g || 1) * (p.vy ? 1 : 0) + (p.vy ? 0 : PI / 2), (p.f || 0) * 1.7, 0); M.compose(P, Q.setFromEuler(E), S.setScalar(s || 0.0001)); this.conf.setMatrixAt(i, M);
    }); this.conf.instanceMatrix.needsUpdate = true; if (!vivos && !cai) this.conf.visible = false;
  }
  desenhar() { this.r.render(this.cena, this.cam); }
  ligar(aCada, aoPesar) {
    let ant = performance.now(), soma = 0, n = 0, ruins = 0; const roda = (agora) => {
      if (this.parou) return; this.raf = requestAnimationFrame(roda); if (document.hidden) { ant = agora; return; } const dt = (agora - ant) / 1000; ant = agora; this.medir(); this.passo(min(dt, 0.1)); this.desenhar(); aCada?.(dt);
      // celular fraco: baixa a resolução e, se precisar, tira a sombra
      if (dt < 1) { soma += dt; n++; } if (n >= 50 || soma > 5) { const md = soma / n; soma = n = 0; if (md > 0.030 && this.dpr > 1) this.dpr = max(1, this.dpr - 0.35); else if (md > 0.042 && this.r.shadowMap.enabled) { this.r.shadowMap.enabled = false; this.foco.castShadow = false; this.cena.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } else if (md > 0.125 && this.gente.size && ++ruins >= 2) aoPesar?.(); }
    }; this.raf = requestAnimationFrame(roda);
  }
}
function placaNumero(n) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#3a0e2c'; x.font = '900 104px Gabarito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({ map: t, transparent: true })); }
