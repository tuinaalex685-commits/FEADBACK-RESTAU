import gsap from "gsap";
import * as THREE from "three";
import { COULEURS, eclairer, geoGoutte, hasard, liquide, maillage, monterScene, Nuee, verni, type Contexte } from "./moteur";
import type { Niveau } from "./capacite";

export type ApiPlat = { rejouer: () => void };

function construire({ scene, camera, objets, niveau, hote }: Contexte) {
  const haut = niveau === "haut";
  const { cle } = eclairer(scene, haut);
  cle.intensity = 2.9;
  const monde = new THREE.Group();
  scene.add(monde);

  const assiette = maillage(objets.assiette, verni({ roughness: 0.14, side: THREE.DoubleSide }), haut);
  const poulet = new THREE.Group();
  // Peau laquée : brillante par endroits seulement, comme une viande qui sort de la braise.
  poulet.add(maillage(objets.poulet, verni({ roughness: 0.42, clearcoat: 0.85, clearcoatRoughness: 0.28, envMapIntensity: 1.1 }), haut), maillage(objets.os, verni({ roughness: 0.5, clearcoat: 0.3 }), haut));
  poulet.children.forEach((c) => c.position.set(-0.16, 0, 0));
  const plateau = new THREE.Group();
  plateau.add(assiette, poulet);
  monde.add(plateau);

  // Garniture posée dans l'assiette.
  const garniture = new THREE.Group();
  const pose = (geo: THREE.BufferGeometry, p: [number, number, number], r: [number, number, number], e: number, mat = verni()) => {
    const m = maillage(geo, mat, haut);
    m.position.set(...p); m.rotation.set(...r); m.scale.setScalar(e);
    garniture.add(m);
  };
  for (const [a, e] of [[2.3, 0.62], [2.75, 0.56], [3.25, 0.6]] as const) pose(objets.citron, [Math.cos(a) * 1.12, 0.22, Math.sin(a) * -1.12], [0.5, a, 0.25], e);
  for (const [a, e] of [[0.5, 0.95], [5.7, 0.9], [4.2, 0.85], [1.4, 0.8]] as const) pose(objets.feuille, [Math.cos(a) * 1.02, 0.16, Math.sin(a) * 1.02], [0, -a, 0.12], e, verni({ side: THREE.DoubleSide, roughness: 0.45 }));
  plateau.add(garniture);

  const couronne = maillage(objets.couronne, liquide(0xff7a00), haut);
  couronne.visible = false;
  couronne.position.y = 0.1;
  plateau.add(couronne);

  // Ingrédients en suspension, chacun sur sa propre orbite.
  type Volant = { g: THREE.Group; a: number; r: number; y: number; v: number; e: number; tour: THREE.Vector3 };
  const volants: Volant[] = [];
  const voler = (geos: [THREE.BufferGeometry, THREE.Material][], a: number, r: number, y: number, e: number) => {
    const g = new THREE.Group();
    geos.forEach(([geo, mat]) => g.add(maillage(geo, mat, haut)));
    g.scale.setScalar(0);
    monde.add(g);
    volants.push({ g, a, r, y, e, v: hasard(0.05, 0.1), tour: new THREE.Vector3(hasard(-0.6, 0.6), hasard(-0.7, 0.7), hasard(-0.5, 0.5)) });
  };
  const mTige = verni(), mFeuille = verni({ side: THREE.DoubleSide, roughness: 0.42 }), mCitron = verni({ roughness: 0.2 });
  const piment = (c: number): [THREE.BufferGeometry, THREE.Material][] => [[objets.piment, verni({ color: c, roughness: 0.16 })], [objets.tige, mTige]];
  const tomate = (): [THREE.BufferGeometry, THREE.Material][] => [[objets.tomate, verni({ roughness: 0.12 })], [objets.calice, mTige]];
  voler(piment(0xff2a10), 0.5, 2.25, 1.75, 0.62);
  voler(piment(0xffb400), 2.7, 2.35, 1.35, 0.7);
  voler(tomate(), 3.6, 2.5, 0.55, 0.72);
  voler([[objets.citron, mCitron]], 1.6, 2.2, 2.2, 0.72);
  voler([[objets.citron, mCitron]], 5.4, 2.5, 0.75, 0.66);
  voler([[objets.feuille, mFeuille]], 4.5, 2.15, 1.95, 0.6);
  voler([[objets.feuille, mFeuille]], 2.1, 2.6, 1.15, 0.55);
  const mGoutte = [0xff7a00, COULEURS.jaune].map((c) => liquide(c));
  const gGoutte = geoGoutte(16);
  for (let i = 0; i < (haut ? 9 : 5); i++) voler([[gGoutte, mGoutte[i % 2]]], i * 2.4, 1.5 + (i % 3) * 0.45, 1.1 + ((i * 0.37) % 1.3), 0.06 + (i % 4) * 0.025);
  if (haut) {
    voler(tomate(), 0.0, 2.7, 1.1, 0.5);
    voler([[objets.feuille, mFeuille]], 0.95, 2.5, 0.95, 0.5);
    voler(piment(0x2fae2f), 5.0, 2.7, 1.5, 0.46);
  }

  const gouttes = new Nuee(geoGoutte(14), liquide(0xffffff, { emissiveIntensity: 0 }), haut ? 80 : 40, { gravite: 6.5, etirer: true, teintes: true, duree: 1.8 });
  monde.add(gouttes.mesh);

  // Rotation : au doigt ou à la souris, avec de l'élan.
  let vitesse = 0.16, angle = -0.5, appuye = false, x0 = 0, regardX = 0, regardY = 0, dist = 8.4, vise = 1.2, plongee = 0;
  const bas = (e: PointerEvent) => { appuye = true; x0 = e.clientX; };
  const bouge = (e: PointerEvent) => {
    const r = hote.getBoundingClientRect();
    regardX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    regardY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (!appuye) return;
    vitesse = (e.clientX - x0) * 0.4;
    angle += (e.clientX - x0) * 0.008;
    x0 = e.clientX;
  };
  const leve = () => (appuye = false);
  hote.addEventListener("pointerdown", bas);
  window.addEventListener("pointermove", bouge, { passive: true });
  window.addEventListener("pointerup", leve);
  window.addEventListener("pointercancel", leve);

  let tl: gsap.core.Timeline | null = null;
  const vol = { v: 0 }, cam = { d: 1, h: 0 };
  const rejouer = () => {
    tl?.kill();
    gouttes.vider();
    vol.v = 0;
    couronne.visible = false;
    garniture.children.forEach((c) => { c.userData.e ??= c.scale.x; c.scale.setScalar(0); });
    angle = -2.6; vitesse = 0;
    plateau.position.y = -4.5; plateau.rotation.z = 0.5;
    poulet.position.y = 6; poulet.scale.set(1, 1, 1); poulet.rotation.set(0.3, -2, 0.4);
    cam.d = 1.28; cam.h = -0.9;
    tl = gsap.timeline();
    tl.to(plateau.position, { y: 0, duration: 0.8, ease: "back.out(1.5)" })
      .to(plateau.rotation, { z: 0, duration: 0.8, ease: "power3.out" }, 0)
      .to(poulet.position, { y: 0.1, duration: 0.5, ease: "power2.in" }, 0.45)
      .to(poulet.rotation, { x: 0, y: 0, z: 0, duration: 0.5, ease: "power1.out" }, 0.45)
      .add(() => {
        couronne.visible = true;
        gouttes.lancer((i) => {
          const a = Math.random() * 6.283, f = hasard(1.4, 4.6);
          return { p: new THREE.Vector3(Math.cos(a) * 1.1, 0.3, Math.sin(a) * 1.1), v: new THREE.Vector3(Math.cos(a) * f, hasard(2.2, 6.4), Math.sin(a) * f), taille: hasard(0.03, 0.12), tour: new THREE.Vector3(), couleur: i % 3 ? 0xff8a00 : COULEURS.jaune };
        });
      }, 0.95)
      .to(poulet.scale, { y: 0.7, x: 1.14, z: 1.14, duration: 0.09, ease: "power2.out" }, 0.95)
      .to(poulet.scale, { y: 1, x: 1, z: 1, duration: 0.95, ease: "elastic.out(1.1, 0.32)" }, 1.04)
      .to(plateau.position, { keyframes: { y: [0, -0.28, 0.07, 0] }, duration: 0.6, ease: "power2.out" }, 0.95)
      .fromTo(couronne.scale, { x: 0.5, y: 0.1, z: 0.5 }, { x: 1.18, y: 1.4, z: 1.18, duration: 0.34, ease: "power3.out" }, 0.95)
      // La sauce ne retombe pas : elle reste suspendue autour du plat, comme sur une photo de publicité.
      .to(couronne.scale, { x: 0.96, y: 0.72, z: 0.96, duration: 1.1, ease: "elastic.out(1, 0.45)" }, 1.29)
      .to(vol, { v: 1, duration: 1.3, ease: "back.out(1.3)" }, 1)
      .to(cam, { d: 1, h: 0, duration: 2.2, ease: "power3.out" }, 0.2)
      .add(() => (vitesse = 0.16), 1.2);
    garniture.children.forEach((c, i) => { tl!.to(c.scale, { x: c.userData.e, y: c.userData.e, z: c.userData.e, duration: 0.5, ease: "back.out(2)" }, 1.05 + i * 0.05); });
  };
  rejouer();

  return {
    api: { rejouer },
    image(dt: number, t: number) {
      if (!appuye) {
        if (!tl?.isActive() || tl.time() > 1.2) vitesse += ((vitesse < 0 ? -0.16 : 0.16) - vitesse) * Math.min(1, dt * 1.8);
        else angle += (-0.5 - angle) * dt * 3;
        angle += vitesse * dt;
      }
      plateau.rotation.y = angle;
      if (couronne.visible && !tl?.isActive()) {
        couronne.scale.y = 0.72 + Math.sin(t * 1.6) * 0.035;
        couronne.rotation.y = -angle * 0.6;
      }
      if (plateau.position.y === 0) monde.position.y = Math.sin(t * 1.1) * 0.05;
      volants.forEach((o, i) => {
        const a = o.a + t * o.v * 1.4 + angle * 0.25, k = vol.v;
        o.g.position.set(Math.cos(a) * o.r * k, 0.4 + (o.y + Math.sin(t * 0.9 + i * 1.7) * 0.13 - 0.4) * k, Math.sin(a) * o.r * k);
        o.g.scale.setScalar(o.e * Math.max(0, k));
        o.g.rotation.set(o.tour.x * t + i, o.tour.y * t + i * 2, o.tour.z * t + (1 - k) * 6);
      });
      gouttes.image(dt);
      plongee += (regardY * 0.35 - plongee) * Math.min(1, dt * 4);
      camera.position.x += (regardX * 0.7 - camera.position.x) * Math.min(1, dt * 4);
      camera.position.y = 3.1 + cam.h - plongee;
      camera.position.z = dist * cam.d;
      camera.lookAt(0, vise, 0);
    },
    taille(w: number, h: number) {
      const r = w / h;
      dist = r < 0.8 ? 12.6 : r < 1.15 ? 10.6 : 7.7;
      vise = r < 1.15 ? 0.95 : 1.22;
    },
    occupee: () => !!tl?.isActive(),
    detruire() {
      tl?.kill();
      hote.removeEventListener("pointerdown", bas);
      window.removeEventListener("pointermove", bouge);
      window.removeEventListener("pointerup", leve);
      window.removeEventListener("pointercancel", leve);
    },
  };
}
export const monter = (hote: HTMLElement, niveau: Exclude<Niveau, "aucun">) => monterScene<ApiPlat>(hote, niveau, construire, { fov: 30 });
