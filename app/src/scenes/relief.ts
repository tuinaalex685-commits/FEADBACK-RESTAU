import { Mesh, Program, Renderer, Texture, Triangle } from "ogl";
import { chargerImage, srcTexture } from "./capacite";

const vertex = /* glsl */ `
attribute vec2 position; attribute vec2 uv; varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position, 0., 1.); }`;

/**
 * Donne du volume à une vraie photo. La carte de profondeur combine la luminosité (les parties éclairées
 * d'un plat sont en général les plus hautes) et un dôme centré (l'assiette est au milieu).
 */
const fragment = /* glsl */ `
precision highp float;
uniform sampler2D tPhoto, tRelief; uniform vec2 uCadre, uRegard; uniform float uZoom;
varying vec2 vUv;
float h(vec2 u){ return texture2D(tRelief, u).r; }
void main(){
  vec2 u = (vUv - .5) * uCadre * uZoom + .5;
  vec2 d = uRegard * .045;
  vec2 p = u;
  for (int i = 0; i < 6; i++) p = u - d * (h(p) - .45);
  float e = .012;
  vec2 g = vec2(h(p + vec2(e, 0.)) - h(p - vec2(e, 0.)), h(p + vec2(0., e)) - h(p - vec2(0., e)));
  float lumiere = dot(g, uRegard) * 1.6;
  vec3 c = texture2D(tPhoto, p).rgb;
  c *= 1. + clamp(lumiere, -.22, .3);
  c += vec3(1., .86, .6) * pow(max(0., lumiere), 2.) * .5;
  gl_FragColor = vec4(c, 1.);
}`;

function carteRelief(img: HTMLImageElement) {
  const n = 40;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(img, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n);
  for (let i = 0; i < n * n; i++) {
    const lum = (d.data[i * 4] * 0.3 + d.data[i * 4 + 1] * 0.59 + d.data[i * 4 + 2] * 0.11) / 255;
    const dx = ((i % n) + 0.5) / n - 0.5;
    const dy = (Math.floor(i / n) + 0.5) / n - 0.5;
    const dome = Math.max(0, 1 - (dx * dx + dy * dy) * 3.4);
    const v = (lum * 0.42 + dome * 0.58) * 255;
    d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v;
  }
  x.putImageData(d, 0, 0);
  // Réduire puis agrandir : un flou doux, sans dépendre de ctx.filter (absent de Safari).
  const f = document.createElement("canvas");
  f.width = f.height = 128;
  const y = f.getContext("2d")!;
  y.imageSmoothingQuality = "high";
  y.drawImage(c, 0, 0, 128, 128);
  return f;
}

/** Démarre l'effet dans `hote` et renvoie la fonction d'arrêt. */
export async function demarrerRelief(hote: HTMLElement, photo: string, prete: () => void): Promise<() => void> {
  const img = await chargerImage(srcTexture(photo, hote.clientWidth > 700 ? 1200 : 828));
  const renderer = new Renderer({ dpr: Math.min(devicePixelRatio, 1.75), alpha: false, antialias: false, depth: false });
  const gl = renderer.gl;
  const canvas = gl.canvas;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;display:block";
  hote.appendChild(canvas);

  const cadre = { value: [1, 1] };
  const regard = { value: [0, 0] };
  const zoom = { value: 0.94 };
  const programme = new Program(gl, {
    vertex, fragment, depthTest: false,
    uniforms: { tPhoto: { value: new Texture(gl, { image: img, generateMipmaps: false }) }, tRelief: { value: new Texture(gl, { image: carteRelief(img), generateMipmaps: false }) }, uCadre: cadre, uRegard: regard, uZoom: zoom },
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program: programme });

  const taille = () => {
    const w = hote.clientWidth, h = hote.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    const rc = w / h, ri = img.width / img.height;
    cadre.value = rc > ri ? [1, ri / rc] : [rc / ri, 1];
  };
  const ro = new ResizeObserver(taille);
  ro.observe(hote);
  taille();

  // Le regard suit la souris ou le doigt ; sans contact, il dérive lentement et suit le défilement.
  const cible = [0, 0];
  let dernierGeste = 0;
  const bouger = (e: PointerEvent) => {
    const r = hote.getBoundingClientRect();
    if (e.clientY < r.top - 80 || e.clientY > r.bottom + 80) return;
    cible[0] = ((e.clientX - r.left) / r.width - 0.5) * 2;
    cible[1] = -((e.clientY - r.top) / r.height - 0.5) * 2;
    dernierGeste = performance.now();
  };
  window.addEventListener("pointermove", bouger, { passive: true });

  let id = 0, visible = true, vivant = true;
  const image = (t: number) => {
    id = requestAnimationFrame(image);
    if (t - dernierGeste > 1200) {
      const r = hote.getBoundingClientRect();
      cible[0] = Math.sin(t * 0.0006) * 0.75;
      cible[1] = Math.cos(t * 0.00045) * 0.35 + (r.top / innerHeight) * 0.8;
    }
    regard.value[0] += (cible[0] - regard.value[0]) * 0.06;
    regard.value[1] += (cible[1] - regard.value[1]) * 0.06;
    renderer.render({ scene: mesh });
  };
  const regler = () => {
    cancelAnimationFrame(id);
    if (vivant && visible && !document.hidden) id = requestAnimationFrame(image);
  };
  const io = new IntersectionObserver(([x]) => { visible = x.isIntersecting; regler(); });
  io.observe(hote);
  document.addEventListener("visibilitychange", regler);
  renderer.render({ scene: mesh });
  prete();

  return () => {
    vivant = false;
    cancelAnimationFrame(id);
    ro.disconnect();
    io.disconnect();
    window.removeEventListener("pointermove", bouger);
    document.removeEventListener("visibilitychange", regler);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
}
