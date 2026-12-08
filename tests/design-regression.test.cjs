const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("les tokens et les règles responsive/accessibilité de la refonte sont présents", () => {
  const css = read("src/app/globals.css");
  for (const selector of [
    ".ky-workspace", ".ky-page", ".ky-panel", ".ky-toolbar", ".ky-kpi",
    ".ky-data-table", ".ky-topbar", ".ky-dialog", ".ky-auth-card",
    ".ky-marketing", ".ky-hero", ".ky-pricing-card",
  ]) assert.ok(css.includes(selector), selector + " est absent");
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /@media \(max-width: 639px\)/);
  assert.match(css, /focus-visible/);
});

test("les pages métier reprennent la même grille sans altération des règles", () => {
  for (const page of [
    "achats", "ventes", "stock", "contacts", "factures", "preferences", "dashboard",
  ]) {
    const source = read("src/app/" + page + "/page.tsx");
    assert.match(source, /ky-page/, page + " doit avoir le même espace de travail");
  }
  assert.match(read("src/app/layout.tsx"), /ky-workspace/);
  assert.match(read("src/components/Sidebar.tsx"), /ky-topbar/);
  assert.match(read("src/components/Sidebar.tsx"), /aria-current=\{active \? "page" : undefined\}/);
});

test("les formulaires et les boutons courants partagent la même base", () => {
  const button = read("src/components/ui/Button.tsx");
  const modal = read("src/components/ui/Modal.tsx");
  assert.match(button, /ky-button-primary/);
  assert.match(button, /ky-button-secondary/);
  assert.match(modal, /ky-dialog/);
  assert.match(read("src/components/fees/TransactionFeesInline.tsx"), /ky-panel/);
});

test("les tableaux achats et ventes restent lisibles, actions repérables", () => {
  for (const name of ["achats/AchatsTableau", "ventes/VentesTableau"]) {
    const source = read("src/components/" + name + ".tsx");
    assert.match(source, /ky-data-table/);
    assert.match(source, /ky-row-actions/);
  }
  for (const name of ["achats/AchatsFiltres", "ventes/VentesFiltres"]) {
    assert.match(read("src/components/" + name + ".tsx"), /ky-toolbar/);
  }
});

test("les écrans marketing et tarifs conservent leurs fonctionnalités et prennent le style commun", () => {
  assert.match(read("src/app/page.tsx"), /ky-marketing/);
  assert.match(read("src/app/abonnements/page.tsx"), /ky-pricing-card/);
  assert.match(read("src/app/login/page.tsx"), /ky-auth-card/);
});

test("le bandeau flottant réserve sa hauteur et les menus restent accessibles sur mobile", () => {
  const css = read("src/app/globals.css");
  const nav = read("src/components/Sidebar.tsx");
  assert.match(css, /--ky-header-height: calc\(var\(--ky-nav-top\) \+ var\(--ky-nav-height\)/);
  assert.match(css, /\.ky-workspace \{ padding-top: var\(--ky-header-height\); \}/);
  assert.match(css, /\.ky-glass-menu \{[\s\S]*?max-height: calc\(100dvh - var\(--ky-header-height\)/);
  assert.match(css, /\.ky-mobile-trigger, \.ky-account-trigger \{[\s\S]*?min-width: 44px; min-height: 44px/);
  assert.match(nav, /aria-label="Navigation mobile"/);
  assert.match(nav, /aria-expanded=\{open === "management"\}/);
  assert.match(nav, /event.key === "Escape"/);
});

test("la vitrine produit garde les montants d’exemple et évite les superpositions de contenu", () => {
  const page = read("src/app/page.tsx");
  const css = read("src/app/globals.css");
  assert.match(page, /ky-proof-example/);
  for (const amount of ["21,00 €", "29,90 €", "1,54 €", "7,36 €"]) assert.ok(page.includes(amount));
  assert.match(page, /ky-feature-grid mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3/);
  assert.match(css, /\.ky-proof-float \{[^}]*position: relative;/);
  assert.match(css, /\.ky-import-vinted \{/);
});
