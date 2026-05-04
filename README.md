# MediFlow Clinic Hub

A full-stack clinic management system built with React, TypeScript, and Firebase. Designed to streamline daily clinic operations across multiple staff roles — doctors, nurses, receptionists, and administrators — through dedicated dashboards and real-time data.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Features](#features)
  - [Authentication & Access Control](#authentication--access-control)
  - [Admin Dashboard](#admin-dashboard)
  - [Doctor Dashboard](#doctor-dashboard)
  - [Nurse Dashboard](#nurse-dashboard)
  - [Receptionist Dashboard](#receptionist-dashboard)
  - [Patient Management](#patient-management)
  - [Appointment Management](#appointment-management)
  - [Prescriptions](#prescriptions)
  - [Shift Tracking](#shift-tracking)
  - [Staff Notifications](#staff-notifications)
  - [Session Timeout](#session-timeout)
- [Project Structure](#project-structure)
- [Firestore Collections](#firestore-collections)
- [Environment Setup](#environment-setup)
- [Getting Started](#getting-started)

---

## Overview

MediFlow Clinic Hub is a role-based clinic management platform. Staff register with their role, wait for admin approval, and then get access to a dashboard tailored to their responsibilities. Admins manage and approve staff accounts, monitor clinic activity, and have full visibility across all data.

---

## Tech Stack

### Frontend
| Tool | Purpose |
|------|---------|
| [React 18](https://react.dev/) | UI framework |
| [TypeScript](https://www.typescriptlang.org/) | Static typing |
| [Vite](https://vitejs.dev/) | Build tool and dev server |
| [React Router DOM v6](https://reactrouter.com/) | Client-side routing |

### UI & Styling
| Tool | Purpose |
|------|---------|
| [Tailwind CSS v3](https://tailwindcss.com/) | Utility-first CSS framework |
| [shadcn/ui](https://ui.shadcn.com/) | Pre-built accessible components (built on Radix UI) |
| [Radix UI](https://www.radix-ui.com/) | Headless UI primitives (dialogs, tabs, dropdowns, etc.) |
| [Lucide React](https://lucide.dev/) | Icon library |
| [Recharts](https://recharts.org/) | Chart and data visualization components |
| [next-themes](https://github.com/pacocoursey/next-themes) | Theme management (light/dark mode) |
| [Embla Carousel](https://www.embla-carousel.com/) | Carousel component |
| [Vaul](https://vaul.emilkowal.ski/) | Drawer component |
| [cmdk](https://cmdk.paco.me/) | Command palette component |

### Backend & Database
| Tool | Purpose |
|------|---------|
| [Firebase Authentication](https://firebase.google.com/docs/auth) | User registration, login, session management |
| [Cloud Firestore](https://firebase.google.com/docs/firestore) | NoSQL real-time database |
| [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started) | Role-based data access control |

### State Management & Data Fetching
| Tool | Purpose |
|------|---------|
| [TanStack Query (React Query) v5](https://tanstack.com/query) | Server state, caching, background refetching |

### Forms & Validation
| Tool | Purpose |
|------|---------|
| [React Hook Form v7](https://react-hook-form.com/) | Performant form management |
| [Zod](https://zod.dev/) | Schema validation |
| [@hookform/resolvers](https://github.com/react-hook-form/resolvers) | Connects Zod to React Hook Form |

### Utilities
| Tool | Purpose |
|------|---------|
| [date-fns](https://date-fns.org/) | Date formatting and manipulation |
| [Sonner](https://sonner.emilkowal.ski/) | Toast notifications |
| [clsx](https://github.com/lukeed/clsx) + [tailwind-merge](https://github.com/nicolo-ribaudo/tailwind-merge) | Conditional class merging |
| [class-variance-authority](https://cva.style/) | Component variant management |
| [input-otp](https://github.com/guilhermerodz/input-otp) | OTP input component |
| [react-day-picker](https://react-day-picker.js.org/) | Date picker component |
| [react-resizable-panels](https://github.com/bvaughn/react-resizable-panels) | Resizable panel layouts |

### Dev Tools
| Tool | Purpose |
|------|---------|
| ESLint + TypeScript ESLint | Code linting |
| PostCSS + Autoprefixer | CSS processing |
| @vitejs/plugin-react-swc | Fast React HMR via SWC |

---

## Features

### Authentication & Access Control

- Sign up / sign in with email and password via Firebase Auth
- Role selection at registration: Doctor, Receptionist, or Nurse
- **Approval workflow**: new staff accounts are set to `pending` until an admin approves them
- Pending Approval page shown to users waiting for admin approval
- Rejected state handled with clear feedback on the login screen
- Remember Me toggle for session persistence
- Admin login via a separate route (`/admin`) with dedicated credentials
- Role-based redirect on login — each role lands on their own dashboard
- Animated mascot on the auth page that reacts to login/logout states
- Password visibility toggle on the login/signup form

### Admin Dashboard

- Overview stats: total staff, pending approvals, active shifts, recent signups
- **Staff approval**: view all pending users and approve or reject them individually
- Active shift monitoring: see which staff are currently on shift with live duration
- Recent activity feed: latest staff registrations
- Tabbed interface: All Staff / Pending / Active Shifts
- Session timeout warning (auto sign-out after 15 minutes of inactivity)

### Doctor Dashboard

- View today's appointments with patient names, times, and statuses
- Update appointment statuses (confirm, complete, cancel) inline
- Browse the full patient list with search
- Create prescriptions linked to a patient directly from the dashboard
- View recent prescriptions with medication details
- Send **staff requests** to receptionists or nurses with:
  - Priority level (urgent / normal)
  - Custom message
  - Optional patient linkage
- Tabs: Appointments / Patients / Prescriptions / Requests
- Loading skeletons for all data-fetching states

### Nurse Dashboard

- Live shift timer showing current shift duration in real time (updates every second)
- Today's appointment count
- Vitals recorded today count
- Quick action buttons: navigate to shift tracker, patients, and appointments
- Weekly shift summary

### Receptionist Dashboard

- Live clock updating every second
- Active shift status with live elapsed time
- Today's confirmed appointments and patients registered today
- **Staff requests received**: view and respond to incoming requests from doctors
- Send notes to doctors: select a doctor and write a custom message
- Patient search directly from the dashboard
- Quick actions: book appointment, register patient, view shift tracker
- Recent appointments list with status badges

### Patient Management

- Patient list with search by name, phone, or email
- Gender-colored avatars and badges
- Add new patient with a validated form covering:
  - Full name, age, gender, contact, email, address
  - Medical history, allergies, blood type
- **Patient detail page** with tabs:
  - Overview — view and edit all patient info inline
  - Appointments — full history for this patient
  - Prescriptions — all linked prescriptions
  - Vitals — recorded vitals
- Print/export patient info button
- Form validation via Zod + React Hook Form

### Appointment Management

- Appointment list with tabs: All / Today / Upcoming / Past
- Search by patient name or doctor
- Status badges: Pending, Confirmed, Cancelled, Completed
- Color-coded date labels (Today, Tomorrow, formatted date)
- **Book new appointment** with patient selector, doctor selector, date/time picker, reason field
- **Appointment detail page**:
  - Patient and doctor info cards
  - Full appointment metadata
  - Role-based status update buttons (admin, receptionist, doctor)

### Prescriptions

- Prescriptions list with search by patient or medication name
- Linked patient and doctor names resolved from Firestore
- **Create prescription** with:
  - Patient selector (pre-filled if navigated from patient detail)
  - Multiple medications per prescription — add/remove dynamically
  - Per-medication fields: name, dosage, frequency, duration, notes
  - Full form validation via Zod
- Print prescription button
- Role guard: only doctors see the New Prescription button

### Shift Tracking

- Separate trackers for Nurses (`/shift-tracker`) and Receptionists (`/receptionist-shift-tracker`)
- Clock In / Clock Out with timestamps saved to Firestore
- Live shift duration counter (updates every second)
- Daily, weekly, and monthly hours summary
- Progress bars against daily (8h) and weekly (40h) targets
- Shift history table with date, start/end times, and calculated duration
- Calendar date picker to filter history by day
- Shift classification by time of day: Morning, Afternoon, Evening, Night
- Monthly shift count stat

### Staff Notifications

- Real-time popup for receptionists and nurses when a new staff request arrives
- Polls every 10 seconds for pending requests
- Popup shows: priority badge (urgent in red), message, linked patient if any
- Accept / Dismiss actions update the request status in Firestore
- Mounted at app root — works across all pages

### Session Timeout

- 15-minute inactivity timer on all authenticated pages
- Warning dialog appears 2 minutes before auto sign-out with a live countdown
- "Stay Logged In" resets the timer; "Sign Out Now" logs out immediately
- Resets on any user interaction: mouse, keyboard, scroll, or touch

---

## Project Structure

```
src/
├── components/
│   ├── Layout/
│   │   ├── DashboardLayout.tsx       # Shared layout wrapper with sidebar
│   │   └── Sidebar.tsx               # Navigation sidebar (role-aware links)
│   ├── SessionTimeoutWarning.tsx     # Inactivity auto-logout dialog
│   ├── StaffNotificationPopup.tsx    # Real-time staff request alerts
│   └── ui/                           # shadcn/ui component library
├── hooks/
│   └── useUserRole.ts                # Resolves Firebase auth user role from Firestore
├── lib/
│   ├── firebase.ts                   # Firebase app init (reads from env vars)
│   └── utils.ts                      # cn() class utility
└── pages/
    ├── Auth.tsx                      # Login / Register
    ├── AdminLogin.tsx                # Admin-only login page
    ├── AdminDashboard.tsx            # Admin control panel
    ├── PendingApproval.tsx           # Waiting screen for unapproved staff
    ├── RoleBasedRedirect.tsx         # Redirects user after login based on role
    ├── DoctorDashboard.tsx
    ├── NurseDashboard.tsx
    ├── ReceptionistDashboard.tsx
    ├── Patients.tsx
    ├── PatientForm.tsx
    ├── PatientDetail.tsx
    ├── Appointments.tsx
    ├── AppointmentBooking.tsx
    ├── AppointmentDetail.tsx
    ├── Prescriptions.tsx
    ├── CreatePrescription.tsx
    ├── ShiftTracker.tsx              # Nurse shift tracker
    ├── ReceptionistShiftTracker.tsx
    ├── Staff.tsx                     # Doctors & staff directory
    ├── Reports.tsx
    └── NotFound.tsx
```

---

## Firestore Collections

| Collection | Description |
|------------|-------------|
| `users` | Auth user records with `role` and `status` (pending / approved / rejected) |
| `patients` | Patient profiles |
| `doctors` | Doctor profiles linked to `user_id` |
| `nurses` | Nurse profiles |
| `receptionists` | Receptionist profiles |
| `appointments` | Records with patient, doctor, date, time, and status |
| `prescriptions` | Prescription records with a medications array |
| `nurse_shifts` | Shift clock-in/out records for nurses |
| `receptionist_shifts` | Shift clock-in/out records for receptionists |
| `staff_requests` | Inter-staff requests sent from doctors to receptionist/nurse |
| `patient_vitals` | Vitals records per patient |

**Security Rules**: Only approved users can read/write clinical data. Admins have full access. Each user can only create and read their own `users` document.

---

## Environment Setup

Create a `.env.local` file in the project root (gitignored — never committed):

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

See `.env.example` for the full variable list. Get these values from the [Firebase Console](https://console.firebase.google.com/) under **Project Settings → Your Apps**.

---

## Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/mo1112020/medi-flow.git
cd medi-flow

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env.local
# Fill in your Firebase credentials in .env.local

# 4. Deploy Firestore security rules (requires Firebase CLI)
firebase deploy --only firestore:rules

# 5. Start the development server
npm run dev
```

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start local development server |
| `npm run build` | Production build |
| `npm run build:dev` | Development build |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint |
