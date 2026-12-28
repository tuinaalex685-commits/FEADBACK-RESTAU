import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { donnees } from "@/data";
import { CarteStory, ContenuPage } from "@/features/site-public/composants";
import { ListeDepliable } from "@/features/site-public/Compartiments";
import { chargerFil } from "@/features/site-public/fil";

export const metadata: Metadata = { title: "Story Time" };

export default async function StoryRestaurant({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await donnees.restaurant(slug);
  if (!r) notFound();

  const { photos } = await chargerFil(slug);

  return (
    <ContenuPage className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="pb-8 pt-6 lg:pt-12">
        <h1 className="text-[clamp(2.6rem,8vw,4.8rem)] font-extrabold leading-[0.92] tracking-tight [font-variation-settings:'wdth'_76]">Story Time</h1>
        <p className="mt-4 max-w-[54ch] text-taupe">
          Les photos des clients, prises pendant leur repas. Chacune vient d&apos;une visite confirmée par le personnel et a été relue par la maison avant d&apos;être publiée.
        </p>
      </header>

      {photos.length === 0 ? (
        <p className="text-taupe">Aucune photo pour l&apos;instant. Les premières arriveront avec les prochains clients.</p>
      ) : (
        <ListeDepliable libelle="photos" pas={12} element="ul" className="columns-2 gap-3 sm:columns-3 lg:gap-4">
            {photos.map((s, i) => (
              <li key={s.id} className="mb-3 break-inside-avoid lg:mb-4">
                <CarteStory s={s} slug={slug} haute={i % 3 === 0} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 33vw, 50vw" />
              </li>
            ))}
        </ListeDepliable>
      )}
    </ContenuPage>
  );
}
