<div align="center">

[<img src="docs/banner.svg" alt="Campus Compass: Lost & Found" width="100%">](https://campus-lost-and-found-portal-six.vercel.app)

<br>

**A full-stack lost-and-found portal for university campuses.**<br>
Students report what they lost or found. Administrators confirm matches. Everyone can talk in a live campus chat.

<br>

<a href="https://campus-lost-and-found-portal-six.vercel.app"><b>Live demo</b></a>
&nbsp;·&nbsp;
<a href="#features">Features</a>
&nbsp;·&nbsp;
<a href="#architecture">Architecture</a>
&nbsp;·&nbsp;
<a href="#smart-match">Smart match</a>
&nbsp;·&nbsp;
<a href="#security">Security</a>
&nbsp;·&nbsp;
<a href="#getting-started">Getting started</a>
&nbsp;·&nbsp;
<a href="#cicd-and-deployment">Deployment</a>

<br><br>

<a href="https://github.com/ggJarvis/campus-lost-and-found-portal/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/ggJarvis/campus-lost-and-found-portal/actions/workflows/ci.yml/badge.svg"></a>
<img alt="Live demo" src="https://img.shields.io/badge/demo-live-2ea44f?style=flat-square">
<img alt="Java 17" src="https://img.shields.io/badge/Java-17-ED8B00?style=flat-square&logo=openjdk&logoColor=white">
<img alt="Spring Boot" src="https://img.shields.io/badge/Spring_Boot-6DB33F?style=flat-square&logo=springboot&logoColor=white">
<img alt="React 19" src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB">
<img alt="TiDB Cloud" src="https://img.shields.io/badge/Database-TiDB_Cloud-4479A1?style=flat-square">
<img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white">
<img alt="Vercel" src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white">
<img alt="Render" src="https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=black">
<img alt="GitHub Actions" src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white">

</div>

<br>

> **Note on the live demo:** The BACKEND  runs on a free hosting tier that sleeps when idle. The first request after a quiet period can take up to a minute while it wakes up. If the first sign-in fails, wait a moment and try again.

---

## Overview

Losing something on a large campus usually means a scattered mix of notice boards, group chats and word of mouth. Campus Compass puts it all in one place.

<table>
<tr>
<td width="33%" valign="top">

### Report
Anyone can report a lost or found item in under a minute, with the details that matter: category, colour, brand, location and date.

</td>
<td width="33%" valign="top">

### Match
Administrators see found items that could belong to a lost one, using keyword and phonetic search, and confirm the match with one click.

</td>
<td width="33%" valign="top">

### Reunite
Both reports are marked as resolved. The finder drops the item at the admin office, and the owner collects it, each confirmed with a private code.

</td>
</tr>
</table>

## Features

<table>
<tr>
<td width="50%" valign="top">

#### For students

- Create an account and sign in securely
- Report lost items and found items
- Follow their own reports and see when an item is found or returned
- Personal dashboard with activity and shortcuts
- Edit their name and email, and change their password
- Edit or delete their own reports until they are matched
- See a notification when one of their items is matched
- Reset a forgotten password by email
- Add a photo to a report, shown as a thumbnail with a full-size viewer
- Add a profile photo at registration or from the profile page
- Live chat with other signed-in users, with day separators, grouped messages and quick replies
- See drop-off and collection codes in an **Action needed** card

</td>
<td width="50%" valign="top">

#### For administrators

- Browse every lost and found report, with search and status filters
- Smart match suggestions for each lost item, with a confirmation step
- Review all confirmed matches
- Record drop-off and return by entering the student's code, with a dated history
- Manage student accounts, with their profile photos in the student list
- Compare lost and found item photos side by side before confirming a match
- Analytics dashboard: totals, resolution rate, activity over the last six months, top categories and locations

</td>
</tr>
</table>

**Across the app:** role-based access enforced on the server, responsive layouts for desktop and mobile, clear loading, empty and error states on every page, and an automated build, test and deployment pipeline.

## Screenshots

<table>
<tr>
<td width="50%">
<img src="docs/screenshots/login.png" alt="Sign-in page">
<br><sub><b>Sign in.</b> Split layout with the project pitch and a focused form.</sub>
</td>
<td width="50%">
<img src="docs/screenshots/student-home.png" alt="Student home page">
<br><sub><b>Student home.</b> Quick actions for the most common tasks.</sub>
</td>
</tr>
<tr>
<td width="50%">
<img src="docs/screenshots/report-item.png" alt="Report an item form">
<br><sub><b>Report an item.</b> Validated form with a generated item ID.</sub>
</td>
<td width="50%">
<img src="docs/screenshots/analytics.png" alt="Admin analytics dashboard">
<br><sub><b>Admin analytics.</b> Resolution rate, monthly activity and top locations.</sub>
</td>
</tr>
</table>

## Architecture

<img src="docs/architecture.svg" alt="Architecture: browser, Vercel, Render and TiDB Cloud, plus the GitHub Actions delivery pipeline" width="100%">

**Design decisions**

| Decision | Why |
|---|---|
| The browser only ever talks to the Vercel address. Vercel serves the React app and forwards `/lostfound/*` to the backend through a rewrite. | The session cookie stays first-party, and normal API calls need no cross-origin setup. |
| The backend is deployed from a **prebuilt Docker image**, not built on the host. | Render runs the exact image that CI tested, and a small free instance never has to compile the Java code. |
| Sessions live on the server and every protected endpoint checks them. | The server decides who the caller is and what they may do. The browser is never trusted for identity or role. |
| Chat uses SockJS with STOMP. | SockJS falls back to HTTP streaming or polling when a proxy does not carry WebSockets, so chat still works behind Vercel's rewrites. |
| Phonetic matching runs in Java, not in SQL. | TiDB has no `SOUNDEX()` function, so the matching logic lives in the application and works on any database. |
| Item IDs, owners and starting status are set by the server. | A crafted request cannot overwrite another user's report or create an item that is already resolved. |

## Smart match

Smart match helps an administrator find the found item that belongs to a lost report.

```mermaid
flowchart LR
  A["Lost item<br/>selected"] --> B["Search open<br/>found items"]
  B --> C["Keyword search<br/>partial, case-insensitive"]
  B --> D["Phonetic search<br/>Soundex"]
  C --> E["Merge and<br/>de-duplicate"]
  D --> E
  E --> F["Administrator<br/>confirms a match"]
  F --> G["Both items marked<br/>resolved, match saved"]
```

1. The search runs for the lost item's **name**, **category** and **colour**.
2. For each of those, it checks every unresolved found item by name, colour, brand, location and category.
3. Keyword hits catch partial matches, and phonetic hits catch spelling differences such as "Wildcraft" and "Wildcrft".
4. Results are merged without duplicates. The administrator picks one and confirms it.
5. Confirming marks both items as resolved and stores the match.

## Office handover

```mermaid
flowchart LR
  A["Match confirmed"] --> B["Finder drops item<br/>shows drop-off code"]
  B --> C["Admin confirms<br/>received"]
  C --> D["Owner collects<br/>shows collection code"]
  D --> E["Admin checks ID and<br/>confirms returned"]
```

Each step is stored with its date, time and admin. The return also records which ID was checked.

## Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19 (Create React App), React Router, Axios, React Icons, SockJS and STOMP.js |
| **Backend** | Java 17, Spring Boot, Spring Data JPA, Spring Security (password hashing), Spring WebSocket (STOMP) |
| **Database** | MySQL-compatible: TiDB Cloud in production, MySQL 8 in CI |
| **Build and test** | Maven, npm, Jest and React Testing Library |
| **Delivery** | GitHub Actions, Docker, GitHub Container Registry |
| **Hosting** | Vercel (frontend), Render (backend), TiDB Cloud (database) |

## Security

| Risk | How it is handled |
|---|---|
| Reading data without signing in | Every data endpoint checks the session and answers `401` otherwise |
| Editing another student's report | Only the owner or an admin can edit or delete it, and matched items are locked for students |
| A student using admin features | Roles are checked on the server and answer `403`, so hiding a button in the UI is never the only protection |
| Overwriting someone else's report | The server assigns the item ID, owner and starting status, and never overwrites an existing item |
| Taking over an account by registering it again | Duplicate usernames are rejected, and public sign-ups are always created as students |
| Pretending to be someone else in chat | Chat connections require a session, and the sender name on every message comes from that session |
| Weak password handling | Passwords are stored hashed, must be 8 to 64 characters when set, and changing one from the profile requires the current one |
| Stolen or guessed reset links | Links use a random token, work once and expire after 30 minutes. Only the token's hash is stored |
| Finding out which accounts exist | Forgot password gives the same reply whether or not the account exists |
| Old sessions after a password change | Other sessions are signed out on their next request, and the owner is emailed |
| Access to photos | Item photos are visible to the owner and admins. Profile photos are visible to their owner, admins, and the person they are matched with, who also sees their full name. Uploads must be small JPEG files |
| Someone else collecting an item | Returning needs the owner's private code and an ID check by the admin. Codes are never included in the admin's match list |
| Secrets in the source code | Database credentials and the deploy hook are supplied through environment variables and repository secrets |

## Getting started

### Prerequisites

- Java 17 and Maven
- Node.js 20 and npm
- A MySQL 8 compatible database (or Docker)

### 1. Configure the backend

The backend reads its settings from environment variables:

| Variable | Purpose |
|---|---|
| `SPRING_DATASOURCE_URL` | JDBC URL, for example `jdbc:mysql://HOST:PORT/DATABASE` |
| `SPRING_DATASOURCE_USERNAME` | Database user |
| `SPRING_DATASOURCE_PASSWORD` | Database password |
| `PORT` | Server port (defaults to `9595`) |
| `APP_CORS_ALLOWED_ORIGINS` | Comma-separated list of allowed browser origins (defaults to `http://localhost:3535`) |
| `BREVO_API_KEY` | Brevo API key used to send email |
| `MAIL_SENDER` | Sender address verified in Brevo |
| `APP_URL` | Frontend address used in password reset links, without a trailing `/` (defaults to `http://localhost:3535`) |

Never commit credentials. Set them in your shell or in a local, git-ignored file.

### 2. Run the backend

```bash
cd backend
mvn spring-boot:run
```

### 3. Run the frontend

```bash
cd frontend
npm install
npm start
```

The app opens at `http://localhost:3535`. During local development the frontend must be able to reach `/lostfound` on the backend. Add this line at the top level of `frontend/package.json` **for local use only** and do not commit it:

```json
"proxy": "http://localhost:9595",
```

### Or run everything with Docker Compose

```bash
docker compose up --build
```

See `docker-compose.yml` for the ports and variables it uses.

Email is optional locally. Without `BREVO_API_KEY`, the password reset link is written to the backend log (`docker compose logs backend`). To send real email, put `BREVO_API_KEY` and `MAIL_SENDER` in a git-ignored `.env` file in the project root.

### Creating an administrator

Public sign-ups are always created as students. To make someone an administrator, change their role to `Admin` directly in the database.

## Testing

```bash
# Backend (needs a MySQL database; CI starts MySQL 8 as a service container)
cd backend
mvn test

# Frontend
cd frontend
npm test -- --watchAll=false
```

## CI/CD and deployment

The workflow in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every pull request and on every push to `main`.

| Stage | What it does | Runs on |
|---|---|---|
| **Backend** | Builds with Maven and runs the tests against a MySQL 8 service container | Pull requests and `main` |
| **Frontend** | Installs dependencies, runs the tests and builds the React app | Pull requests and `main` |
| **Docker** | Builds both Docker images to prove they compile | Pull requests and `main` |
| **Publish** | Pushes the images to GitHub Container Registry, then calls the Render deploy hook | `main` only |

| Part | Where it runs | How it deploys |
|---|---|---|
| Frontend | Vercel, with `frontend` as the root directory | Automatically on every push |
| Backend | Render, from the prebuilt image in GitHub Container Registry | The workflow calls a deploy hook |
| Database | TiDB Cloud | Managed service |

**Configuration to know about**

- **GitHub repository secret:** `RENDER_DEPLOY_HOOK_URL`
- **Render environment variables:** the backend variables listed above
- **Vercel:** set `CI=false` so Create React App does not turn lint warnings into build errors, and keep the `/lostfound/*` rewrite in [`frontend/vercel.json`](frontend/vercel.json) pointing at the backend

<details>
<summary><b>API reference</b></summary>

<br>

All endpoints live under `/lostfound`. "Login" means a valid session, and "Admin" means a session with the Admin role. A failed check answers `401` (not signed in) or `403` (not allowed).

| Method and path | Purpose | Access |
|---|---|---|
| `POST /login`, `POST /logout` | Sign in and out | Public |
| `POST /register` | Create a student account | Public |
| `GET /me`, `GET /role`, `GET /user` | Current user details | Login |
| `PUT /profile` | Edit own name and email | Login |
| `PUT /password` | Change own password | Login |
| `POST /forgot-password` | Request a reset link by username | Public |
| `POST /reset-password` | Set a new password with a reset token | Public |
| `GET /student` | List students | Admin |
| `DELETE /login/{username}` | Delete a student | Admin |
| `GET /lost-id`, `GET /found-id` | Preview the next item ID for a form | Login |
| `POST /lost`, `POST /found` | Report an item (ID, owner and status are set by the server) | Login |
| `GET /lost-user`, `GET /found-user` | The caller's own reports | Login |
| `GET /lost`, `GET /found` | Every report | Admin |
| `GET /lost/{id}`, `GET /found/{id}` | One item | Owner or Admin |
| `PUT /lost`, `PUT /found`, `DELETE /lost/{id}`, `DELETE /found/{id}` | Update or delete a report | Owner (unmatched only) or Admin |
| `GET /found-id/{lostItemId}` | Smart match candidates for a lost item | Admin |
| `GET /match`, `POST /match` | List and confirm matches | Admin |
| `GET /match/mine` | The caller's own matches | Login |
| `GET /handover/{code}` | Find the match waiting on a code | Admin |
| `POST /match/{lostId}/{foundId}/received` | Record the finder's drop-off | Admin |
| `POST /match/{lostId}/{foundId}/returned` | Record the return to the owner | Admin |
| `GET /browse` | Open found items reported by others, with limited details | Login |
| `POST /claim`, `GET /claim/mine` | Claim a found item and follow the claim | Login |
| `GET /claim`, `POST /claim/{id}/approve`, `POST /claim/{id}/reject` | Review pending claims | Admin |
| `GET /messages/general` | Campus chat history | Login |
| `GET`, `POST /messages/{lostId}/{foundId}` | Private chat between owner and finder | The two matched users |
| `GET /messages/{lostId}/{foundId}/photo` | The other person's profile photo | The two matched users |
| `GET /photo/{itemId}` | View an item photo | Owner or Admin |
| `PUT`, `DELETE /photo/{itemId}` | Add, replace or remove an item photo | Owner (unmatched only) or Admin |
| `GET`, `PUT`, `DELETE /profile-photo` | The caller's own profile photo | Login |
| `GET /profile-photo/{username}` | View a user's profile photo | Admin |
| `/ws` (SockJS and STOMP) | Live chat | Login |

</details>

<details>
<summary><b>Project structure</b></summary>

<br>

```
.
├── backend/                     Spring Boot API (Java 17, Maven)
│   └── src/main/java/com/infosys/lostFoundApplication/
│       ├── bean/                JPA entities and DTOs
│       ├── config/              Security, CORS and WebSocket configuration
│       ├── controller/          REST and WebSocket controllers
│       ├── dao/                 Repositories and data-access classes
│       └── service/             Business logic
├── frontend/                    React app (Create React App)
│   ├── src/Components/          Pages: login, items, chat, profile and menus
│   ├── src/Services/            API calls (Axios)
│   └── vercel.json              Rewrites for Vercel
├── docs/                        README graphics and screenshots
├── .github/workflows/ci.yml     CI and deployment pipeline
└── docker-compose*.yml          Local and production compose files
```

</details>

## Known limitations

- The free hosting tier sleeps when idle, so the first request after a quiet period is slow.
- Sessions are kept in the backend's memory, so every backend restart signs users out.
- Email addresses are not verified, so a mistyped one will not receive reset links.
- Email sent from a free mailbox address may land in spam.
- Private messages refresh every few seconds and have no unread badge.
- Photos are stored in the database, so they count towards its storage limit.

## Roadmap

- [x] Role-based accounts for students and administrators
- [x] Lost and found reporting with smart match and confirmation
- [x] Admin analytics dashboard
- [x] Live campus chat
- [x] Profile settings: edit details and change password
- [x] Automated testing, container builds and deployment
- [x] Forgot password by email
- [x] Notifications when an item is matched
- [x] Edit and delete for a user's own reports
- [x] Sign out other sessions on password change
- [x] Photos on item reports, compared side by side when matching
- [x] Profile photos
- [x] Office handover tracking with codes
- [ ] Persistent sessions that survive restarts
- [ ] Login attempt limits

---

<div align="center">

Built by [ggJarvis](https://github.com/ggJarvis)

<sub>Campus Compass · Lost &amp; Found</sub>

</div>