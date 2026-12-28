import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Scène en boucle : l'assiette (rendu Blender) et le ticket (calque séparé, même caméra)
 * flottent avec des phases différentes ; trois étapes s'allument tour à tour.
 * Toutes les animations dérivent de useCurrentFrame() : la boucle est parfaite car
 * chaque oscillation fait un nombre entier de tours sur la durée.
 */
export const PARCOURS = { largeur: 1080, hauteur: 1340, fps: 30, duree: 360 } as const;

const MANGUE = "#F5B301";
const ENCRE = "#141414";
const PAPIER = "#F8F6F2";
const TAUPE = "#5F584F";

const ETAPES = [
  { n: "1", titre: "Plat servi", detail: "Le serveur coche les plats de la table." },
  { n: "2", titre: "QR remis", detail: "Montré à l'écran ou imprimé, valable 5 heures." },
  { n: "3", titre: "Avis par plat", detail: "Seul un plat servi peut être noté." },
] as const;

function onde(frame: number, duree: number, tours: number, phase = 0) {
  return Math.sin(((frame / duree) * tours + phase) * Math.PI * 2);
}

export function ParcoursFlottant() {
  const frame = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const tiers = d / 3;
  const etapeActive = Math.floor(frame / tiers) % 3;
  const dansEtape = frame % tiers;

  // Flottement : l'assiette respire, le ticket monte et tourne en 3D.
  const assietteY = onde(frame, d, 2) * 8;
  const ticketY = onde(frame, d, 3, 0.25) * 22;
  const ticketRotY = onde(frame, d, 2, 0.1) * 9;
  const ticketRotX = onde(frame, d, 3, 0.4) * 4;
  // Ombre portée : plus le ticket monte, plus elle s'élargit et s'efface.
  const ombre = interpolate(ticketY, [-22, 22], [1.12, 0.9]);

  // Balayage du QR pendant l'étape 2.
  const balayage = interpolate(dansEtape, [0.15 * tiers, 0.75 * tiers], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.45, 0, 0.55, 1),
  });
  const qrVisible = etapeActive === 1 ? interpolate(dansEtape, [0, 8, tiers - 10, tiers], [0, 1, 1, 0]) : 0;

  // Carte d'avis pendant l'étape 3 : elle sort de l'assiette et se remplit.
  const avisEntree = etapeActive === 2
    ? interpolate(dansEtape, [0, 0.25 * tiers, tiers - 12, tiers], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.16, 1, 0.3, 1),
      })
    : 0;
  const etoiles = etapeActive === 2 ? interpolate(dansEtape, [0.25 * tiers, 0.7 * tiers], [0, 5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent", fontFamily: "var(--font-archivo), system-ui, sans-serif" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, height: 1290 }}>
      {/* Ombre douce sous l'ensemble */}
      <div
        style={{
          position: "absolute",
          left: "12%",
          right: "12%",
          bottom: "9%",
          height: "7%",
          borderRadius: "50%",
          background: "radial-gradient(closest-side, rgb(20 20 20 / 0.28), transparent)",
          scale: `${1 - assietteY / 200}`,
        }}
      />

      <Img
        src={staticFile("demo/3d/assiette.webp")}
        alt=""
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", translate: `0px ${assietteY}px` }}
      />

      {/* Ombre du ticket sur l'assiette */}
      <div
        style={{
          position: "absolute",
          left: "36%",
          width: "30%",
          top: "64%",
          height: "8%",
          borderRadius: "50%",
          background: "radial-gradient(closest-side, rgb(20 20 20 / 0.45), transparent)",
          scale: `${ombre}`,
          opacity: interpolate(ombre, [0.9, 1.12], [0.75, 0.35]),
          translate: `0px ${assietteY}px`,
        }}
      />

      <div style={{ position: "absolute", inset: 0, perspective: 1600 }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            translate: `0px ${ticketY}px`,
            rotate: `${onde(frame, d, 1) * 1.5}deg`,
            transform: `rotateY(${ticketRotY}deg) rotateX(${ticketRotX}deg)`,
            transformOrigin: "55% 30%",
          }}
        >
          <Img src={staticFile("demo/3d/ticket.webp")} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          {/* Faisceau de lecture sur le QR (positions relatives à l'image 1200 × 1400) */}
          <div
            style={{
              position: "absolute",
              left: "42.6%",
              top: "36.2%",
              width: "10.8%",
              height: "9.4%",
              opacity: qrVisible,
              borderRadius: 10,
              boxShadow: `0 0 0 6px ${MANGUE}`,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                height: "18%",
                top: `${balayage * 82}%`,
                background: `linear-gradient(to bottom, transparent, ${MANGUE}cc, transparent)`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Carte d'avis vérifié qui sort de l'assiette */}
      <div
        style={{
          position: "absolute",
          left: "1%",
          top: "70%",
          width: 520,
          padding: "30px 34px",
          borderRadius: 22,
          background: PAPIER,
          color: ENCRE,
          boxShadow: "0 24px 40px -18px rgb(20 20 20 / 0.45)",
          opacity: avisEntree,
          translate: `0px ${interpolate(avisEntree, [0, 1], [60, 0]) + onde(frame, d, 3, 0.6) * 6}px`,
          rotate: `${interpolate(avisEntree, [0, 1], [-8, -3])}deg`,
        }}
      >
        <div style={{ fontSize: 34, color: TAUPE, fontFamily: "var(--font-martian), monospace" }}>Galettes de mil</div>
        <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <svg key={i} width="62" height="62" viewBox="0 0 24 24" aria-hidden>
              <path
                d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2L2.9 9.4l6.3-.9z"
                fill={etoiles > i + 0.5 ? MANGUE : "none"}
                stroke={ENCRE}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          ))}
        </div>
        <div style={{ marginTop: 14, display: "inline-flex", alignItems: "center", gap: 10, fontSize: 32, fontWeight: 600, color: "#2F6B4F" }}>
          <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden>
            <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Visite vérifiée
        </div>
      </div>

      </div>

      {/* Les trois étapes, en haut, allumées tour à tour ; seul le détail de l'étape active est écrit */}
      <div style={{ position: "absolute", left: 40, right: 40, top: 40 }}>
        <div style={{ display: "flex", gap: 16 }}>
          {ETAPES.map((e, i) => {
            const actif = i === etapeActive;
            const allume = actif ? interpolate(dansEtape, [0, 10], [0, 1], { extrapolateRight: "clamp" }) : 0;
            return (
              <div
                key={e.n}
                style={{
                  flex: actif ? 1.5 : 1,
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "22px 24px",
                  borderRadius: 26,
                  background: actif ? ENCRE : "rgb(239 235 229 / 0.9)",
                  color: actif ? PAPIER : ENCRE,
                  translate: `0px ${-allume * 12 + onde(frame, d, 2, i * 0.33) * 5}px`,
                  boxShadow: actif ? "0 22px 36px -18px rgb(20 20 20 / 0.6)" : "none",
                }}
              >
                <span
                  style={{
                    flex: "none",
                    width: 56,
                    height: 56,
                    borderRadius: 999,
                    display: "grid",
                    placeItems: "center",
                    fontSize: 30,
                    fontWeight: 800,
                    background: actif ? MANGUE : "transparent",
                    color: ENCRE,
                    border: actif ? "none" : `2.5px solid ${ENCRE}`,
                  }}
                >
                  {e.n}
                </span>
                <span style={{ fontSize: 40, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.05 }}>{e.titre}</span>
              </div>
            );
          })}
        </div>
        <div
          style={{
            marginTop: 26,
            fontSize: 38,
            lineHeight: 1.25,
            color: TAUPE,
            opacity: interpolate(dansEtape, [0, 12, tiers - 10, tiers], [0, 1, 1, 0]),
            translate: `0px ${interpolate(dansEtape, [0, 12], [12, 0], { extrapolateRight: "clamp" })}px`,
          }}
        >
          {ETAPES[etapeActive].detail}
        </div>
      </div>
    </AbsoluteFill>
  );
}

