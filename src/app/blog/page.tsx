import { getAllArticles, getArchivedArticles } from '@/lib/articles'
import { createPageMetadata } from '@/lib/articleMetadata'
import BlogClient from './BlogClient'

export const metadata = createPageMetadata({
  title: 'Blog',
  description:
    'All of my long-form thoughts on programming, leadership, product design, and more, collected in chronological order.',
  pathname: '/blog',
})
export const dynamic = 'force-static'

export default async function BlogPage() {
  const [articles, archivedArticles] = await Promise.all([
    getAllArticles(),
    getArchivedArticles(),
  ])
  return <BlogClient articles={articles} archivedArticles={archivedArticles} />
}
