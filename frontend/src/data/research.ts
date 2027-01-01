// ───────────────────────────────────────────────────────────
// RESEARCH — questions Himesh is investigating. A digital
// research notebook. No fabricated results, publications or
// conclusions — everything here is ongoing.
// ───────────────────────────────────────────────────────────

export type ResearchEntry = {
  id: string;
  title: string;
  status: 'ONGOING RESEARCH';
  description: string;
  researchQuestion: string;
  topics: string[];
  notes?: string[];
  visual?: 'qkd';
  /** Editorial status label, e.g. 'UNPUBLISHED'. */
  label?: string;
};

export const RESEARCH: ResearchEntry[] = [
  {
    id: 'qkd-eve-detection',
    title: 'Quantum Key Distribution: ML/DL-Based Eve Detection Under Noise',
    status: 'ONGOING RESEARCH',
    description:
      'Can a model tell an eavesdropper apart from normal channel noise? We train ML/DL detectors on QKD error data from BB84, BKM07 and E91, and compare them with a simple QBER threshold.',
    researchQuestion:
      'Can ML/DL models reliably distinguish eavesdropping-related behavior from ordinary quantum channel noise?',
    topics: [
      'QKD',
      'BB84',
      'BKM07',
      'E91',
      'QBER',
      'Quantum Noise',
      'Eavesdropping',
      'Machine Learning',
      'Deep Learning',
    ],
    notes: [
      'Unpublished. A paper is in preparation, so no headline numbers here yet.',
      'So far, in BKM07 to E91 transfer, a QBER-only baseline matched the neural models.',
      'If the simple error rate is enough, the model has to earn its place.',
    ],
    visual: 'qkd',
    label: 'UNPUBLISHED',
  },
  {
    id: 'segformer-deepglobe',
    title: 'Satellite Land-Cover Segmentation with SegFormer-B0',
    status: 'ONGOING RESEARCH',
    description:
      'Semantic segmentation of DeepGlobe satellite images with SegFormer-B0. The model labels land-cover classes pixel by pixel.',
    researchQuestion:
      'How far does a compact transformer segmenter get on DeepGlobe land-cover classes?',
    topics: ['SegFormer-B0', 'DeepGlobe', 'Semantic Segmentation', 'Satellite Imagery'],
    notes: ['Result in the repo: 0.6598 mIoU on 81 DeepGlobe images. Small test set, so treat it as a starting point.'],
    label: 'EXPERIMENT',
  },
  {
    id: 'temporal-mind',
    title: 'Temporal Mind (VIPR)',
    status: 'ONGOING RESEARCH',
    description:
      'A BITS-funded research project by a team of four students on temporal patterns in EEG and physiological signals in virtual reality scenarios.',
    researchQuestion: 'How do signal quality, repeat trials and task familiarity affect what can be read from these signals?',
    topics: ['EEG', 'Virtual Reality', 'Physiological Signals', 'Temporal Graphs', 'Signal Quality'],
    notes: ['No findings yet. Scenario ideas are not results.'],
  },
  {
    id: 'retinal-grading-reliability',
    title: 'Reliability-Aware Vision Models for Diabetic Retinopathy Grading',
    status: 'ONGOING RESEARCH',
    description:
      'Retinal models grade disease severity from fundus images. I am checking what happens when image quality drops, and whether the model can flag unreliable cases instead of answering anyway.',
    researchQuestion:
      'When fundus-image quality deteriorates, can a learned quality mechanism identify unreliable grades and defer those cases instead of trusting every prediction equally?',
    topics: [
      'Diabetic Retinopathy',
      'Fundus Images',
      'Image Quality',
      'Vision Models',
      'Reliability',
      'Selective Prediction',
      'Quality Gating',
      'Deferral',
    ],
    notes: [
      'In a separate blur experiment, haemorrhage-detection retention under severe blur was 28.9% with the blur on the lesion and 97.4% with it nearby. The public repository does not reproduce this, and it is not a published benchmark.',
      'That does not mean these models always fail. The question is narrower: what breaks when image quality gets worse?',
    ],
    label: 'EXPERIMENT',
  },
  {
    id: 'patch-selection',
    title: 'Which Patches Should a Vision Model Refine?',
    status: 'ONGOING RESEARCH',
    description:
      'Some vision pipelines do a cheap first pass, then spend more compute refining selected patches. I am testing which patch-selection method is worth using, with the rest of the pipeline kept fixed.',
    researchQuestion:
      'Do expensive global signals (learned selectors, DINOv2 features, diffusion-model features) provide enough benefit over cheap signals (coarse-pass entropy) to justify their additional computational cost?',
    topics: [
      'Vision Pipelines',
      'Patch Selection',
      'Coarse-to-Fine',
      'DINOv2 Features',
      'Diffusion Features',
      'Compute Budgets',
    ],
    notes: [
      'Selection signals considered: coarse-pass entropy, learned selectors, DINOv2 features, diffusion-model features, other mechanisms.',
      'The cost of the selector itself matters — not just final accuracy.',
      'No answer yet.',
    ],
  },
];
