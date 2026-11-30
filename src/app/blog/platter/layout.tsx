import { createArticleMetadata } from '@/lib/articleMetadata'

export const metadata = createArticleMetadata({
  title: 'Platter: An Open-Source Way to Scan Your Records into Discogs',
  description:
    'Platter is a free, open-source web app I built for scanning vinyl into a Discogs collection and keeping track of what it is worth and how often it gets played.',
  slug: 'platter',
  image: '/blog/platter/platter.png',
  imageAlt:
    'Platter logo and tagline next to a phone showing a record collection',
})

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
