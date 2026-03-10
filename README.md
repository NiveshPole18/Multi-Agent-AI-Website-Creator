# Architect: Multi-Agent AI Website Creator 🚀

![Architect Dashboard](https://img.shields.io/badge/Status-Active-brightgreen)
![Next.js](https://img.shields.io/badge/Next.js-15+-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-blue?logo=react)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38B2AC?logo=tailwind-css)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma)
![Ollama](https://img.shields.io/badge/AI-Ollama-white)

Architect is a full-stack, no-code AI platform that dynamically generates complex web applications. Instead of relying on single-shot LLM prompts, Architect deploys specialized **AI Agents** (running locally via Ollama) that collaborate to research, design, and generate production-ready React/Next.js codebases.

## ✨ Key Features

- **Multi-Agent Orchestration:** Utilizes distinct agents for Planning (SRS generation), Executing (Code Generation), and Verifying, piping outputs sequentially for complex problem-solving.
- **Local AI Integration:** Built exclusively around secure, local **Ollama** models, preventing data leakage and eliminating API costs.
- **Interactive Dashboard:** A premium, immersive UI featuring **Three.js** particle backgrounds, **Framer Motion** animations, and dark mode aesthetics.
- **Live Code Comparison:** Integrated **Monaco Editor** allows users to view, edit, and compare AI-generated code snippets in real-time.
- **Robust Persistence:** Employs **Prisma ORM** to manage relational data including users, projects, and generation history securely in a database.
- **End-to-End Authentication:** Secure user sign-up and login utilizing **JWT** and **bcrypt.js**.

## 🛠️ Technical Architecture & Stack

- **Frontend:** Next.js (App Router), React 19, Tailwind CSS v4, Radix UI Primitives.
- **Backend:** Next.js Route Handlers (RESTful API), Node.js.
- **Visuals & Interactivity:** Framer Motion, @react-three/fiber, @react-three/drei, Recharts.
- **AI Engine:** Custom Ollama integration services with prompt engineering, fallback strategies, and strict JSON validation.
- **Database:** Prisma ORM.
- **Editor:** @monaco-editor/react.

## 🚀 Getting Started

### Prerequisites

1.  **Node.js** (v18+)
2.  **Ollama** installed locally and running.
3.  Have at least one capable model pulled in Ollama (e.g., `ollama pull llama3` or `ollama pull mistral`).

### Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/yourusername/multi-agent-ai-website-creator.git
    cd multi-agent-ai-website-creator
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    # or
    yarn install
    # or
    pnpm install
    ```

3.  **Environment Setup:**
    Create a `.env` file in the root directory and add your necessary environment variables.
    ```env
    DATABASE_URL="your_database_url_here"
    JWT_SECRET="your_secure_secret_here"
    ```

4.  **Database Migration:**
    Push the Prisma schema to your database.
    ```bash
    npx prisma db push
    ```

5.  **Run the Development Server:**
    ```bash
    npm run dev
    ```

6.  Open [http://localhost:3000](http://localhost:3000) with your browser to explore the Architect platform.

## 💡 How it Works

The generation pipeline follows a strict, multi-step process to ensure quality:

1.  **Prompt Engineering:** The user inputs a simple idea into the UI.
2.  **Strategy Phase (Agent 1):** The Planning Agent expands the idea into a comprehensive Software Requirements Specification (SRS) document, defining scope, features, and architecture.
3.  **Execution Phase (Agent 2):** Based on the SRS and user preferences, the Execution Agent generates the actual file structures and code components.
4.  **Validation Phase (Agent 3):** The final output is verified and refined before being presented in the split-pane Monaco editor for user review.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the [issues page](https://github.com/yourusername/multi-agent-ai-website-creator/issues).

## 📝 License

This project is [MIT](https://choosealicense.com/licenses/mit/) licensed.
