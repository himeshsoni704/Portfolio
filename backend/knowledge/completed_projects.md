---
title: Other projects
category: projects
version: 1
updated: 2027-01-01
---
## TerminalAI
- id: terminalai
- group: selected
- category: Local AI | Linux
- status: Working personal tool
- tech: Python, Ollama, qwen2.5-coder, ChromaDB, MiniLM embeddings
- repo: https://github.com/himeshsoni704/terminalAi
- keywords: terminal, linux, ollama, local ai, agent

A local Linux assistant that proposes shell commands with a small model on your own machine and runs nothing without confirmation. It grounds answers with retrieval over notes and a system snapshot. The hard part is safety: the model's own safety check is a speed bump, not a sandbox, and it is built and tuned for Fedora. Fine-tuning with LoRA or QLoRA is a planned extension, not implemented.

## Seesha / Mira
- id: mira
- group: selected
- category: Real-time Systems | Multimedia
- status: Active development; end-to-end performance not yet verified
- tech: Rust, Kotlin, WebRTC, H.264, Android WebView
- repo: https://github.com/himeshsoni704/seesha
- keywords: mira, seesha, screen mirroring, screen sharing, casting

Open-source screen mirroring, currently from a Linux or macOS screen to an Android receiver over WebRTC, with Windows planned. The work is low-latency capture, encoding, transport and rendering, and reliable connections over the public internet. No end-to-end performance result is verified yet.

## RoadPulse
- id: roadpulse
- group: selected
- category: AI | Smart City
- status: Runs locally
- tech: Python, Flask, SQLite, Gemini API, Leaflet
- repo: https://github.com/himeshsoni704/RoadPulse
- keywords: road, incident, pothole, smart city, roadpulse

Road incident reporting from a photo and GPS position. Reports are classified with Gemini, deduplicated by distance, type and time, scored for confidence and routed to a department, with dispatch and admin views. The interesting problem is duplicate detection and trust. No accuracy is claimed without an evaluation.

## Indoor RF + Crowd Digital Twin
- id: indoor-rf
- group: selected
- category: Simulation | Radio
- status: Working simulator, not field validated
- tech: Python, NumPy, Matplotlib, JavaScript
- repo: https://github.com/himeshsoni704/indoor_rf_simulator
- keywords: rf, radio, wifi coverage, lora, router, simulator

A physics-first floorplan simulator showing why Wi-Fi fails in one room while LoRa reaches the house: Friis path loss, wall attenuation, A* crowd agents, density estimation and greedy router placement, in the browser and in Python. It is not calibrated against measured signal strength.

## DeFi Risk Checker
- id: defi
- group: selected
- category: DeFi | Quantum ML
- status: Demo using synthetic wallet data
- tech: Python, FastAPI, Quantum SVC, SHAP, Gemini API, Solidity
- repo: https://github.com/himeshsoni704/Defi-risk-checker
- keywords: defi, wallet, risk, blockchain, finance

Scores wallet credit risk with a four-qubit quantum support vector classifier, explains each score with SHAP, summarises it with Gemini and records a Keccak256 proof of the decision on a test chain or built-in simulator. It is trained on synthetic data and is not a financial product.

## Pixelator
- id: pixelator
- group: selected
- category: Creative Coding | Image Processing
- status: Working, runs inside this site
- tech: Python, Pillow, NumPy, scikit-image SLIC, scikit-learn KMeans
- repo: https://github.com/himeshsoni704/Pixelator
- keywords: pixelator, pixel art, image

Turns a photo into pixel art with a sharp grid or shape-following segmentation, using a palette extracted from the image or chosen by hand. The interesting part is clustering the colours of segmented shapes rather than of raw pixels.

## ESP32 Wi-Fi CSI Motion Detection
- id: esp32
- group: prototype
- category: Hardware | Sensing
- status: Exploratory prototype
- tech: ESP32, ESP-IDF, C, Python
- repo: https://github.com/himeshsoni704/esp32-csi-motion-radar
- keywords: esp32, csi, motion, radar, sensing

Detects movement from variations in Wi-Fi Channel State Information between a router and one ESP32, using variance thresholds. The thresholding proved noisy and router dependent.

## Crypto Arbitrager
- id: crypto
- group: prototype
- category: Algorithms | Finance
- status: Prototype, simulation only
- tech: TypeScript, React, Vite
- repo: https://github.com/himeshsoni704/crypto-arbitrager
- keywords: crypto, arbitrage, exchange

A browser tool that searches multi-hop conversion paths between currencies and crypto assets using public rate APIs and a per-trade fee. It does not execute trades and claims no returns.

## CogMap (Cognitive Traffic Analysis)
- id: cogmap
- group: prototype
- category: Design documentation
- status: Design documents only in the public repository
- tech: System design
- repo: https://github.com/himeshsoni704/cogMap
- keywords: cogmap, traffic, cognitive load

A design for a dashboard that estimates drivers' cognitive load from traffic features and suggests routes. The public repository holds the framework and backend structure documents, not the application code.

## Temporal Mind (VIPR)
- id: temporal-mind
- group: prototype
- lab: yes
- category: Research | Neural Signals
- status: Ongoing student research, no findings yet
- tech: EEG, Virtual reality
- repo:
- keywords: temporal mind, vipr, eeg, virtual reality, brain

A BITS-funded research project by a team of four students on temporal patterns in EEG and physiological signals in virtual reality scenarios. It looks at signal quality, decodability and social interaction settings. One design concern: repeating a task after a poor recording can make it easier through familiarity.
