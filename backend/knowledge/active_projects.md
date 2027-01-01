---
title: Current work
category: projects
version: 1
updated: 2027-01-01
---
## Reliability-Aware Diabetic Retinopathy Screening
- id: retinopathy
- group: current
- lab: yes
- category: Medical AI | Computer Vision | Deep Learning
- status: Pipeline implemented, tested on synthetic data only
- tech: Python, PyTorch, ResNet-50, ViT-B/16, RETFound-MAE, Logistic regression
- repo: https://github.com/himeshsoni704/retinopathy
- keywords: retinopathy, retinal, fundus, diabetic, medical, deferral

Investigating how localized optical degradation and image quality affect diabetic retinopathy grading, risk estimation and prediction deferral.

### Problem
A blurred, dark or badly centred fundus photograph still gets a confident grade from a grading model.

### Motivation
A case that is likely to be wrong should go to a person or be retaken, not be silently mis-graded.

### Objective
Which signal best predicts that the grader is about to be wrong: image quality, model uncertainty, or a model trained to predict the grader's own errors?

### Contribution
I wrote the pipeline in my repository: data preparation, training, calibration, deferral policies and tests.

### Methodology
Deferral policies are compared at matched coverage (random, confidence, test-time-augmentation entropy, quality, combined and learned signals, and an oracle bound) using AUGRC and risk-coverage curves. Partitions are grouped by patient so both eyes stay together.

### Architecture
A fundus photo goes to a quality assessor, a degradation estimator covering eight defect families, and a grader ensemble with five-grade and referable heads. An error checker combines them into accept, review or retake.

### Implementation
ResNet-50, ViT-B/16 and RETFound-MAE backbone options, per-seed temperature calibration, test-time augmentation and ensemble averaging.

### Experimental setup
Designed for EyePACS photographs with EyeQ quality labels, with external evaluation on a supplied cohort file. DeepDRiD, FQS and DDR are also being explored. The evaluation setup is designed around five seeds, three model families and eight degradation types at five severity levels.

### Results
A CPU smoke run on generated images exercises the whole pipeline. No benchmark or clinical results are claimed.

### Limitations
Not yet verified on real retinal cohorts, five-seed training or the official RETFound checkpoint. Synthetic degradations only model real acquisition defects. This is not a medical device.

### Progress
Code implemented and smoke-tested.

### Next steps
A first pilot on real data, then reproducing a paired lesion-centred blur experiment inside this pipeline.

## ML-Based Quantum Communication Monitoring
- id: qkd
- group: current
- lab: yes
- category: Quantum Computing | Machine Learning
- status: Research code under development; simulation only
- tech: Python, PyTorch, scikit-learn, Monte Carlo simulation, Qiskit
- repo: https://github.com/himeshsoni704/QuantumKeyDistribution
- keywords: qkd, quantum key distribution, bb84, bkm07, e91, eavesdropping, eve, qber, quantum communication

Exploring machine-learning approaches to identifying anomalous behaviour and potential eavesdropping in simulated BB84, BKM07 and E91 quantum key distribution protocols.

### Problem
Ordinary channel noise and an eavesdropper both raise errors, and a classifier can look accurate by memorising the simulation.

### Motivation
How would we know a detector learned the attack and not the distribution it was generated from?

### Objective
Can ML or DL detectors separate attacked sessions from honest noisy ones, and does that carry across protocols and unseen attack strengths?

### Contribution
I built the simulators, features, leakage audit, detectors and write-ups in my repository.

### Methodology
BB84 (prepare and measure), BKM07 (semi-quantum, round trip) and E91 (entanglement based, CHSH) are simulated under several eavesdropping strategies. An eight-test leakage audit runs before any model is trusted, followed by feature ablations and generalisation splits.

### Architecture
Protocol and channel conditions feed a Monte Carlo simulation, then session features (error rates, decoy-state estimators, timing, CHSH), the leakage audit, and classical or deep detectors.

### Implementation
KNN, logistic regression, random forest, SVM, gradient boosting, isolation forest and a PyTorch sequence model over event windows.

### Experimental setup
Fibre channel parameters are anchored to published experiments; E91 uses a Werner-state density matrix. Main datasets use 2,000 usable key observations per session.

### Results
No headline number is claimed. The leakage audit found real bugs that were fixed. Historical internal runs need re-confirmation on current code. A universal improvement of deep models over ML baselines has not been established.

### Limitations
Individual attacks only, no finite-key security analysis, no detector-side attacks, small datasets, and no quantum hardware. This makes no security claim.

### Progress
Code is being organised and a paper is being written; it is not published.

### Next steps
Re-run historical comparisons on the current code.

## Compute-Aware Selective Vision Refinement
- id: selective-refinement
- group: current
- lab: yes
- category: Computer Vision | Efficient AI
- status: One recorded run; research extensions untested on real data
- tech: Python, PyTorch, SegFormer-B0, Transformers
- repo: https://github.com/himeshsoni704/selective-refinement-segmentation
- keywords: computer vision, segmentation, segformer, refinement, patch, tile, satellite, efficient, compute

A segmentation pipeline that picks uncertain or difficult image tiles for more expensive refinement.

### Problem
Running full resolution everywhere wastes compute, and refining the wrong tile can make it worse.

### Motivation
Extra computation should only be spent where it is expected to help.

### Objective
Can a model predict, per tile, whether refinement will correct more pixels than it damages, before spending the compute?

### Contribution
I wrote the pipeline, selector, routing policies, configurations and tests in my repository.

### Methodology
A coarse SegFormer-B0 pass produces probabilities and features. A small selector chooses skip, low or high refinement per tile, predicting correction, damage and class confusion.

### Architecture
Three SegFormer-B0 networks (coarse, low, high) with coarse-context conditioning, plus an MLP selector.

### Implementation
Staged training with held-out selector data, threshold calibration, optional refinement budgets and ablation switches.

### Experimental setup
DeepGlobe land cover, six classes, 81 images at 2448 by 2448, on an RTX 4500 Ada.

### Results
One recorded run reached 0.6598 mIoU, with 12.46M pixels corrected and 10.02M damaged out of 485M valid. It is not a benchmark claim, and it predates the current research revision. In the same records the coarse model alone scored 0.6529 mIoU in 581 ms and selective refinement 0.6598 in 1,322 ms, so refinement was not faster. A separate specialist experiment reached 0.7004, which is not the overall system result.

### Limitations
No coarse-only or all-high comparison table yet, rangeland is a weak class, one run only, and novelty is not claimed.

### Progress
Research extensions pass tests on synthetic data.

### Next steps
Baseline ablations, several seeds and confidence intervals.

## Intelligent Document Processing (LC Pre-Check)
- id: documents
- group: current
- category: Applied AI | Software Engineering
- status: MVP in active development
- tech: Python, FastAPI, SQLAlchemy, Next.js, TypeScript, Tesseract, Claude Vision
- repo: https://github.com/himeshsoni704/LetterOfCredit
- keywords: document, letter of credit, ocr, extraction, discrepancy, swift, mt700, trade, lc

Checks Letters of Credit and shipping documents for mechanical discrepancies before they reach a bank.

### Problem
Date, amount, quantity, port and missing-document errors get trade documents rejected.

### Motivation
Exporters and forwarders can fix mechanical errors earlier if they are found before submission.

### Objective
Extract structured fields and validate them with deterministic rules.

### Contribution
I built the application in my repository.

### Methodology
A regular-expression parser reads SWIFT MT700 fields; a pure Python rule engine cross-checks documents without an LLM.

### Architecture
Next.js front end, FastAPI back end, a database, a document extraction service and a rule engine.

### Implementation
Extraction uses Claude Vision with a Tesseract fallback. The repository includes rule-engine and parser tests.

### Experimental setup
Sample documents and cases are included in the repository.

### Results
No extraction accuracy is claimed.

### Limitations
Advisory only; it is not a compliance certification.

### Progress
MVP.

### Next steps
Evaluation on more document sets.
