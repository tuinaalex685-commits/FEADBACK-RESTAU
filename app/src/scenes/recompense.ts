import gsap from "gsap";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { COULEURS, eclairer, geoGoutte, hasard, liquide, maillage, metal, monterScene, Nuee, verni, type Contexte } from "./moteur";
import type { Niveau } from "./capacite";

export type ApiRecompense = { ouvrir: (o: { gagne: () => void; fini: () => void }) => void };

function construire({ scene, camera, objets, niveau }: Contexte) {
  const haut = niveau === "haut";
  eclairer(scene, haut);
  const SOL = -1.35;

  /* Podium : deux marches rondes, blanc et bleu. */
  const podium = new THREE.Group();
  const marche = (r: number, h: number, y: number, c: number) => {
    const p = [new THREE.Vector2(0, 0), new THREE.Vector2(r - 0.06, 0), new THREE.Vector2(r - 0.017, 0.018), new THREE.Vector2(r, 0.06), new THREE.Vector2(r, h - 0.06), new THREE.Vector2(r - 0.017, h - 0.018), new THREE.Vector2(r - 0.06, h), new THREE.Vector2(0, h)];
    const m = maillage(new THREE.LatheGeometry(p, 72), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide }), haut);
    m.position.y = y;
    podium.add(m);
  };
  marche(1.55, 0.3, SOL - 0.3, COULEURS.blanc);
  marche(2.05, 0.34, SOL - 0.64, COULEURS.jaune);
  scene.add(podium);

  /* Le canari et son couvercle. */
  const pot = new THREE.Group();
  const terre = verni({ side: THREE.DoubleSide });
  pot.add(maillage(objets.canari, terre, haut), maillage(objets.frise, terre, haut));
  pot.position.y = SOL;
  pot.children.forEach((c) => (c.position.y = 1));
  scene.add(pot);
  const couvercle = maillage(objets.couvercle, terre, haut);
  scene.add(couvercle);
  const REPOS = SOL + 2.0;

  /* Lumière qui sort du pot. */
  const rayon = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 0.55, 4.6, 48, 1, true),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uF: { value: 0 }, uT: { value: 0 } },
      vertexShader: "varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
      fragmentShader: "uniform float uF, uT; varying vec2 vUv; varying vec3 vN, vV; void main(){ float raies = .65 + .35 * sin(vUv.x * 62.8 + uT * 1.4) * sin(vUv.x * 37.7 - uT); float bord = pow(abs(dot(vN, vV)), 1.6); gl_FragColor = vec4(vec3(1., .80, .30) * raies, pow(1. - vUv.y, 1.7) * bord * uF); }",
    }),
  );
  rayon.position.y = SOL + 1.9 + 2.3;
  scene.add(rayon);
  const lueur = new THREE.PointLight(0xffc14d, 0, 9, 1.6);
  lueur.position.y = SOL + 2.1;
  scene.add(lueur);

  /* Pièces, étoiles, éclaboussures. */
  const geoPiece = mergeGeometries([objets.piece.toNonIndexed(), objets.pouls.toNonIndexed()]);
  const or = metal();
  const pieces = new Nuee(geoPiece, or, haut ? 58 : 32, { gravite: 7.6, sol: SOL - 0.55, duree: 3.4 });
  const etoiles = new Nuee(objets.etoile, metal({ metalness: 0.35, roughness: 0.2 }), haut ? 22 : 12, { gravite: 4.6, frein: 0.35, duree: 2.8 });
  const gouttes = new Nuee(geoGoutte(14), liquide(0xffffff, { emissiveIntensity: 0 }), haut ? 70 : 34, { gravite: 9, etirer: true, teintes: true, duree: 1.7 });
  pieces.mesh.castShadow = haut;
  scene.add(pieces.mesh, etoiles.mesh, gouttes.mesh);

  /* La médaille gagnée. */
  const medaille = new THREE.Group();
  const geoM = maillage(geoPiece, metal({ roughness: 0.18 }), haut);
  geoM.rotation.x = Math.PI / 2;
  medaille.add(geoM);
  medaille.visible = false;
  scene.add(medaille);

  let tl: gsap.core.Timeline | null = null;
  let ouvert = false, large = 1;
  const saut = { v: 0 };
  const remettre = () => {
    ouvert = false;
    pot.scale.set(1, 1, 1);
    pot.rotation.set(0, 0, 0);
    couvercle.position.set(0, REPOS, 0);
    couvercle.rotation.set(0, 0, 0);
    medaille.visible = false;
    rayon.material.uniforms.uF.value = 0;
    lueur.intensity = 0;
    pieces.vider(); etoiles.vider(); gouttes.vider();
  };
  remettre();

  const TEINTES = [COULEURS.bleu, COULEURS.orange, COULEURS.blanc, COULEURS.jaune];
  const gerbe = (n: number, debut: number) => {
    const bouche = new THREE.Vector3(0, SOL + 1.95, 0);
    pieces.lancer((i) => {
      if (i < debut || i >= debut + n) return null;
      const a = Math.random() * 6.283, f = hasard(0.5, 2.7) * large;
      return { p: bouche.clone(), v: new THREE.Vector3(Math.cos(a) * f, hasard(4.4, 8.4), Math.sin(a) * f + 0.5), taille: hasard(0.42, 0.72), tour: new THREE.Vector3(hasard(-9, 9), hasard(-9, 9), hasard(-5, 5)) };
    });
  };

  return {
    api: {
      ouvrir({ gagne, fini }: { gagne: () => void; fini: () => void }) {
        tl?.kill();
        remettre();
        ouvert = true;
        const N = haut ? 58 : 32;
        tl = gsap.timeline({ onComplete: fini });
        // Anticipation : le pot tremble, s'écrase, puis se détend.
        tl.to(pot.rotation, { keyframes: { z: [0, 0.07, -0.08, 0.09, -0.07, 0.05, 0] }, duration: 0.6, ease: "none" })
          .to(couvercle.position, { keyframes: { y: [REPOS, REPOS + 0.12, REPOS, REPOS + 0.2, REPOS] }, duration: 0.6 }, 0)
          .to(rayon.material.uniforms.uF, { value: 0.35, duration: 0.6 }, 0)
          .to(pot.scale, { x: 1.16, z: 1.16, y: 0.76, duration: 0.2, ease: "power2.out" }, 0.6)
          .to(couvercle.position, { y: REPOS - 0.46, duration: 0.2, ease: "power2.out" }, 0.6)
          .to(pot.scale, { x: 0.9, z: 0.9, y: 1.18, duration: 0.12, ease: "power3.in" }, 0.8)
          .add(() => {
            gerbe(Math.floor(N * 0.6), 0);
            const bouche = new THREE.Vector3(0, SOL + 2, 0);
            etoiles.lancer(() => {
              const a = Math.random() * 6.283, f = hasard(1, 3.4) * large;
              return { p: bouche.clone(), v: new THREE.Vector3(Math.cos(a) * f, hasard(3.6, 7.4), Math.sin(a) * f), taille: hasard(0.22, 0.52), tour: new THREE.Vector3(hasard(-3, 3), hasard(-4, 4), hasard(-3, 3)) };
            });
            gouttes.lancer((i) => {
              const a = Math.random() * 6.283, f = hasard(1, 4.2) * large;
              return { p: bouche.clone(), v: new THREE.Vector3(Math.cos(a) * f, hasard(3, 9), Math.sin(a) * f), taille: hasard(0.04, 0.13), tour: new THREE.Vector3(), couleur: TEINTES[i % 4] };
            });
          }, 0.92)
          .to(pot.scale, { x: 1, y: 1, z: 1, duration: 1, ease: "elastic.out(1.1, 0.35)" }, 0.92)
          // Le couvercle part en vrille et retombe contre le podium.
          .to(couvercle.position, { x: 1.55 * large, z: 1.9, duration: 1.5, ease: "none" }, 0.92)
          .to(couvercle.position, { y: REPOS + 2.1, duration: 0.55, ease: "power2.out" }, 0.92)
          .to(couvercle.position, { y: SOL + 0.5, duration: 0.95, ease: "bounce.out" }, 1.47)
          .to(couvercle.rotation, { x: Math.PI * 2 - 0.98, y: 0.55, z: -0.35, duration: 1.45, ease: "power1.out" }, 0.92)
          .to(rayon.material.uniforms.uF, { value: 1, duration: 0.18 }, 0.92)
          .to(lueur, { intensity: 60, duration: 0.15 }, 0.92)
          .to(lueur, { intensity: 14, duration: 1.2 }, 1.1)
          .to(rayon.material.uniforms.uF, { value: 0.5, duration: 1.4 }, 1.2)
          .add(() => gerbe(N - Math.floor(N * 0.6), Math.floor(N * 0.6)), 1.25)
          .to(pot.scale, { keyframes: { y: [1, 0.9, 1.08, 1], x: [1, 1.07, 0.96, 1], z: [1, 1.07, 0.96, 1] }, duration: 0.4 }, 1.22);
        // La médaille sort en tournant et se présente de face.
        medaille.position.set(0, SOL + 1.2, 0);
        medaille.scale.setScalar(0.2);
        medaille.rotation.set(0, 0, 0);
        tl.set(medaille, { visible: true }, 1.35)
          .to(medaille.position, { y: 1.72, duration: 1.05, ease: "back.out(1.5)" }, 1.35)
          .to(medaille.position, { z: 1.3, duration: 0.8, ease: "power2.inOut" }, 1.55)
          .to(medaille.scale, { x: 1.35, y: 1.35, z: 1.35, duration: 0.9, ease: "back.out(1.8)" }, 1.4)
          .to(medaille.rotation, { y: Math.PI * 6, duration: 1.9, ease: "power3.out" }, 1.35)
          .add(gagne, 2.05)
          .to({}, { duration: 0.6 }, 3);
      },
    },
    image(dt: number, t: number) {
      if (!ouvert) {
        // Au repos : le pot respire et, de temps en temps, quelque chose pousse le couvercle.
        const s = Math.sin(t * 2.2) * 0.012;
        pot.scale.set(1 - s, 1 + s, 1 - s);
        const phase = t % 2.6;
        saut.v = phase < 0.5 ? Math.abs(Math.sin(phase * 12.6)) * 0.13 * (1 - phase * 2) : 0;
        couvercle.position.y = REPOS + saut.v + s;
        couvercle.rotation.z = saut.v * 0.5;
        pot.rotation.z = -saut.v * 0.14;
        rayon.material.uniforms.uF.value = saut.v * 2.2;
      } else if (medaille.visible && !tl?.isActive()) {
        medaille.rotation.y = Math.sin(t * 1.3) * 0.38;
        medaille.position.y = 1.72 + Math.sin(t * 1.9) * 0.05;
      }
      rayon.material.uniforms.uT.value = t;
      pieces.image(dt); etoiles.image(dt); gouttes.image(dt);
      camera.position.x = Math.sin(t * 0.35) * 0.35;
      camera.lookAt(0, 0.62, 0);
    },
    taille(w: number, h: number) {
      const r = w / h;
      camera.position.set(0, 1.9, r < 0.75 ? 13.2 : r < 1.1 ? 11.6 : 10.6);
      large = Math.min(1, Math.max(0.5, r));
      // Écran large : le canari se range à droite, le texte garde la moitié gauche.
      if (r > 1.15) camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
      else camera.clearViewOffset();
    },
    occupee: () => !!tl?.isActive(),
    detruire: () => tl?.kill(),
  };
}
export const monter = (hote: HTMLElement, niveau: Exclude<Niveau, "aucun">) => monterScene<ApiRecompense>(hote, niveau, construire, { fov: 30 });
