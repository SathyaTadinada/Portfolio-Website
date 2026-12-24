import { education } from '@/data/education'
import { experiences } from '@/data/experience'

export type VirtualFile = {
  type: 'file'
  content: string
  target?: string
}

export type VirtualDirectory = {
  type: 'directory'
  children: Record<string, VirtualNode>
}

export type VirtualNode = VirtualFile | VirtualDirectory

export type OpenTarget = {
  href: string
  external: boolean
}

const projects = [
  {
    filename: 'platter.txt',
    title: 'Platter: Vinyl Cataloging App for Discogs',
    meta: 'TypeScript, React, Cloudflare Workers, IndexedDB, OAuth 1.0a · Oct. 2026 – Present',
    bullets: [
      'Built and shipped an open-source, installable web app that scans record barcodes into a Discogs collection, with offline batch scanning, value tracking, and listening stats.',
      'Kept every user under Discogs’ 60-requests-per-minute limit with a sliding-window rate limiter, background work that yields to user actions, and on-device caching.',
      'Identified pressings on-device by reading runout etchings and spines with Tesseract.js OCR and decoding barcodes with ZXing (WebAssembly).',
    ],
  },
  {
    filename: 'freezetag.txt',
    title: 'FreezeTag: Self-Hosted Image Tagging Platform',
    meta: 'Go, Next.js, TypeScript, Python, REST APIs · Aug. 2025 – Present',
    bullets: [
      'Designed and implemented a full-stack image management platform with a Go (Gin) backend and Next.js frontend.',
      'Built RESTful APIs for image metadata extraction, tagging, and search with typed Result/Option abstractions.',
      'Implemented a modular architecture for automated tagging (Python-based vision model integration) and third-party plugins.',
      'Developed tag-based search and filtering UI with caching to reduce redundant API calls and improve perceived load time.',
    ],
  },
  {
    filename: 'deferred-renderer.txt',
    title: 'Deferred Rendering Engine',
    meta: 'C++, OpenGL, FreeGLUT · Mar. 2025 – Apr. 2025',
    bullets: [
      'Built a deferred rendering pipeline with geometry and lighting passes, multiple render targets, and physically based shading.',
      'Implemented light volume rendering supporting 128 dynamic lights and optimized fragment shading for high-density scenes.',
    ],
  },
  {
    filename: 'memory-allocator.txt',
    title: 'Custom Memory Allocator',
    meta: 'C, Makefile · Oct. 2024 – Nov. 2024',
    bullets: [
      'Implemented a malloc-style memory allocator with free lists, block splitting/coalescing, and alignment guarantees, validating behavior under fragmentation stress tests.',
    ],
  },
]

const activities = [
  {
    title: 'Co-Founder, President · Software Development Club',
    meta: 'May 2023 – Present · Salt Lake City, UT',
    bullets: [
      'Coordinated a month-long online hackathon and portfolio website competition achieving 90%+ member participation.',
      'Increased active member participation by 60% through strategic partnerships and high-impact events.',
      'Organized workshops, guest speakers, and educational activities to support member skill development.',
    ],
  },
]

const skills = {
  Languages: [
    'Java',
    'Python',
    'Rust',
    'C',
    'C++',
    'C#',
    'JavaScript',
    'TypeScript',
    'SQL',
    'R',
    'Swift',
  ],
  'Frameworks & Libraries': [
    'Next.js',
    'React',
    'PyTorch',
    'Flutter',
    'Node.js',
    'Spring Boot',
    '.NET MAUI',
    'ASP.NET Core',
    'OpenGL',
  ],
  Tools: ['GitHub', 'Docker', 'SQL Server', 'TFS', 'WebSockets'],
}

const links: Record<string, OpenTarget> = {
  website: { href: 'https://tadinada.com', external: false },
  github: { href: 'https://github.com/SathyaTadinada/', external: true },
  linkedin: {
    href: 'https://linkedin.com/in/sathya-tadinada/',
    external: true,
  },
  x: { href: 'https://x.com/SathyaTadinada', external: true },
  instagram: {
    href: 'https://instagram.com/sathya.tadinada/',
    external: true,
  },
  mastodon: {
    href: 'https://mastodon.social/@tadinada',
    external: true,
  },
  email: { href: 'mailto:sathya@tadinada.com', external: false },
  blog: { href: '/blog', external: false },
  'resume-pdf': { href: '/resume.pdf', external: false },
}

const experienceFiles: Record<string, string> = {
  'lead-teaching-assistant': 'university-of-utah-ta.txt',
  'sps-software-engineering-intern': 'sps-software-engineering.txt',
  'sps-data-analytics-intern': 'sps-data-analytics.txt',
  'human-centered-computing-researcher': 'hcc-research.txt',
}

const educationFiles: Record<string, string> = {
  'university-of-utah-ms-computer-science': 'ms-computer-science.txt',
  'university-of-utah-bs-computer-science-mathematics':
    'bs-computer-science-mathematics.txt',
}

function formatEntry(
  title: string,
  meta: string,
  bullets: string[] = [],
): string {
  return [title, meta, ...bullets.map((bullet) => `- ${bullet}`)].join('\n')
}

function formatEducation(entry: (typeof education)[number]): string {
  return [
    entry.institution,
    entry.title,
    `${entry.start.label} – ${entry.end.label} · ${entry.location}`,
    entry.gpa && `GPA: ${entry.gpa}`,
    entry.honors?.length && `Honors: ${entry.honors.join(', ')}`,
    entry.minor && `Minor: ${entry.minor}`,
    entry.courses?.length && `Courses: ${entry.courses.join(', ')}`,
  ]
    .filter(Boolean)
    .join('\n')
}

function formatExperience(entry: (typeof experiences)[number]): string {
  return formatEntry(
    `${entry.title} · ${entry.organization}`,
    `${entry.start.label} – ${entry.end.label} · ${entry.location}`,
    entry.bullets,
  )
}

function formatSkills(): string {
  return Object.entries(skills)
    .map(([group, entries]) => `${group}\n${entries.join(', ')}`)
    .join('\n\n')
}

function formatResume(): string {
  const resumeExperiences = experiences.filter(
    (entry) => experienceFiles[entry.id],
  )

  return [
    'SATHYA TADINADA',
    'Software Developer · M.S. Computer Science Student',
    'Salt Lake City, UT · sathya@tadinada.com',
    'tadinada.com · github.com/SathyaTadinada · linkedin.com/in/sathya-tadinada',
    '',
    'EDUCATION',
    ...education.flatMap((entry) => [formatEducation(entry), '']),
    'EXPERIENCE',
    ...resumeExperiences.flatMap((entry) => [formatExperience(entry), '']),
    'PROJECTS',
    ...projects.flatMap((project) => [
      formatEntry(project.title, project.meta, project.bullets),
      '',
    ]),
    'ACTIVITIES',
    ...activities.flatMap((activity) => [
      formatEntry(activity.title, activity.meta, activity.bullets),
      '',
    ]),
    'SKILLS',
    formatSkills(),
  ].join('\n')
}

function file(content: string, target?: string): VirtualFile {
  return { type: 'file', content, target }
}

function directory(children: Record<string, VirtualNode>): VirtualDirectory {
  return { type: 'directory', children }
}

export function buildConsoleData() {
  const educationEntries = Object.fromEntries(
    education.map((entry) => [
      educationFiles[entry.id],
      file(formatEducation(entry)),
    ]),
  )

  const experienceEntries = Object.fromEntries(
    experiences
      .filter((entry) => experienceFiles[entry.id])
      .map((entry) => [
        experienceFiles[entry.id],
        file(formatExperience(entry)),
      ]),
  )

  const projectEntries = Object.fromEntries(
    projects.map((project) => [
      project.filename,
      file(formatEntry(project.title, project.meta, project.bullets)),
    ]),
  )

  const linkEntries = Object.fromEntries(
    Object.entries(links).map(([name, target]) => [
      name,
      file(target.href, name),
    ]),
  )

  const home = directory({
    'about.txt': file(
      [
        'Sathya Tadinada is a Computer Science master’s student at the University of Utah.',
        'He builds reliable software systems at the intersection of rigorous theory and practical engineering.',
        'Outside of software, he composes music, plays badminton, watches movies, and travels.',
      ].join('\n'),
    ),
    resume: file(formatResume()),
    'skills.txt': file(formatSkills()),
    'contact.txt': file(
      [
        'Sathya Tadinada',
        'Salt Lake City, UT',
        'Email: sathya@tadinada.com',
        'Website: https://tadinada.com',
        'LinkedIn: https://linkedin.com/in/sathya-tadinada/',
        'GitHub: https://github.com/SathyaTadinada/',
        'X: https://x.com/SathyaTadinada',
        'Instagram: https://instagram.com/sathya.tadinada/',
        'Mastodon: https://mastodon.social/@tadinada',
      ].join('\n'),
    ),
    education: directory(educationEntries),
    experience: directory(experienceEntries),
    projects: directory(projectEntries),
    links: directory(linkEntries),
  })

  return {
    filesystem: directory({ home: directory({ sathya: home }) }),
    openTargets: {
      ...links,
      home: { href: '/', external: false },
      about: { href: '/about', external: false },
      projects: { href: '/projects', external: false },
      contact: { href: '/contact', external: false },
      console: { href: '/console', external: false },
      twitter: links.x,
    } satisfies Record<string, OpenTarget>,
  }
}
