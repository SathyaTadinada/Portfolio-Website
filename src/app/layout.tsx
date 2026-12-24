import { type Metadata, type Viewport } from 'next'

import { Providers } from '@/app/providers'
import { Layout } from '@/components/Layout'
import { siteImage } from '@/lib/articleMetadata'

import 'katex/dist/katex.min.css'
import '@/styles/tailwind.css'

function resolveSiteUrl() {
  let siteUrl = process.env.NEXT_PUBLIC_SITE_URL

  if (siteUrl) {
    try {
      return new URL(siteUrl).origin
    } catch {
      // Ignore invalid deploy placeholder values and use the canonical site.
    }
  }

  return 'https://tadinada.com'
}

export const metadata: Metadata = {
  metadataBase: new URL(resolveSiteUrl()),
  title: {
    template: '%s - Sathya Tadinada',
    default: 'Sathya Tadinada: Personal Portfolio',
  },
  description:
    'I’m Sathya Tadinada, a software developer and computer science master’s student based in Salt Lake City. I’m excited to grow my skills in the tech field and make a positive impact through my work.',
  alternates: {
    canonical: '/',
    types: {
      'application/rss+xml': '/feed.xml',
    },
  },
  openGraph: {
    type: 'website',
    title: 'Sathya Tadinada: Personal Portfolio',
    description:
      'I’m Sathya Tadinada, a software developer and computer science master’s student based in Salt Lake City. I’m excited to grow my skills in the tech field and make a positive impact through my work.',
    url: '/',
    siteName: 'Sathya Tadinada',
    images: [siteImage],
  },
  twitter: {
    card: 'summary_large_image',
    images: [siteImage],
    title: 'Sathya Tadinada: Personal Portfolio',
    description:
      'I’m Sathya Tadinada, a software developer and computer science master’s student based in Salt Lake City. I’m excited to grow my skills in the tech field and make a positive impact through my work.',
  },
  icons: {
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
}

export const viewport: Viewport = {
  themeColor: '#3b82f6',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="flex h-full bg-zinc-50 dark:bg-black">
        <Providers>
          <div className="flex w-full">
            <Layout>{children}</Layout>
          </div>
        </Providers>
      </body>
    </html>
  )
}
