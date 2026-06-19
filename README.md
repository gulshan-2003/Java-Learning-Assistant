# SpringMentor AI - Master Java & Spring Boot

SpringMentor AI is a premium, interactive learning dashboard designed to help developers master Java core concepts, Spring Boot microservices, Hibernate ORMs, JPA, and enterprise system designs. It features an automated gamified XP rank system, real-time code execution compilation sandboxes, and advanced AI assistance layers.

---

## Key Features & Visual Walkthrough

### 1. Project Architect (`PROJECT` Mode)
Generate complete, production-ready, 13-section enterprise project blueprints for Employee Management, Banking Systems, E-commerce, and more. Renders a custom split-pane IDE-style **Project Explorer** to navigate database schemas, service logic layers, Docker deployment files, and frontend pages.
*   **XP Rewards:** Earn `+40 XP` on design initiation, and `+10 XP` for the first-time exploration of each file node.
*   **Badge:** Unlocks the **Grand Architect** (`🏛️`) badge.

![Project Explorer Workspace](screenshots/achievements_panel_1781807563748.png)

---

### 2. FAANG-Level Mock Interviewer (`INTERVIEW` Mode)
Simulate real-life FAANG mock technical interviews. Answers are evaluated and given a color-coded circular rating out of 10. Reviews expected code answers, highlights common pitfalls, and maps suggested follow-up study topics.
*   **XP Rewards:** Earn `+25 XP` per response. Scoring `8/10` or above awards a bonus `+100 XP`.
*   **Badge:** Unlocks the **Interview Champion** (`🎓`) badge.

![Mock Interview Evaluation & Score](screenshots/check_evaluation_rendered_1781809004832.png)

---

### 3. Senior Java Error Debugger (`DEBUG` Mode)
Diagnoses runtime errors and stack traces. Returns a clear warning analysis identifying the root cause, an explanation of why the bug occurred, and sequential step-by-step resolution steps.
*   **XP Rewards:** Earn `+30 XP` on bug logs submission, and `+15 XP` for reading best practices.
*   **Badge:** Unlocks the **Bug Hunter** (`🐛`) badge.

![Debugger Diagnostic Response](screenshots/diagnosed_response_1781790913590.png)

---

### 4. Interactive Coding Sandbox Playground
Allows loading the correct mock implementation or expected answer code segments directly into the browser editor and compiler console with a single click.

![Playground Editor Sandbox](screenshots/playground_loaded_1781790948072.png)

---

## Tech Stack & Architecture

### Backend (Spring Boot 3)
*   **Java 21**
*   **Spring Boot 3.4.1**
*   **Spring Data JPA** & **Hibernate ORM**
*   **Spring Security & stateless JWT**
*   **H2 Database** (In-Memory)
*   **Gemini API** integration with socratic prompts and detailed offline mock fallbacks

### Frontend (React & Vite)
*   **Vite Dev Server**
*   **React 18**
*   **Tailwind CSS** (Harmonious sleek dark mode theme)
*   **Lucide React Icons**

---

## Setup & Running Locally

### Prerequisites
*   JDK 21
*   Maven 3.8+
*   Node.js 18+

### Step 1: Run the Backend Server
```bash
cd backend
mvn spring-boot:run
```
The backend server runs on `http://localhost:8080` and exposes endpoints under `/api`.

### Step 2: Run the Frontend App
```bash
cd frontend
npm install
npm run dev
```
The Vite development server runs on `http://localhost:5173/`.
