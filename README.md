# Academia–Industry–Government Collaboration Platform

## Vision
A platform that bridges academia, industry, and government through problem-based project development. Students solve real-world problems posted by industry and government partners, guided by mentors, with full lifecycle tracking from problem posting to outcome evaluation and public showcase.

## Core Modules
1. **Problem Repository:** Where real-world problems are posted by verified partners.
2. **Project Allocation:** Where students form teams and apply to solve problems, assisted by an AI match score.
3. **Mentor Collaboration:** Dedicated project workspaces with chat, files, and kanban boards.
4. **Progress Tracking:** Automated timeline generation, milestone tracking, and risk flagging.
5. **Outcome Evaluation:** Structured evaluations by mentors and partners, plus originality checks.
6. **Innovation Showcase:** A public gallery of high-quality completed projects.

## Architecture Overview
- **Frontend**: React (Vite), Tailwind CSS, React Router, Context API
- **Backend**: Node.js, Express, Socket.io
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Hybrid Architecture (Firebase + PostgreSQL)
  - **Firebase Auth** handles credential security (passwords) and issues JWT tokens.
  - **PostgreSQL** stores custom user profiles, roles, and relationships.
  - **The Bridge**: The frontend logs into Firebase, gets a token, and calls the backend `/api/auth/sync` route to register or fetch the user's Postgres profile.
- **Real-time:** Socket.io for live chat and notifications
- **Project Structure:** Monorepo with `/client` and `/server`

## Getting Started for Contributors

### Prerequisites
- Node.js (v18+)
- PostgreSQL (v14+)
- **Firebase Project** (Required for authentication)

### 1. Setup Firebase Authentication
1. Go to the [Firebase Console](https://console.firebase.google.com/) and click **"Add Project"**.
2. Once the project is created, navigate to **Authentication** in the left sidebar and click **"Get Started"**.
3. Under the **Sign-in method** tab, enable **Email/Password**.
4. Go to **Project Settings** (the gear icon at the top left) -> **General**.
5. Scroll down to "Your apps" and add a **Web App** (the `</>` icon). Register it.
6. Copy the Firebase config object provided — you will need the `apiKey`, `authDomain`, `projectId`, etc. for your frontend `.env` file.
7. Next, go to the **Service Accounts** tab in Project Settings.
8. Click **"Generate new private key"**. This will download a `.json` file containing your Admin credentials. You will need this for your backend `.env` file.

### 2. Clone the Repository
```bash
git clone https://github.com/KunalK2007/synergybridge.git
cd synergybridge
```

### 3. Environment Variables
The project uses environment variables in both the `client` and `server` directories.
Copy the `.env.example` templates to create your local `.env` files:

```bash
# Server env setup
cd server
cp .env.example .env

# Client env setup (in a new terminal)
cd ../client
cp .env.example .env
```
Fill in `.env` in both folders with your local values. (Dummy/placeholder values are provided in the templates).

### 3. Install Dependencies
Install dependencies for both the frontend and backend:
```bash
# In the server directory:
npm install

# In the client directory:
npm install
```

### 4. Database Setup & Seeding (Prisma)
Ensure you have PostgreSQL running locally (the default URL in `.env` assumes `localhost:5432`). Then, run the Prisma migrations and seed the database with demo data:
```bash
cd server
npx prisma migrate dev
npx prisma db seed
```
*(This will populate the database with test users, problems, and projects).*

### 5. Start Development Servers
You will need two terminals running concurrently:

**Terminal 1 (Backend):**
```bash
cd server
npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd client
npm run dev
```
The app should now be running locally at `http://localhost:5173`.
