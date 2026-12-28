import gsap from "gsap";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { COULEURS, eclairer, geoGoutte, hasard, liquide, maillage, monterScene, Nuee, respirer, verni, type Contexte } from "./moteur";
import type { Niveau } from "./capacite";

export type Monde = "commentaires" | "story";
export type ApiPassage = { aller: (m: Monde, arrive: () => void) => void };

/**
 * Deux univers complets. Le second est réellement dessiné DANS l'assiette (rendu dans une texture
 * avec la même caméra), puis la caméra traverse la surface liquide.
 */
function construire({ renderer, scene, camera, objets, niveau, hote }: Contexte) {
  const haut = niveau === "haut";
  const FOND = 3;
  const env = scene.environment;

  /* ── Univers des commentaires : jaune, bulles et cœurs ── */
  eclairer(scene, false);
  scene.background = new THREE.Color(COULEURS.jaune);
  scene.fog = new THREE.Fog(COULEURS.jaune, 9, 26);
  type Flottant = { o: THREE.Object3D; y: number; f: number; r: THREE.Vector3 };
  const flottants: Flottant[] = [];
  const mBulle = [COULEURS.blanc, COULEURS.bleu, COULEURS.orange].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.18 }));
  const mCoeur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16 });
  const geoPoint = new THREE.SphereGeometry(0.085, 18, 14);
  // Sculptés à plat dans Blender : on les redresse face à la caméra.
  const debout = (g: THREE.BufferGeometry) => g.clone().rotateX(Math.PI / 2);
  const gBulle = debout(objets.bulle), gCoeur = debout(objets.coeur), gEtoile = debout(objets.etoile);
  const poser = (parent: THREE.Object3D, o: THREE.Object3D, x: number, y: number, z: number, e: number) => {
    o.position.set(x, y, z);
    o.scale.setScalar(e);
    parent.add(o);
    flottants.push({ o, y, f: hasard(0, 6), r: new THREE.Vector3(hasard(-0.25, 0.25), hasard(-0.45, 0.45), hasard(-0.18, 0.18)) });
  };
  const bulle = (c: number) => {
    const g = new THREE.Group();
    g.add(maillage(gBulle, mBulle[c], false));
    for (const x of [-0.28, 0, 0.28]) {
      const p = maillage(geoPoint, mBulle[c ? 0 : 1], false);
      p.position.set(x, 0, 0.15);
      g.add(p);
    }
    return g;
  };
  // Objets hors de l'axe central : la plongée passe entre eux sans rien percuter.
  const places: [number, number, number, number][] = [[-2.5, 1.5, 0.6, 1], [2.6, -1.4, 1.2, 1.05], [2.9, 1.7, -1.6, 0.95], [-2.9, -1.5, -0.8, 0.9], [-1.7, 2.7, -3, 1.1], [1.9, 3, -3.4, 0.9], [0.9, -2.6, -2, 0.8], [-4.9, 1.9, -3.2, 1.2], [5, -2, -3.6, 1.2]];
  places.forEach((p, i) => poser(scene, bulle(i % 3), ...p));
  const coeurs: [number, number, number, number][] = [[-1.5, -2.2, 1.6, 0.8], [1.5, 2.1, 1.4, 0.75], [-3.4, 2.6, -1.5, 0.95], [4.4, 1.6, 0.2, 0.7], [-4, -1.2, 0.6, 0.5], [0.2, 3.3, -1.2, 0.6]];
  coeurs.forEach((p) => poser(scene, maillage(gCoeur, mCoeur, false), ...p));

  /* ── Story Time : bleu nuit, tirages photo et étoiles dorées ── */
  const nuit = new THREE.Scene();
  nuit.background = new THREE.Color(COULEURS.nuit);
  nuit.fog = new THREE.Fog(COULEURS.nuit, 8, 30);
  nuit.environment = env;
  nuit.environmentIntensity = 0.95;
  eclairer(nuit, false);
  const chargeur = new THREE.TextureLoader();
  const noms = ["31412505", "33523254", "28732879", "8556342", "4046762", "6210508", "37394262", "24589438", "27177285"];
  const geoCadre = new RoundedBoxGeometry(1.5, 1.84, 0.09, 4, 0.045);
  const geoPhoto = new THREE.PlaneGeometry(1.32, 1.32);
  const mCadre = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const textures: THREE.Texture[] = [];
  const chargements: Promise<void>[] = [];
  const photos: { g: THREE.Object3D; x: number; y: number }[] = [];
  noms.forEach((nom, i) => {
    let pret = () => {};
    chargements.push(new Promise((ok) => (pret = ok)));
    const tex = chargeur.load(`/_next/image?url=${encodeURIComponent(`/demo/gens/${nom}.jpg`)}&w=640&q=70`, (t) => {
      const im = t.image as HTMLImageElement, r = im.width / im.height;
      if (r > 1) { t.repeat.set(1 / r, 1); t.offset.set((1 - 1 / r) / 2, 0); } else { t.repeat.set(1, r); t.offset.set(0, (1 - r) / 2); }
      pret();
    }, undefined, () => pret());
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    textures.push(tex);
    const g = new THREE.Group();
    const ph = new THREE.Mesh(geoPhoto, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, envMapIntensity: 0.6 }));
    ph.position.set(0, 0.14, 0.051);
    g.add(maillage(geoCadre, mCadre, false), ph);
    // Disposition en galerie : un cercle qui s'enfonce, le centre reste dégagé pour le titre.
    const a = i * 2.4 + 0.5, r = 2.35 + (i % 3) * 0.55;
    photos.push({ g, x: Math.cos(a) * r * 1.12, y: Math.sin(a) * r * 0.92 });
    poser(nuit, g, Math.cos(a) * r * 1.12, Math.sin(a) * r * 0.92, -3.6 - FOND - i * 1.15, 1.05);
    g.rotation.z = hasard(-0.18, 0.18);
  });
  const mOr = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.2 });
  for (let i = 0; i < (haut ? 20 : 11); i++) {
    const a = i * 2.4, r = hasard(1.7, 4.6);
    poser(nuit, maillage(gEtoile, mOr, false), Math.cos(a) * r, Math.sin(a) * r, hasard(-13, -2.6) - FOND, hasard(0.18, 0.45));
  }

  /* ── L'assiette-passage ── */
  const porte = new THREE.Group();
  const plat = maillage(objets.assiette, verni({ roughness: 0.12, side: THREE.DoubleSide }), false);
  plat.rotation.x = Math.PI / 2;
  porte.add(plat);
  const cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const uP = { tMonde: { value: cible.texture }, uEcran: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uForce: { value: 1 } };
  const surface = new THREE.Mesh(
    new THREE.CircleGeometry(1.4, 96),
    new THREE.ShaderMaterial({
      uniforms: uP,
      vertexShader: "varying vec2 vP; void main(){ vP = position.xy / 1.4; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `uniform sampler2D tMonde; uniform vec2 uEcran; uniform float uT, uForce; varying vec2 vP;
void main(){
  float r = length(vP); vec2 d = r > .001 ? vP / r : vec2(0.);
  float o = sin(r * 26. - uT * 6.) * .5 + sin(r * 15. - uT * 4.2 + vP.x * 3.) * .5;
  float force = uForce * (.25 + r * .9);
  vec3 c = texture2D(tMonde, gl_FragCoord.xy / uEcran + d * o * .016 * force).rgb;
  c += vec3(1., .82, .35) * pow(max(0., o), 5.) * .28 * force;
  c = mix(c, vec3(1., .77, 0.), smoothstep(.9, 1., r) * .85 * min(1., uForce));
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    }),
  );
  surface.position.z = 0.09;
  porte.add(surface);
  scene.add(porte);

  const eclats = new Nuee(geoGoutte(14), liquide(0xffffff, { emissiveIntensity: 0 }), haut ? 70 : 34, { gravite: 2.5, etirer: true, teintes: true, frein: 0.4, duree: 1.5 });
  const eclats2 = new Nuee(geoGoutte(14), liquide(0xffffff, { emissiveIntensity: 0 }), haut ? 50 : 24, { gravite: 2.5, etirer: true, teintes: true, frein: 0.4, duree: 1.6 });
  scene.add(eclats.mesh);
  nuit.add(eclats2.mesh);

  let ici: Monde = "commentaires", tl: gsap.core.Timeline | null = null, recul = 7.6, regardX = 0, regardY = 0;
  let tour = false;
  const cam = { z: 7.6, roulis: 0 };
  const TEINTES = [COULEURS.jaune, COULEURS.orange, COULEURS.bleu, COULEURS.blanc];
  const gicler = (n: Nuee, z: number, vers: number) =>
    n.lancer((i) => {
      const a = Math.random() * 6.283, f = hasard(1.2, 4.4);
      return { p: new THREE.Vector3(Math.cos(a) * 1, Math.sin(a) * 1, z), v: new THREE.Vector3(Math.cos(a) * f, Math.sin(a) * f + 1, hasard(1, 6) * vers), taille: hasard(0.04, 0.16), tour: new THREE.Vector3(), couleur: TEINTES[i % 4] };
    });

  const bouge = (e: PointerEvent) => {
    const r = hote.getBoundingClientRect();
    regardX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    regardY = ((e.clientY - r.top) / r.height - 0.5) * 2;
  };
  window.addEventListener("pointermove", bouge, { passive: true });

  return {
    api: {
      aller(m: Monde, arrive: () => void) {
        if (m === ici || tl?.isActive()) return;
        tl = gsap.timeline({ onComplete: arrive });
        if (m === "story") {
          tl.to(cam, { z: recul + 0.7, duration: 0.35, ease: "power2.out" })
            .to(uP.uForce, { value: 2.6, duration: 0.7 }, 0)
            // La vitesse à la sortie de l'assiette égale celle de l'entrée : un seul geste, sans à-coup.
            .to(porte.rotation, { z: Math.PI * 0.6, duration: 1.4, ease: "power2.in" }, 0.2)
            .to(cam, { roulis: 0.22, duration: 1.25, ease: "power2.in" }, 0.3)
            .to(cam, { z: 0.16, duration: 1.25, ease: "power2.in" }, 0.3)
            .add(() => gicler(eclats, 0.4, 1), 1.1)
            .add(() => { ici = "story"; gicler(eclats2, -1.6 - FOND, 0.4); }, 1.55)
            .to(cam, { z: -FOND - 0.3, duration: 1.5, ease: "expo.out" }, 1.55)
            .to(cam, { roulis: 0, duration: 1.5, ease: "power3.out" }, 1.55);
        } else {
          tl.to(cam, { z: 0.16, duration: 0.75, ease: "power2.in" })
            .add(() => { ici = "commentaires"; porte.rotation.z = 0; uP.uForce.value = 2.6; gicler(eclats, 0.3, 1); }, 0.75)
            .to(cam, { z: recul, duration: 1.6, ease: "power2.out" }, 0.75)
            .to(uP.uForce, { value: 1, duration: 1.4 }, 0.85);
        }
      },
    },
    image(dt: number, t: number) {
      flottants.forEach((f) => {
        f.o.position.y = f.y + Math.sin(t * 0.9 + f.f) * 0.14;
        f.o.rotation.x = Math.sin(t * 0.6 + f.f) * 0.12 + f.r.x;
        f.o.rotation.y = Math.sin(t * 0.5 + f.f * 2) * 0.28 + f.r.y;
      });
      uP.uT.value = t;
      if (!tl?.isActive()) porte.rotation.y = Math.sin(t * 0.6) * 0.1 + regardX * 0.12;
      else porte.rotation.y *= Math.exp(-dt * 8);
      eclats.image(dt); eclats2.image(dt);
      // Dans l'axe du passage, la caméra se recentre : sinon elle heurterait le bord de l'assiette.
      const libre = ici === "commentaires" ? Math.min(1, Math.max(0, (cam.z - 2) / 4)) : 1;
      camera.position.set(regardX * 0.5 * libre, -regardY * 0.35 * libre, cam.z);
      camera.rotation.set(regardY * 0.03 * libre, -regardX * 0.04 * libre, cam.roulis);
    },
    rendre() {
      if (ici === "story") {
        renderer.render(nuit, camera);
        return;
      }
      // Au repos, le monde dans l'assiette bouge à peine : une image sur deux suffit.
      if (tl?.isActive() || (tour = !tour)) {
        renderer.setRenderTarget(cible);
        renderer.render(nuit, camera);
        renderer.setRenderTarget(null);
      }
      renderer.render(scene, camera);
    },
    taille(w: number, h: number) {
      const r = w / h;
      recul = r < 0.8 ? 11.2 : 8.6;
      (scene.fog as THREE.Fog).near = recul + 2;
      (scene.fog as THREE.Fog).far = recul + 18;
      // Téléphone : la galerie se resserre en largeur et s'étire en hauteur, le centre reste libre pour le titre.
      const etroit = Math.min(1, r + 0.02);
      photos.forEach((p, i) => {
        p.g.position.x = p.x * etroit;
        const f = flottants.find((q) => q.o === p.g)!;
        // Plus la photo est loin, plus il faut l'écarter pour qu'elle ne passe pas derrière le titre.
        f.y = Math.sign(p.y) * Math.max(Math.abs(p.y) * (r < 0.8 ? 1.3 : 1), r < 0.8 ? 1.7 + i * 0.13 : 1.35 + i * 0.2);
      });
      if (!tl?.isActive() && ici === "commentaires") cam.z = recul;
      const d = renderer.getDrawingBufferSize(new THREE.Vector2());
      uP.uEcran.value.copy(d);
      // Vu à travers l'eau de l'assiette : une demi-finesse suffit et coûte quatre fois moins.
      cible.setSize(Math.ceil(d.x / 2), Math.ceil(d.y / 2));
    },
    occupee: () => !!tl?.isActive(),
    // Story Time est compilé d'avance pour l'écran ET pour l'assiette : rien à préparer au moment de traverser.
    async preparer() {
      await Promise.all(chargements);
      for (const x of textures) {
        renderer.initTexture(x);
        await respirer();
      }
      await renderer.compileAsync(nuit, camera);
    },
    detruire() {
      tl?.kill();
      window.removeEventListener("pointermove", bouge);
      cible.dispose();
      textures.forEach((x) => x.dispose());
      nuit.traverse((o) => {
        const x = o as THREE.Mesh;
        if (x.material) (x.material as THREE.Material).dispose();
      });
    },
  };
}
export const monter = (hote: HTMLElement, niveau: Exclude<Niveau, "aucun">) => monterScene<ApiPassage>(hote, niveau, construire, { fov: 40 });
