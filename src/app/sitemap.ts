import type { MetadataRoute } from 'next'

import { getAllArticles } from '@/lib/articles'

const siteUrl = 'https://tadinada.com'

export const dynamic = 'force-static'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = await getAllArticles()

  return [
    ...['/', '/about', '/projects', '/blog', '/contact'].map((pathname) => ({
      url: `${siteUrl}${pathname}`,
    })),
    ...articles.map((article) => ({
      url: `${siteUrl}/blog/${article.slug}`,
      lastModified: new Date(article.date),
    })),
  ]
}
