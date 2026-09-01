# 🤖 Autonomous Multi-Agent Mobile Dev Orchestrator

A lightweight, zero-dependency Node.js ESM orchestrator CLI that takes a single feature request string and processes it through 5 specialized AI engineering agents (**Analyst, UI/UX Expert, Backend Developer, Mobile Developer, Tester**) with dynamic dependency-graph parallelism (Kahn's topological sort algorithm), structured JSON contracts, and an automated verification gate.

---

## 🚀 Quick Start

### 1. Environment Setup
Copy `.env.example` to `.env` and set your preferred LLM API key (`GEMINI_API_KEY` or `ANTHROPIC_API_KEY`):

```bash
cp .env.example .env
```

Edit `.env`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.0-flash
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Run a Feature Request
```bash
node cli.js "Add push notifications for new chat messages"
```

---

## 📊 Dependency Graph & Execution Waves

The orchestrator dynamically computes execution waves at runtime via topological sorting (Kahn's algorithm):

```
Wave 1: [ analyst ]
Wave 2: [ uiux, developer ]  <-- Runs in parallel via Promise.all
Wave 3: [ mobileDeveloper ]
Wave 4: [ tester ]
```

Adding any 6th agent with arbitrary `dependsOn` arrays automatically reshuffles the execution schedule without modifying orchestrator scheduler code.

---

## 📁 Output Artifacts

Each execution run creates a timestamped folder inside `output/<timestamp>/`:

- `analyst.json`: Requirements & acceptance criteria
- `uiux.json`: UI/UX design, screen specs & navigation flow
- `developer.json`: Backend API endpoints, Socket.io events & Mongoose models
- `mobileDeveloper.json`: React Native components, Redux slices & code snippets
- `tester.json`: QA test cases & 1:1 acceptance criteria mapping
- `report.md`: Non-technical executive summary report showing wall-clock parallel time savings.
