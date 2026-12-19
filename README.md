# IT Support Desk

A full-stack MERN **IT Problem Management System** that allows employees to report everyday IT issues and enables IT support staff to manage, track, and resolve them from a single centralized dashboard.

## Project Overview

Employees regularly encounter technical issues such as unresponsive laptops, slow internet, Wi-Fi drops, jammed printers, peripheral failures, and application errors. **IT Support Desk** provides a streamlined workflow:

- **Employees** register, log in, submit problem reports, search/filter their own tickets, check live statuses, and read resolution notes.
- **IT Support Staff** log in to the same dashboard design, view all organization-wide problems, update ticket statuses (`Pending` → `In Progress` → `Completed`), record resolution notes, and edit or delete records.

All dashboard metrics, problem lists, and user records are stored in and aggregated directly from **MongoDB**.

## Features

- **Role-Based Authentication & Authorization**: JWT authentication with `bcryptjs` password hashing and server-side role middleware (`employee` vs `support`). Employees can only access and manage their own problems.
- **Unified Dashboard**: Single SaaS-style dashboard with role-aware actions and live MongoDB statistics (Total, Pending, In Progress, Completed).
- **Problem Reporting**: Validated creation form with Title, Category (`Hardware`, `Network`, `Software`, `Printer`, `Other`), and Description. Automatically sets priority to `Unassigned` (only IT Support Staff can assign or change priority to `Low`, `Medium`, `High`, or `Critical`) and generates sequential Problem IDs (`PRB-1001`, `PRB-1002`, ...) and timestamps.
- **Status & Resolution Workflow**: Strictly three statuses (`Pending`, `In Progress`, `Completed`). Only IT Support Staff can change statuses or add/update resolution notes.
- **Search, Filter & Sort**: Server-side case-insensitive search by title, filtering by status, category, and priority, sorted newest first.
- **Edit & Delete Permissions**: Employees can edit or delete their own problems only while `Pending`. IT Support Staff can edit or delete any problem. Confirmation modal required before deleting.
- **Responsive Design**: Clean light surface, dark navy sidebar, blue accent, responsive across desktop, tablet, and mobile.

## Technology Stack

- **Frontend**: React 18, Vite 6, React Router 6, Axios, CSS3
- **Backend**: Node.js, Express 4, JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Database**: MongoDB, Mongoose 8

## Folder Structure

```text
IT-Support-Desk/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   └── src/
│       ├── app.js
│       ├── config/
│       │   └── db.js
│       ├── controllers/
│       │   ├── authController.js
│       │   └── problemController.js
│       ├── middleware/
│       │   ├── authMiddleware.js
│       │   └── errorMiddleware.js
│       ├── models/
│       │   ├── Counter.js
│       │   ├── Problem.js
│       │   └── User.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   └── problemRoutes.js
│       └── utils/
│           ├── constants.js
│           ├── generateToken.js
│           └── seed.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── api/
        │   ├── authApi.js
        │   ├── axiosClient.js
        │   └── problemApi.js
        ├── components/
        │   ├── ConfirmModal.jsx
        │   ├── EmptyState.jsx
        │   ├── Icons.jsx
        │   ├── Layout.jsx
        │   ├── Loader.jsx
        │   ├── ProblemTable.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── StatCard.jsx
        │   └── StatusBadge.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── CreateProblemPage.jsx
        │   ├── DashboardPage.jsx
        │   ├── LoginPage.jsx
        │   ├── NotFoundPage.jsx
        │   ├── ProblemDetailsPage.jsx
        │   ├── ProfilePage.jsx
        │   └── RegisterPage.jsx
        ├── styles/
        │   └── global.css
        └── utils/
            └── constants.js
```

## Database Models

### User
| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | Required, 2–80 chars |
| `email` | String | Required, unique, lowercase |
| `password` | String | Required, hashed via bcrypt (`select: false`) |
| `role` | String | `employee` (default) or `support` |
| `createdAt` / `updatedAt` | Date | Managed by Mongoose timestamps |

### Problem
| Field | Type | Notes |
| --- | --- | --- |
| `problemId` | String | Auto-generated unique ID (`PRB-1001`, ...) |
| `title` | String | Required, 5–120 chars |
| `category` | String | `Hardware`, `Network`, `Software`, `Printer`, `Other` |
| `description` | String | Required, 10–2000 chars |
| `priority` | String | `Unassigned` (default on creation), `Low`, `Medium`, `High`, `Critical` (Support-assigned) |
| `status` | String | `Pending` (default), `In Progress`, `Completed` |
| `reportedBy` | ObjectId | Ref to `User`, required |
| `resolutionNotes` | String | Optional, max 2000 chars |
| `createdAt` / `updatedAt` | Date | Managed by Mongoose timestamps |

### Counter
Tracks the atomic sequence number used to generate unique `problemId` values (`PRB-1001`, `PRB-1002`, ...).

## API Endpoints

Base URL: `http://localhost:5000/api`

### Health
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | API health check |

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Register a new employee account |
| `POST` | `/auth/login` | Public | Log in and receive a JWT token |
| `GET` | `/auth/me` | Private | Get logged-in user profile |

### Problems (`/api/problems`)
All routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/problems/stats` | Private | Aggregated stats scoped by role |
| `GET` | `/problems` | Private | List problems (`?search=&category=&priority=&status=`), newest first |
| `POST` | `/problems` | Private | Create a new IT problem |
| `GET` | `/problems/:id` | Owner / Support | View problem details |
| `PUT` | `/problems/:id` | Owner (Pending) / Support | Update title, category, description (Support can also update priority) |
| `PATCH` | `/problems/:id/status` | Support only | Update status, optional priority, and optional resolution notes |
| `PATCH` | `/problems/:id/priority` | Support only | Assign or update priority (`Low`, `Medium`, `High`, `Critical`) |
| `PATCH` | `/problems/:id/resolution` | Support only | Add or update resolution notes |
| `DELETE` | `/problems/:id` | Owner (Pending) / Support | Delete a problem |

## Installation & Setup

### Prerequisites
- Node.js v18+ and npm
- MongoDB (local MongoDB Community Server or MongoDB Atlas URI)

### 1. Configure Environment Variables

**Backend** (`backend/.env` copied from `backend/.env.example`):
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/it-support-desk
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**Frontend** (`frontend/.env` copied from `frontend/.env.example`):
```env
VITE_API_BASE_URL=/api
```
*(In development, Vite proxies `/api` requests to `http://localhost:5000`.)*

### 2. Install Dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 3. Start MongoDB
- **Windows (Service)**: Ensure the `MongoDB` Windows service is running, or start `mongod` manually.
- **macOS/Linux**: `sudo systemctl start mongod` or `brew services start mongodb-community`.
- **Atlas**: Replace `MONGO_URI` in `backend/.env` with your MongoDB Atlas connection string.

### 4. Seed Demo Users & Sample Problems (Optional)
Public registration always creates an `employee` account. Use the seed script to create an IT Support Staff account and sample records:

```bash
cd backend
npm run seed
```

To wipe and re-seed from scratch:
```bash
npm run seed -- --reset
```

Default seeded credentials (override with `SEED_SUPPORT_EMAIL`, `SEED_SUPPORT_PASSWORD`, `SEED_EMPLOYEE_EMAIL`, `SEED_EMPLOYEE_PASSWORD` in `backend/.env`):
- **IT Support Staff**: `support@itsupportdesk.local` / `Support@123`
- **Employee**: `alice@itsupportdesk.local` / `Employee@123`

### 5. Run the Application

Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

## Screenshots

Add screenshots of the running application here:
- Login & Registration pages
- Dashboard (Employee view & IT Support view)
- Create Problem form
- Problem Details page with Resolution Notes & IT Support Management panel
- Profile page

## Known Limitations

- Public self-registration only assigns the `employee` role; `support` accounts must be created via the seed script or database administration.
- Resolution notes are stored as a single editable text field per problem rather than a timestamped comment thread.
- No file/image attachments, email notifications, or pagination are included to keep the project focused and maintainable.
- JWT tokens are stored in `localStorage` for simplicity during development; production deployments should consider `HttpOnly` cookies with CSRF protection.
