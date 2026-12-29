# UNFAZED – Therapy & Mental Wellness Platform

**UNFAZED** is a full-stack therapy and mental wellness platform designed to connect therapists with clients through a secure and convenient digital experience.

The platform provides tools for therapists to manage their practice and tools for clients to discover therapists, book sessions, manage packages, make payments, and communicate online.

---

## Live Deployment

| Service | URL |
|---|---|
| Frontend (Vercel) | https://unfazed-webapp-major-project.vercel.app |
| Backend (Render) | https://unfazed-webapp-major-project.onrender.com |
| API Base URL | https://unfazed-webapp-major-project.onrender.com/api |
| Backend Health Check | https://unfazed-webapp-major-project.onrender.com/api/health |

**Frontend Hosting:** Vercel  
**Backend Hosting:** Render  
**Database:** MongoDB Atlas

---

## Features

### Therapist Portal
- Therapist registration and login.
- Therapist profile and public profile page.
- Dashboard for managing therapy sessions.
- Appointment scheduling and availability management.
- Client management (CRM).
- Session notes and clinical documentation.
- Service and session package management.
- Subscription management.
- Payment and invoice management.
- Notifications for important booking and session updates.
- Real-time chat with clients.

### Client Portal
- Client registration with email verification.
- Secure login and profile management.
- Browse therapist profiles and available services.
- View available session slots.
- Book therapy sessions.
- Purchase and manage session packages.
- Save packages for later.
- Online payment integration.
- View booking history and invoices.
- Receive notifications.
- Real-time chat with therapists.

### Additional Capabilities
- Role-based authentication.
- JWT-based authorization.
- Real-time communication using Socket.IO.
- Therapist-specific scheduling and timezone support.
- Package session usage tracking.
- PDF invoice generation.
- Payment verification and webhook handling.

---

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Real-time Communication | Socket.IO |
| Payments | Razorpay |
| API Communication | Axios |
| Development Tools | VS Code, Git, GitHub |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |

---

## Project Structure

```text
UNFAZED/
│
├── unfazed-backend/
│   ├── config/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── sockets/
│   │   └── utils/
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── server.js
│
├── unfazed-frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   └── ...
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

---

## Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/)
- npm (included with Node.js)
- [MongoDB](https://www.mongodb.com/)
- [Git](https://git-scm.com/)

---

## Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Lakshya-Vijayy/Unfazed-webapp-Major-Project-.git
```

Navigate into the project:

```bash
cd Unfazed-webapp-Major-Project-
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd unfazed-backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file using `.env.example` as a reference.

Configure the required environment variables, including:

- MongoDB connection string.
- JWT secret.
- Frontend URL / allowed CORS origins.
- Razorpay credentials and webhook secret.
- Email service credentials.

Start the backend:

```bash
npm run dev
```

The backend runs locally on:

```text
http://localhost:5000
```

Health-check endpoint:

```text
http://localhost:5000/api/health
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd unfazed-frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file using `.env.example` as a reference.

Configure the frontend API URL:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

The frontend will be available at the local URL displayed by Vite, usually:

```text
http://localhost:5173
```

---

## Production Environment Configuration

### Frontend – Vercel

Configure the following environment variable in Vercel:

```env
VITE_API_BASE_URL=https://unfazed-webapp-major-project.onrender.com/api
```

### Backend – Render

Configure the following environment variable in Render:

```env
CLIENT_URL=https://unfazed-webapp-major-project.vercel.app
NODE_ENV=production
```

Other backend environment variables, including MongoDB, JWT, Razorpay, and SMTP credentials, must also be configured in Render.

After changing frontend environment variables, redeploy the frontend so the updated configuration is included in the build.

---

## Running the Application

Run the backend and frontend in separate terminals.

| Application | Development command |
|---|---|
| Backend | `npm run dev` |
| Frontend | `npm run dev` |

Make sure MongoDB is accessible and the environment variables are configured before starting the application.

---

## Security

UNFAZED uses authentication, authorization, and protected API routes to help safeguard platform access.

- Password hashing.
- JWT-based authentication.
- Role-based access control.
- Environment-based secret management.
- Payment verification.
- Protected therapist and client resources.

The application should undergo appropriate security, privacy, and compliance reviews before handling real client information.

---

## Future Scope

Potential future enhancements include:

- Video consultation integration.
- Advanced analytics for therapists.
- Improved client engagement tools.
- Additional subscription and payment options.
- Enhanced reporting and practice-management features.

---

## Author

**Lakshya Vijay**

B.Tech – Computer Science and Engineering

GitHub: [Lakshya-Vijayy](https://github.com/Lakshya-Vijayy)

---

## License

This project is currently developed for educational and project purposes. Add a formal open-source license before permitting reuse or redistribution.

---

**UNFAZED – Making mental wellness more accessible through technology.**