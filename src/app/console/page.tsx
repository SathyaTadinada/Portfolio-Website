import type { Metadata } from 'next'

import { buildConsoleData } from './content'
import { Terminal } from './Terminal'

export const metadata: Metadata = {
  title: 'Console',
  description: 'An interactive terminal view of Sathya Tadinada’s portfolio.',
  alternates: { canonical: '/console' },
  robots: { index: false, follow: false },
}

export const dynamic = 'force-static'

export default function ConsolePage() {
  const { filesystem, openTargets } = buildConsoleData()

  return <Terminal filesystem={filesystem} openTargets={openTargets} />
}
