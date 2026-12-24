import type { Metadata } from 'next'

interface ArticleMetadataOptions {
  title: string
  description: string
  slug: string
  image?: string
  imageAlt?: string
}

interface PageMetadataOptions {
  title: string
  description: string
  pathname: string
}

// the link preview for every page that isn’t a blog post with its own
export const siteImage = {
  url: '/preview.png',
  width: 1200,
  height: 630,
  alt: 'Sathya Tadinada, software developer and computer science master’s student',
}

export function createPageMetadata({
  title,
  description,
  pathname,
}: PageMetadataOptions): Metadata {
  return {
    title,
    description,
    alternates: {
      canonical: pathname,
    },
    openGraph: {
      type: 'website',
      title,
      description,
      url: pathname,
      siteName: 'Sathya Tadinada',
      images: [siteImage],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [siteImage],
    },
  }
}

export function createArticleMetadata({
  title,
  description,
  slug,
  image,
  imageAlt,
}: ArticleMetadataOptions): Metadata {
  const url = `/blog/${slug}`
  const images = image
    ? [
        {
          url: image,
          alt: imageAlt ?? title,
        },
      ]
    : undefined

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: 'article',
      title,
      description,
      url,
      images,
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      images,
    },
  }
}
