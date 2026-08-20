import { createPageMetadata } from '@/lib/articleMetadata'
import ProjectsClient from './ProjectsClient'

export const metadata = createPageMetadata({
  title: 'Projects',
  description: 'Things I’ve been working on.',
  pathname: '/projects',
})

export const dynamic = 'force-static'

export default function ProjectsPage() {
  return <ProjectsClient />
}
