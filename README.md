# StaffSync — Modern Human Resource Management Solution

StaffSync is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) Human Resource Management platform featuring role-based portals for **Employees**, **Managers**, and **HR Admins**, real-time in-app notifications, paginated REST APIs, and MongoDB Aggregation Pipeline analytics.

---

## Project Structure

```text
staffsync/
├── server/                 # Express.js + Mongoose REST API
│   ├── config/             # MongoDB connection
│   ├── controllers/        # Business logic & MongoDB aggregations
│   ├── middleware/         # JWT verification, RBAC, validation, error handler
│   ├── models/             # 8 Mongoose schemas with references & indexes
│   ├── routes/             # Modular /api/* Express routers
│   ├── utils/              # Pagination & notification helpers
│   ├── seed.js             # Demo dataset seeder
│   ├── server.js           # Express application entrypoint
│   └── .env.example        # Environment variable template
├── client/                 # React 18 (Vite) + Redux Toolkit + Bootstrap 5
│   ├── src/
│   │   ├── components/     # Layout shell, sidebar, navbar, KPI cards, pagination
│   │   ├── pages/          # Lazy-loaded public & role-protected pages
│   │   ├── services/       # Central Axios instance with JWT interceptor
│   │   └── store/          # Redux Toolkit store & 7 feature slices
│   └── vite.config.js      # Dev server with /api proxy
└── README.md
```

---

## Features & Role Portals

- **Authentication & Security:** JWT Bearer authentication, `bcryptjs` password hashing, `express-validator` input validation with consistent JSON errors, and `authorizeRoles(...roles)` RBAC guards.
- **Employee Portal:** Check-In / Check-Out attendance (auto half-day detection if shift < 4 hours), personal attendance history, leave application & cancellation, profile editor, announcements feed, assigned trainings, and notification bell.
- **Manager Portal:** View/manage team members, approve/reject team leave requests (auto-creates a `Notification` for the employee), update employee performance scores (`0–100`), full CRUD for training programs, and team attendance tracking.
- **HR Admin Portal:** Full CRUD for Employees and Managers, organization-wide attendance & leave oversight, targeted announcements CRUD (auto-creates `Notification` records for target roles), and **Analytics & Reports** via MongoDB Aggregation Pipelines (headcount & average performance by department, attendance rate, leave breakdown by type & status).

---

## Database Collections (`server/models/`)

1. **`User`** — `email` (unique index), bcrypt password hash, `role` (`employee` | `manager` | `hr`), `isActive`.
2. **`Employee`** — `userId` (indexed), `empCode` (unique), `department` (indexed), `managerId` (indexed), `designation`, `phone`, `address`, `dateOfJoining`, `performanceScore` (0–100).
3. **`Manager`** — `userId` (indexed), `department` (indexed), `teamMembers` (`[Employee]`).
4. **`Attendance`** — compound unique index `{ employeeId: 1, date: 1 }`, `checkIn`, `checkOut`, `status`.
5. **`Leave`** — indexes `{ employeeId: 1, status: 1 }` and `{ managerId: 1, status: 1 }`, `leaveType`, `startDate`, `endDate`, `reason`, `status`, `reviewedBy`.
6. **`Announcement`** — index `{ createdAt: -1 }`, `title`, `content`, `postedBy`, `targetRole`.
7. **`Training`** — `managerId` (indexed), `assignedEmployees`, `startDate`, `endDate`, `status`.
8. **`Notification`** — index `{ recipientId: 1, isRead: 1, createdAt: -1 }`, `message`, `type`, `isRead`.

---

## Getting Started

### Prerequisites
- **Node.js** 18+ (tested on Node v26)
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas URI)

### 1. Configure Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/staffsync
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 2. Seed Demo Data

```bash
cd server
npm run seed
```

### 3. Run the Backend Server

```bash
cd server
npm run dev     # development (nodemon)
# or
npm start       # production
```

API runs at `http://localhost:5000/api` (health check: `GET /api/health`).

### 4. Run the Frontend (`client/`)

In a separate terminal:
```bash
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` (automatically proxies `/api` to `http://localhost:5000`).

To create a production build:
```bash
cd client
npm run build
```

---

## Demo Credentials

All seeded demo accounts use the password **`Password123!`**:

| Role | Email | Notes |
| --- | --- | --- |
| **HR Admin** | `hr@staffsync.com` | Full CRUD, Announcements, Analytics |
| **Manager 1** | `manager1@staffsync.com` | Engineering team (3 employees) |
| **Manager 2** | `manager2@staffsync.com` | Product & Design team (2 employees) |
| **Employees** | `emp1@staffsync.com` – `emp5@staffsync.com` | Individual employee portals |

---

## Core API Endpoints

All list endpoints support pagination: `?page=1&limit=10`.

| Area | Endpoints |
| --- | --- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| **Employees** | `GET/PUT /api/employees/me`, `GET /api/employees`, `GET /api/employees/:id`, `POST /api/employees`, `PUT /api/employees/:id`, `PATCH /api/employees/:id/performance`, `DELETE /api/employees/:id` |
| **Managers** | `GET /api/managers/team`, `GET /api/managers`, `POST /api/managers`, `PUT /api/managers/:id`, `PATCH /api/managers/:id/team`, `DELETE /api/managers/:id` |
| **Attendance** | `POST /api/attendance/check-in`, `POST /api/attendance/check-out`, `GET /api/attendance/today`, `GET /api/attendance/my`, `GET /api/attendance/team`, `GET /api/attendance`, `POST /api/attendance` |
| **Leaves** | `POST /api/leaves`, `GET /api/leaves/my`, `GET /api/leaves/team`, `GET /api/leaves`, `PATCH /api/leaves/:id/review`, `DELETE /api/leaves/:id` |
| **Announcements** | `GET /api/announcements`, `POST /api/announcements`, `PUT /api/announcements/:id`, `DELETE /api/announcements/:id` |
| **Trainings** | `GET /api/trainings`, `POST /api/trainings`, `PUT /api/trainings/:id`, `DELETE /api/trainings/:id` |
| **Notifications** | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` |
| **Analytics** | `GET /api/analytics/overview` (HR only — MongoDB Aggregation Pipelines) |

---

## License

MIT
