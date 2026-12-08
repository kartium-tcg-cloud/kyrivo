// Navigation principale Kyrivo — bandeau horizontal et menus accessibles.
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";

/** Sections de navigation pour utilisateur CONNECTÉ uniquement */
const authenticatedNavSections = [
  {
    label: "Principal",
    items: [
      {
        label: "Accueil",
        href: "/",
        icon: (
          <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
          </svg>
        ),
      },
    ],
  },
  {
    label: "Opérations",
    items: [
      {
        label: "Achats",
        href: "/achats",
        icon: (
          <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
          </svg>
        ),
      },
      {
        label: "Ventes",
        href: "/ventes",
        icon: (
          <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z" />
          </svg>
        ),
      },
    ],
  },
  {
    label: "Gestion",
    items: [
      {
        label: "Stock",
        href: "/stock",
        icon: (
          <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
          </svg>
        ),
      },
      {
        label: "Contacts",
        href: "/contacts",
        icon: (
          <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
          </svg>
        ),
      },
      {
        label: "Factures",
        href: "/factures",
        icon: (
          <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
          </svg>
        ),
      },
      {
        label: "Préférences",
        href: "/preferences",
        icon: (
          <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
          </svg>
        ),
      },
    ],
  },
];


type NavItem = { label: string; href: string; icon: ReactNode };
const [home] = authenticatedNavSections[0].items;
const operations = authenticatedNavSections[1].items;
const management = authenticatedNavSections[2].items.filter(item => item.href !== "/preferences");
const preferences = authenticatedNavSections[2].items.find(item => item.href === "/preferences")!;
const descriptions: Record<string, string> = {
  "/achats": "Approvisionnements et dépenses",
  "/ventes": "Transactions et marges",
  "/stock": "Articles et inventaire",
  "/contacts": "Clients et fournisseurs",
  "/factures": "Documents et facturation",
  "/preferences": "Paramètres de votre activité",
  "/dashboard": "Activité et tableau de bord",
  "/abonnements": "Formule et utilisation",
  "/nouveautes": "Dernières améliorations",
};
function Icon({ d }: { d: string }) {
  return <svg aria-hidden="true" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d={d} /></svg>;
}
const dashboard: NavItem = { label: "Mon compte", href: "/dashboard", icon: <Icon d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" /> };
const subscription: NavItem = { label: "Abonnement", href: "/abonnements", icon: <Icon d="M3 5h18v14H3zM3 10h18M7 15h3" /> };
const news: NavItem = { label: "Nouveautés", href: "/nouveautes", icon: <Icon d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z" /> };
const login: NavItem = { label: "Se connecter", href: "/login", icon: <Icon d="M14 5h5v14h-5M4 12h11m-4-4 4 4-4 4" /> };
const legalLinks = [
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/conditions-generales", label: "CGU" },
  { href: "/politique-confidentialite", label: "Confidentialité" },
  { href: "/cookies", label: "Cookies" },
];
function Chevron({ open }: { open: boolean }) {
  return <svg aria-hidden="true" className={`ky-chevron h-3.5 w-3.5 shrink-0 ${open ? "rotate-180" : ""}`} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [planInfo, setPlanInfo] = useState<
    {
      plan: string;
      status: string;
      subscription_ends_at?: string | null;
      trial_ends_at?: string | null;
    } | null | undefined
  >(undefined);

  // ─── Récupération état auth + abonnement ───────────────
  useEffect(() => {
    const supabase = createClient();

    async function checkAuth() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      setIsAuthenticated(!!user);
      setUserEmail(user?.email ?? null);

      if (user) {
        const { data: membership } = await supabase
          .from("memberships")
          .select("company_id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (membership?.company_id) {
          const { data: sub } = await supabase
            .from("subscriptions")
            .select("plan,status,subscription_ends_at,trial_ends_at")
            .eq("company_id", membership.company_id)
            .maybeSingle();

          const normalizedSub = sub
            ? { ...sub, plan: sub.plan === "enterprise" ? "entreprise" : sub.plan }
            : null;
          setPlanInfo(normalizedSub);
        } else {
          setPlanInfo(null);
        }
      } else {
        setPlanInfo(null);
      }
    }

    checkAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session?.user);
      setUserEmail(session?.user?.email ?? null);
      if (!session?.user) setPlanInfo(null);
    });

    return () => subscription.unsubscribe();
  }, []);


  // Associate menu state with the current route so navigation (including browser back)
  // never leaves a dropdown covering the destination page.
  const [menu, setMenu] = useState<{ route: string; name: string } | null>(null);
  const open = menu?.route === pathname ? menu.name : null;
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const close = () => setMenu(null);
  const toggle = (name: string, button: HTMLButtonElement) => {
    trigger.current = button;
    setMenu(current => current?.route === pathname && current.name === name ? null : { route: pathname, name });
  };

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setMenu(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(null);
        trigger.current?.focus();
      }
    };
    const breakpoint = window.matchMedia("(min-width: 1024px)");
    const reset = () => setMenu(null);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    breakpoint.addEventListener("change", reset);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
      breakpoint.removeEventListener("change", reset);
    };
  }, [open]);

  async function handleSignOut() {
    close();
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
  const accountItems = isAuthenticated ? [dashboard, preferences, subscription] : [subscription];
  const activePage = [home, ...operations, ...management, ...accountItems, news, login].find(item => isActive(item.href));

  function navLink(item: NavItem, detail = false) {
    const active = isActive(item.href);
    return (
      <Link key={item.href} href={item.href} onClick={close} aria-current={active ? "page" : undefined}
        className={detail ? "ky-menu-link" : "ky-top-link"}>
        <span className={detail ? "ky-menu-icon" : "shrink-0"} aria-hidden="true">{item.icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{item.label}</span>
          {detail && descriptions[item.href] && <span className="ky-menu-description">{descriptions[item.href]}</span>}
        </span>
        {item.href === "/abonnements" && planInfo !== undefined && isAuthenticated && <PlanBadge info={planInfo} />}
        {detail && active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />}
      </Link>
    );
  }

  function accountContent() {
    return <>
      {isAuthenticated && userEmail && <div className="ky-account-identity"><span className="ky-avatar">{userEmail.slice(0, 2).toUpperCase()}</span><div className="min-w-0"><span className="block text-xs font-semibold text-white">Votre espace Kyrivo</span><span className="block truncate text-xs text-slate-400" title={userEmail}>{userEmail}</span></div></div>}
      {accountItems.map(item => navLink(item, true))}
      {/* Nouveautés — public, après Abonnement */}
      {navLink(news, true)}
      <div className="ky-menu-divider" />
      {isAuthenticated ? <button className="ky-menu-link ky-sign-out" type="button" onClick={handleSignOut}><span className="ky-menu-icon"><Icon d="M10 5H5v14h5m2-7h9m-4-4 4 4-4 4" /></span>Se déconnecter</button> : navLink(login, true)}
      <div className="ky-legal-links">{legalLinks.map(item => <Link key={item.href} href={item.href} onClick={close}>{item.label}</Link>)}</div>
    </>;
  }

  return (
    <header ref={header} className="ky-topbar" aria-label="En-tête Kyrivo" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
      <div className="ky-topbar-inner">
        <Link href="/" onClick={close} className="ky-nav-brand">
          <img src="/brand/kyrivo-mark-2026.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0 object-contain" />
          <span><span className="block text-[22px] font-bold leading-none tracking-[-0.06em] text-white">Kyrivo<span className="text-amber-400">.</span></span><span className="mt-1 block text-[9px] font-semibold tracking-wide text-slate-400">by Kartium TCG</span></span>
        </Link>
        <nav className="ky-desktop-nav" aria-label="Navigation principale">
          {navLink(home)}
          {isAuthenticated && <>
            {operations.map(item => navLink(item))}
            <div className="ky-menu-anchor">
              <button type="button" className="ky-top-link" data-active={management.some(item => isActive(item.href))} aria-expanded={open === "management"} aria-controls="ky-management-menu" onClick={e => toggle("management", e.currentTarget)}>
                <Icon d="M3 7l9-4 9 4-9 4-9-4zm0 0v10l9 4 9-4V7M12 11v10" /> Gestion <Chevron open={open === "management"} />
              </button>
              {open === "management" && <div className="ky-glass-menu" id="ky-management-menu"><p className="ky-menu-eyebrow">Gestion de l'activité</p>{management.map(item => navLink(item, true))}</div>}
            </div>
          </>}
          {!isAuthenticated && isAuthenticated !== null && navLink(subscription)}
          {navLink(news)}
        </nav>
        <div className="ky-nav-end">
          <div className="ky-desktop-account ky-menu-anchor">
            {isAuthenticated === false ? <Link className="ky-login-cta" href="/login">Se connecter <Icon d="M5 12h14m-6-6 6 6-6 6" /></Link> : null}
            <button type="button" className="ky-account-trigger" data-active={accountItems.some(item => isActive(item.href))} aria-expanded={open === "account"} aria-controls="ky-account-menu" onClick={e => toggle("account", e.currentTarget)} aria-label={isAuthenticated ? "Ouvrir le menu Mon compte" : "Ouvrir les liens et paramètres"}>
              <span className="ky-avatar">{isAuthenticated && userEmail ? userEmail.slice(0, 2).toUpperCase() : <Icon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 8c0-4 3.6-6 8-6s8 2 8 6" />}</span>
              <span className="ky-account-label">{isAuthenticated ? "Mon compte" : "Plus"}</span>{isAuthenticated && planInfo !== undefined && <span className="hidden xl:inline-flex"><PlanBadge info={planInfo} /></span>}<Chevron open={open === "account"} />
            </button>
            {open === "account" && <div id="ky-account-menu" className="ky-glass-menu ky-glass-menu-right">{accountContent()}</div>}
          </div>
          <div className="ky-mobile-controls">
            {activePage && <span className="ky-current-page">{activePage.label}</span>}
            <button type="button" className="ky-mobile-trigger" aria-expanded={open === "mobile"} aria-controls="ky-mobile-menu" aria-label={open === "mobile" ? "Fermer le menu" : "Ouvrir le menu"} onClick={e => toggle("mobile", e.currentTarget)}>
              <Icon d={open === "mobile" ? "m6 6 12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} />
            </button>
          </div>
        </div>
      </div>
      {open === "mobile" && <nav id="ky-mobile-menu" className="ky-glass-menu ky-mobile-menu" aria-label="Navigation mobile">
        <p className="ky-menu-eyebrow">Navigation</p>{navLink(home, true)}
        {isAuthenticated && <>
          <p className="ky-menu-eyebrow">Opérations</p>{operations.map(item => navLink(item, true))}
          <p className="ky-menu-eyebrow">Gestion</p>{management.map(item => navLink(item, true))}
        </>}
        <p className="ky-menu-eyebrow">Compte</p>{accountContent()}
      </nav>}
    </header>
  );
}

function PlanBadge({
  info,
}: {
  info: {
    plan: string;
    status: string;
    subscription_ends_at?: string | null;
    trial_ends_at?: string | null;
  } | null;
}) {
  let label: string;
  let cls: string;

  if (!info || info.status === "inactive" || info.status === "past_due") {
    label = "Inactif";
    cls = "bg-red-500/10 border-red-500/20 text-red-300";
  } else {
    const now = new Date();

    const isTrialActive =
      info.status === "trialing" &&
      !!info.trial_ends_at &&
      new Date(info.trial_ends_at) > now;

    const isPaidActive =
      (info.status === "active" || info.status === "canceled") &&
      !!info.subscription_ends_at &&
      new Date(info.subscription_ends_at) > now;

    if (isTrialActive) {
      label = "Essai";
      cls = "bg-sky-500/10 border-sky-500/20 text-sky-300";
    } else if (isPaidActive && info.plan === "business") {
      label = "Business";
      cls = "bg-violet-500/10 border-violet-500/20 text-violet-300";
    } else if (isPaidActive && info.plan === "entreprise") {
      label = "Entreprise";
      cls = "bg-emerald-500/10 border-emerald-500/20 text-emerald-300";
    } else if (isPaidActive) {
      label = "Pro";
      cls = "bg-amber-500/10 border-amber-500/20 text-amber-300";
    } else {
      label = "Inactif";
      cls = "bg-red-500/10 border-red-500/20 text-red-300";
    }
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${cls}`}
    >
      {label}
    </span>
  );
}
