import type { Metadata } from "next";
import Link from "next/link";
import { newsCategoryStyles, visualRefreshNews as article } from "@/lib/news";

const CANONICAL = `https://kyrivo.fr${article.href}`;

export const metadata: Metadata = {
  title: `${article.title} — Mise à jour visuelle`,
  description: article.summary,
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: article.title,
    description: article.summary,
    url: CANONICAL,
    type: "article",
    publishedTime: article.dateISO,
  },
};

export default function VisualRefreshNewsPage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: article.title,
    datePublished: article.dateISO,
    dateModified: article.dateISO,
    inLanguage: "fr",
    author: { "@type": "Organization", name: "Équipe Kyrivo" },
    publisher: { "@type": "Organization", name: "Kartium TCG", url: "https://kyrivo.fr" },
    mainEntityOfPage: CANONICAL,
  };

  return (
    <main className="ky-marketing mx-auto w-full max-w-5xl px-5 pb-20 pt-9 sm:px-8 lg:pt-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <nav aria-label="Fil d'Ariane" className="mb-8 text-sm text-neutral-400">
        <Link href="/nouveautes" className="hover:text-blue-300">Nouveautés</Link>
        <span aria-hidden="true" className="mx-2 text-neutral-600">/</span>
        <span aria-current="page" className="text-neutral-200">Mise à jour visuelle</span>
      </nav>
      <article className="space-y-8">
        <header className="border-b border-neutral-800 pb-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className={`rounded-lg border px-3 py-1 text-xs font-bold ${newsCategoryStyles[article.category].badge}`}>{article.category}</span>
            <time dateTime={article.dateISO} className="text-sm text-neutral-400">{article.dateLabel}</time>
          </div>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">{article.title}</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-neutral-300">
            Kyrivo adopte une interface plus moderne et soignée, tout en conservant la simplicité et les fonctionnalités que vous connaissez déjà.
          </p>
        </header>
        <section className="ky-panel rounded-xl border border-neutral-800 p-5 sm:p-7">
          <h2 className="text-xl font-semibold text-white">Au programme</h2>
          <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-7 text-neutral-300">
            <li>Une nouvelle navigation en bandeau avec menus déroulants, adaptée aux ordinateurs et aux mobiles.</li>
            <li>Une présentation modernisée de la page d’accueil et du tableau de bord.</li>
            <li>Un bouton d’import Vinted plus discret, accessible à côté de l’ajout manuel des achats et des ventes.</li>
            <li>Quelques corrections de bugs d’affichage et améliorations de la lisibilité.</li>
          </ul>
        </section>
        <p className="text-sm leading-7 text-neutral-300">Vos données, vos paramètres et vos habitudes de gestion restent inchangés. Merci pour vos retours, qui nous aident à faire évoluer Kyrivo !</p>
        <footer className="flex flex-wrap gap-3 border-t border-neutral-800 pt-7">
          <Link href="/nouveautes" className="ky-button-secondary rounded-lg border border-neutral-700 px-5 py-3 text-sm font-semibold">Toutes les nouveautés</Link>
          <Link href="/" className="ky-button-primary rounded-lg bg-amber-500 px-5 py-3 text-sm font-semibold text-neutral-950">Découvrir Kyrivo</Link>
        </footer>
      </article>
    </main>
  );
}
