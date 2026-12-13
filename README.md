# IncidentDesk – Incident Management System

IncidentDesk is a full-stack incident management application built using the MERN stack. It helps users create, track, update, and manage incidents through a dashboard.

The application provides authentication, incident management operations, status tracking, and user-specific incident access.

## Features

### Authentication
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected incident management APIs.

### Incident Management
- Create new incidents.
- View and search incidents.
- Update incident details.
- Change incident status.
- Delete incidents.
- Track incident severity and assigned users.

### Dashboard
- Incident overview and summary statistics.
- Severity distribution.
- Recent incidents.
- Incident filtering and search.

### Security
- Authenticated API access.
- Owner-based incident access control.
- Users can access and manage only their own incidents.
- Server-side validation and error handling.

## Technologies Used

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Development tools | VS Code, Code0 |
| Code quality | Oxlint |

## Project Architecture

```text
IncidentDesk/
│
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   └── ...
│   ├── package.json
│   └── index.html
│
├── server/
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── Incident.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── incidentRoutes.js
│   ├── server.js
│   └── package.json
│
└── .gitignore
```

The React frontend communicates with the Express backend through REST APIs. The backend handles authentication, validates requests, and interacts with MongoDB through Mongoose.

## Application Workflow

1. A user registers or logs in.
2. The backend validates credentials and issues a JWT.
3. The frontend uses the authentication token when accessing protected APIs.
4. Express middleware verifies the token and identifies the authenticated user.
5. Incident operations are performed through REST APIs.
6. MongoDB stores incident records, including their owner.
7. The backend restricts incident access to the authenticated owner.

## Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or local MongoDB installation
- Git

### 1. Clone the repository

```bash
git clone https://github.com/RekhaChittaloori/IncidentDesk.git
cd IncidentDesk
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
```

Use your own MongoDB connection string and a securely generated JWT secret. Never commit `.env` files or expose credentials.

### 3. Start the backend

```bash
npm run dev
```

The backend runs on port 5000.

### 4. Configure the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Vite starts the frontend development server. Open the local URL displayed in the terminal.

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |

### Incidents

All incident endpoints require a valid JWT.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/incidents` | Create an incident |
| GET | `/api/incidents` | List the authenticated user's incidents |
| GET | `/api/incidents/:id` | Retrieve an owned incident |
| PUT | `/api/incidents/:id` | Update incident details |
| PUT | `/api/incidents/:id/status` | Update incident status |
| DELETE | `/api/incidents/:id` | Delete an owned incident |

## Testing and Validation

The following manual API scenarios were verified using two separate test accounts and an isolated MongoDB test database:

- A user cannot view another user's incidents.
- A user cannot retrieve another user's incident by ID.
- A user cannot update another user's incident.
- A user cannot delete another user's incident.
- The incident owner can retrieve, update, and delete their own incident.

### Development checks

- Frontend production build: Passed.
- Frontend lint: Zero errors and one React warning.
- Backend JavaScript syntax checks: Passed.
- Git diff whitespace check: Passed.

**Testing limitation:** The ownership scenarios were verified manually using PowerShell API requests. An automated backend test suite has not yet been implemented.

## AI-Assisted Development Experience

AI assistance was used during development to explore implementation approaches, understand unfamiliar concepts, troubleshoot errors, and review code changes.

The Code0 VS Code extension was used as part of the development workflow. The following activities should be completed with specific details of the actual tasks performed.

| Development activity | Code0 contribution | Independent verification | Outcome |
|---|---|---|---|
| 1. Incident ownership security | Assisted with adding owner-based access control to the incident model and API routes. | Reviewed the code changes and tested access using two separate accounts. | Ownership isolation verified. |
| 2. [Add actual Code0 task] | [Describe assistance received.] | [Describe how you checked it.] | [Actual result.] |
| 3. [Add actual Code0 task] | [Describe assistance received.] | [Describe how you checked it.] | [Actual result.] |

## Screenshots and Demo

Add screenshots of:
- Login and registration.
- Main dashboard.
- Incident listing and filters.
- Create/edit incident workflow.

Demo: [Add demo link if available]

## Future Improvements

- Automated backend API tests.
- Improved form validation and error feedback.
- Configurable frontend API URL.
- Deployment and production configuration.
- Additional incident reporting and analytics.

## Repository

GitHub: https://github.com/RekhaChittaloori/IncidentDesk
