# LMS - Full-Stack Learning Management System

LMS is a commercial-grade, production-quality Learning Management System web application built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, and **Prisma ORM**. It features three distinct user portals: **Admin**, **Teacher**, and **Student**, with role-based access control (RBAC) enforced at both the API and database levels.

---

## 🌟 Demo Accounts

The application includes realistic seed data and an interactive **1-Click Demo Login** bar on the sign-in page:

| Role | Email | Password | Access / Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@example.com` | `admin123` | Complete platform control, user management, academic structure, audit logs, settings |
| **Teacher** | `marcus.vance@example.com` | `teacher123` | CS-201 & CS-205, materials upload, assignment publishing, interactive grading desk |
| **Teacher** | `sarah.jenkins@example.com` | `teacher123` | PHY-101 & MATH-301, lab manuals, kinematics assignments |
| **Student** | `john.doe@example.com` | `student123` | Enrolled in CSE & Sciences, submissions, grades, and progress tracking |
| **Student** | `emily.chen@example.com` | `student123` | Enrolled in CSE, evaluated grades, learning notes repository |

---

## 🏗️ Architecture & Technology Stack

- **Frontend & App Framework**: [Next.js 14](https://nextjs.org/) (App Router, Server & Client Components)
- **Language**: [TypeScript](https://www.typescriptlang.org/) (Strict type-checking)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) with a curated education-platform design system
- **Database & ORM**: [Prisma ORM](https://www.prisma.io/)
  - Configured with SQLite (`file:./dev.db`) by default for instant zero-configuration local development.
  - Fully compatible with PostgreSQL by switching the datasource provider in `prisma/schema.prisma`.
- **Authentication**: JWT sessions with signed HTTP-only cookies (`jose`), password hashing with `bcryptjs`.
- **File Uploads**: Validated file upload pipeline supporting PDF, Word, PowerPoint, Images, Video, and ZIP formats with size limits (25MB) and filename hashing.
- **Icons**: [Lucide React](https://lucide.dev/)

---

## 🎯 Role Capabilities & Implemented Features

### 1. 🛡️ Admin Portal (`/admin/*`)
- **Dashboard (`/admin/dashboard`)**: Real-time database metrics (Students, Teachers, Courses, Classes, Subjects, Active/Inactive counts, Pending Submissions) with telemetry bars and activity audit log.
- **Student Directory (`/admin/students`)**: Search, filter by active/inactive status, enroll new students, activate/deactivate accounts without data loss, inspect student profiles and class enrollments.
- **Faculty Directory (`/admin/teachers`)**: Add new instructors, record academic credentials and bio, manage status.
- **Courses & Programs (`/admin/courses`)**: Academic degree and certificate management (CRUD).
- **Class Batches & Rosters (`/admin/classes`)**: Cohort management, assign classes to courses, enroll/remove students.
- **Academic Subjects (`/admin/subjects`)**: Manage curriculum subjects, assign faculty instructors to class sections.
- **Learning Materials Repository (`/admin/materials`)**: Global visibility of all study notes and documents.
- **Assignment Monitor (`/admin/assignments`)**: Monitor all academic deadlines and submission statistics.
- **Campus Announcements (`/admin/announcements`)**: Broadcast announcements targeted to the entire campus or specific classes.
- **Audit Logs (`/admin/activity`)**: Real-time audit trail of logins, content modifications, and administrative actions.
- **System Settings (`/admin/settings`)**: Configure LMS identity, contact email, upload size limits, and academic year.
- **Admin Profile (`/admin/profile`)**: Manage personal details and change passwords.

### 2. 👨‍🏫 Teacher Portal (`/teacher/*`)
- **Dashboard (`/teacher/dashboard`)**: Workload metrics, pending grading queue, quick upload/assignment shortcuts.
- **My Assigned Classes (`/teacher/classes`)**: Access rosters of students enrolled in assigned classes.
- **My Students (`/teacher/students`)**: Scoped to show **only** students in the teacher's classes.
- **Assigned Subjects (`/teacher/subjects`)**: Course modules and curriculum workload.
- **Learning Materials (`/teacher/materials`)**: Upload lecture notes, PDF slides, lab manuals; organize under Topic Modules.
- **Assignment Management (`/teacher/assignments`)**: Create assignments with point values, instructions, deadlines, and attachments.
- **Grading Desk (`/teacher/submissions`)**: View student submissions, award scores, write personalized feedback, and automatically notify students.
- **Class Announcements (`/teacher/announcements`)**: Publish announcements scoped to assigned classes or subjects.
- **Student Progress Tracker (`/teacher/progress`)**: Class-wide and student-level completion rates and grade breakdowns.
- **Faculty Profile (`/teacher/profile`)**: Update qualifications, office hours, and credentials.

### 3. 🎓 Student Portal (`/student/*`)
- **Dashboard (`/student/dashboard`)**: Personalized greeting, deadline countdowns, overdue/due soon status indicators, recent study notes, and announcements.
- **My Courses & Batches (`/student/courses`)**: Overview of active degree cohorts and academic terms.
- **Enrolled Subjects (`/student/subjects`)**: Access syllabus, faculty instructors, and study materials.
- **Notes & Resources (`/student/materials`)**: Searchable repository with filters for topic and file format; one-click downloads.
- **Assignments & Submissions (`/student/assignments`)**: Filter by All, Pending, Submitted, and Graded; submit files with comments; resubmit before deadline.
- **Campus Bulletins (`/student/announcements`)**: Targeted announcements for enrolled subjects and cohorts.
- **Gradebook & Transcript (`/student/grades`)**: Evaluated assignments, point breakdowns, percentages, and teacher comments.
- **Academic Progress (`/student/progress`)**: Visual milestones and percentage completion rates per subject.
- **Student Profile (`/student/profile`)**: View student ID, contact information, and security settings.

---

## 🔒 Security & Access Control (RBAC)

1. **Server-Side Enforcement**: All permissions and queries are validated at the API route layer (`src/lib/rbac.ts`). Hiding frontend buttons is never relied upon as security.
2. **Data Isolation**:
   - Students cannot view or access submissions or grades of other students.
   - Teachers cannot access students, classes, or subjects that are not assigned to them.
   - Normal users cannot alter sensitive role or enrollment fields.
3. **Password Security**: Passwords hashed with `bcryptjs` with salt rounds.
4. **File Safety**: Uploaded files validated against permitted MIME types; sanitized unique filenames prevent path traversal.

---

## 🚀 Getting Started Locally

### Prerequisites
- Node.js v18 or higher (Node v20 LTS recommended)
- npm or pnpm

### 1. Clone & Install
```bash
git clone <repository-url>
cd LMS
npm install
```

### 4. 🤖 AI Academic Assistant (Dual Pipeline)
- **Unified Interface**: Accessible from the top navigation bar or `/student/assistant` for all roles.
- **Local RAG Pipeline (On-Premise Private Inference)**:
  - Answers conceptual questions, theory, algorithm definitions, and course material questions.
  - Powered by **Microsoft Phi 3.5** and **nomic-embed-text** embeddings running completely locally on-premise.
  - Strict context grounding prevents hallucinations; when questions are out-of-scope, the model refuses to invent answers.
  - Returns clear source citations including document title, subject, and page numbers.
  - Institutional documents and notes are **never** uploaded to cloud LLMs.
- **NL2SQL Pipeline (Cloud Schema-Only Inference)**:
  - Query router routes quantitative, tabular, or student grading questions to the NL2SQL pipeline with read-only SQL validation rules.

---

## 🚀 Setting Up Local Phi 3.5 & nomic-embed-text (Ollama)

For on-premise private AI inference:

1. **Install Ollama** (macOS, Linux, or Windows):
   ```bash
   # macOS / Linux:
   curl -fsSL https://ollama.com/install.sh | sh
   # Or download from https://ollama.ai
   ```

2. **Pull the Local Models**:
   ```bash
   ollama pull phi3.5
   ollama pull nomic-embed-text
   ```

3. **Start the Ollama Server**:
   ```bash
   ollama serve
   ```
   *(By default, Ollama serves on `http://127.0.0.1:11434`)*

4. **Verify / Run Indexing on Course Documents**:
   ```bash
   npx tsx scripts/index_all_materials.mjs
   ```

*Note: If the Ollama daemon is offline or downloading weights, the LMS includes a built-in high-fidelity local semantic hash vectorizer and graceful fallback notice to ensure zero application crashes.*

---

## 🛠️ Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-secure-random-jwt-secret-key"
PORT=3000
NODE_ENV="development"

# Local AI Configuration
LOCAL_LLM_BASE_URL="http://127.0.0.1:11434"
LOCAL_LLM_MODEL="phi3.5"
EMBEDDING_MODEL="nomic-embed-text"
```

### 3. Push Database Schema & Seed Demo Data
```bash
npx prisma db push
npx prisma generate
node scripts/seed.mjs
```

### 4. Run Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🧪 Running Automated Tests

```bash
# 1. Test Local RAG Pipeline & Query Routing:
npx tsx scripts/test_rag_pipeline.mjs

# 2. Test End-to-End API & RBAC:
node scripts/test_flows.mjs

# 3. Verify all Frontend Pages:
node scripts/test_pages.mjs

# 4. TypeScript Validation:
npx tsc --noEmit
```

---

## 📦 Production Build

```bash
npm run build
npm start
```
