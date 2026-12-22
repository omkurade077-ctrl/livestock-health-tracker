# Livestock Health Recorder & Vaccination Tracker

A full-stack, database-driven web application built with **Node.js**, **Express.js**, **MySQL**, **HTML/CSS/JavaScript**, and **Chart.js** to help farmers, livestock owners, and veterinary doctors track animal health records, vaccination histories, medical treatments, and upcoming reminders.

---

## Features

1. **User Authentication & Security**
   - Registration, login, and logout with **bcrypt** password hashing (12 rounds).
   - **Express-session** backed by MySQL (`express-mysql-session`).
   - Strict user-specific data isolation (`user_id` enforced on every query).
   - Server-side validation, parameterized SQL queries, `helmet` CSP headers, and protected routes.
2. **Dynamic Dashboard**
   - Summary cards: Total Animals, Healthy Animals, Under Treatment, Total Vaccinations, Upcoming Vaccinations, Overdue Vaccinations.
   - Interactive **Chart.js** visualizations (Animal Statistics by Type & Vaccination Status).
   - Recent health records, upcoming vaccination reminders, and recent activity logs fetched live from MySQL.
3. **Animal Management**
   - Complete CRUD with auto-generated Animal IDs (`ANM-YYYY-XXXX`), duplicate tag prevention, search, and filters by type & health status.
   - Dedicated individual **Animal Profile** pages with full overview, chronological health timeline, and vaccination history.
4. **Health Record Management**
   - Track examination date, symptoms, disease, diagnosis, treatment, prescribed medicines, assigned veterinary doctor, health status, and next checkup date.
   - Synchronizes the animal's latest health status automatically.
5. **Vaccination Tracker & Smart Reminders**
   - Automatically calculates `Completed` (Green), `Upcoming` (Yellow), and `Overdue` (Red) statuses using the current date, vaccination date, and veterinary-recommended next due date.
   - Smart Reminders module categorizing **Overdue**, **Due within 7 Days**, and **Due within 30 Days**, with a **Mark Completed** workflow that logs newly administered doses cleanly without generating fake schedules.
6. **Veterinary Doctor Management**
   - Full CRUD directory with search and record usage counts; assignable to health and vaccination records.
7. **Reports & Analytics**
   - 6 dynamic reports: Total Animals, Animal Health, Vaccination History, Upcoming Vaccinations, Overdue Vaccinations, and Monthly Health Statistics.
   - Date-wise and animal-wise filtering, interactive charts, Print View, and CSV export.
8. **Bilingual Support (English & ಕನ್ನಡ)**
   - Centralized English–Kannada translation dictionary (`public/js/i18n.js`) covering all 11 views, sidebar, topbar, forms, validation messages, status badges, charts, reports, and notifications.
   - Instant, reload-free switching from the top navigation bar on every page and in **Account & Farm Settings**, persisted per user in MySQL (`users.preferred_language`).
   - Uses `Noto Sans Kannada` with crisp system Kannada font fallbacks.

---

## Project Structure

```text
livestock-health-tracker/
├── config/
│   └── database.js
├── controllers/
│   ├── animalController.js
│   ├── authController.js
│   ├── dashboardController.js
│   ├── doctorController.js
│   ├── healthController.js
│   ├── reminderController.js
│   ├── reportController.js
│   └── vaccinationController.js
├── database/
│   ├── init-db.js
│   └── schema.sql
├── middleware/
│   ├── auth.js
│   ├── errorHandler.js
│   └── validators.js
├── models/
│   ├── animalModel.js
│   ├── doctorModel.js
│   ├── healthRecordModel.js
│   ├── notificationModel.js
│   ├── userModel.js
│   └── vaccinationModel.js
├── public/
│   ├── css/
│   │   ├── auth.css
│   │   ├── print.css
│   │   └── style.css
│   ├── images/
│   │   └── logo.svg
│   └── js/
│       ├── animal-profile.js
│       ├── animals.js
│       ├── api.js
│       ├── auth.js
│       ├── dashboard.js
│       ├── doctors.js
│       ├── health-records.js
│       ├── layout.js
│       ├── reminders.js
│       ├── reports.js
│       ├── settings.js
│       └── vaccinations.js
├── routes/
│   ├── animalRoutes.js
│   ├── authRoutes.js
│   ├── dashboardRoutes.js
│   ├── doctorRoutes.js
│   ├── healthRoutes.js
│   ├── pageRoutes.js
│   ├── reminderRoutes.js
│   ├── reportRoutes.js
│   └── vaccinationRoutes.js
├── uploads/
│   └── .gitkeep
├── views/
│   ├── animal-profile.html
│   ├── animals.html
│   ├── dashboard.html
│   ├── doctors.html
│   ├── health-records.html
│   ├── login.html
│   ├── register.html
│   ├── reminders.html
│   ├── reports.html
│   ├── settings.html
│   └── vaccinations.html
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

---

## Prerequisites

- **Node.js** v18 or higher (tested with Node.js v26)
- **MySQL** 8.0+ or **MariaDB** 10.5+ (standalone MySQL Server, XAMPP, or WAMP)

---

## Installation & Setup

### 1. Install Dependencies
```bash
cd livestock-health-tracker
npm install
```
*(Note: On Windows PowerShell if script execution is restricted, use `npm.cmd install`.)*

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and update your MySQL credentials and session secret:
```bash
cp .env.example .env
```
Edit `.env`:
```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=livestock_health_db

SESSION_SECRET=replace_with_a_long_random_secret_string
SESSION_COOKIE_SECURE=false
```

### 3. Create the MySQL Database & Tables
Ensure your MySQL server is running, then run:
```bash
npm run db:init
```
Or manually import `database/schema.sql` using MySQL Workbench, phpMyAdmin, or the CLI:
```bash
mysql -u root -p < database/schema.sql
```

This creates the `livestock_health_db` database with all 6 tables:
- `users`
- `veterinary_doctors`
- `animals`
- `health_records`
- `vaccinations`
- `notifications`

*(If upgrading an existing database created earlier, run `npm run db:init` or execute `database/migrations/add_preferred_language.sql` to safely add the `preferred_language` column to `users`.)*

### 4. Start the Application
```bash
npm start
```
For auto-reload during development:
```bash
npm run dev
```

Open your browser at **http://localhost:3000** and register your first account!

---

## Security Notes

- Database credentials and session secrets live exclusively in `.env` (git-ignored).
- Never commit `.env` to version control.
- Set `SESSION_COOKIE_SECURE=true` and `NODE_ENV=production` when deploying behind HTTPS.
- Chart.js is served locally from `node_modules` at `/vendor/chart.js`, and icons are crisp inline SVGs, so the dashboard works smoothly even without internet access.
