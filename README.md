# PodAI (പോടാ!)

**PodAI** is a privacy-first, zero-retention AI client that brings the power of multiple LLMs directly to your local machine. Inspired by the colloquial Malayalam phrase *"Po Da"* (പോടാ - meaning "Go man!"), this app tells data-hungry tech giants to "go away" while giving you complete control over your prompts. 

It functions as an all-in-one assistant capable of handling text generation, coding, document creation, data structuring, audio playback, and interactive quizzes—powered entirely by free API tiers and local privacy.

---

## 🌟 Key Features

*   **🕵️ Pure Privacy (Zero Data Retention):** Your prompts, history, and generated assets are never uploaded to a central server. Everything lives in your browser session or local storage.
*   **🤖 Multi-Model Hub:** Seamlessly switch between top-tier free AI models:
    *   **ChatGPT** (OpenAI API Free Tier / GPT-4o-mini)
    *   **Claude** (Anthropic API Free Tier)
    *   **Gemini** (Google AI Studio Free Tier)
    *   **Kimi** (Moonshot AI Free Tier)
*   **📊 Rich Data & Document Generation:**
    *   **Structured Data:** Generate downloadable Excel (`.xlsx`) or Google Sheets compatible CSV formats.
    *   **Semi-structured & Unstructured:** Markdown, JSON, XML, or raw text blocks.
    *   **PowerPoint Presentations:** Auto-generate presentation outlines and slide decks exported via Markdown or PPTX-compatible schemas.
*   **📝 Document & Code Editor:** Complete coding assistant with syntax highlighting, alongside text document creation tools.
*   **🎧 Audio Player Integration:** Text-to-speech rendering and integrated audio playback capabilities for voice interactions.
*   **🧠 Interactive Quiz Mode:** Turn any topic or dataset into an interactive multiple-choice quiz engine instantly.

---

## 🛠️ Architecture & Tech Stack

PodAI is built completely with a React.js frontend architecture, designed to make direct client-side API requests or interface with an optional lightweight local proxy to prevent CORS issues.

*   **Frontend:** React.js (Hooks, Context API for state management)
*   **Styling:** Tailwind CSS (Clean, dark-mode focused, minimalist UI)
*   **Data Processing:** `xlsx` / `file-saver` (for direct browser-side Excel/CSV generation)
*   **AI Integration:** Client-side integration with official SDKs / Fetch requests for Google Gemini, OpenAI, Anthropic, and Moonshot APIs.

---

## 🚀 Getting Started

### Prerequisites

Make sure you have [Node.js](https://nodejs.org) installed on your machine. You will also need to obtain free API keys from the respective provider portals:
*   [Google AI Studio](https://google.com) (Gemini)
*   [OpenAI Platform](https://openai.com) (ChatGPT)
*   [Anthropic Console](https://anthropic.com) (Claude)
*   [Moonshot AI Platform](https://moonshot.cn) (Kimi)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com
   cd PodAI
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm start
   ```

Open [http://localhost:3000](http://localhost:3000) to use PodAI locally.

---

## ⚙️ Configuration & Model Switching

Inside the interface, look for the **Model Selector** dropdown in the top-right corner. You can dynamically route your next prompt to any provider. 

Since PodAI relies entirely on **Free API Tiers**, please be mindful of the rate limits imposed by providers (e.g., Gemini's free tier limits per minute, or OpenAI's usage tier limits).

---

## 🔒 Privacy Notice

PodAI does **not** have a backend database. 
*   No telemetry.
*   No tracking tokens.
*   No prompt logging.

If you clear your browser cookies/local storage or close your session, your history disappears forever. Your data belongs to you.

---

## 📄 License

This project is licensed under the MIT License - feel free to fork it, modify it, and run it locally to keep your workflows private.
