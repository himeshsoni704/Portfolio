export type JourneyEntry = {
  year: string;
  title: string;
  short: string;
  details: string[];
  metric?: string;
};

// Confirmed entries only. Year is '—' where the year is not
// verified.
export const JOURNEY: JourneyEntry[] = [
  {
    year: '2021',
    title: 'IIRS ISRO — Remote Sensing & GIS',
    short: 'Online summer school, 10 hours.',
    details: ['Online Summer School on Usefulness of Remote Sensing & GIS for Environment, IIRS, ISRO.'],
  },
  {
    year: '2022',
    title: 'ICSE and space science',
    short: 'Class X with 95%. IIRS ISRO space science course.',
    details: ['ICSE Class X, 95%.', 'Overview of Space Science & Technology for School Students, IIRS, ISRO.'],
  },
  {
    year: '2023',
    title: 'NSEC — Centre Top 10%',
    short: 'National Standard Examination in Chemistry.',
    details: ['Centre Top 10% of 40 candidates at the examination centre.'],
  },
  {
    year: '2024',
    title: 'ISC — Class XII',
    short: '92.3%.',
    details: ['Completed ISC with 92.3%.'],
  },
  {
    year: '2024',
    title: 'B.Tech Computer Science',
    short: 'BITS Pilani, Dubai Campus — 2024 to 2028.',
    details: ['Started B.Tech Computer Science at BITS Pilani, Dubai Campus (2024–2028).'],
  },
  {
    year: '2024',
    title: 'Core member, Qubits',
    short: 'Quantum security, in the student quantum computing club.',
    details: ['Core member of Qubits, working on quantum security.'],
  },
  {
    year: '2024',
    title: 'Vice President, Reflexions',
    short: 'Photography & Videography Club, BITS Dubai.',
    details: ['Vice President of Reflexions, the Photography & Videography Club.'],
  },
  {
    year: '2025',
    title: 'Academic Excellence Award',
    short: 'Second rank in first-year performance.',
    metric: '2ND RANK · FIRST YEAR',
    details: ['Academic Excellence Award for second rank in first-year performance at BITS Pilani Dubai.'],
  },
];
