import type { Metadata } from "next";
import { Showroom, type ShowroomChapter } from "@/components/home/Showroom";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";

// Page d'accueil de TEST (variante « vitrine »), à comparer avec l'accueil actuel : jamais indexée, absente du plan du site.
export const metadata: Metadata = {
  title: "Vitrine — page d'accueil de test",
  description: "Variante de test de la page d'accueil DZ AUTO : achat et revente de véhicules automobiles à Marseille.",
  alternates: { canonical: "/vitrine" },
  robots: { index: false, follow: true },
};

export default async function VitrinePage() {
  const settings = await getSettings(await getDb());
  const sell = settings.features.acceptSellOffers;

  // Uniquement l'activité réelle (achat, revente, Marseille). La photo est une illustration : aucun texte ne la décrit
  // comme un véhicule en stock, et aucune caractéristique technique n'est attribuée à la voiture photographiée.
  const chapters: ShowroomChapter[] = [
    {
      tab: "Vue d'ensemble",
      kicker: "DZ AUTO — Marseille",
      title: "Drive the experience.",
      text: "Achat et revente de véhicules automobiles, à Marseille et dans ses environs.",
      cta: { href: "/vehicules", label: "Découvrir les véhicules", event: "vitrine-vehicules" },
    },
    {
      tab: "Achat",
      kicker: "Ce que fait DZ AUTO",
      title: "Achat.",
      text: sell
        ? "DZ AUTO achète des véhicules automobiles en vue de leur revente. Vous souhaitez vendre le vôtre ? Présentez-le en quelques lignes."
        : "DZ AUTO achète des véhicules automobiles en vue de leur revente.",
      cta: sell
        ? { href: "/contact?objet=vente", label: "Proposer un véhicule", event: "vitrine-proposer" }
        : { href: "/a-propos", label: "En savoir plus", event: "vitrine-a-propos" },
      spot: { x: 16, y: 50, zoom: 2.1 },
    },
    {
      tab: "Revente",
      kicker: "Les véhicules disponibles",
      title: "Revente.",
      text: "Les véhicules disponibles sont présentés en ligne, fiche par fiche, avec leurs photos et leurs caractéristiques.",
      cta: { href: "/vehicules", label: "Voir les véhicules", event: "vitrine-revente" },
      spot: { x: 24.5, y: 61, zoom: 1.9 },
    },
    {
      tab: "Accompagnement",
      kicker: "Repérer, échanger, concrétiser",
      title: "Un échange direct.",
      text: "Repérez un véhicule en ligne, posez vos questions, puis concrétisez : votre demande arrive directement chez DZ AUTO.",
      cta: { href: "/contact", label: "Écrire à DZ AUTO", event: "vitrine-contact" },
      spot: { x: 47, y: 38, zoom: 1.7 },
    },
    {
      tab: "Marseille",
      kicker: "Ancrage local",
      title: "Marseille.",
      text: "Une activité ancrée à Marseille et dans ses environs, avec un interlocuteur direct.",
      cta: { href: "/contact", label: "Contacter DZ AUTO", event: "vitrine-marseille" },
      spot: { x: 89, y: 38, zoom: 2.1 },
    },
  ];

  return <Showroom title="DZ AUTO — achat et revente de véhicules automobiles à Marseille" chapters={chapters} />;
}
