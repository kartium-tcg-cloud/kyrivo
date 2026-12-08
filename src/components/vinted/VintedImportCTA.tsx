import Link from "next/link";

/** Action secondaire commune aux achats et ventes ; l'ajout manuel reste prioritaire. */
export default function VintedImportCTA() {
  return (
    <Link
      href="/import-vinted"
      aria-label="Importer Vinted — fonctionnalité en bêta"
      title="Importer un achat ou une vente depuis un email Vinted (bêta)"
      className="ky-import-vinted inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs sm:text-sm font-medium focus-visible:outline"
    >
      <svg aria-hidden="true" className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v11m0 0 4-4m-4 4-4-4M4.5 16v3.5a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1V16" />
      </svg>
      <span><span className="hidden sm:inline">Import </span>Vinted</span>
      <span aria-label="Fonctionnalité en bêta" className="ky-import-beta">Bêta</span>
    </Link>
  );
}
