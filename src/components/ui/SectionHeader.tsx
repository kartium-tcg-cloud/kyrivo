// En-tête de section marketing — label ambre + titre
// Extrait de src/app/page.tsx pour être réutilisé sur d'autres pages publiques

interface SectionHeaderProps {
  label: string;
  title: string;
  /** Permet à un parent de référencer ce titre via aria-labelledby */
  id?: string;
}

export default function SectionHeader({ label, title, id }: SectionHeaderProps) {
  return (
    <div className="text-center max-w-2xl mx-auto">
      <p className="ky-eyebrow mb-3">{label}</p>
      <h2 id={id} className="text-2xl sm:text-[2rem] font-semibold text-white tracking-[-0.04em] leading-tight">{title}</h2>
    </div>
  );
}
