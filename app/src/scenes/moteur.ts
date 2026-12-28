import gsap from "gsap";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { Niveau } from "./capacite";

// Appareil qui peine : la chorégraphie ralentit avec les gouttes au lieu de les devancer.
gsap.ticker.lagSmoothing(50, 50);

export const COULEURS = { jaune: 0xffc400, orange: 0xff7a00, bleu: 0x1557ff, blanc: 0xffffff, nuit: 0x0a1f66 } as const;

export type NomObjet =
  | "poulet" | "os" | "assiette" | "canari" | "frise" | "couvercle" | "piment" | "tige" | "tomate" | "calice"
  | "citron" | "feuille" | "etoile" | "coeur" | "bulle" | "piece" | "pouls" | "couronne" | "ruban";
export type Objets = Record<NomObjet, THREE.BufferGeometry>;

let promesseObjets: Promise<Objets> | null = null;

/** Tous les objets sculptés dans Blender, chargés une seule fois pour tout le site. */
export function chargerObjets(): Promise<Objets> {
  return (promesseObjets ??= new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("/3d/univers.glb")
    .then((g) => {
      const o = {} as Objets;
      g.scene.updateMatrixWorld(true);
      g.scene.traverse((n) => {
        if (!(n instanceof THREE.Mesh)) return;
        const src = n.geometry as THREE.BufferGeometry;
        // Les positions compressées sont dépliées : les shaders et les copies multiples en ont besoin en vraie grandeur.
        const geo = new THREE.BufferGeometry();
        for (const nom of ["position", "normal", "color"] as const) {
          const a = src.getAttribute(nom);
          if (!a) continue;
          const t = new Float32Array(a.count * 3);
          for (let i = 0; i < a.count; i++) {
            t[i * 3] = a.getX(i); t[i * 3 + 1] = a.getY(i); t[i * 3 + 2] = a.getZ(i);
          }
          geo.setAttribute(nom, new THREE.BufferAttribute(t, 3));
        }
        geo.setIndex(src.index);
        geo.applyMatrix4(n.matrixWorld);
        o[(n.name || n.parent?.name) as NomObjet] = geo;
      });
      return o;
    })
    .catch((e) => {
      promesseObjets = null;
      throw e;
    }));
}

export type Contexte = {
  hote: HTMLElement;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  objets: Objets;
  niveau: Exclude<Niveau, "aucun">;
};
export type SceneVivante<Api> = { api: Api; image: (dt: number, t: number) => void; taille?: (w: number, h: number) => void; rendre?: () => void; detruire?: () => void;
  /** Vrai pendant une chorégraphie : on ne change pas la finesse à ce moment-là, ce serait une saccade. */
  occupee?: () => boolean;
  /** Travail lourd fait avant le premier affichage : matières et textures envoyées à la carte graphique. */
  preparer?: () => Promise<unknown>;
};
export type SceneMontee<Api> = Api & { arreter: () => void };

/** Studio photo virtuel : grandes boîtes à lumière blanches, rappels bleu et orange. Donne les reflets « pub ». */
function studio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x8f9db4);
  const boite = (couleur: number, force: number, pos: [number, number, number], ech: [number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...ech), new THREE.MeshBasicMaterial({ color: new THREE.Color(couleur).multiplyScalar(force), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  boite(0xffffff, 9, [0, 9, 2], [9, 5]);
  boite(0xffffff, 6, [-8, 3, 5], [3, 8]);
  boite(0xfff0d8, 4, [8, 2, 4], [2.4, 7]);
  boite(0x3d78ff, 4, [7, -1, -7], [6, 6]);
  boite(0xff9a3d, 3, [-7, -3, -6], [6, 5]);
  boite(0xffffff, 1.1, [0, -8, 0], [16, 16]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(s, 0.03);
  pmrem.dispose();
  s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  return rt;
}

/** Rend la main au navigateur pour une image : le travail lourd s'étale au lieu de geler la page. */
export const respirer = () => new Promise<void>((ok) => requestAnimationFrame(() => setTimeout(ok)));

export async function monterScene<Api extends object>(hote: HTMLElement, niveau: Exclude<Niveau, "aucun">, construire: (c: Contexte) => SceneVivante<Api>, options: { fov?: number; enPause?: boolean } = {}): Promise<SceneMontee<Api>> {
  const objets = await chargerObjets();
  const haut = niveau === "haut";
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  // Sans compression des tons : le jaune, le bleu et l'orange gardent exactement la teinte de la marque.
  renderer.toneMapping = THREE.NoToneMapping;
  // Relire les journaux des shaders force le navigateur à attendre la carte graphique : 350 ms de gel, utile seulement en développement.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.shadowMap.enabled = haut;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let densite = Math.min(devicePixelRatio, haut ? 1.5 : 1.35);
  renderer.setPixelRatio(densite);
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";

  const scene = new THREE.Scene();
  const env = studio(renderer);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.62;
  const camera = new THREE.PerspectiveCamera(options.fov ?? 32, 1, 0.1, 80);
  const s = construire({ hote, renderer, scene, camera, objets, niveau });

  const taille = () => {
    const w = hote.clientWidth, h = hote.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    s.taille?.(w, h);
  };
  hote.appendChild(canvas);
  taille();
  const ro = new ResizeObserver(taille);
  ro.observe(hote);
  await respirer();
  await renderer.compileAsync(scene, camera);
  await s.preparer?.();

  let id = 0, avant = 0, t = 0, visible = true, vivant = true, lentes = 0, mesurees = 0;
  const rendre = s.rendre ?? (() => renderer.render(scene, camera));
  const image = (ms: number) => {
    id = requestAnimationFrame(image);
    const brut = avant ? ms - avant : 16;
    avant = ms;
    const dt = Math.min(0.05, brut / 1000);
    t += dt;
    s.image(dt, t);
    rendre();
    // Si l'appareil peine, on baisse la finesse plutôt que la fluidité.
    if (brut < 200) { mesurees++; if (brut > 21) lentes++; }
    if (mesurees >= 40 && !s.occupee?.()) {
      if (lentes > 16 && densite > 0.7) {
        densite = Math.max(0.7, densite * 0.8);
        renderer.setPixelRatio(densite);
        taille();
      }
      mesurees = lentes = 0;
    }
  };
  const regler = () => {
    cancelAnimationFrame(id);
    avant = 0;
    if (vivant && visible && !document.hidden) id = requestAnimationFrame(image);
  };
  const io = new IntersectionObserver(([x]) => { visible = x.isIntersecting; regler(); });
  io.observe(hote);
  document.addEventListener("visibilitychange", regler);

  return Object.assign(s.api, {
    arreter: () => {
      if (!vivant) return;
      vivant = false;
      cancelAnimationFrame(id);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", regler);
      s.detruire?.();
      const communs = new Set<THREE.BufferGeometry>(Object.values(objets));
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry && !communs.has(m.geometry)) m.geometry.dispose();
        if (m.material) for (const x of Array.isArray(m.material) ? m.material : [m.material]) x.dispose();
      });
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  });
}

/* ── Matières ─────────────────────────────────────────────────── */
type Matiere = THREE.MeshPhysicalMaterialParameters;
export const verni = (p: Matiere = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, ...p });
export const liquide = (couleur: THREE.ColorRepresentation, p: Matiere = {}) => new THREE.MeshPhysicalMaterial({ color: couleur, roughness: 0.3, specularIntensity: 0.5, clearcoat: 0.75, clearcoatRoughness: 0.04, emissive: couleur, emissiveIntensity: 0.22, side: THREE.DoubleSide, ...p });
export const metal = (p: Matiere = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.72, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 1.5, ...p });

export function maillage(geo: THREE.BufferGeometry, mat: THREE.Material, ombre = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = ombre;
  return m;
}

export function eclairer(scene: THREE.Scene, haut: boolean) {
  const cle = new THREE.DirectionalLight(0xfff4e2, 1.9);
  cle.position.set(3.5, 7, 5);
  cle.castShadow = haut;
  cle.shadow.mapSize.set(1024, 1024);
  cle.shadow.radius = 6;
  cle.shadow.bias = -0.0004;
  cle.shadow.normalBias = 0.03;
  Object.assign(cle.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  const contre = new THREE.DirectionalLight(0x9cc0ff, 1.2);
  contre.position.set(-5, 3, -5);
  scene.add(cle, contre);
  return { cle, contre };
}

/** Une vraie goutte : tête ronde vers l'avant (+Y), queue effilée derrière. */
export function geoGoutte(n = 18) {
  const p: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    const y = -Math.cos(a);
    const queue = y < 0 ? 1 - Math.pow(-y, 1.5) * 0.55 : 1;
    p.push(new THREE.Vector2(Math.max(0, Math.sin(a) * queue), y < 0 ? y * 1.45 : y));
  }
  return new THREE.LatheGeometry(p, n);
}

/* ── Gouttes et pièces : une nuée d'objets lancés, dessinée en un seul appel ── */
export type Lancer = { p: THREE.Vector3; v: THREE.Vector3; taille: number; tour: THREE.Vector3; couleur?: THREE.ColorRepresentation };
export class Nuee {
  readonly mesh: THREE.InstancedMesh;
  private corps: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; tour: THREE.Vector3; taille: number; age: number; actif: boolean }[];
  private objet = new THREE.Object3D();
  private axe = new THREE.Vector3(0, 1, 0);
  private dir = new THREE.Vector3();
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, private nombre: number, private o: { gravite: number; etirer?: boolean; frein?: number; sol?: number; duree?: number; teintes?: boolean }) {
    this.mesh = new THREE.InstancedMesh(geo, mat, nombre);
    this.mesh.frustumCulled = false;
    // La couleur par goutte est déclarée dès le départ : ajoutée au premier lancer, elle ferait recompiler la matière en pleine action.
    if (o.teintes) for (let i = 0; i < nombre; i++) this.mesh.setColorAt(i, new THREE.Color(0xffffff));
    this.corps = Array.from({ length: nombre }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), tour: new THREE.Vector3(), taille: 0, age: 0, actif: false }));
    this.vider();
  }
  vider() {
    this.objet.scale.setScalar(0);
    this.objet.updateMatrix();
    this.corps.forEach((c, i) => { c.actif = false; this.mesh.setMatrixAt(i, this.objet.matrix); });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = false;
  }
  lancer(f: (i: number) => Lancer | null) {
    for (let i = 0; i < this.nombre; i++) {
      const l = f(i);
      if (!l) continue;
      const c = this.corps[i];
      c.p.copy(l.p); c.v.copy(l.v); c.tour.copy(l.tour); c.taille = l.taille; c.age = 0; c.actif = true;
      c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      if (l.couleur !== undefined) this.mesh.setColorAt(i, new THREE.Color(l.couleur));
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.mesh.visible = true;
  }
  image(dt: number) {
    if (!this.mesh.visible) return;
    let reste = false;
    const { gravite, etirer, frein = 0, sol, duree = 4 } = this.o;
    this.corps.forEach((c, i) => {
      if (!c.actif) return;
      c.age += dt;
      c.v.y -= gravite * dt;
      if (frein) c.v.multiplyScalar(Math.exp(-frein * dt));
      c.p.addScaledVector(c.v, dt);
      if (sol !== undefined && c.p.y < sol && c.v.y < 0) {
        c.p.y = sol; c.v.y *= -0.42; c.v.x *= 0.72; c.v.z *= 0.72; c.tour.multiplyScalar(0.6);
      }
      const fin = Math.min(1, Math.max(0, (duree - c.age) / 0.4));
      const t = c.taille * Math.min(1, c.age * 14) * fin;
      this.objet.position.copy(c.p);
      if (etirer) {
        // Une goutte s'allonge dans le sens de sa vitesse et garde à peu près son volume.
        const e = 1 + Math.min(0.7, c.v.length() * 0.055);
        this.objet.quaternion.setFromUnitVectors(this.axe, this.dir.copy(c.v).normalize());
        this.objet.scale.set(t / Math.sqrt(e), t * e, t / Math.sqrt(e));
      } else {
        c.r.x += c.tour.x * dt; c.r.y += c.tour.y * dt; c.r.z += c.tour.z * dt;
        this.objet.rotation.copy(c.r);
        this.objet.scale.setScalar(t);
      }
      this.objet.updateMatrix();
      this.mesh.setMatrixAt(i, this.objet.matrix);
      if (fin <= 0) c.actif = false;
      else reste = true;
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    if (!reste) this.mesh.visible = false;
  }
}

export const hasard = (a: number, b: number) => a + Math.random() * (b - a);
