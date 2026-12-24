# PrepPulse — University Student Mock Interview Coach

**CS385FZ Mobile Application Development — Final Project (2026–2027 S1)**
**Maynooth International Engineering College · Group 19**

| Role | Team Member | Student ID | Ownership |
|---|---|---|---|
| **Backend Lead** | Zhu Yucheng (朱誉承) | `832404230` | Java Spring Boot 3 REST APIs, Spring Security (JWT + BCrypt), MySQL 8 schema, `MultipartFile` audio storage & streaming, integration tests |
| **Frontend Lead** | Gu Jiahao (顾家豪) | `832404207` | React Native with Expo (TypeScript), Expo Router navigation, `expo-av` recording & playback, Axios client, UI/UX design |

---

## 1. Project Description

**PrepPulse** is a cross-platform mobile mock-interview coaching application built for computer science and engineering undergraduates preparing for technical internships and team-project oral defenses. Grounded in virtual mock-interview research showing that structured simulated practice improves readiness for real interviews, PrepPulse unites a complete four-stage mobile training loop:

1. **Role-Based Question Bank & Random Draw**: 16 curated prompts across 4 tracks (**Software Engineering**, **Frontend & Mobile**, **Data & AI**, and **Team Project STAR**), search/filter controls, random question draw, and a custom question creation form.
2. **Timed Mock Practice & Voice Recording**: Countdown target presets (`2m` / `3m` / `5m`), collapsible **STAR Cue Guide** (Situation, Task, Action, Result), native microphone recording & local preview playback via `expo-av` (with Web `MediaRecorder` support), and STAR outline notes uploaded via `multipart/form-data`.
3. **4-Dimension Rubric Self-Evaluation**: Audio playback paired with a tactile 1–5 scoring rubric (*STAR Structure*, *Clarity & Pacing*, *Technical Depth*, *Relevance*), written reflection notes, and a **"Share to Peer Feedback Hub"** toggle.
4. **Opt-In Peer Feedback Hub & Progress Dashboard**: Classmates browse shared recordings by track, stream peer audio directly from the backend, and submit structured 4-dimension rubric feedback and constructive comments, while the Profile screen visualizes personal averages and practice history.

---

## 2. Technology Stack

### Frontend (Mobile Client)
- **Framework**: React Native `0.76` with **Expo SDK 52** & **TypeScript**
- **Navigation**: **Expo Router v4** (Bottom Tabs + Stack + Modal routes across 6+ functional screens)
- **Audio Hardware**: **`expo-av`** for native iOS/Android microphone recording & audio playback (with Web Audio / `MediaRecorder` fallback)
- **Networking & Auth Persistence**: **Axios** with Bearer JWT interceptor + **Expo SecureStore** (native keychain/keystore)

### Backend (Server-Side API)
- **Framework**: **Java 17** + **Spring Boot 3.3.5** (`Controller → Service → Repository` layered architecture)
- **Authentication & Security**: **Spring Security 6** + stateless **JWT (JJWT 0.12.6)** + **BCrypt** password hashing
- **Validation & Docs**: **Jakarta Bean Validation (`@Valid`)**, centralized `@RestControllerAdvice` JSON error responses, and **SpringDoc OpenAPI 3 / Swagger UI** (`/swagger-ui.html`)
- **Database & Audio Storage**: **MySQL 8** via **Spring Data JPA / Hibernate** across 4 normalized tables (`users`, `questions`, `practice_sessions`, `peer_feedback`) + zero-config `dev` profile (H2 in MySQL compatibility mode); `AudioStorageService` abstraction persisting `MultipartFile` audio clips and streaming via `/api/audio/{filename}`

See [docs/architecture.md](docs/architecture.md) for the full system architecture & ER diagram, and [docs/api-contract.md](docs/api-contract.md) for all 13 REST endpoints.

---

## 3. Repository Structure

```text
CS385FZ-Group19-PrepPulse/
├── README.md
├── start-dev.ps1                    # One-command Windows dev launcher
├── docs/
│   ├── architecture.md              # Architecture & MySQL ER diagrams (Mermaid)
│   ├── api-contract.md              # REST API reference
│   └── screenshots/                 # Captured screenshots of the running app
├── backend/                         # Java Spring Boot 3 + Maven + MySQL 8
│   ├── pom.xml
│   ├── run-backend.ps1              # Auto-detects JDK 17+ and starts backend
│   ├── sql/schema.sql               # MySQL 8 DDL script
│   └── src/
│       ├── main/java/com/preppulse/ # config, security, entity, repository, dto, service, controller, exception
│       └── test/java/com/preppulse/ # PrepPulseApiIntegrationTest (14-step E2E MockMvc test)
└── frontend/                        # React Native + Expo + TypeScript + Expo Router
    ├── app/                         # (auth)/login, (auth)/register, (tabs)/index, peer-hub, profile,
    │                                # custom-question, practice/[questionId], session/[sessionId]
    └── src/                         # theme, types, services, context, components, utils
```

---

## 4. Installation & Running Instructions

### Prerequisites
- **Java 17+** (e.g., JDK 17 LTS) and **Apache Maven 3.9+**
- **Node.js 18+** (tested on Node 24) and **npm**
- **MySQL 8** (optional if using the zero-config `dev` profile for quick local evaluation)
- **Expo Go** app on iOS/Android (or any modern browser for Expo Web)

### Step 1: Run the Backend (Port `8080`)

#### Option A — Default MySQL 8 Mode
1. Create the schema (or allow Hibernate to auto-create tables via `createDatabaseIfNotExist=true`):
   ```bash
   mysql -u root -p < backend/sql/schema.sql
   ```
2. Set database credentials (optional if using defaults `root`/`root`):
   ```powershell
   $env:DB_USERNAME = "root"
   $env:DB_PASSWORD = "your_mysql_password"
   ```
3. Start Spring Boot 3 with JDK 17:
   ```powershell
   cd backend
   .\run-backend.ps1 -Profile mysql
   ```

#### Option B — Zero-Config Local Demo Mode (H2 MySQL-Compatibility Mode)
```powershell
cd backend
.\run-backend.ps1 -Profile dev
```

On first launch, `DataSeeder` automatically populates:
- **16 curated interview questions** across all 4 tracks
- **2 seeded student accounts** (`alex.chen@preppulse.edu` / `Demo1234!` and `maya.lin@preppulse.edu` / `Demo1234!`)
- **3 public peer practice sessions** with playable sample WAV audio clips

Verify the backend is live:
- Health Check: `http://localhost:8080/api/health`
- Interactive Swagger API Docs: `http://localhost:8080/swagger-ui.html`

#### Run Automated Backend Integration Tests
```powershell
cd backend
# Ensure JAVA_HOME points to JDK 17+
mvn test
```

### Step 2: Run the Frontend (React Native + Expo)

```bash
cd frontend
npm install --legacy-peer-deps
npx expo start
```

- **Phone via Expo Go**: Scan the QR code. `apiClient.ts` automatically detects your Metro host's LAN IP (`http://<LAN-IP>:8080`), or you can override it in `frontend/.env` via `EXPO_PUBLIC_API_URL=http://<your-ip>:8080`.
- **Android Emulator**: Automatically maps to `http://10.0.2.2:8080`.
- **Web Preview**: Press `w` in the Expo terminal or run `npx expo start --web`.

> **Demo Quick Login**: On the Login screen, tap **"Fill Seeded Demo Account (Alex Chen)"** or register your own new student account!

---

## 5. App Screenshots

| Login & Registration | Question Bank & Random Draw | Mock Interview Studio |
| :---: | :---: | :---: |
| ![Login Screen](docs/screenshots/01-login.png) | ![Question Bank](docs/screenshots/02-question-bank.png) | ![Mock Practice](docs/screenshots/03-mock-practice.png) |

| Session Audio & 4-Dimension Rubric | Peer Feedback Hub | Profile & Progress Dashboard |
| :---: | :---: | :---: |
| ![Session Review](docs/screenshots/04-session-self-eval.png) | ![Peer Hub](docs/screenshots/05-peer-hub.png) | ![Profile Dashboard](docs/screenshots/06-profile-dashboard.png) |

### Backend OpenAPI / Swagger Documentation
![Swagger API UI](docs/screenshots/07-swagger-api.png)
