# IncidentDesk – Incident Management System

**IncidentDesk** is a full-stack incident management application developed using the MERN stack (MongoDB, Express.js, React.js, and Node.js).

It provides a centralized interface for creating, tracking, updating, and managing incidents. Users can monitor incident status, identify severity levels, search records, and manage their own incidents securely.

---

## Problem It Solves

When something breaks in production, engineering teams often track it across chat threads, personal notes, and spreadsheets. Nobody has one reliable view of what is broken, how severe it is, and who is dealing with it.

IncidentDesk gives each user a single place to log an incident (title, affected service, severity, description), move it through a status workflow (Open, Investigating, In Progress, Resolved, Closed), and see an at-a-glance dashboard. Every user sees only their own incidents.

---

## 1. Features

### User Authentication
- User registration and login.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected backend API routes.

### Incident Management
- Create new incidents.
- View incident records.
- Search and filter incidents.
- Update incident details.
- Change incident status.
- Delete incidents.
- Track incident severity (Critical, High, Medium, Low).
- Assignee is stored and shown in the table (see Known Limitations).

### Dashboard
- Incident overview and KPI cards.
- Severity distribution.
- Recent incident information.
- Incident status tracking.

### Security
- JWT authentication middleware.
- User-specific incident access.
- Owner-based authorization for reading, updating, and deleting incidents.
- Server-side validation and error handling.

---

## 2. Technologies Used

| Category | Technology |
|---|---|
| Frontend | React.js 19 |
| Build Tool | Vite |
| Backend | Node.js |
| API Framework | Express.js 5 |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JSON Web Token (JWT) |
| Password Security | bcryptjs |
| Code Quality | Oxlint |
| Development Assistant | Code0 VS Code Extension |
| Version Control | Git and GitHub |

---

## 3. Project Architecture

```text
IncidentDesk/
│
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   └── ...
│   ├── index.html
│   └── package.json
│
├── server/
│   ├── middleware/
│   │   └── authMiddleware.js
│   │
│   ├── models/
│   │   ├── Incident.js
│   │   └── User.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── incidentRoutes.js
│   │
│   ├── server.js
│   └── package.json
│
├── docs/
│   └── CODE0_DEVELOPMENT_REPORT.md
├── screenshots/
└── README.md

The frontend talks to `http://localhost:5000` by default. To use a different backend, copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

```

### Architecture Overview

The application follows a client-server architecture.

**Frontend – React.js**
- Displays the user interface and dashboard.
- Handles user interactions and incident management workflows.
- Communicates with backend REST APIs.

**Backend – Node.js and Express.js**
- Handles HTTP requests and responses.
- Implements authentication and authorization.
- Validates incoming requests.
- Performs incident management operations.

**Database – MongoDB**
- Stores user and incident information.
- Uses Mongoose schemas and models.
- Associates incidents with their respective owners.

### Application Workflow

1. A user registers or logs in.
2. The backend validates the credentials.
3. A JWT is generated after successful authentication.
4. The frontend uses the token when accessing protected APIs.
5. Authentication middleware verifies the token and identifies the user.
6. Express routes perform the requested incident operation.
7. MongoDB stores or retrieves the corresponding records.
8. Owner-based authorization ensures that users can access only their own incidents.

---

## 4. Installation and Setup

### Prerequisites

- Node.js and npm installed.
- MongoDB Atlas account or local MongoDB installation.
- Git.
- VS Code or another code editor.

### Step 1: Clone the Repository

```bash
git clone https://github.com/RekhaChittaloori/IncidentDesk.git
cd IncidentDesk
```

### Step 2: Configure and Start the Backend

Open a terminal and navigate to the server directory:

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory with these variables:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
```

Replace the placeholders locally with your own MongoDB connection string and a securely generated JWT secret. Keep real values only in your local `server/.env` file. Never commit `.env` files or expose database credentials or JWT secrets in the repository.

Start the backend server:

```bash
npm run dev
```

The backend server runs on:

```text
http://localhost:5000
```

### Step 3: Install and Start the Frontend

Open a second terminal from the project root and navigate to the client directory:

```bash
cd client
npm install
npm run dev
```

Open the local URL displayed in the terminal to access IncidentDesk.

---

## 5. REST API Endpoints

The backend exposes REST APIs for authentication and incident management.

### Authentication APIs

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate an existing user |

### Incident APIs

All incident endpoints require a valid JWT.

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | `/api/incidents` | Create a new incident |
| GET | `/api/incidents` | Retrieve the authenticated user's incidents |
| GET | `/api/incidents/:id` | Retrieve an individual owned incident |
| PUT | `/api/incidents/:id` | Update incident details |
| PUT | `/api/incidents/:id/status` | Update incident status |
| DELETE | `/api/incidents/:id` | Delete an owned incident |

### Authentication Flow

The authentication middleware verifies the JWT and makes the authenticated user's information available to protected routes.

Incident operations use the authenticated user's ID to enforce ownership restrictions.

---

## 6. Testing and Validation

The following checks were recorded during development. The report distinguishes independently verified flows from checks for which no separate test result was recorded.

### Authentication Flow Checks

The following user-facing flows were independently checked:
- User registration.
- Login.
- Logout.
- Session restoration after refreshing the page.

The available records do not establish independent test coverage for every dashboard and incident-management interaction.

### Security Testing – User Ownership

A separate MongoDB test database (`incidentdesk_test`) was used to verify owner-based incident access.

Two independent test accounts were created.

| Test Scenario | Expected Result | Actual Result |
|---|---|---|
| User B lists User A's incidents | No incidents visible | Passed |
| User B retrieves User A's incident | HTTP 404 | Passed |
| User B updates User A's incident | HTTP 404 | Passed |
| User B deletes User A's incident | HTTP 404 | Passed |
| User A retrieves their own incident | Successful response | Passed |
| User A updates their own incident | Successful response | Passed |
| User A deletes their own incident | Successful response | Passed |

**Result:** All seven manual ownership API scenarios passed.

### Development Quality Checks

| Check | Result |
|---|---|
| React production build | Passed |
| Frontend lint | 0 errors, 1 warning |
| Incident model syntax check | Passed |
| Incident routes syntax check | Passed |
| Git diff whitespace check | Passed |

The frontend lint warning relates to a synchronous state update inside a React effect in `App.jsx`. It did not prevent the production build.

**Testing limitation:** API and functional scenarios were manually tested. An automated backend test suite has not yet been implemented. The `test` script in `server/package.json` is currently a placeholder.

---

## 7. AI Development Experience (Code0)

Code0 was used as a development assistant. The initial application and core CRUD functionality existed before Code0 was introduced; Code0 was used afterwards for the four scoped tasks below. Its output was reviewed and checked before being kept. Full details are in the [Code0 Development Report](docs/CODE0_DEVELOPMENT_REPORT.md).

| # | Task | How Code0 helped | What I verified independently | Outcome |
|---|---|---|---|---|
| 1 | Login and registration UI | Generated forms with switching, basic validation, error messages, and responsive styling. | Reviewed in the running app. No separate test record. | Login and registration screens added. |
| 2 | JWT integration and session handling | Stored the token, restored the session on refresh, sent the bearer token on requests, added logout, cleared the session on HTTP 401. | Register, login, logout, and refresh-restores-session checked manually. | Authenticated sessions work. |
| 3 | Dashboard and incident UI redesign | Redesigned the UI as a responsive dashboard with KPI cards, severity chart, filters, and incident actions. | UI reviewed in the browser. No per-interaction test record. | Cohesive dashboard UI. |
| 4 | Owner-scoped incident authorization | Implemented `createdBy` ownership and scoped every query to the logged-in user. | Two accounts tested against `incidentdesk_test`: 7 of 7 scenarios passed. | Users can only access their own incidents. |

---

## 8. Screenshots

### Dashboard

![IncidentDesk dashboard](screenshots/dashboard.png)

### Incident Management

![Incident list and management](screenshots/incidents.png)

### Create an incident

![Create incident form](screenshots/create-incident.png)

### Login

![IncidentDesk login screen](screenshots/login.png)

### Registration

![IncidentDesk registration screen](screenshots/register.png)

---

## 9. Known Limitations

- There is no automated test suite yet; testing was manual (see section 6).
- Status changes are not restricted: an incident can move from any status to any other.
- The assignee is shown in the table, but the UI has no field to set it.
- The `role` field (Admin or User) is stored but not used for authorization yet.
- The JWT is stored in `localStorage`, and auth routes have no rate limiting.
- The frontend is mostly one large component file (`App.jsx`) and has one lint warning.
- The application has not been deployed; it runs locally.

---

## 10. Future Improvements

Potential improvements include:
- Automated backend API testing.
- Improved frontend form validation and error messages.
- Configurable frontend API URL using environment variables.
- Deployment and production configuration.
- Additional incident analytics and reporting.
- Enhanced role-based access control.

---

## 11. Repository

**GitHub Repository:**

https://github.com/RekhaChittaloori/IncidentDesk

---

## Author

**Rekha Chittaloori**

GitHub: https://github.com/RekhaChittaloori

---
