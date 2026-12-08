import { MetadataRoute } from 'next'

const BASE = 'https://kyrivo.fr'

// Évaluée une fois au build (route statique) : reflète la date du dernier déploiement
// plutôt que des dates codées en dur jamais mises à jour.
const lastModified = new Date()

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${BASE}/`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${BASE}/abonnements`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${BASE}/register`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE}/nouveautes`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE}/nouveautes/refonte-visuelle`,
      lastModified: new Date('2026-12-08T00:00:00+01:00'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE}/nouveautes/cotisations-sociales`,
      lastModified: new Date('2026-11-27T00:00:00+01:00'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE}/nouveautes/import-vinted`,
      lastModified: new Date('2026-10-25T00:00:00+02:00'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE}/nouveautes/v1-1`,
      lastModified: new Date('2026-10-17T00:00:00+02:00'),
      changeFrequency: 'yearly',
      priority: 0.65,
    },
    {
      url: `${BASE}/nouveautes/guide-demarrage`,
      lastModified: new Date('2026-08-15T00:00:00+02:00'),
      changeFrequency: 'yearly',
      priority: 0.65,
    },
    {
      url: `${BASE}/mentions-legales`,
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${BASE}/conditions-generales`,
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${BASE}/politique-confidentialite`,
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${BASE}/cookies`,
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.2,
    },
    {
      url: `${BASE}/donnees-personnelles`,
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.2,
    },
  ]
}
