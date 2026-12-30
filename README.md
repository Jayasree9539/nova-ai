# NOVA AI — Full-Stack AI Chatbot

> A full-stack conversational AI application built with Next.js, TypeScript, Google Gemini, MongoDB Atlas, and custom JWT-based authentication.

**Live demo:** `ADD_YOUR_VERCEL_URL_HERE`  
**GitHub repository:** `ADD_YOUR_GITHUB_REPOSITORY_URL_HERE`

NOVA AI is a portfolio project demonstrating how a modern web application can combine an interactive chat interface, server-side AI integration, persistent conversation storage, and authenticated, user-specific access.

> **Project status:** The local application has successfully returned HTTP 200 from the Gemini chat route and MongoDB chat APIs in the development terminal. Registration, login, session, ownership, rate-limit, production build, and deployment still need a complete end-to-end verification. Do not describe the application as production-ready until the checklist below has passed.

---

## 1. Features

### Chat experience
- Chat interface with a welcome screen and suggested prompt cards.
- Streaming assistant responses from Google Gemini.
- Start a new conversation.
- Load and continue saved conversations.
- Search conversations by title in the sidebar.
- Edit a previous user message and regenerate the assistant response.
- Delete a conversation.
- Dark and light theme support.
- Sidebar show/hide control.

### Accounts and security
- User registration with name, email, and password.
- Password hashing with `bcryptjs` before storing credentials.
- Login password verification with `bcryptjs.compare`.
- Signed JWT session using `jose` and the HS256 algorithm.
- Session stored in an HttpOnly cookie named `nova_session`.
- Seven-day session expiry.
- Logout by deleting the session cookie.
- Server-side session verification.
- Chat ownership through a `userId` reference in each chat document.
- Authorization checks in conversation APIs.
- Server-side Gemini API key; it must never be sent to the browser.
- MongoDB-backed rate-limit records for selected endpoints.
- Same-origin checks for state-changing requests.

**Security caveat:** The code has been developed iteratively. Review and test every security control, especially rate-limit behavior behind the production hosting proxy, registration/login abuse controls, request-origin checks, session revocation, and the database network allow-list before public launch.

---

## 2. Technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | Next.js App Router | Pages, routing, and application structure |
| UI | React + TypeScript | Reusable and typed UI components |
| Styling | Tailwind CSS | Responsive layout and themes |
| Icons | Lucide React | Interface icons |
| AI provider | Google Gemini API | Generate assistant responses |
| Gemini SDK | `@google/genai` | Call Gemini from server-side code |
| Backend | Next.js Route Handlers | Chat, authentication, and data APIs |
| Database | MongoDB Atlas | Users, conversations, and rate-limit records |
| ODM | Mongoose | MongoDB schemas, models, and queries |
| Password security | `bcryptjs` | Password hashing and verification |
| Session signing | `jose` | Sign and verify session JWTs |
| Package manager | pnpm | Dependency management |
| Source control | Git + GitHub | Version history and collaboration |
| Hosting target | Vercel | Next.js hosting and Git deployments |

---

## 3. High-level architecture

```text
Browser (Next.js / React UI)
        |
        | same-origin HTTP requests + HttpOnly session cookie
        v
Next.js Route Handlers
        |
        +---- Authentication / Session
        |       +---- jose verifies signed session
        |       +---- MongoDB loads the current user
        |
        +---- Chat API
        |       +---- validates session and request
        |       +---- checks rate limit
        |       +---- calls Gemini from the server
        |       +---- streams text to the browser
        |
        +---- Conversation API
                +---- checks session
                +---- checks chat ownership (userId)
                +---- reads / creates / updates / deletes chats
                        |
                        v
                   MongoDB Atlas

Gemini API key remains on the server in environment variables.
```

### New message flow
1. The user submits a message in `ChatWindow`.
2. The frontend creates a conversation through `POST /api/chats` if no conversation is active, or updates the existing conversation.
3. The frontend sends recent conversation messages to `POST /api/chat`.
4. The server verifies the session and applies its configured usage limit.
5. The server calls Gemini using `@google/genai` and streams text chunks to the browser.
6. The frontend displays the streamed response.
7. The frontend saves the final user/assistant message list through `PATCH /api/chats/[id]`.

### Edit message flow
1. The user selects Edit on one of their messages.
2. The edited message replaces the original message.
3. Messages after the edited message are removed because they were based on the earlier prompt.
4. The edited history is saved.
5. Gemini generates a new response using the edited history.
6. The new response is saved to MongoDB.

---

## 4. Project structure

The exact tree may contain additional UI components. The key files are:

```text
nova-ai/
├── .env.example
├── .env.local                 # local secrets; never commit
├── .gitignore
├── package.json
├── pnpm-lock.yaml
├── next.config.ts
├── README.md
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── auth/
    │   │   │   ├── register/route.ts
    │   │   │   ├── login/route.ts
    │   │   │   ├── logout/route.ts
    │   │   │   └── me/route.ts
    │   │   ├── chat/route.ts
    │   │   └── chats/
    │   │       ├── route.ts
    │   │       └── [id]/route.ts
    │   ├── login/page.tsx
    │   ├── register/page.tsx
    │   ├── page.tsx
    │   ├── layout.tsx
    │   └── globals.css
    ├── components/
    │   ├── auth/AuthForm.tsx
    │   ├── chats/
    │   │   ├── ChatWindow.tsx
    │   │   ├── ChatInput.tsx
    │   │   ├── MessageBubble.tsx
    │   │   └── PromptCards.tsx
    │   ├── layout/
    │   │   ├── Sidebar.tsx
    │   │   └── HomeClient.tsx
    │   └── ui/
    │       ├── ThemeProvider.tsx
    │       └── ThemeToggle.tsx
    ├── lib/
    │   ├── mongodb.ts
    │   ├── auth.ts
    │   ├── current-user.ts
    │   ├── security.ts
    │   └── rate-limit.ts
    └── models/
        ├── User.ts
        ├── Chat.ts
        └── RateLimit.ts
```

If your actual filenames differ slightly (for example, `TheamToggle.tsx`), update the documentation tree to match the final repository before publishing.

---

## 5. Data models

### User

| Field | Type | Purpose |
|---|---|---|
| `name` | String | Display name |
| `email` | String | Normalized, unique login email |
| `passwordHash` | String | bcrypt hash; excluded from normal queries |
| `createdAt` | Date | Account creation timestamp |
| `updatedAt` | Date | Last update timestamp |

Passwords are never intended to be stored in plain text. Registration hashes the password; login compares the entered password with the stored hash.

### Chat

| Field | Type | Purpose |
|---|---|---|
| `userId` | ObjectId reference to User | Conversation owner |
| `title` | String | Conversation title, initially derived from the first user message |
| `messages` | Array | Conversation messages |
| `messages[].role` | `user` or `assistant` | Message speaker |
| `messages[].content` | String | Message body |
| `createdAt` | Date | Creation timestamp |
| `updatedAt` | Date | Last update timestamp |

### RateLimit

| Field | Type | Purpose |
|---|---|---|
| `key` | String | Rate-limit bucket identifier |
| `windowStart` | Number | Start of fixed time window |
| `count` | Number | Requests counted in that window |
| `expiresAt` | Date | TTL cleanup timestamp |

Older chat documents created before the `userId` field was introduced do not automatically belong to a registered user. They should remain inaccessible until explicitly and safely migrated by an administrator.

---

## 6. API reference

All endpoints are implemented as Next.js Route Handlers. Protected endpoints require the `nova_session` cookie.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `POST` | `/api/auth/register` | Create account and session | Public, rate-limited |
| `POST` | `/api/auth/login` | Verify credentials and create session | Public, rate-limited |
| `POST` | `/api/auth/logout` | Delete session cookie | Authenticated session recommended |
| `GET` | `/api/auth/me` | Return current user profile | Authenticated |
| `POST` | `/api/chat` | Generate streamed Gemini response | Authenticated, rate-limited |
| `GET` | `/api/chats` | List current user's conversations | Authenticated |
| `POST` | `/api/chats` | Create a conversation for current user | Authenticated, same-origin and rate-limited |
| `GET` | `/api/chats/[id]` | Load an owned conversation | Authenticated, owner only |
| `PATCH` | `/api/chats/[id]` | Update an owned conversation | Authenticated, same-origin, owner only, rate-limited |
| `DELETE` | `/api/chats/[id]` | Delete an owned conversation | Authenticated, same-origin, owner only, rate-limited |

### Typical status codes
- `200`: request succeeded.
- `201`: resource created.
- `400`: invalid input.
- `401`: missing or invalid session.
- `403`: invalid request origin / forbidden operation.
- `404`: requested conversation not found for this user.
- `409`: duplicate registration email.
- `429`: request limit exceeded.
- `500`: unexpected server error.

---

## 7. Authentication and authorization

NOVA AI uses custom JWT-based session authentication:

1. Registration validates name, email, and password.
2. `bcryptjs` hashes the password (configured with 12 salt rounds).
3. MongoDB stores the user profile and password hash.
4. `jose` signs a JWT using HS256 and the server-side `AUTH_SECRET`.
5. The JWT is stored in the `nova_session` cookie with `HttpOnly`, `SameSite=Lax`, `Path=/`, a seven-day expiry, and `Secure` in production.
6. `verifySession()` validates the cookie signature and expiry.
7. `getCurrentUser()` validates the user ID and loads the user from MongoDB.
8. Conversation queries include both the conversation ID and authenticated `userId`.

**Important:** Authentication confirms who the user is. Authorization checks whether that user is allowed to access the requested conversation. Both checks are needed.

---

## 8. Local setup

### Prerequisites
- Node.js version supported by the installed Next.js release.
- pnpm.
- MongoDB Atlas account and a database user with permissions limited to the `nova_ai` database where practical.
- Google AI Studio / Gemini API key.

### Install dependencies

```bash
pnpm install
```

### Environment variables

Create `.env.local` in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@YOUR_CLUSTER.mongodb.net/nova_ai?retryWrites=true&w=majority
AUTH_SECRET=your_long_random_secret
```

Generate a session secret locally, for example:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Do not share or commit `.env.local`. If a real key or password has ever been committed or exposed, rotate it immediately.

Create `.env.example` with names only:

```env
GEMINI_API_KEY=
MONGODB_URI=
AUTH_SECRET=
```

### Run locally

```bash
pnpm dev
```

Open `http://localhost:3000`.

### Production build

```bash
pnpm build
```

Run this before pushing a release. Also run the project's lint/type-check scripts if they exist in `package.json`.

---

## 9. Git and GitHub workflow

Check `.gitignore` includes at least:

```gitignore
node_modules/
.next/
out/
build/
.vercel/
.env*
!.env.example
*.log
```

Check secrets are ignored:

```bash
git check-ignore -v .env.local
```

Inspect staged files before every commit:

```bash
git status
git diff --cached
```

First upload (only if Git has not already been initialized):

```bash
git init
git branch -M main
git add .
git status
git commit -m "Initial commit: NOVA AI"
git remote add origin https://github.com/YOUR-USERNAME/nova-ai.git
git push -u origin main
```

If `origin` already exists, inspect it with `git remote -v` and update it with `git remote set-url origin ...` rather than adding a second remote.

Future updates:

```bash
git add .
git commit -m "Describe the change"
git push
```

Never commit `.env.local`, API keys, database passwords, JWT secrets, or real user data.

---

## 10. Vercel deployment

1. Push the project to GitHub.
2. Sign in to Vercel and import the repository.
3. Let Vercel detect the Next.js framework and use the project root as the root directory.
4. Add the following environment variables in Vercel Project Settings → Environment Variables:
   - `GEMINI_API_KEY`
   - `MONGODB_URI`
   - `AUTH_SECRET`
5. Use a newly generated production `AUTH_SECRET`; do not reuse a development secret.
6. Set variables for the appropriate Production and Preview environments.
7. Deploy and inspect build and runtime logs.
8. Test registration, login, logout, Gemini responses, chat persistence, and cross-user isolation on the deployed URL.

Vercel can create deployments from a connected Git repository; pushes to the production branch normally update the production deployment, while other branches can produce preview deployments. See the official Vercel deployment and environment documentation in the references below.

### MongoDB Atlas networking

Atlas accepts connections only from configured IP access-list entries. A local development IP entry does not automatically represent Vercel's outbound address. Choose a production network-access strategy compatible with your Vercel plan and Atlas setup. Avoid `0.0.0.0/0` unless you consciously accept the exposure and have applied compensating controls, such as a dedicated least-privilege database user and strong credentials.

---

## 11. Security and production-readiness checklist

Do not treat the project as production-ready until all items are verified.

### Authentication
- [ ] Registration rejects invalid data and duplicate email addresses.
- [ ] Password hashes are stored; plain passwords are never stored or logged.
- [ ] Login rejects incorrect passwords with a generic error.
- [ ] Session cookie is HttpOnly, Secure in production, SameSite=Lax, and expires as expected.
- [ ] Logout removes the session cookie.
- [ ] Expired or malformed JWTs are rejected.
- [ ] The main dashboard redirects unauthenticated users server-side.

### Authorization and data isolation
- [ ] Every read, update, and delete query for a chat includes both `_id` and the authenticated `userId`.
- [ ] A second account cannot read, modify, or delete the first account's conversation.
- [ ] Old chat documents without `userId` are not exposed.
- [ ] User responses never include `passwordHash`.

### API abuse protection
- [ ] Gemini route requires an authenticated session.
- [ ] Gemini API key is server-only and never appears in browser bundles or client responses.
- [ ] Rate limiting is tested under parallel requests and in the deployed environment.
- [ ] Proxy-supplied IP headers are trusted only when set by the hosting platform; do not rely blindly on client-provided forwarding headers.
- [ ] Request origin checks are applied to state-changing cookie-authenticated routes.
- [ ] Request body sizes and message counts are bounded.
- [ ] Gemini quotas, billing alerts, and usage limits are reviewed.

### Deployment and operations
- [ ] `.env.local` is ignored by Git.
- [ ] Git history contains no credentials or secrets.
- [ ] Production secrets differ from development secrets.
- [ ] MongoDB database user has only required privileges.
- [ ] MongoDB Atlas IP/network access is configured intentionally.
- [ ] Build, lint, type-check, and core manual tests pass.
- [ ] Error logs do not include passwords, JWTs, cookies, API keys, or full database connection strings.
- [ ] A backup/recovery approach exists for persisted user data.

**Additional hardening recommended before real public users:** email verification, password reset, account/session revocation, a tested CSRF strategy, stronger abuse detection, and a formal review of the rate limiter and proxy trust configuration.

---

## 12. Manual test plan

Use two separate browser profiles (for example, normal Chrome and Incognito) and register two test accounts.

| Test | Expected outcome |
|---|---|
| Visit dashboard while logged out | Redirect to `/login` |
| Register account A | User created and session issued |
| Login with wrong password | `401` and no session |
| Login as account A | Dashboard opens |
| Create a chat as A | `201`; chat has A's `userId` |
| Send a Gemini prompt | Streamed response; final conversation saved |
| Edit an earlier prompt | Later messages removed; new response saved |
| Refresh and reopen chat | Conversation reloads |
| Register/login account B | B has a separate session |
| List chats as B | Only B's conversations returned |
| Request A's chat ID as B | `404` |
| Try a protected API while logged out | `401` |
| Exceed configured request limit | `429` with `Retry-After` |
| Logout | Redirect to login; session no longer valid |

---

## 13. Known limitations / future improvements

- No email verification or password reset flow has been documented as implemented.
- No social login provider is configured.
- No file/image upload feature is included in the described MVP.
- No admin dashboard or usage analytics is included.
- Chat titles are initially derived from the first user prompt; a title-generation or rename feature can be added later.
- Existing conversations created before adding `userId` require a deliberate migration if they need to be retained for an account.
- Rate limiting and origin checks require production testing; they are not a substitute for monitoring, provider quota controls, and security review.

---

## 15. Official references

- [Next.js Authentication Guide](https://nextjs.org/docs/app/guides/authentication)
- [Next.js Production Checklist](https://nextjs.org/docs/app/guides/production-checklist)
- [Vercel: Deploying Git Repositories](https://vercel.com/docs/git)
- [Vercel: Environment Variables](https://vercel.com/docs/environment-variables)
- [Vercel: Next.js Framework](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [Google Gemini API — Getting Started](https://ai.google.dev/gemini-api/docs/get-started)
- [MongoDB Atlas — IP Access List](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
---
