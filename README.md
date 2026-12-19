# IT Support Desk

A full-stack MERN **IT Problem Management System** that allows employees to report everyday IT issues and enables IT Support Staff to manage, track, and resolve complaints through a centralized dashboard.

## 1. Project Overview

IT Support Desk provides a centralized platform for managing common organizational IT problems, such as:

- Laptop and computer failures
- Slow internet and Wi-Fi connectivity
- Printer problems
- Keyboard and mouse issues
- Software and application errors

The application supports two roles:

**Employees**

- Register and log in.
- Report new IT problems.
- View their own complaints and track their status.
- Upload Before Photos as complaint evidence.
- View resolution notes and After Photos.

**IT Support Staff**

- Log in to the support dashboard.
- View and manage organization-wide complaints.
- Update complaint statuses.
- Assign priorities.
- Add resolution notes.
- Upload After Photos as proof of resolution.

The application uses MongoDB to store user accounts, complaint information, and photo metadata.

## 2. Key Features

- **Role-Based Authentication:** JWT authentication and bcrypt password hashing.
- **Unified Dashboard:** A common dashboard interface with role-based access and actions.
- **Problem Reporting:** Employees can submit complaints with title, category, and description.
- **Priority Management:** Support Staff can assign Low, Medium, High, or Critical priority. New complaints default to Unassigned.
- **Status Tracking:** Pending, In Progress, and Completed statuses.
- **Photo Evidence:** Separate Before Photo and After Photo upload functionality.
- **Resolution Management:** Support Staff can add resolution notes.
- **Search and Filtering:** Search complaints and filter by category, status, and priority.
- **Access Control:** Employees can manage their own pending complaints, while Support Staff can manage organization-wide complaints.
- **Responsive UI:** Designed for desktop, tablet, and mobile screens.

## 3. Technology Stack

| Layer             | Technologies                        |
| ----------------- | ----------------------------------- |
| Frontend          | React.js, Vite, React Router, Axios |
| Backend           | Node.js, Express.js                 |
| Database          | MongoDB, Mongoose                   |
| Authentication    | JWT, bcryptjs                       |
| File Upload       | Multer                              |
| Styling           | CSS3                                |
| Development Tools | VS Code, Git, GitHub, npm           |

## 4. Project Folder Structure

```text
IT-Support-Desk/
│
├── .gitignore
├── README.md
│
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js
│   │
│   ├── uploads/
│   │   ├── before/
│   │   └── after/
│   │
│   └── src/
│       ├── app.js
│       ├── config/
│       │   └── db.js
│       ├── controllers/
│       │   ├── authController.js
│       │   └── problemController.js
│       ├── middleware/
│       │   ├── authMiddleware.js
│       │   ├── errorMiddleware.js
│       │   └── uploadMiddleware.js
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
│
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── api/
        ├── components/
        ├── context/
        ├── pages/
        ├── styles/
        └── utils/
```

## 5. Installation and Setup

### Prerequisites

- Node.js (v18 or later)
- npm
- MongoDB Community Server or MongoDB Atlas
- Git

### Step 1: Clone the repository

```bash
git clone https://github.com/Netra-Rajmane/IT-Support-Desk-.git
cd IT-Support-Desk-
```

### Step 2: Install backend dependencies

```bash
cd backend
npm install
```

### Step 3: Install frontend dependencies

Open another terminal:

```bash
cd frontend
npm install
```

### Step 4: Configure environment variables

Create a `.env` file inside the backend folder using `.env.example` as a reference.

**backend/.env**

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/it-support-desk
JWT_SECRET=your_strong_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5176
```

Create a `.env` file inside the frontend folder.

**frontend/.env**

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Use your own secure JWT secret. Never upload actual `.env` files or credentials to GitHub.

### Step 5: Start MongoDB

Ensure your local MongoDB service is running.

For Windows, you can start the MongoDB service from Windows Services if it is installed as a service.

### Step 6: Seed demo accounts (optional)

From the backend folder:

```bash
npm run seed
```

The seed script creates demo accounts and sample records if they do not already exist.

Demo credentials, if using the default seed configuration:

| Role          | Email                       | Password     |
| ------------- | --------------------------- | ------------ |
| Support Staff | support@itsupportdesk.local | Support@123  |
| Employee      | alice@itsupportdesk.local   | Employee@123 |

These are development-only credentials. Change them before any public deployment.

### Step 7: Run the application

**Terminal 1 – Backend**

```bash
cd backend
npm run dev
```

Backend API:

`http://localhost:5000`

**Terminal 2 – Frontend**

```bash
cd frontend
npm run dev
```

Open:

`http://localhost:5176`

If you change the configured frontend port, update the backend CORS configuration accordingly.

## 6. Application Workflow

1. Employee registers and logs in.
2. Employee creates an IT complaint.
3. The complaint receives a unique Problem ID and Pending status.
4. Employee can provide a Before Photo as evidence.
5. Support Staff views the complaint.
6. Support Staff assigns priority and changes the status to In Progress.
7. Support Staff investigates and resolves the issue.
8. Support Staff adds resolution notes and an After Photo.
9. The complaint is marked Completed.
10. Employee can view the final status and resolution details.

## 7. API Overview

Base URL: `http://localhost:5000/api`

### Authentication

| Method | Endpoint         | Description                |
| ------ | ---------------- | -------------------------- |
| POST   | `/auth/register` | Register an employee       |
| POST   | `/auth/login`    | Authenticate a user        |
| GET    | `/auth/me`       | Get logged-in user details |

### Problems

| Method | Endpoint                      | Description                    |
| ------ | ----------------------------- | ------------------------------ |
| GET    | `/problems`                   | Retrieve accessible complaints |
| GET    | `/problems/stats`             | Retrieve dashboard statistics  |
| POST   | `/problems`                   | Create a complaint             |
| GET    | `/problems/:id`               | Retrieve complaint details     |
| PUT    | `/problems/:id`               | Update complaint information   |
| PATCH  | `/problems/:id/status`        | Update complaint status        |
| PATCH  | `/problems/:id/priority`      | Assign or update priority      |
| PATCH  | `/problems/:id/resolution`    | Update resolution notes        |
| DELETE | `/problems/:id`               | Delete an authorized complaint |
| POST   | `/problems/:id/photos/before` | Upload Before Photo            |
| POST   | `/problems/:id/photos/after`  | Upload After Photo             |

Private endpoints require a valid JWT:

`Authorization: Bearer <token>`

Photo uploads use multipart form data with the field name `photo`. Access permissions are enforced by the backend.

## 8. Database Models

**User**

- Name
- Email
- Hashed password
- Role
- Created and updated timestamps

**Problem**

- Problem ID
- Title
- Category
- Description
- Priority
- Status
- Reported By
- Resolution Notes
- Before Photo metadata
- After Photo metadata
- Created and updated timestamps

**Counter**

Maintains the sequence used to generate unique complaint IDs, such as `PRB-1001`, `PRB-1002`, and so on.

## 9. Screenshots

### Login Page

![Login Page](screenshots/login.png)

### Employee Dashboard

![Employee Dashboard](screenshots/employee-dashboard.png)

### Support Staff Dashboard

![Support Staff Dashboard](screenshots/support-dashboard.png)

### Create Problem

![Create Problem](screenshots/create-problem.png)

### Problem Details

![Problem Details](screenshots/problem-details.png)

## 10. Future Enhancements

- Email notifications for complaint updates.
- Complaint history and activity timeline.
- Pagination for large complaint lists.
- Analytics and reporting improvements.
- Deployment to a cloud hosting platform.

## 11. GitHub Repository

**Project Repository:**

https://github.com/Netra-Rajmane/IT-Support-Desk-

## 12. AI Development Experience – CodeZero

CodeZero was used as an AI development assistant during the development and review of the IT Support Desk MERN application. It helped analyze the existing codebase, understand application workflows, identify potential issues, and suggest improvements.

### CodeZero-Assisted Development Activities

#### Activity 1: Problem Creation and Backend Validation Analysis

- Analyzed the problem creation workflow in the React frontend and Express backend.
- Reviewed title, description, category, and photo validation.
- Identified validation differences and potential error-handling issues.
- Independently reviewed the relevant frontend and backend source files.

#### Activity 2: Authentication and API Error Handling Review

- Reviewed login API handling for invalid email and password.
- Analyzed JWT generation, verification, and expiration handling.
- Reviewed Employee and IT Support Staff role-based access control.
- Examined how backend errors are returned and displayed in React.
- Identified improvements for server errors and network failures.

#### Activity 3: Backend Validation and Testing Review

- Reviewed backend ticket validation and Mongoose model constraints.
- Examined photo upload restrictions, including file type and size.
- Inspected existing backend test scripts and test files.
- Identified important API workflows requiring automated tests.
- No automated tests were executed because no existing backend test script or test suite was found during the review.

#### Activity 4: Frontend and Backend Validation Consistency Review

- Compared frontend and backend title and description validation.
- Checked category values and priority defaults.
- Reviewed photo upload validation differences.
- Examined whitespace handling, incorrect data types, and API error messages.
- Identified opportunities to reduce duplicated validation rules.

### Independent Verification

The developer independently inspected the relevant project files and reviewed the CodeZero findings against the existing implementation.

These four documented activities were source-code analysis and review. No code modifications were made as part of these activities, and no database records were changed.

### Outcome

CodeZero-assisted reviews helped improve understanding of the application's architecture, authentication flow, validation rules, error handling, and testing requirements.

The reviews also identified areas for future improvement, particularly automated backend testing and consistent validation across the frontend and backend.

## 13. Author

**Netra Shreepal Rajmane**

B.Tech – Computer Engineering

MIT Academy of Engineering, Alandi, Pune
