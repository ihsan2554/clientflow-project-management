<h1 align="center">💼 ClientFlow — Project & Client Management System</h1>

<p align="center">
  A full-stack web app for agencies and consultancies to manage clients, projects, tasks, teams, invoices and payments.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Vite-Frontend-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Express-REST_API-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/MySQL-Database-4479A1?style=for-the-badge&logo=mysql&logoColor=white" />
</p>

<p align="center">
  <sub>React + Vite · Express REST API · MySQL (raw SQL) · JWT auth · Role-based access</sub>
</p>

---

## 📸 Screenshots

### 🔐 Login

<p align="center">
  <img src="client/public/n1.png" alt="Login" width="85%">
</p>

### 📊 Dashboard

<p align="center">
  <img src="client/public/n2.png" alt="Dashboard" width="85%">
</p>

### 📈 Analytics

<p align="center">
  <img src="client/public/n3.png" alt="Analytics" width="85%">
</p>

### 📁 Projects

<p align="center">
  <img src="client/public/n4.png" alt="Projects" width="85%">
</p>

### ✅ Tasks

<p align="center">
  <img src="client/public/n5.png" alt="Tasks" width="85%">
</p>

### 📅 Calendar

<p align="center">
  <img src="client/public/n6.png" alt="Calendar" width="85%">
</p>

---

## ✨ Features

- **Dashboard** — key numbers, charts, recent activity, upcoming deadlines and overdue tasks
- **Clients** — CRUD, search and filters, detail page with projects, invoices, payments and notes
- **Projects** — grid and table views, team members, budget and progress tracking
- **Tasks** — drag-and-drop Kanban, list view, priorities, due dates and estimated/actual hours
- **Team** — member directory with project and task details (managed by admin)
- **Invoices & payments** — auto-numbered invoices, partial payments, automatic status updates
- **Calendar** — project, task and invoice due dates in one monthly view
- **Notifications & activity log** — task assignments, payments, deadline reminders and history
- **Extras** — dark mode, responsive layout, profile and password settings

---

## 👥 Roles

| Role | Access |
|---|---|
| **Admin** | Full access, including user management and deleting clients, projects and invoices |
| **Manager** | Creates and edits clients, projects, tasks and invoices. Project and task lists are limited to projects they manage or belong to |
| **Member** | Views their projects, updates status, progress and hours on assigned tasks, adds notes. No Invoices menu |

---

## ⚙️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, React Router, Tailwind CSS, Axios, Recharts, React Hook Form, date-fns, Lucide |
| **Backend** | Node.js, Express, JWT, bcryptjs, CORS, express-rate-limit |
| **Database** | MySQL 8 with `mysql2` (connection pool, parameterised queries, transactions) |

---

## 🚀 Getting Started

**Requirements:** Node.js 18+ and MySQL 8+

### 1. Install

```bash
git clone <your-repo-url> project-client-management
cd project-client-management
npm run install:all
```

### 2. Configure environment

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Set your MySQL password and a long random `JWT_SECRET` in `server/.env`:

```dotenv
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=project_management
JWT_SECRET=replace_with_a_long_random_string
CLIENT_URL=http://localhost:5173
```

### 3. Set up the database

```bash
npm run db:reset
```

> **Warning:** this drops and recreates the `project_management` database, then loads demo data. Keep `DB_NAME=project_management`, because the SQL files use that name.

### 4. Run

```bash
npm run dev
```

**Application URLs:**

| Service | URL |
|---|---|
| **App** | http://localhost:5173 |
| **API** | http://localhost:5000/api |

---

## 🔐 Demo Accounts

**Password for all accounts:** `password123`

| Role | Email |
|---|---|
| **Admin** | `admin@example.com` |
| **Manager** | `manager@example.com` |
| **Member** | `member@example.com` |

---

## 📁 Project Structure

```text
├── client/      # React app (pages, components, context, hooks, services)
├── server/      # Express API (routes, controllers, services, middleware, scripts)
└── database/    # schema.sql and seed.sql
```

---

## 🔌 API

All endpoints are under `/api`. Except for register, login and `/health`, they require `Authorization: Bearer <token>`.

**Resources:**

`/auth` · `/users` · `/clients` · `/projects` · `/tasks` · `/invoices` · `/notes` · `/notifications` · `/activities` · `/dashboard` · `/calendar`

---
