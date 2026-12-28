import gsap from "gsap";
import * as THREE from "three";
import { COULEURS, eclairer, geoGoutte, hasard, liquide, monterScene, Nuee, type Contexte } from "./moteur";
import type { Niveau } from "./capacite";

const BRUIT = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }`;

/**
 * Nappe de liquide épais dont le bord supérieur monte ou descend, avec des doigts et un bourrelet.
 * Les normales sont recalculées sur la surface déformée : les reflets suivent vraiment les vagues.
 */
function nappe(couleur: number, graine: number, z: number, fin: boolean) {
  const u = { uT: { value: 0 }, uBord: { value: -1.4 }, uDoigts: { value: 1 }, uDemi: { value: new THREE.Vector2(3, 3) }, uGraine: { value: graine } };
  const mat = liquide(couleur, { side: THREE.DoubleSide, clearcoatRoughness: 0.02, roughness: 0.2 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>
uniform float uT, uBord, uDoigts, uGraine; uniform vec2 uDemi;
${BRUIT}
vec3 surface(vec2 q){
  float x = q.x * uDemi.x * 1.25;
  float n = bruit(vec2(x * 1.15 + uGraine, uT * .55));
  float d = smoothstep(.5, .92, bruit(vec2(x * 1.35 + uGraine * 2.3, uT * .3 + 4.)));
  float bord = uBord * uDemi.y + (n - .5) * .9 + d * 1.7 * uDoigts;
  float v = q.y;
  float y = mix(-uDemi.y - 1.2, bord, 1. - pow(1. - v, 1.35));
  float ep = .5 * pow(max(0., 1. - pow(v, 7.)), .5) + .4 * exp(-pow((v - .92) / .07, 2.)) * (.55 + d);
  // Chaque doigt est bombé : il accroche la lumière comme un vrai jet épais.
  ep += .75 * d * smoothstep(.35, .8, v) * (1. - pow(v, 9.));
  ep += (bruit(vec2(x * .8, y * .7 - uT * 1.3) + uGraine) - .5) * .3 * (1. - v * .4);
  return vec3(x, y, ep);
}`)
      .replace("#include <beginnormal_vertex>", `
vec2 q = uv * vec2(2., 1.) - vec2(1., 0.);
float ee = .006;
vec3 du = surface(q + vec2(ee * 2., 0.)) - surface(q - vec2(ee * 2., 0.));
vec3 dv = surface(vec2(q.x, min(1., q.y + ee))) - surface(vec2(q.x, max(0., q.y - ee)));
vec3 objectNormal = normalize(cross(du, dv));`)
      .replace("#include <begin_vertex>", "vec3 transformed = surface(q);");
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, fin ? 200 : 110, fin ? 90 : 50), mat);
  m.position.z = z;
  m.frustumCulled = false;
  m.visible = false;
  return { m, u };
}

export type ApiSplash = { jouer: (o: { couvert: () => void; fini: () => void }) => void };

function construire({ scene, camera, objets, niveau }: Contexte) {
  const haut = niveau === "haut";
  eclairer(scene, false);
  camera.position.set(0, 0, 11);

  const couches = [nappe(COULEURS.blanc, 3.1, -0.9, haut), nappe(COULEURS.bleu, 7.7, -0.3, haut), nappe(COULEURS.orange, 1.4, 0.35, haut), nappe(COULEURS.jaune, 5.2, 1, haut)];
  couches.forEach((c) => scene.add(c.m));

  // La goutte qui tombe, puis la couronne qu'elle soulève.
  const goutte = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 28), liquide(COULEURS.jaune));
  const couronne = new THREE.Mesh(objets.couronne, liquide(COULEURS.jaune));
  const socle = new THREE.Group();
  socle.add(couronne);
  socle.rotation.x = 0.5;
  goutte.visible = socle.visible = false;
  scene.add(goutte, socle);

  const billes = new Nuee(geoGoutte(), liquide(0xffffff, { emissiveIntensity: 0 }), haut ? 130 : 64, { gravite: 9, etirer: true, teintes: true, duree: 1.9 });
  scene.add(billes.mesh);
  const TEINTES = [COULEURS.jaune, COULEURS.jaune, COULEURS.orange, COULEURS.bleu, COULEURS.blanc];

  let tl: gsap.core.Timeline | null = null;
  const demi = new THREE.Vector2(3, 3);
  return {
    api: {
      jouer({ couvert, fini }: { couvert: () => void; fini: () => void }) {
        tl?.kill();
        couches.forEach((c) => { c.m.visible = false; c.u.uBord.value = -1.5; c.u.uDoigts.value = 1; });
        goutte.visible = true;
        goutte.scale.set(0.7, 1.5, 0.7);
        goutte.position.set(0, demi.y + 1, 2);
        socle.visible = false;
        socle.position.set(0, -demi.y * 0.28, 2);
        tl = gsap.timeline({ onComplete: () => { billes.vider(); fini(); } });
        tl.to(goutte.position, { y: -demi.y * 0.28, duration: 0.42, ease: "power2.in" })
          .add(() => {
            goutte.visible = false;
            socle.visible = true;
            const y = -demi.y * 0.28;
            billes.lancer((i) => {
              const a = Math.random() * Math.PI * 2, f = hasard(1.5, 6);
              return { p: new THREE.Vector3(Math.cos(a) * 0.4, y, 2), v: new THREE.Vector3(Math.cos(a) * f, hasard(3, 9.5), Math.sin(a) * f * 0.7 + 1.4), taille: 0.035 + Math.pow(Math.random(), 2.2) * 0.15, tour: new THREE.Vector3(), couleur: TEINTES[i % TEINTES.length] };
            });
          })
          .fromTo(couronne.scale, { x: 0.25, y: 0.05, z: 0.25 }, { x: 1.35, y: 1.7, z: 1.35, duration: 0.42, ease: "power3.out" })
          .to(couronne.scale, { x: 1.7, y: 1, z: 1.7, duration: 0.5, ease: "power2.in" }, ">-0.02")
          // Elle s'enfonce dans la vague qui monte, au lieu de s'aplatir devant.
          .to(socle.position, { y: -demi.y * 1.9, z: 0.6, duration: 0.42, ease: "power2.in" }, 0.86);
        couches.forEach((c, i) => {
          tl!.set(c.m, { visible: true }, 0.52 + i * 0.13).to(c.u.uBord, { value: 1.75, duration: 0.72, ease: "power2.inOut" }, 0.52 + i * 0.13);
        });
        tl.add(() => {
          socle.visible = false;
          couches.slice(0, 3).forEach((c) => (c.m.visible = false));
          couvert();
        }, 1.66);
        const j = couches[3];
        tl.to(j.u.uDoigts, { value: 1.7, duration: 0.5 }, 1.74).to(j.u.uBord, { value: -2.4, duration: 0.9, ease: "sine.in" }, 1.68);
      },
    },
    image(dt: number, t: number) {
      couches.forEach((c, i) => (c.u.uT.value = t * 1.5 + i * 3));
      billes.image(dt);
    },
    taille(w: number, h: number) {
      demi.y = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      demi.x = demi.y * (w / h);
      couches.forEach((c) => c.u.uDemi.value.copy(demi));
    },
    occupee: () => !!tl?.isActive(),
    detruire: () => tl?.kill(),
  };
}
export const monter = (hote: HTMLElement, niveau: Exclude<Niveau, "aucun">) => monterScene<ApiSplash>(hote, niveau, construire, { fov: 32 });
