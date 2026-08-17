import { type ImageProps } from 'next/image'

import logoSIE from '@/images/logos/sie.svg'
import logoSPS from '@/images/logos/sps.svg'
import logoUniversityOfUtah from '@/images/logos/university-of-utah.svg'

export type ExperienceDate = {
  label: string
  dateTime: string
}

export type Experience = {
  id: string
  organization: string
  homeOrganization?: string
  title: string
  logo: ImageProps['src']
  start: ExperienceDate
  end: ExperienceDate
  location: string
  bullets?: string[]
  showOnHome: boolean
  showOnAbout: boolean
}

export const experiences: Experience[] = [
  {
    id: 'lead-teaching-assistant',
    organization: 'University of Utah / Kahlert School of Computing',
    homeOrganization: 'University of Utah',
    title: 'Lead Teaching Assistant',
    logo: logoUniversityOfUtah,
    start: { label: 'Aug. 2024', dateTime: '2024-08' },
    end: {
      label: 'Present',
      dateTime: new Date().getFullYear().toString(),
    },
    location: 'Salt Lake City, UT',
    bullets: [
      'Grade exams and assignments for CS 3100 (Models of Computation), providing detailed feedback on automata theory, Turing machines, and formal languages to reinforce rigorous proof techniques.',
      'Develop practice materials and exam preparation resources on topics including the pumping lemma, DFA/NFA design, and reductions.',
      'Lead weekly review sessions for 100+ students, clarifying complex theoretical concepts and formal proof strategies.',
    ],
    showOnHome: true,
    showOnAbout: true,
  },
  {
    id: 'sps-software-engineering-intern',
    organization: 'Select Portfolio Servicing, Inc.',
    homeOrganization: 'Select Portfolio Servicing',
    title: 'Software Engineering Intern',
    logo: logoSPS,
    start: { label: 'May 2026', dateTime: '2026-05' },
    end: { label: 'Aug. 2026', dateTime: '2026-08' },
    location: 'West Valley City, UT',
    bullets: [
      'Built and helped operate a production voice and chat AI concierge that handled 52,000+ calls across 33,000 customers in its first five weeks, completing 16,000+ ACH payments worth $25M+.',
      'Designed server-owned safeguards for regulated payment flows that measured actual disclosure audio playback, re-read interrupted scripts, verified customer consent, and failed closed before debit.',
      'Replaced an external customer-data aggregator with parallel integration across 11+ internal services, reducing opener-critical latency by 2.9x from roughly 1,792 ms to 615 ms.',
      'Built a .NET and SQL Server observability stack with high-availability ingest, call and chat monitoring, and 99.8% transcript coverage.',
    ],
    showOnHome: true,
    showOnAbout: true,
  },
  {
    id: 'sps-data-analytics-intern',
    organization: 'Select Portfolio Servicing, Inc.',
    homeOrganization: 'Select Portfolio Servicing',
    title: 'Data Analytics Intern',
    logo: logoSPS,
    start: { label: 'May 2025', dateTime: '2025-05' },
    end: { label: 'Aug. 2025', dateTime: '2025-08' },
    location: 'West Valley City, UT',
    bullets: [
      'Rebuilt the Advance Continuation Model pipeline by porting 10 SAS regression models into Python and SQL, reducing runtime from 5 days to 30 seconds while preserving statistical fidelity.',
      'Replicated a full backwards elimination regression workflow and validated coefficient equivalence across platforms.',
      'Improved reliability of an LLM-powered call summarization system with retry logic, structured error logging, and pipeline validation, reducing failed summaries by 80%.',
    ],
    showOnHome: true,
    showOnAbout: true,
  },
  {
    id: 'success-in-education-mentor',
    organization: 'Success in Education',
    title: 'Tech Track Summer Camp Mentor',
    logo: logoSIE,
    start: { label: 'July 2024', dateTime: '2024-07' },
    end: { label: 'Aug. 2024', dateTime: '2024-08' },
    location: 'Salt Lake City, UT',
    showOnHome: true,
    showOnAbout: false,
  },
  {
    id: 'human-centered-computing-researcher',
    organization: 'University of Utah / Human-Centered Computing Research Lab',
    homeOrganization: 'University of Utah',
    title: 'Undergraduate Researcher',
    logo: logoUniversityOfUtah,
    start: { label: 'Feb. 2023', dateTime: '2023-02' },
    end: { label: 'Aug. 2023', dateTime: '2023-08' },
    location: 'Salt Lake City, UT',
    bullets: [
      'Improved software quality by resolving code inconsistencies and standardizing coding conventions across research prototypes.',
      'Collaborated with researchers to synthesize qualitative data into 8 actionable recommendations for instructional enhancements, improving coding style test metrics by 10%.',
    ],
    showOnHome: false,
    showOnAbout: true,
  },
  {
    id: 'pedel-lab-researcher',
    organization: 'PeDEL Lab',
    title: 'Undergraduate Researcher',
    logo: logoUniversityOfUtah,
    start: { label: 'Feb. 2022', dateTime: '2022-02' },
    end: { label: 'Aug. 2022', dateTime: '2022-08' },
    location: 'Salt Lake City, UT',
    showOnHome: true,
    showOnAbout: false,
  },
]
