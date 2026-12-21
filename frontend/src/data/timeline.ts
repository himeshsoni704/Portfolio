export type JourneyEntry = {
  year: string;
  title: string;
  short: string;
  details: string[];
  metric?: string;
};

// Confirmed entries only. Year is '—' where the year is not
// verified; applications are labelled applied, never accepted.
export const JOURNEY: JourneyEntry[] = [
  {
    year: '2024',
    title: 'B.Tech Computer Science',
    short: 'BITS Pilani, Dubai Campus — 2024 to 2028.',
    details: ['Started B.Tech Computer Science at BITS Pilani, Dubai Campus (2024–2028).'],
  },
  {
    year: '2025',
    title: 'Academic Excellence Award',
    short: 'Second rank in first-year performance.',
    metric: '2ND RANK · FIRST YEAR',
    details: ['Academic Excellence Award for second rank in first-year performance at BITS Pilani Dubai.'],
  },
  {
    year: '—',
    title: 'Founder, Qubits',
    short: 'Founded the student quantum computing club; Quantum Security Head.',
    details: [
      'Founder of Qubits, the student quantum computing club.',
      'Quantum Security Head — the QKD eavesdropping-detection work lives here.',
    ],
  },
  {
    year: '—',
    title: 'Vice President, Reflexions',
    short: 'Photography & Videography Club, BITS Dubai.',
    details: ['Vice President of Reflexions, the Photography & Videography Club.'],
  },
  {
    year: '2026',
    title: 'Applied — ETH Zurich SSRF 2027',
    short: 'Student Summer Research Fellowship in Computer Science. Outcome awaited.',
    metric: 'APPLIED · NOT YET DECIDED',
    details: ['Applied to the ETH Zurich Student Summer Research Fellowship in Computer Science 2027.'],
  },
  {
    year: '2026',
    title: 'Applied — University of Tokyo UTRIP 2027',
    short: 'Summer research internship application submitted. Outcome awaited.',
    metric: 'APPLIED · NOT YET DECIDED',
    details: ['Applied to the University of Tokyo UTRIP 2027 programme.'],
  },
];
