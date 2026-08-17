import { type ImageProps } from 'next/image'

import logoUniversityOfUtah from '@/images/logos/university-of-utah.svg'

type EducationDate = {
  label: string
  dateTime: string
}

export type Education = {
  id: string
  institution: string
  title: string
  shortTitle: string
  logo: ImageProps['src']
  start: EducationDate
  end: EducationDate
  current?: boolean
  location: string
  gpa?: string
  honors?: string[]
  minor?: string
  courses?: string[]
}

export const education: Education[] = [
  {
    id: 'university-of-utah-ms-computer-science',
    institution: 'University of Utah',
    title: 'Master of Science in Computer Science',
    shortTitle: 'MS in Computer Science',
    logo: logoUniversityOfUtah,
    start: { label: 'Aug. 2026', dateTime: '2026-08' },
    end: { label: 'May 2027', dateTime: '2027-05' },
    current: true,
    location: 'Salt Lake City, UT',
    gpa: '4.000',
    courses: [
      'Computational Geometry',
      'Software Verification',
    ],
  },
  {
    id: 'university-of-utah-bs-computer-science-mathematics',
    institution: 'University of Utah',
    title:
      'Honors Bachelor of Science in Computer Science · Bachelor of Science in Applied Mathematics',
    shortTitle:
      'BS in Computer Science and Applied Mathematics, Minor in Psychology',
    logo: logoUniversityOfUtah,
    start: { label: 'Aug. 2022', dateTime: '2022-08' },
    end: { label: 'May 2026', dateTime: '2026-05' },
    location: 'Salt Lake City, UT',
    gpa: '3.950',
    honors: ['Dean’s List'],
    minor: 'Psychology',
    courses: [
      'Discrete Mathematics',
      'Linear Algebra',
      'Computer Systems',
      'Advanced Algorithms',
      'Models of Computation',
    ],
  },
]
