"use client";

import { useState } from "react";
import { Bouton } from "@/ui/Button";
import { ZoneTexte } from "@/ui/Field";
import { Notation } from "@/ui/Notation";
import { Tiroir } from "@/ui/Tiroir";
import { Toast } from "@/ui/Toast";
import { TuilePlat } from "@/ui/TuilePlat";

const carte = [
  { plat: "Poulet bicyclette braisé", categorie: "Grillades" },
  { plat: "Capitaine braisé, attiéké", categorie: "Poissons" },
  { plat: "Riz gras au mouton", categorie: "Plats" },
  { plat: "Tô, sauce gombo", categorie: "Plats" },
  { plat: "Brochettes de bœuf", categorie: "Grillades" },
  { plat: "Jus de bissap", categorie: "Boissons" },
  { plat: "Jus de gingembre", categorie: "Boissons" },
  { plat: "Dégué", categorie: "Desserts" },
];

/** Saisie serveur : choisir les plats servis en quelques touchers. */
export function DemoSaisie() {
  const [quantites, setQuantites] = useState<Record<string, number>>({
    "Poulet bicyclette braisé": 2,
    "Jus de bissap": 2,
  });
  const [envoye, setEnvoye] = useState(false);
  const total = Object.values(quantites).reduce((a, b) => a + b, 0);

  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {carte.map((c) => (
          <TuilePlat
            key={c.plat}
            plat={c.plat}
            categorie={c.categorie}
            quantite={quantites[c.plat] ?? 0}
            onChange={(q) => {
              setEnvoye(false);
              setQuantites((prev) => ({ ...prev, [c.plat]: Math.max(0, q) }));
            }}
          />
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-taupe">
          <span className="font-data text-encre chiffres">{total}</span> {total > 1 ? "plats" : "plat"} · table 12
        </p>
        <div className="flex flex-wrap gap-3">
          <Bouton variante="secondaire" taille="grande" disabled={total === 0} onClick={() => window.print()}>
            Imprimer le ticket
          </Bouton>
          <Bouton variante="primaire" taille="grande" fleche disabled={total === 0} onClick={() => setEnvoye(true)}>
            Afficher le QR
          </Bouton>
        </div>
      </div>
      {envoye ? (
        <Toast className="mt-4" message="QR prêt pour la table 12" detail="Montrez l'écran au client. Valable 5 heures." />
      ) : null}
    </div>
  );
}

/** Avis client : une note par plat, un commentaire facultatif. */
export function DemoAvis() {
  const [erreur, setErreur] = useState<string>();
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setErreur(data.get("poulet") && data.get("bissap") ? undefined : "Notez les deux plats avant d'envoyer.");
      }}
    >
      <div className="divide-y divide-filet">
        <div className="pb-4"><Notation plat="Poulet bicyclette braisé" name="poulet" valeurInitiale={4} /></div>
        <div className="pt-4"><Notation plat="Jus de bissap" name="bissap" /></div>
      </div>
      <ZoneTexte
        label="Un mot pour l'équipe (facultatif)"
        aide="Visible publiquement avec votre prénom."
        erreur={erreur}
        placeholder="Le poulet était bien grillé, le service rapide…"
      />
      <Bouton type="submit" variante="accent" taille="grande" fleche>Publier mon avis</Bouton>
    </form>
  );
}

export function DemoTiroir() {
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      <Bouton variante="secondaire" onClick={() => setOuvert(true)}>Ouvrir le détail d&apos;un avis</Bouton>
      <Tiroir ouvert={ouvert} onFermer={() => setOuvert(false)} titre="Avis d'Awa, table 7">
        <p className="text-taupe">Mardi, 13 h 40 · 3 plats vérifiés</p>
        <p className="mt-4 leading-relaxed">
          « Capitaine parfaitement braisé. L&apos;attiéké est arrivé un peu froid. »
        </p>
        <div className="mt-8 flex gap-3">
          <Bouton variante="primaire" fleche onClick={() => setOuvert(false)}>Répondre</Bouton>
          <Bouton variante="discret" onClick={() => setOuvert(false)}>Plus tard</Bouton>
        </div>
      </Tiroir>
    </>
  );
}
