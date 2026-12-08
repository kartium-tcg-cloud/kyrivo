const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("l'historique v1.1 est accessible publiquement, même sans compte", () => {
  const proxy = read("src/proxy.ts");
  assert.match(proxy, /PUBLIC_PREFIXES[\s\S]*?["']\/nouveautes["']/);
  const home = read("src/app/page.tsx");
  assert.match(home, /href: "\/nouveautes", label: "Nouveautés"/);
});

test("Nouveautés reste visible en navigation publique et après Abonnement dans le menu compte", () => {
  const sidebar = read("src/components/Sidebar.tsx");
  assert.match(sidebar, /const news: NavItem = .*href: "\/nouveautes"/);
  assert.match(sidebar, /const accountItems = isAuthenticated \? \[dashboard, preferences, subscription\] : \[subscription\]/);
  assert.match(sidebar, /accountItems\.map[\s\S]*?navLink\(news, true\)[\s\S]*?handleSignOut/);
  assert.match(sidebar, /navLink\(subscription\)[\s\S]*?navLink\(news\)/);
});

test("les deux pages sont indexables avec des URLs canoniques et le sitemap", () => {
  const index = read("src/app/nouveautes/page.tsx");
  const article = read("src/app/nouveautes/v1-1/page.tsx");
  const sitemap = read("src/app/sitemap.ts");
  assert.match(index, /https:\/\/kyrivo.fr\/nouveautes/);
  assert.match(article, /https:\/\/kyrivo.fr\/nouveautes\/v1-1/);
  assert.match(sitemap, /\$\{BASE\}\/nouveautes/);
  assert.match(sitemap, /\$\{BASE\}\/nouveautes\/v1-1/);
  assert.match(article, /TechArticle/);
  assert.match(article, /datePublished/);
});

test("l'article contient les catégories demandées, les limites et l'email du support", () => {
  const source = read("src/lib/releases.ts");
  const article = read("src/app/nouveautes/v1-1/page.tsx");
  assert.match(source, /version: "1.1"/);
  assert.match(source, /dateISO: "2026-10-17"/);
  for (const category of ["Évolutions majeures", "Corrections de bugs", "Améliorations mineures"]) {
    assert.ok(source.includes(category), category);
  }
  assert.match(source, /import Vinted/i);
  assert.match(source, /double souscription/i);
  assert.match(source, /frais/i);
  assert.match(article, /contact@kartium-tcg\.com/);
  assert.match(article, /mailto:contact@kartium-tcg\.com/);
  assert.match(article, /<article/);
});
