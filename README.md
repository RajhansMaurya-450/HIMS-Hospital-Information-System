# HIMS — Hospital Information Management System

A full-stack **Hospital Information Management System (HIMS)** built with **React**, **Vite**, **Tailwind CSS**, **Node.js**, **Express**, and **MongoDB**. It streamlines day-to-day hospital operations across patient registration, OPD appointments, consultations, inpatient admissions, bed management, billing, payments, and discharge workflows with role-based access control (`admin` and `reception`).

---

## Live Demo
https://hims-hospital-management-system-xi.vercel.app/login

## Key Features

- **Authentication & Session Security:** JWT-based login, server-side token revocation on logout (`TokenBlacklist` with MongoDB TTL cleanup), password hashing with `bcryptjs`, and role-based route protection.
- **Dashboard Analytics:** Real-time summary of total patients, doctors, today's appointments, active admissions, bed occupancy, pending bills, revenue, and recent activity.
- **Patient Management:** Patient registration with auto-generated unique **UHID**, search, pagination, profile updates, and archive/restore support.
- **Appointments & Consultations:** OPD appointment booking and status tracking (`Booked`, `Confirmed`, `Checked-in`, `Completed`, `Cancelled`), plus doctor consultations with symptoms, diagnosis, notes, and structured prescriptions.
- **Doctors & Beds Management:** Doctor directory by department/speciality with availability and archive/restore controls; bed management across `General` (`G-`), `Semi-Private` (`S-`), `Private` (`P-`), and `ICU` (`I-`) with automatic bed-number prefixing and status tracking (`Available`, `Occupied`, `Cleaning`, `Maintenance`).
- **Inpatient Admissions & Discharges:** Atomic bed allocation during admission, discharge initiation, and admin-finalised discharge with bed release.
- **Billing & Payments:** Itemized inpatient bills (`Consultation`, `Room/Bed`, `Procedure`, `Lab`, `Pharmacy`, `Other`) with discount/tax calculation and transactional payment recording (`Cash`, `Card`, `UPI`, `Bank Transfer`) preventing over-payment race conditions.

---

## Tech Stack

### Frontend (`Frontend/`)
- **Framework:** React 19, Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Routing & State:** React Router DOM v7, React Context (`AuthContext`)
- **HTTP & Utilities:** Axios, Day.js, React Hot Toast, React Icons
- **Linting:** Oxlint

### Backend (`Backend/`)
- **Runtime & Framework:** Node.js, Express 5
- **Database & ODM:** MongoDB, Mongoose 9
- **Auth & Security:** `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`

---

## Project Structure

```text
HIMS/
├── Backend/
│   ├── config/
│   │   └── db.js                   # MongoDB connection
│   ├── controllers/                # Route handlers (auth, patients, doctors, beds, etc.)
│   ├── middleware/
│   │   ├── authMiddleware.js       # JWT verification + TokenBlacklist check
│   │   └── roleMiddleware.js       # Role-based authorization (`authorize`)
│   ├── models/                     # Mongoose schemas (User, Patient, Doctor, Bed, etc.)
│   ├── routes/                     # Express API routes
│   ├── seed/
│   │   ├── seedUsers.js            # Seeds admin & reception staff users
│   │   └── seedData.js             # Seeds clinical dummy data across all modules
│   ├── utils/
│   │   ├── errorResponse.js        # Sanitized server error handler
│   │   └── regexHelper.js          # Safe regex escaping for search queries
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
└── Frontend/
    ├── public/
    ├── src/
    │   ├── components/             # ProtectedRoute, Navbar, Sidebar, forms, etc.
    │   ├── context/
    │   │   └── AuthContext.jsx     # Auth state & token persistence
    │   ├── layouts/
    │   │   └── DashboardLayout.jsx
    │   ├── pages/                  # Login, Dashboard, Patients, Appointment, Doctors,
    │   │                           # Beds, Admissions, Consultations, Billing, Discharges
    │   ├── services/               # Axios instance (`api.js`) & API service modules
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## Role-Based Access Control (RBAC)

| Module | `admin` | `reception` |
| --- | --- | --- |
| **Auth (`/api/auth`)** | Login, Me, Logout, Register staff | Login, Me, Logout |
| **Dashboard (`/api/dashboard/stats`)** | View | View |
| **Patients (`/api/patients`)** | Full access (Create, View, Update, Archive/Restore) | Full access (Create, View, Update, Archive/Restore) |
| **Appointments (`/api/appointments`)** | Book, View, Update status | Book, View, Update status |
| **Consultations (`/api/consultations`)** | Create & View | View only (Read-only) |
| **Doctors (`/api/doctors`)** | Create, View, Update, Archive/Restore | View list & departments |
| **Beds (`/api/beds`)** | Create, View, Update | View |
| **Admissions (`/api/admissions`)** | Create & View | Create & View |
| **Bills (`/api/bills`)** | Create & View | Create & View |
| **Payments (`/api/payments`)** | Record & View | Record & View |
| **Discharges (`/api/discharges`)** | Initiate, View, Finalise | Initiate & View |

---

## Getting Started

### Prerequisites
- **Git**
- **Node.js** (v18+ recommended)
- **MongoDB** (Local instance or MongoDB Atlas URI)

### 1. Clone the Repository

```powershell
git clone <your-repository-url>
cd HIMS
```

### 2. Backend Setup

```powershell
cd Backend
npm install
```

Create `Backend/.env` using `Backend/.env.example`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173

# Required when running `npm run seed`
SEED_ADMIN_PASSWORD=your_admin_password
SEED_RECEPTION_PASSWORD=your_reception_password
```

Start the backend server:

```powershell
# Development (with nodemon)
npm run dev

# Production
npm start
```

The API server runs at `http://localhost:5000` by default.

### 3. Database Seeding (Optional)

Run these commands from the `Backend/` directory:

```powershell
# 1. Seed initial Admin and Reception users
npm run seed

# 2. Seed dummy clinical data (Patients, Doctors, Beds, Appointments,
#    Consultations, Admissions, Bills, Payments, Discharges)
npm run seed:data
```

If clinical data already exists and you want to reset and re-seed it (without deleting `User` accounts):

```powershell
node seed/seedData.js --force
```

### 4. Frontend Setup

```powershell
cd Frontend
npm install
```

Create `Frontend/.env` using `Frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```powershell
npm run dev
```

The app will be available at `http://localhost:5173`.

#### Frontend Scripts
```powershell
npm run dev      # Start Vite dev server
npm run build    # Build production bundle into dist/
npm run lint     # Run oxlint
npm run preview  # Preview production build
```

---

## API Endpoints Overview

All routes except `POST /api/auth/login` and `GET /` require a valid `Authorization: Bearer <token>` header.

| Prefix | Endpoints |
| --- | --- |
| `/api/auth` | `POST /login`, `POST /register` *(admin)*, `GET /me`, `POST /logout` |
| `/api/dashboard` | `GET /stats` |
| `/api/patients` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `PATCH /:id/archive`, `PATCH /:id/restore` |
| `/api/appointments` | `POST /`, `GET /`, `GET /:id`, `PATCH /:id/status` |
| `/api/doctors` | `GET /`, `GET /departments`, `POST /` *(admin)*, `PUT /:id` *(admin)*, `PATCH /:id/archive` *(admin)*, `PATCH /:id/restore` *(admin)* |
| `/api/beds` | `GET /`, `POST /` *(admin)*, `PUT /:id` *(admin)* |
| `/api/admissions` | `POST /`, `GET /`, `GET /:id` |
| `/api/consultations` | `POST /` *(admin)*, `GET /`, `GET /patient/:patientId`, `GET /:id` |
| `/api/bills` | `POST /`, `GET /`, `GET /:id` |
| `/api/payments` | `POST /`, `GET /` |
| `/api/discharges` | `POST /`, `GET /`, `GET /:id`, `PATCH /:id/finalise` *(admin)* |

---

## Frontend Routes

- `/login` — Staff portal sign-in
- `/` — Dashboard overview
- `/patients` — Patient directory & registration
- `/appointments` — Appointment scheduling & status management
- `/consultations` — Consultation records & prescriptions
- `/doctors` — Doctor directory & department management
- `/beds` — Bed inventory & ward status
- `/admissions` — Inpatient admissions
- `/billing` — Bills & payment history
- `/discharges` — Discharge initiation & finalisation

---

## Security Highlights

- **CORS Origin Whitelisting:** Configured via `CLIENT_URL` in `Backend/server.js` (defaults to `http://localhost:5173` in non-production environments).
- **Token Revocation:** Logged-out JWTs are SHA-256 hashed and stored in `TokenBlacklist` with automatic TTL expiration.
- **Input & Query Validation:** Strict string/ObjectId/enum checks on query filters and escaped `$regex` searches via `Backend/utils/regexHelper.js` to prevent ReDoS and operator injection.
- **Password Policy:** Staff registration enforces 8–128 character passwords with uppercase, lowercase, and numeric characters.
- **Sanitized Error Responses:** Unexpected `500` errors are logged server-side and return generic messages to clients via `Backend/utils/errorResponse.js`.
- **Transactional Integrity:** Payment recording uses Mongoose sessions/transactions with atomic balance checks.

---

## Hospital Workflow (End-to-End Flow)

```text
Patient Registration (Auto UHID)
        │
        ▼
OPD Appointment Booking (Booked → Confirmed → Checked-in → Completed)
        │
        ▼
Doctor Consultation (Symptoms, Diagnosis, Notes & Prescription)
        │
        ▼ (If inpatient care is required)
IPD Admission & Bed Allocation (Bed status: Available → Occupied)
        │
        ▼
Itemized Billing & Payments (Unpaid → Partially Paid → Paid)
        │
        ▼
Discharge Workflow (Initiated by Staff → Finalised by Admin → Bed Released)
```

1. **Patient Registration:** Reception/Admin registers a patient; a unique `UHID` is automatically generated.
2. **Appointment Scheduling:** Staff books an appointment with an active doctor and tracks status through completion.
3. **Consultation:** Admin records diagnosis, clinical notes, and prescriptions linked to the completed appointment; reception can view records for front-desk support.
4. **Admission & Bed Allocation:** When inpatient care is needed, a patient is admitted and assigned an available bed (automatically marked `Occupied`).
5. **Billing & Payments:** Itemized charges are billed against the active admission, and payments are recorded transactionally to update the remaining balance.
6. **Discharge:** Staff initiates discharge with summary and follow-up advice; Admin finalises discharge once billing is settled, releasing the bed back to `Available`.

---

## Future Enhancements

- **Dedicated Doctor Role & Portal:** Separate `doctor` role with personalized appointment queues and consultation authoring.
- **Rate Limiting & Security Headers:** Add `express-rate-limit` on `/api/auth/login` and `helmet` middleware for hardened HTTP security headers.
- **httpOnly Cookie Auth:** Migrate JWT storage from `localStorage` to `httpOnly`, `Secure`, `SameSite` cookies.
- **Lab & Pharmacy Modules:** Diagnostic test ordering, lab report uploads, and pharmacy stock/dispensing integration.
- **PDF & Print Exports:** One-click printable OPD prescriptions, itemized invoices, and discharge summaries.
- **Audit Logging & Notifications:** Activity audit trail for sensitive operations and SMS/email reminders for appointments and billing.

## Project Screenshot Samples

### Login Page
(<img width="1917" height="927" alt="login png" src="https://github.com/user-attachments/assets/dfacd965-13ef-45f8-9abb-bdd6699c7b05" />
)

### Dashboard
<img width="1900" height="928" alt="Dashboard png" src="https://github.com/user-attachments/assets/45e4c229-6ea2-44d6-99d7-63a418e16ed6" />

### Patients Management
<img width="1897" height="928" alt="Patients png" src="https://github.com/user-attachments/assets/389f6937-b645-414d-ac5a-8fb7935e3ded" />

### Doctors Management
<img width="1902" height="927" alt="Doctors png" src="https://github.com/user-attachments/assets/7bfb41d8-de9d-49cc-8005-bd9dc0725490" />

### Appointment Management
<img width="1896" height="927" alt="Appointment png" src="https://github.com/user-attachments/assets/19990717-f0a4-4799-ac21-958b398e78b2" />

### Consultation Management
<img width="1896" height="926" alt="consultation png" src="https://github.com/user-attachments/assets/f4ed27a3-a851-4edb-aae1-f3d1b7b26061" />

### Admission Management
<img width="1897" height="927" alt="Admisssion png" src="https://github.com/user-attachments/assets/e41937bd-fab8-476d-a82f-5bc0c132fa38" />

### Bed Management
<img width="1897" height="927" alt="Bed png" src="https://github.com/user-attachments/assets/47b53604-d4f2-4025-8f23-1b14ae4c0add" />

### Biling
<img width="1896" height="926" alt="Biling png" src="https://github.com/user-attachments/assets/a812503e-31b2-4d59-8a25-c0ab202042c2" />

### Dishcharge
<img width="1896" height="925" alt="Dishcharge png" src="https://github.com/user-attachments/assets/44761d63-230f-4de7-a797-be62e3b4a29f" />
