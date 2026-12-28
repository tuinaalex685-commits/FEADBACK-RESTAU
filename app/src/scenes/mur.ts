import { Camera, Mesh, Plane, Program, Renderer, Texture, Transform, type OGLRenderingContext } from "ogl";
import { chargerImage, srcTexture } from "./capacite";

/**
 * Scène de Story Time. Les lettres dorées se composent en profondeur, les photos des clients
 * les traversent, puis se rangent en un mur courbe que l'on fait tourner du doigt.
 */
const vPhoto = /* glsl */ `
attribute vec3 position; attribute vec2 uv;
uniform mat4 modelViewMatrix, projectionMatrix; uniform float uCourbe, uOnde;
varying vec2 vUv; varying float vProf;
void main(){
  vUv = uv; vec3 p = position;
  p.z += p.x * p.x * uCourbe + sin(p.x * 2.2 + p.y * 1.6) * uOnde;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vProf = -mv.z; gl_Position = projectionMatrix * mv;
}`;
const fPhoto = /* glsl */ `
precision highp float;
uniform sampler2D tMap; uniform vec2 uCadre; uniform float uAlpha, uActif; varying vec2 vUv; varying float vProf;
float boite(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) - r; }
void main(){
  float d = boite((vUv - .5) * vec2(.8, 1.), vec2(.4, .5), .045);
  float a = 1. - smoothstep(-.004, .003, d);
  vec3 c = texture2D(tMap, (vUv - .5) * uCadre + .5).rgb;
  float loin = smoothstep(5., 17., vProf);
  c = mix(c * mix(.62, 1.04, uActif), vec3(.078), loin * .85);
  gl_FragColor = vec4(c, a * uAlpha);
}`;
const vLettre = /* glsl */ `
attribute vec3 position; attribute vec2 uv; uniform mat4 modelViewMatrix, projectionMatrix;
varying vec2 vUv; varying vec2 vEcran;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); vEcran = gl_Position.xy / gl_Position.w; }`;
const fLettre = /* glsl */ `
precision highp float; uniform sampler2D tMap; uniform float uAlpha, uReflet; varying vec2 vUv; varying vec2 vEcran;
void main(){
  float a = texture2D(tMap, vUv).a;
  vec3 or1 = vec3(1., .80, .22), or2 = vec3(.80, .50, .0);
  vec3 c = mix(or2, or1, smoothstep(.12, .85, vUv.y));
  float r = exp(-pow((vEcran.x + vEcran.y * .35 - uReflet) * 4.5, 2.));
  c += vec3(1., .93, .72) * r * .75;
  gl_FragColor = vec4(c, a * uAlpha);
}`;

const borne = (x: number) => Math.min(1, Math.max(0, x));
const sortie = (x: number) => 1 - Math.pow(1 - borne(x), 4);
const doux = (x: number) => { const t = borne(x); return t * t * (3 - 2 * t); };
const mel = (a: number, b: number, t: number) => a + (b - a) * t;

type Reglages = { photos: { id: string; src: string }[]; complete: boolean; surCentre: (i: number) => void; surChoix: (i: number) => void; surFin: () => void; prete: () => void };
export type MurVivant = { arreter: () => void; passer: () => void; aller: (sens: -1 | 1) => void };

function textureLettre(gl: OGLRenderingContext, lettre: string, police: string) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 320;
  const x = c.getContext("2d")!;
  x.font = `800 300px ${police}`;
  (x as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = "condensed";
  x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "#fff";
  const large = x.measureText(lettre).width;
  x.save(); x.translate(128, 268); x.scale(Math.min(1, 236 / large), 1.08); x.fillText(lettre, 0, 0); x.restore();
  return new Texture(gl, { image: c, premultiplyAlpha: false });
}

export async function demarrerMur(hote: HTMLElement, o: Reglages): Promise<MurVivant> {
  const police = getComputedStyle(document.body).fontFamily;
  const [images] = await Promise.all([Promise.all(o.photos.map((p) => chargerImage(srcTexture(p.src, 640)))), document.fonts.load(`800 100px ${police}`).catch(() => {})]);

  const renderer = new Renderer({ dpr: Math.min(devicePixelRatio, 1.75), alpha: true, antialias: true });
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  const canvas = gl.canvas;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;display:block";
  hote.appendChild(canvas);

  const camera = new Camera(gl, { fov: 42, near: 0.1, far: 60 });
  camera.position.z = 7;
  const scene = new Transform();

  const N = o.photos.length;
  const PAS = 0.36;
  const RAYON = 6.4;
  const geo = new Plane(gl, { width: 1.92, height: 2.4, widthSegments: 18, heightSegments: 6 });
  // Une texture par photo, même si elle apparaît plusieurs fois dans le mur.
  const parSrc = new Map<string, Texture>();
  const photos = o.photos.map((p, i) => {
    const img = images[i];
    let tex = parSrc.get(p.src);
    if (!tex) parSrc.set(p.src, (tex = new Texture(gl, { image: img, anisotropy: 4 })));
    const r = img.width / img.height;
    const u = { tMap: { value: tex }, uCadre: { value: r > 0.8 ? [0.8 / r, 1] : [1, r / 0.8] }, uCourbe: { value: 0.07 }, uOnde: { value: 0 }, uAlpha: { value: 0 }, uActif: { value: 0 } };
    const mesh = new Mesh(gl, { geometry: geo, program: new Program(gl, { vertex: vPhoto, fragment: fPhoto, uniforms: u, transparent: true, cullFace: false }) });
    mesh.setParent(scene);
    // Trajectoire d'arrivée : une spirale qui passe entre les lettres.
    const a = i * 2.399;
    return { mesh, u, dx: Math.cos(a) * (1.5 + (i % 3) * 0.9), dy: Math.sin(a) * (0.9 + (i % 2) * 0.7), rz: ((i % 5) - 2) * 0.22, retard: i * 0.07 };
  });

  const gl2 = new Plane(gl, { width: 1, height: 1.25 });
  const reflet = { value: -3 };
  const lettres = o.complete
    ? ["STORY", "TIME"].flatMap((mot, ligne) =>
        [...mot].map((l, i) => {
          const u = { tMap: { value: textureLettre(gl, l, police) }, uAlpha: { value: 0 }, uReflet: reflet };
          const mesh = new Mesh(gl, { geometry: gl2, program: new Program(gl, { vertex: vLettre, fragment: fLettre, uniforms: u, transparent: true, cullFace: false }) });
          mesh.setParent(scene);
          return { mesh, u, x: (i - (mot.length - 1) / 2) * 0.86, y: ligne ? -0.62 : 0.62, n: ligne * 5 + i, sens: ligne ? -1 : 1 };
        }),
      )
    : [];

  let echelle = 1;
  const taille = () => {
    const w = hote.clientWidth, h = hote.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.perspective({ aspect: w / h });
    // Écran étroit : on recule un peu, pour garder deux voisines visibles.
    echelle = Math.min(1, Math.max(0.62, w / h / 0.85));
    camera.position.z = mel(8.6, 6.6, borne((w / h - 0.5) / 0.9));
  };
  const ro = new ResizeObserver(taille);
  ro.observe(hote);
  taille();

  /* Rotation du mur : position en « photos », avec élan et accroche. */
  let pos = 0, vitesse = 0, cible: number | null = null, appuye = false, x0 = 0, bouge = 0, centre = -1, regardX = 0, regardY = 0;
  const largeurPhoto = () => (hote.clientWidth / 5.2) * (hote.clientWidth < 640 ? 2.4 : 1);
  const bas = (e: PointerEvent) => { if (!fini) return; appuye = true; x0 = e.clientX; bouge = 0; cible = null; hote.setPointerCapture(e.pointerId); };
  const glisse = (e: PointerEvent) => {
    const r = hote.getBoundingClientRect();
    regardX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    regardY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (!appuye) return;
    const d = (e.clientX - x0) / largeurPhoto();
    x0 = e.clientX; bouge += Math.abs(d);
    pos -= d; vitesse = -d;
  };
  const haut = (e: PointerEvent) => {
    if (!appuye) return;
    appuye = false;
    if (bouge < 0.06) {
      const r = hote.getBoundingClientRect();
      const ecart = Math.round(((e.clientX - r.left) / r.width - 0.5) * hote.clientWidth / largeurPhoto());
      if (ecart === 0) o.surChoix(((Math.round(pos) % N) + N) % N);
      else cible = Math.round(pos) + ecart;
    } else cible = Math.round(pos + vitesse * 9);
  };
  const quitter = () => { regardX = 0; regardY = 0; };
  hote.addEventListener("pointerdown", bas);
  hote.addEventListener("pointermove", glisse);
  hote.addEventListener("pointerup", haut);
  hote.addEventListener("pointercancel", haut);
  hote.addEventListener("pointerleave", quitter);

  const T_MUR = o.complete ? 2.15 : 0;
  let temps = 0, avant = 0, fini = false, id = 0, visible = true, vivant = true;

  const image = (ms: number) => {
    id = requestAnimationFrame(image);
    const dt = Math.min(0.05, avant ? (ms - avant) / 1000 : 0.016);
    avant = ms;
    temps += dt;

    for (const l of lettres) {
      const a = sortie((temps - 0.08 - l.n * 0.055) / 0.95);
      const s = doux((temps - 1.55 - (8 - l.n) * 0.02) / 0.95);
      const k = echelle;
      l.mesh.position.set(l.x * k * mel(2.6, 1, a) * mel(1, 2.7, s), (l.y * k + (1 - a) * l.sens * 2.4) * mel(1, 1.9, s), mel(-9, 0, a) + s * 5.2);
      l.mesh.rotation.set((1 - a) * 2.2 * l.sens, (1 - a) * (l.n % 2 ? 2.4 : -2.4) + s * l.x * 0.5, 0);
      l.mesh.scale.set(k, k, k);
      l.u.uAlpha.value = a * (1 - s);
      l.mesh.visible = l.u.uAlpha.value > 0.005;
    }
    reflet.value = mel(-2.2, 2.2, doux((temps - 0.85) / 0.8));

    if (!appuye) {
      if (cible !== null) {
        vitesse = 0;
        pos += (cible - pos) * (1 - Math.exp(-dt * 7));
        if (Math.abs(cible - pos) < 0.002) { pos = cible; cible = null; }
      }
    }
    for (let i = 0; i < N; i++) {
      const p = photos[i];
      let e = (((i - pos) % N) + N) % N;
      if (e > N / 2) e -= N;
      const ang = e * PAS;
      const mx = Math.sin(ang) * RAYON * mel(0.92, 1, echelle), mz = (1 - Math.cos(ang)) * RAYON * 0.9;
      const act = Math.max(0, 1 - Math.abs(e));
      const arrivee = doux((temps - T_MUR + 0.35 - Math.abs(e) * 0.05) / 0.95);
      const vol = borne((temps - 0.95 - p.retard) / 1.5);
      const vx = p.dx * mel(1.4, 1, vol), vy = p.dy, vz = o.complete ? mel(-22, 1.5, vol * vol) : -9;
      p.mesh.position.set(mel(vx, mx, arrivee), mel(vy, Math.sin(temps * 0.7 + i) * 0.035, arrivee), mel(vz, mz + act * 0.55, arrivee));
      p.mesh.rotation.set(mel(0.3, regardY * 0.05 * act, arrivee), mel(p.dx * 0.25, -ang * 0.92 + regardX * 0.16 * act, arrivee), mel(p.rz, 0, arrivee));
      const force = Math.min(1, Math.abs(vitesse) * 6) * (appuye ? 1 : 0);
      p.u.uOnde.value += ((1 - arrivee) * 0.12 + force * 0.08 - p.u.uOnde.value) * 0.15;
      p.u.uActif.value = mel(0.7, act, arrivee);
      p.u.uAlpha.value = Math.min(o.complete ? borne(vol * 5) : 1, mel(1, borne(3.6 - Math.abs(e)), arrivee)) * (o.complete ? 1 : borne(temps * 2.5));
      p.mesh.visible = p.u.uAlpha.value > 0.01;
    }
    camera.position.x += (regardX * 0.25 - camera.position.x) * 0.05;
    camera.position.y += (-regardY * 0.15 - camera.position.y) * 0.05;
    camera.lookAt([0, 0, 0]);
    renderer.render({ scene, camera });

    const c = ((Math.round(pos) % N) + N) % N;
    if (c !== centre) { centre = c; o.surCentre(c); }
    if (!fini && temps > T_MUR + 0.75) { fini = true; o.surFin(); }
  };
  const regler = () => {
    cancelAnimationFrame(id);
    avant = 0;
    if (vivant && visible && !document.hidden) id = requestAnimationFrame(image);
  };
  const io = new IntersectionObserver(([x]) => { visible = x.isIntersecting; regler(); });
  io.observe(hote);
  document.addEventListener("visibilitychange", regler);
  o.prete();
  regler();

  return {
    passer: () => { temps = Math.max(temps, T_MUR + 0.2); },
    aller: (s) => { cible = Math.round(cible ?? pos) + s; },
    arreter: () => {
      vivant = false;
      cancelAnimationFrame(id);
      ro.disconnect(); io.disconnect();
      hote.removeEventListener("pointerdown", bas);
      hote.removeEventListener("pointermove", glisse);
      hote.removeEventListener("pointerup", haut);
      hote.removeEventListener("pointercancel", haut);
      hote.removeEventListener("pointerleave", quitter);
      document.removeEventListener("visibilitychange", regler);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}
