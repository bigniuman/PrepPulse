# PrepPulse REST API Contract

Base URL (local development): `http://localhost:8080`
Interactive OpenAPI Docs: `http://localhost:8080/swagger-ui.html`

## Authentication
All protected endpoints require `Authorization: Bearer <jwt_token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new user (`username`, `email`, `password`, `targetRole`) and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate with `email` and `password`, returning JWT and user profile |
| `GET` | `/api/auth/me` | Bearer | Return currently authenticated user profile |

## Question Bank

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/questions` | Bearer | List questions with optional `roleCategory` and `search` query filters |
| `GET` | `/api/questions/random` | Bearer | Draw a random question, optionally filtered by `roleCategory` |
| `GET` | `/api/questions/{id}` | Bearer | Fetch single question detail with STAR cue hints |
| `POST` | `/api/questions` | Bearer | Create a custom interview question (`@Valid` validated) |
| `DELETE` | `/api/questions/{id}` | Bearer | Delete a custom question created by the current user |

## Practice Sessions & Audio

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/sessions` | Bearer | Create a practice session via `multipart/form-data` (`questionId`, `durationSec`, `starNotes`, optional `audio` file) |
| `GET` | `/api/sessions` | Bearer | List current user's practice history (`scope=mine`) or shared peer attempts (`scope=public`, optional `roleCategory`) |
| `GET` | `/api/sessions/{id}` | Bearer | Get full session detail (accessible to owner or anyone when `isPublic=true`) |
| `PATCH` | `/api/sessions/{id}/self-eval` | Bearer | Submit 4-dimension self-rubric (1–5), `selfReflection`, and `isPublic` share toggle |
| `DELETE` | `/api/sessions/{id}` | Bearer | Delete a practice session owned by the current user |
| `GET` | `/api/audio/{filename}` | Public/Token | Stream recorded audio file with content-type and range support |

## Peer Feedback & Progress Statistics

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/sessions/{id}/feedback` | Bearer | Submit 4-dimension peer rubric scores (1–5) and constructive comment (blocks self-review and non-public sessions) |
| `GET` | `/api/sessions/{id}/feedback` | Bearer | Retrieve all peer reviews for a session |
| `GET` | `/api/stats/me` | Bearer | Aggregate total sessions, public shares, peer reviews given/received, and 4-dimension average rubric scores |
