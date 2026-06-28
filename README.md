---
title: Alethia - AI Browser Automation
emoji: 🤖
colorFrom: indigo
colorTo: purple
sdk: docker
app_port: 7860
---

# 🤖 Alethia — AI Browser Automation Agent

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License">
  <img src="https://img.shields.io/badge/node-%3E%3D18.0.0-green.svg" alt="Node Version">
  <img src="https://img.shields.io/badge/Playwright-%3E%3D1.52.0-2e8b57.svg" alt="Playwright">
  <img src="https://img.shields.io/badge/Socket.io-v4.8.0-black.svg" alt="Socket.io">
  <img src="https://img.shields.io/badge/Groq-Supported-orange.svg" alt="Groq API">
  <img src="https://img.shields.io/badge/OpenAI-Supported-brightgreen.svg" alt="OpenAI API">
</p>

An advanced, vision-first browser automation agent that **genuinely sees** web pages through annotated screenshots, makes autonomous navigation & interaction decisions, and self-corrects when things go wrong. Watch it operate in real-time through a sleek, responsive, and modern dark-themed web dashboard.


---

## ✨ Key Features

| Feature | Description | Technical Details |
| :--- | :--- | :--- |
| **👁️ Vision-Based** | Operates like a human. It looks at visual layouts instead of relying on fragile CSS/XPath selectors. | Uses Set-of-Marks (SoM) bounding boxes drawn dynamically on viewport screenshots. |
| **🔄 Self-Correcting** | Verifies actions immediately. If it misses a click or fails to type, it diagnoses why and retries. | Double-checks DOM values & viewport updates, feeding execution errors back into the LLM context. |
| **⚡ Real-Time Dashboard** | Monitor execution live. Observe reasoning steps, target actions, and current browser screens. | Streamed instantly over WebSockets via Socket.IO. Supports clean/vision toggles. |
| **🌐 Dynamic & Open-Ended** | Handles arbitrary pages, prompts, cookies, popups, and nested interfaces. | Frame-aware DOM analysis that works inside nested `<iframe>` structures. |
| **🤖 Multi-Provider** | Choose your backend engine based on cost, speed, or quality needs. | Native support for Groq (Llama-3-Vision/free) and OpenAI (GPT-4o). |

---

## 🖥️ How It Works

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Screenshot  │────▶│   Annotate   │────▶│  LLM Vision  │────▶│   Execute    │
│ (Playwright) │     │ (Set-of-Marks│     │ (Groq / GPT) │     │ (Click/Type/ │
│              │     │  overlays)   │     │              │     │  Scroll)     │
└──────────────┘     └──────────────┘     └──────────────┘     └──────┬───────┘
       ▲                                                              │
       │                     ┌──────────────┐                         │
       └─────────────────────│   Verify &   │◀────────────────────────┘
                             │ Self-Correct │
                             └──────────────┘
```

1. **Capture**: Playwright takes a snapshot of the current browser viewport.
2. **Annotate**: The DOM element extractor identifies interactive elements (buttons, inputs, links) and overlays numbered colored boxes.
3. **Reason**: The LLM receives the annotated screenshot along with target tasks and history, deciding which number to interact with next.
4. **Interact**: The agent maps the selected number back to absolute coordinates and executes the native click, type, or scroll.
5. **Verify & Adapt**: The agent inspects if the state transitioned properly (e.g. text entered, page navigated). If not, it self-corrects on the next iteration.

---

## 🚀 Quick Start

### 1. Installation
Clone the repository and install dependencies:
```bash
git clone https://github.com/sergiocipher/Alethia.git
cd alethia
npm install
```

### 2. Configure Environment
Create a `.env` file based on `.env.example` and supply your API credentials:
```bash
cp .env.example .env
```
Open `.env` and fill in your keys:
```env
LLM_PROVIDER=groq # or 'openai'
GROQ_API_KEY=gsk_your_groq_key_here
OPENAI_API_KEY=sk-proj-your_openai_key_here
```

### 3. Start the Server
Run the local Express server and dashboard:
```bash
npm start
```
*For active development with auto-reloading:*
```bash
npm run dev
```

### 4. Watch it Run!
Open your browser and navigate to:
**[http://localhost:3000](http://localhost:3000)**

---

## 🏗️ Project Architecture

```
alethia/
├── server.js              # Express + Socket.IO server & API entry point
├── package.json           # Node project manifest & script commands
├── ARCHITECTURE.md        # Comprehensive technical details on SoM & loops
├── src/
│   ├── agent.js           # Autonomous decision & self-correction loop
│   ├── browser.js         # Playwright wrapper (headless settings, viewport, iframe support)
│   ├── annotator.js       # Dynamic Set-of-Marks overlay engine
│   ├── llm.js             # API wrapper interface for Groq & OpenAI
│   └── logger.js          # Event log coordinator emitting logs directly to Socket.IO
└── public/
    ├── index.html         # Sleek glassmorphic dashboard HTML
    ├── styles.css         # Modern dark-mode dashboard aesthetics
    └── app.js             # Dashboard socket client and interactive UI logic
```

---


## 🧠 Why Vision-First Matters

Traditional web automation depends on rigid selectors: `page.click('button#submit-form')`. This approach is fragile and breaks on minor layout changes. 

Alethia operates visually:
* **Human-like Understanding**: Decisions are made based on elements' visual prominence, positioning, and relative location.
* **Layout Agnostic**: Works seamlessly across unexpected modals, popups, cookie walls, and site design updates.
* **Zero Initial Setup**: Navigate to a site you've never analyzed before; the agent will infer how to interact immediately.

---

## 📝 License

Distributed under the MIT License. See [LICENSE](LICENSE) for more information.
