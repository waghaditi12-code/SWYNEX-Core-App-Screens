# StudySphere — Core App Screens (SWYNEX Task 2)

Core application screens for **StudySphere**, a study planner designed for school, college, university, and competitive exam students.

## Included Files
- `index.html` — Structure and layout of the core study planner screens
- `style.css` — Visual styling and responsive layout
- `app.js` — Interactive behaviour for study planning, tasks, and navigation
- `study.jpg` — Visual asset used in the planner interface

## Core Screens & Features
- Daily study planning and task management
- Study calendar and schedule overview
- Notes and search support
- Progress tracking overview

## Internship Context
- **Organization:** SWYNEX Technologies
- **Task:** Task 2 — Core App Screens


# StudySphere — Smart Student Planner (SWYNEX Task 3)

StudySphere is a student study planning, academic tracking, and productivity web application built for school, college, university, and competitive exam learners. In **Task 3** of the SWYNEX App Development Internship, the workspace was expanded with stronger state persistence across reloads, form and input validation, JSON backup/restore, multi-module study tools, and Node.js/Express + MongoDB backend support.

## Core & Expanded Modules

### 1. Dashboard & Planning
- Daily tasks and Kanban board workflow
- Study timetable and schedule management
- Study calendar view and task tracking

### 2. Courses & Study Material
- Subject-wise syllabus and chapter tracking
- Notes management and AI study assistant
- Study material library, attendance tracker, and GPA / CGPA calculator

### 3. Exam Prep & Practice
- Exam preparation planner and revision scheduler
- Flashcards & spaced repetition
- Question bank and mock test / practice workflows

### 4. Analytics & AI Suite
- Study progress overview and analytics
- AI-assisted study and notes support

### 5. Productivity & Motivation
- Focus / Pomodoro timer and session analytics
- Study habit tracker, goal milestones, and smart reminders

### 6. Profile & Data Management
- Student profile and study goals
- Profile switching and server sync controls
- JSON backup, restore, and reports

### 7. Settings & Quality
- Language toggle (`EN / MR`)
- `Dark Mode` and interface preferences

## Project Structure

```text
SWYNEX-Core-App-Screens/
├── backend/
│   ├── backend/
│   │   ├── server.js
│   │   ├── package.json
│   │   └── package-lock.json
│   ├── package.json
│   └── package-lock.json
├── index.html
├── style.css
├── app.js
├── study.jpg
├── package.json
├── package-lock.json
├── .gitignore
└── README.md




# **Task 4: Backend Integration & MongoDB Atlas Persistence**


In Task 4 of the SWYNEX App Development Internship, **StudySphere** was upgraded from a frontend-only prototype to a full-stack web application powered by **Node.js**, **Express.js**, and **MongoDB Atlas**.

### What Was Built & Integrated

* **RESTful API Architecture:** Implemented modular Express routes, controllers, and Mongoose models under `backend/` for tasks, notes, assignments, attendance, courses, exams, study materials, reminders, revisions, syllabus, timetable, and user profile.
* **Cloud Database Connectivity:** Connected the Express server (`localhost:5000`) to **MongoDB Atlas** using environment variables (`.env`) for persistent cloud storage across modules.
* **Frontend-to-Backend Sync:** Updated `app.js` and `index.html` to communicate with backend endpoints (`/api/tasks`, `/api/notes`, `/api/assignments`, `/api/attendance`, `/api/courses`, etc.) alongside responsive layout refinements.
* **API Verification & Testing:** Verified live JSON responses and MongoDB persistence across endpoints using browser DevTools and REST route checks.

### Updated Tech Stack

* **Frontend:** HTML5, CSS3, Vanilla JavaScript
* **Backend:** Node.js, Express.js, REST APIs
* **Database:** MongoDB Atlas (Mongoose)
* **Tools:** VS Code, Git, GitHub, Chrome DevTools

### Key API Endpoints

| Module | Endpoint |
| :--- | :--- |
| Tasks | `/api/tasks` |
| Notes | `/api/notes` |
| Assignments | `/api/assignments` |
| Attendance | `/api/attendance` |
| Courses | `/api/courses` |
| Exams | `/api/exams` |
| Materials | `/api/materials` |
| Timetable | `/api/timetables` |
| Syllabus | `/api/syllabuses` |
| Revisions | `/api/revisions` |
| Reminders | `/api/reminders` |
| Profile | `/api/profile` |

### Running the Full-Stack App Locally

1. Navigate to the backend folder and install dependencies:
   ```bash
   cd backend
   npm install
```
   ```env
   PORT=5000
   MONGODB_URI=<your_mongodb_atlas_uri>
```
   2. Create a `backend/.env` file with your MongoDB connection string and port (`PORT=5000`, `MONGODB_URI=<your_mongodb_atlas_uri>`).
3. Start the server:
   ```bash
   node server.js
   ```
   4. Open `http://localhost:5000` in your browser.
   

