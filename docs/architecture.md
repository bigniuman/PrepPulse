# PrepPulse System Architecture & Database Design

## 1. High-Level Architecture

```mermaid
flowchart LR
    subgraph Mobile["Frontend — React Native (Expo + TypeScript)"]
        Router["Expo Router (6 Functional Screens)"]
        Recorder["expo-av Audio Recorder / Player"]
        Client["Axios API Client + SecureStore JWT"]
        Router --> Recorder
        Router --> Client
    end

    subgraph Server["Backend — Java Spring Boot 3"]
        Security["Spring Security + JWT Filter"]
        Controllers["REST Controllers (@Valid)"]
        Services["Service Layer (Auth, Question, Session, Feedback, Stats)"]
        Storage["AudioStorageService (Local FS / Extensible to MinIO/OSS)"]
        Repos["Spring Data JPA Repositories"]
        Security --> Controllers --> Services
        Services --> Storage
        Services --> Repos
    end

    subgraph Persistence["Persistence Layer"]
        MySQL[("MySQL 8 Database")]
        Disk[("Managed Audio Uploads Dir")]
    end

    Client -- "HTTPS/HTTP JSON + Multipart Audio + Bearer JWT" --> Security
    Repos --> MySQL
    Storage --> Disk
```

## 2. Relational Database ER Diagram (MySQL 8)

```mermaid
erDiagram
    USERS {
        BIGINT id PK
        VARCHAR username UK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR target_role
        DATETIME created_at
    }
    QUESTIONS {
        BIGINT id PK
        VARCHAR role_category
        VARCHAR difficulty
        VARCHAR title
        TEXT prompt
        TEXT star_hints
        BIGINT created_by FK
        BOOLEAN is_custom
        DATETIME created_at
    }
    PRACTICE_SESSIONS {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT question_id FK
        VARCHAR audio_path
        INT duration_sec
        TEXT star_notes
        INT self_star
        INT self_clarity
        INT self_tech
        INT self_relevance
        TEXT self_reflection
        BOOLEAN is_public
        DATETIME created_at
    }
    PEER_FEEDBACK {
        BIGINT id PK
        BIGINT session_id FK
        BIGINT reviewer_id FK
        INT star_score
        INT clarity_score
        INT tech_score
        INT relevance_score
        TEXT comment
        DATETIME created_at
    }

    USERS ||--o{ QUESTIONS : "creates custom"
    USERS ||--o{ PRACTICE_SESSIONS : "records"
    QUESTIONS ||--o{ PRACTICE_SESSIONS : "practiced in"
    PRACTICE_SESSIONS ||--o{ PEER_FEEDBACK : "receives"
    USERS ||--o{ PEER_FEEDBACK : "submits"
```
