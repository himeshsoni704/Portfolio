// ───────────────────────────────────────────────────────────
// PROJECTS — things Himesh built. Content supplied by Himesh.
// Nothing here is invented: statuses are exact, missing links
// stay missing, descriptions match the public repositories.
// ───────────────────────────────────────────────────────────

export type ProjectStatus = 'PROJECT' | 'PUBLIC' | 'PRIVATE' | 'ONGOING';

export type Project = {
  id: string;
  title: string;
  status: ProjectStatus;
  category: string;
  description: string;
  technologies: string[];
  github: string | null;
  demo: string | null;
  featured: boolean;
  special?: 'pixelator';
  /** Honest one-line limitation, shown in the editorial showcase. */
  limitation?: string;
  summary?: string;
  challenge?: string;
  how?: string[];
  outcome?: string;
};

export const PROJECTS: Project[] = [
  {
    id: 'defi-risk-checker',
    title: 'Defi Risk Checker',
    status: 'PROJECT',
    category: 'DeFi · Risk',
    description: 'Scores wallet risk with a small quantum support vector classifier and explains the score. The demo uses synthetic wallet data.',
    technologies: ['Python', 'FastAPI', 'Quantum SVC', 'SHAP'],
    github: 'https://github.com/himeshsoni704/Defi-risk-checker',
    demo: null,
    featured: true,
  },
  {
    id: 'roadpulse',
    title: 'RoadPulse',
    status: 'PROJECT',
    category: 'AI · Smart City',
    description:
      'A web app for reporting road problems. Reports are sorted and shown on a map so they can be followed up.',
    technologies: ['AI', 'Full Stack', 'Smart City'],
    github: 'https://github.com/himeshsoni704/RoadPulse',
    demo: null,
    featured: true,
    limitation: 'I have not measured detection accuracy, so I am not claiming a number for it.',
    summary: 'Report a road problem, sort it, and track it on a map.',
    challenge: 'Road reports often end up in chat threads, where nobody can track what happened to them.',
    how: ['A report comes in through the app.', 'It is triaged and placed on a map.', 'Its status can then be tracked in one place.'],
    outcome: 'The reporting pipeline works. Detection accuracy has not been validated yet.',
  },
  {
    id: 'finteach',
    title: 'FinTeach',
    status: 'PRIVATE',
    category: 'Bank Security',
    description: 'A bank-security tool. Private for now.',
    technologies: ['Security', 'Banking'],
    github: null,
    demo: null,
    featured: false,
  },
  {
    id: 'indoor-rf-simulator',
    title: 'Indoor RF Simulator',
    status: 'PUBLIC',
    category: 'Simulation · RF',
    description:
      'A simulator that estimates how Wi-Fi signal strength drops indoors. Place a source and see which areas get weak coverage.',
    technologies: ['RF Propagation', 'Path-Loss Modelling', 'Simulation'],
    github: 'https://github.com/himeshsoni704/indoor_rf_simulator',
    demo: null,
    featured: true,
    limitation: 'This is a model, not a measurement. I have not checked it against real hardware on site.',
    summary: 'Estimate indoor signal coverage before placing hardware.',
    challenge: 'Indoor coverage is hard to guess. Walls and distance change the signal a lot.',
    how: ['Place a signal source in the space.', 'The simulator applies a path-loss model.', 'Weak-coverage areas show up on the plan.'],
    outcome: 'The simulator runs. It has not been validated against on-site measurements.',
  },
  {
    id: 'pixelator',
    title: 'Pixelator',
    status: 'PUBLIC',
    category: 'Creative Coding · Image Processing',
    description: 'Turns an image into pixel art.',
    technologies: ['Python', 'Pillow', 'scikit-image', 'scikit-learn'],
    github: 'https://github.com/himeshsoni704/Pixelator',
    demo: null,
    featured: true,
    special: 'pixelator',
  },
  {
    id: 'terminalai',
    title: 'terminalAi',
    status: 'PUBLIC',
    category: 'Local AI · Linux',
    description:
      'An AI assistant that runs in the Linux terminal. It uses a local Ollama model and ChromaDB memory, so it does not need a cloud service or an API key.',
    technologies: ['Ollama', 'ChromaDB', 'Local LLM', 'Linux Terminal'],
    github: 'https://github.com/himeshsoni704/terminalAi',
    demo: null,
    featured: true,
    limitation: 'I have not benchmarked it. It works locally; I do not have performance numbers for it.',
    summary: 'A local AI assistant for the Linux terminal.',
    challenge: 'Most AI assistants need a cloud service. I wanted one that runs on my own machine.',
    how: ['You type a prompt in the terminal.', 'A local Ollama model proposes a command.', 'The command runs, the output is read back, and ChromaDB keeps local memory.'],
    outcome: 'It works as a local agent. I have not benchmarked it.',
  },
  {
    id: 'cogmap',
    title: 'CogMap',
    status: 'PUBLIC',
    category: 'Design · Traffic',
    description: 'A design for a dashboard that estimates drivers\' cognitive load at junctions. The public repository holds design documents only.',
    technologies: ['System design'],
    github: 'https://github.com/himeshsoni704/cogMap',
    demo: null,
    featured: false,
  },
  {
    id: 'esp32-csi-motion-radar',
    title: 'ESP32 CSI Motion Radar',
    status: 'ONGOING',
    category: 'Hardware · Sensing',
    description:
      'An ESP32 project that uses Wi-Fi Channel State Information to detect motion. Still in progress.',
    technologies: ['ESP32', 'Wi-Fi CSI', 'Sensing'],
    github: 'https://github.com/himeshsoni704/esp32-csi-motion-radar',
    demo: null,
    featured: true,
  },
  {
    id: 'crypto-arbitrager',
    title: 'Crypto Arbitrager',
    status: 'PUBLIC',
    category: 'Crypto',
    description: 'A browser tool that searches multi-hop conversion paths for arbitrage. Simulation only.',
    technologies: ['TypeScript', 'React', 'Vite'],
    github: 'https://github.com/himeshsoni704/crypto-arbitrager',
    demo: null,
    featured: false,
  },
  {
    id: 'uae-einvoicing-gap-analyzer',
    title: 'UAE e-Invoicing Gap Analyzer',
    status: 'ONGOING',
    category: 'AI · FinTech',
    description:
      'A system that checks invoice data against UAE e-invoicing requirements and flags gaps. Still in progress.',
    technologies: [
      'AI / LLMs',
      'FastAPI',
      'PHP REST API',
      'MySQL',
      'CSV',
      'Excel',
      'XML',
      'Field Mapping',
      'Validation',
      'Compliance Analysis',
    ],
    github: null,
    demo: null,
    featured: true,
  },
  {
    id: 'letter-of-credit-automation',
    title: 'Letter of Credit Automation',
    status: 'ONGOING',
    category: 'Document Intelligence',
    description:
      'A document-processing project: OCR extraction, validation, and discrepancy checks for letters of credit. Still in progress.',
    technologies: ['OCR / Extraction', 'Structured Information', 'Validation', 'Discrepancy Detection', 'Workflow Automation'],
    github: 'https://github.com/himeshsoni704/LetterOfCredit',
    demo: null,
    featured: true,
  },
];
