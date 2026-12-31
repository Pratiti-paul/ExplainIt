# ExplainIt — Learn. Explain. Grow.

**Don't just learn it. Explain it.**

ExplainIt is a collaborative learning platform designed to help learners build deeper understanding through structured courses, meaningful discussions, peer knowledge-sharing, and AI-powered assistance.

It brings learning resources, interactive communities, progress tracking, and intelligent support together in one organized workspace.

<p align="center">
  <a href="https://explain-it-dusky.vercel.app">Live Demo</a> ·
  <a href="https://github.com/Pratiti-paul">GitHub</a>
</p>

---

## Overview

Learning becomes more effective when people actively engage with what they study.

ExplainIt provides a structured environment where learners can explore courses, track their progress, ask questions, participate in communities, and use AI assistance to understand challenging concepts.

The platform also provides instructors with dedicated tools to create courses, organize curricula, manage lessons, and monitor learner engagement.

## Key Features

### 1. Structured Learning
- Browse and discover published courses.
- Explore organized course modules and lessons.
- Enroll in courses and track learning progress.
- Access a personalized learning dashboard.

### 2. Instructor Portal
- Dedicated instructor dashboard.
- Create and manage courses.
- Organize courses into modules and lessons.
- Edit curricula and manage publication status.
- Monitor course and student enrollment analytics.
- Role-based access and course ownership protection.

### 3. Ask & Answer
- Create and explore questions.
- Organize discussions using tags.
- Search, filter, and sort questions.
- Submit and vote on answers.
- Accept solutions to highlight helpful explanations.

### 4. Learning Communities
- Discover communities based on subjects and interests.
- Create and join learning communities.
- Participate in focused discussions.
- Manage community membership and moderation.
- Support public community discovery.

### 5. AI Help
- AI-powered concept explanations.
- Step-by-step problem-solving assistance.
- Programming and debugging support.
- Follow-up prompts for deeper understanding.
- Conversation history and chat management.
- Streaming AI responses.

### 6. Authentication and Security
- Secure email and password authentication.
- Password hashing with bcrypt.
- Email verification.
- Password reset with single-use tokens.
- JWT-based session management.
- Database-backed role-based authorization.
- Rate limiting with Upstash Redis.
- Protected student and instructor functionality.

### 7. Recruiter Demo Access
- Dedicated student and instructor demo experiences.
- Sample courses and learning progress.
- Separate demo accounts and permissions.
- Designed to let visitors explore the platform without creating a personal account.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Next.js Route Handlers, Server Actions |
| Database | PostgreSQL, Neon |
| ORM | Prisma |
| Authentication | NextAuth.js, bcryptjs |
| Validation | Zod |
| AI Integration | Groq API |
| AI Model | Configurable Groq-hosted model |
| Email | Resend |
| Rate Limiting | Upstash Redis |
| Deployment | Vercel |

## Architecture

ExplainIt uses a full-stack Next.js architecture.

- The App Router manages application pages and layouts.
- Server Components handle data fetching and rendering.
- Route Handlers and Server Actions manage backend operations.
- Prisma provides database access through PostgreSQL.
- Authentication and authorization protect application resources.
- Upstash Redis provides shared rate limiting across serverless instances.
- External services power AI assistance and transactional emails.

```text
                    ExplainIt
                        |
                 Next.js App Router
                        |
          +-------------+-------------+
          |             |             |
       Student       Instructor     Public
       Portal          Portal       Pages
          |             |             |
          +-------------+-------------+
                        |
               Server Components
               Route Handlers
               Server Actions
                        |
          +-------------+-------------+
          |             |             |
       Neon DB       Groq API      Resend
          |
        Prisma
          |
      PostgreSQL

       Upstash Redis
       Rate Limiting
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Git
- PostgreSQL database (or a Neon account)

You will also need credentials for the external services used by the features you enable.

### 1. Clone the repository

```bash
git clone https://github.com/Pratiti-paul/ExplainIt.git
cd ExplainIt
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a local `.env` file using the example configuration:

```bash
cp .env.example .env
```

Configure the required variables:

```env
# Application
NEXT_PUBLIC_APP_NAME=ExplainIt
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Database
DATABASE_URL=
DIRECT_URL=

# Authentication
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000

# AI
GROQ_API_KEY=
GROQ_MODEL=

# Redis
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Email
RESEND_API_KEY=
EMAIL_FROM=
APP_URL=http://localhost:3000
```

Add demo account variables only if you intend to enable demo access.

**Never commit your `.env` file or expose API keys and database credentials.**

### 4. Set up the database

Apply the existing Prisma migrations:

```bash
npx prisma migrate deploy
```

Generate the Prisma client:

```bash
npx prisma generate
```

Run any project-specific seed scripts only when appropriate for your database environment.

### 5. Start the development server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript types |
| `npm test` | Run automated tests |
| `npx prisma generate` | Generate Prisma Client |
| `npx prisma migrate deploy` | Apply production migrations |

Additional project-specific scripts may be available in `package.json`.

## Security Considerations

ExplainIt incorporates several security measures:

- Passwords are stored as bcrypt hashes.
- Authentication sessions are managed through NextAuth.js.
- Instructor permissions are determined by database roles.
- Course ownership is checked before instructor operations.
- Password reset and verification tokens are hashed and single-use.
- Rate limits protect sensitive authentication and AI endpoints.
- Demo functionality is separated from normal account authentication.

Demo credentials and privileged configuration should always be managed through server-side environment variables.

## Project Status

ExplainIt is deployed on Vercel and is undergoing ongoing improvements, testing, and production-readiness validation.

The platform is being developed with an emphasis on usability, security, responsive design, and maintainable full-stack architecture.

## Future Improvements

- Expanded instructor analytics.
- Richer course authoring tools.
- Enhanced learner recommendations.
- More interactive assessments and quizzes.
- Improved learner achievements and milestones.
- Additional community engagement features.

## Author

**Pratiti Paul**

B.Tech — Computer Science and Artificial Intelligence

- GitHub: [Pratiti-paul](https://github.com/Pratiti-paul)
- Project: [ExplainIt](https://explain-it-dusky.vercel.app)

---

<p align="center">
  <strong>ExplainIt — Don't just learn it. Explain it.</strong>
  <br/>
  Built to make understanding a collaborative habit.
</p>
