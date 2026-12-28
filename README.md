# RCCG Jesus Dynasty (The Royal House) — Digital Church Hub

A mobile-first church web platform for **RCCG Jesus Dynasty (Youth Province 15, FUNAAB Gate, Abeokuta)** built with **Next.js (App Router)**, **Tailwind CSS**, and **Convex**.

## Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Start Convex (links project, writes NEXT_PUBLIC_CONVEX_URL to .env.local, pushes schema & crons)
npx convex dev

# 3. In a second terminal, start Next.js
npm run dev
```

Visit `http://localhost:3000` for the public church hub and `http://localhost:3000/admin` to initialize your Super Admin account.

---

## Deploying to Vercel + Convex (Production)

Because the app uses **Convex** for its real-time database, file storage, and cron jobs, follow these steps when deploying to Vercel:

1. **Generate a Convex Production Deploy Key:**
   - Open your project in the [Convex Dashboard](https://dashboard.convex.dev/).
   - Go to **Settings → Deploy Keys** and click **Generate Production Deploy Key**.
   - Copy the key (starts with `prod:...`).

2. **Import the GitHub Repo into Vercel:**
   - Go to [vercel.com/new](https://vercel.com/new) and import `rccgjesusdynasty`.

3. **Configure Build Command & Environment Variables in Vercel:**
   - **Build Command (Override):**
     ```bash
     npx convex deploy --cmd 'npm run build'
     ```
     *(This pushes your latest `convex/` schema, functions, and Sunday crons to your **Production** Convex deployment and automatically sets `NEXT_PUBLIC_CONVEX_URL` before running `next build`.)*
   - **Environment Variables:**
     - `CONVEX_DEPLOY_KEY` = `prod:...` *(your Production Deploy Key from Step 1)*

4. **Deploy & Initialize Production Admin:**
   - Click **Deploy**.
   - Once live, visit `https://your-domain.vercel.app/admin` to create your production **Super Admin** account (production has a fresh, separate database from your dev deployment).
   - *(Optional)* Click **Load Starter Church Content** on `/admin` and open **Team & Roles** (`/admin/staff`) to create accounts for Pastors, Welfare, Media, and Ushers.

---

# System Architecture & Design Blueprint

A mobile-first church web platform built with **Next.js (App Router)**, **Tailwind CSS**, and **Convex** as the real-time backend. It combines a frictionless Sunday attendance & pastoral welfare system with a full church digital hub (Sunday Pictures, Sermons, Announcements, and Tithe & Offering).

---

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Client["Public & Admin Web App (Next.js App Router + Tailwind)"]
        M["Member Public Hub\n(Check-In, Register, Gallery, Sermons, Giving)"]
        A["Staff Dashboard\n(Pastor, Welfare, Media, Ushers)"]
    end

    subgraph Convex["Convex Real-Time Backend"]
        Q["Queries & Search Indexes\n(Masked Member Search, Live Feed, Hub Content)"]
        Mut["Mutations + Rate Limiter\n(Check-In, Registration, Welfare CRUD)"]
        Cron["Scheduled Crons\n(Sunday Code Gen, Session Expiry, Welfare Rollup)"]
        Shards["@convex-dev/sharded-counter\n(Contention-Free Live Attendance Count)"]
        Auth["Convex Auth + RBAC\n(Staff-Only Login)"]
        DB[("Convex Database\n(10 Core Tables)")]
    end

    subgraph Storage["Hybrid Media Storage"]
        CStore["Convex File Storage\n(Member Avatars & Banners)"]
        R2["Cloudflare R2 + CDN\n(@convex-dev/r2 for Sunday Photo Albums)"]
    end

    M -->|"Zero-login public calls"| Q
    M -->|"Rate-limited mutations"| Mut
    A -->|"Authenticated RBAC"| Auth
    Auth --> Q
    Auth --> Mut
    Mut --> DB
    Mut --> Shards
    Q --> DB
    Q --> Shards
    Cron --> DB
    M -->|"Compressed avatar upload"| CStore
    A -->|"Bulk Sunday gallery upload"| R2
```

> [!TIP]
> **Why Convex fits this app exceptionally well:** Real-time subscriptions power the Sunday morning live attendance counter and check-in feed with zero extra WebSocket plumbing; built-in cron jobs automate Sunday code generation and the 3-missed-Sunday welfare checks; and official components (`@convex-dev/sharded-counter`, `@convex-dev/ratelimiter`, `@convex-dev/r2`) solve burst-traffic contention, brute-force protection, and photo egress out of the box.

---

## 2. Core User Flows

### A. Frictionless Sunday Check-In & First-Time Registration

Members should **never** need to remember a password on Sunday morning.

```mermaid
sequenceDiagram
    actor Member
    participant UI as Next.js /check-in
    participant Convex as Convex Backend

    Member->>UI: Opens site or scans Sanctuary QR (?code=UKWQ)
    alt Returning Device (localStorage has memberId)
        UI-->>Member: "Welcome back, David! Enter Sunday code"
    else New Device
        Member->>UI: Types name (>= 3 chars)
        UI->>Convex: members.searchForCheckIn(query)
        Convex-->>UI: Max 8 matches (Name, Dept, masked phone •••• 4821)
        Member->>UI: Taps their name
    else First-Time Member
        Member->>UI: Taps "First time? Register here"
        Member->>UI: Submits Form + optional photo + Sunday code
        UI->>Convex: members.registerAndCheckIn(...)
        Convex-->>UI: Member created + auto-checked in for today
    end

    Member->>UI: Enters 4-char Sunday code & taps Check In
    UI->>Convex: attendance.checkIn(memberId, code)
    Note over Convex: 1. Rate-limit check<br/>2. Validate active session & code<br/>3. Idempotency check (by_session_member)<br/>4. Insert attendance + increment sharded counter<br/>5. Update streak, YTD %, reset consecutiveMisses<br/>6. Auto-flag open welfare case as "Returned"
    Convex-->>UI: Confirmed! Streak + YTD % ("On track for 90% Award!")
```

### B. Automated Weekly Lifecycle & Welfare Alert Pipeline

1. **Sunday 06:00 WAT (`05:00 UTC`) — Session Activation Cron:**
   - Generates a unique, unambiguous 4-character code (alphabet: `23456789ABCDEFGHJKMNPQRSTUVWXYZ`, excluding `0/O/1/I/L`, or 4 digits if preferred).
   - Creates/activates that Sunday's `serviceSessions` record and schedules its automatic closure at `14:00 WAT` via `ctx.scheduler.runAt`.
   - Admins/Ushers can view the code + printable/projectable QR code on `/admin/attendance` to display on church screens.
2. **Sunday 22:00 WAT (`21:00 UTC`) — Welfare & Streak Rollup Cron:**
   - Closes any still-open session for that Sunday.
   - Runs a **self-paginating** `internalMutation` (batches of 100 active members via `ctx.scheduler.runAfter(0, ...)`) so it scales effortlessly past 1,000+ members without hitting Convex mutation limits.
   - For every active member **absent** that Sunday:
     - Resets `currentStreak = 0`.
     - Increments `consecutiveMisses += 1`.
     - Recomputes `memberYearStats.percentage` (`attendedCount / eligibleCount`).
     - If `consecutiveMisses >= 3` and no open `welfareCases` record exists → creates a `welfareCases` ticket (`status: "flagged"`).
3. **Welfare Team Follow-Up Workflow:**
   - Welfare team sees flagged members sorted by most consecutive misses (`flagged` → `contacted` → `resolved`), logs call/visit notes, and sees an instant badge if the member checks back in on a subsequent Sunday.

---

## 3. Convex Database Schema

```mermaid
erDiagram
    MEMBERS ||--o{ ATTENDANCE : records
    MEMBERS ||--o{ MEMBER_YEAR_STATS : tracks
    MEMBERS ||--o{ WELFARE_CASES : triggers
    SERVICE_SESSIONS ||--o{ ATTENDANCE : contains
    SERVICE_SESSIONS ||--o{ WELFARE_CASES : triggers_on
    STAFF_USERS ||--o{ WELFARE_CASES : assigned_to
    PHOTO_ALBUMS ||--o{ PHOTOS : contains

    MEMBERS {
        id _id
        string fullName
        string dob
        string email
        string phone
        string phoneLast4
        boolean isStudent
        string department
        string address
        id avatarStorageId
        string status
        number currentStreak
        number longestStreak
        number consecutiveMisses
        string lastAttendedDate
        number joinedAt
    }

    SERVICE_SESSIONS {
        id _id
        string date
        string title
        string code
        number startsAt
        number expiresAt
        string status
    }

    ATTENDANCE {
        id _id
        id sessionId
        id memberId
        string memberNameSnapshot
        number checkedInAt
        string method
    }

    MEMBER_YEAR_STATS {
        id _id
        number year
        id memberId
        number attendedCount
        number eligibleCount
        number percentage
        number currentStreak
        number longestStreak
    }

    WELFARE_CASES {
        id _id
        id memberId
        id triggeredSessionId
        string status
        number missedCount
        id assignedStaffId
        string notes
        number openedAt
        number resolvedAt
    }

    PHOTO_ALBUMS {
        id _id
        string title
        string serviceDate
        string coverUrl
        number photoCount
        boolean isPublished
    }

    PHOTOS {
        id _id
        id albumId
        string r2Key
        number width
        number height
        number sortOrder
    }

    STAFF_USERS {
        id _id
        string authUserId
        string name
        string email
        string role
        boolean isActive
    }
```

### Additional Church Hub Tables

| Table | Key Fields | Primary Indexes |
| :--- | :--- | :--- |
| **`sermons`** | `title`, `preacher`, `series`, `date`, `youtubeId`, `audioUrl?`, `scripture`, `notesMarkdown?`, `thumbnailUrl?`, `isPublished` | `by_published_date`, `search_title` (searchIndex) |
| **`announcements`** | `title`, `body`, `category`, `eventDate?`, `isPinned`, `expiresAt?`, `ctaLabel?`, `ctaUrl?`, `bannerStorageId?`, `isPublished` | `by_published_pinned_date` |
| **`givingAccounts`** | `category` (Tithe / Offering / Project / Welfare), `bankName`, `accountName`, `accountNumber`, `currency`, `sortOrder`, `isActive` | `by_active_sortOrder` |

### Critical Indexes & Performance Patterns
- **Zero write contention on Sunday morning:** Do **not** patch a single `attendanceCount` integer on `serviceSessions` during check-in. Use `@convex-dev/sharded-counter` keyed by `sessionId` so 200+ simultaneous check-ins never hit Optimistic Concurrency Control (OCC) conflicts.
- **Fast 90% Award Leaderboard:** Query `memberYearStats` via `by_year_percentage` (`["year", "percentage"]`) to instantly pull everyone at ≥ 90% (Eligible) or 80–89% (Almost There) without scanning the `attendance` table.
- **Idempotent Check-Ins:** Query `attendance.by_session_member` (`["sessionId", "memberId"]`) before inserting; if already present, return `{ alreadyCheckedIn: true }` cleanly.

---

## 4. Security, Privacy & Role-Based Access Control (RBAC)

> [!IMPORTANT]
> Because member search is public (no login required), **strict Data Transfer Object (DTO) projection** is mandatory on public queries.

- **Public Search DTO:** `members.searchForCheckIn` requires `query.length >= 3`, caps results at `.take(8)`, and returns **only** `{ _id, fullName, isStudent, department, phoneLast4 }`. It **never** exposes `dob`, `address`, full `phone`, or `email`.
- **Rate Limiting:**
  - `attendance.checkIn`: 10 attempts / 5 min per `memberId` (prevents guessing the 4-char code).
  - `members.registerAndCheckIn`: 5 attempts / 15 min per phone number (prevents spam signups).
- **Staff-Only Authentication:** Only church staff log in via `/admin`. Every admin query/mutation enforces `requireStaff(ctx, token, [...])` server-side:

| Role | Permissions |
| :--- | :--- |
| **`super_admin`** | Full access + create staff accounts, assign/change roles, reset passwords, delete staff. |
| **`pastor`** | Full church overview, sessions, member PII, 90% award reports, welfare cases, sermons, gallery, giving accounts. |
| **`welfare`** | Member directory (full PII), attendance history, welfare case queue & follow-up notes. |
| **`media`** | Upload/manage Sunday photo albums, sermons, and announcements. No access to member PII or welfare notes. |
| **`usher`** | View active Sunday code & QR projection view, live attendance counter, manual check-in override for members without phones. |

---

## 5. Hybrid Media Storage Strategy

| Asset | Storage | Rationale |
| :--- | :--- | :--- |
| **Member Profile Photos & Announcement Banners** | **Convex File Storage** | Small files (< 150 KB after client-side WebP resize), low bandwidth, zero extra setup. |
| **Sunday Picture Galleries** | **Convex File Storage** (MVP) → **Cloudflare R2** (`@convex-dev/r2`) at scale | **\$0 egress fees** with edge caching when Sunday albums grow large. |

---

## 6. Application Sitemap (Next.js App Router)

```text
src/app/
├── page.tsx                     # Church Home: Full-Bleed 7-Slide Hero, Quick Strip, Who We Are, 90% Award, Featured Projects, Sermons, Pictures
├── check-in/page.tsx            # Ultra-lightweight Sunday check-in (QR pre-fill, Remember Me, Name Search, Streak feedback)
├── register/page.tsx            # First-time membership form (Full Name, DOB, Email, Phone, Student/Dept, Address, Photo)
├── gallery/
│   ├── page.tsx                 # Sunday Photo Albums grid
│   └── [albumId]/page.tsx       # Responsive masonry photo viewer + lightbox & download
├── sermons/page.tsx             # Searchable sermon archive (YouTube Lite embeds + notes)
├── announcements/page.tsx       # Church notices & upcoming events
├── give/page.tsx                # Tithe & Offering bank accounts with one-tap Copy buttons
└── admin/
    ├── page.tsx                 # Overview KPIs & Starter Content Seeder
    ├── attendance/page.tsx      # Active Sunday Code + Fullscreen QR Projector Mode + Live Check-In Feed + Manual Override
    ├── members/page.tsx         # Searchable member directory, streaks, YTD %, 90% End-of-Year Award filter & CSV export
    ├── welfare/page.tsx         # 3-Missed-Sundays queue (Flagged / Contacted / Resolved) + follow-up notes
    ├── media/page.tsx           # Bulk drag-and-drop Sunday photo uploader, Sermons, Announcements & Giving CMS
    └── staff/page.tsx           # Super Admin Team & Role-Based Access Management
```
