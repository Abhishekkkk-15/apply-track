# ApplyTrack — Technical Implementation Specification

**Version:** 1.0  
**Product type:** Multi-user SaaS  
**Primary interface:** Web dashboard  
**Backend:** Python + FastAPI  
**Frontend:** React + TypeScript + Vite  
**Database:** PostgreSQL  
**Background processing:** Redis + ARQ  
**Browser extension:** Chrome Manifest V3  
**Integrations:** Gmail API, Google Sheets API

---

# 1. Product definition

## 1.1 Purpose

ApplyTrack is a centralized job application tracking platform that allows users to capture jobs from different platforms, track application progress, manage company information, and automatically update application statuses based on relevant emails.

The product should work independently of any particular job portal.

Supported sources can include:

- LinkedIn
- Indeed
- Naukri
- Wellfound
- Company career websites
- Greenhouse, Lever, Workday, and other ATS platforms
- Any other website containing a job listing
- Manually entered jobs

## 1.2 Core product workflow

The main workflow:

1. User discovers a job on any website.
2. User saves the job to ApplyTrack.
3. User applies manually on the original website.
4. User marks the application as submitted.
5. Gmail integration detects application-related emails.
6. ApplyTrack identifies the relevant application.
7. Application timeline and status are updated.
8. Dashboard displays the latest information.
9. Google Sheets optionally receives synchronized application records.

## 1.3 Product principles

- Platform-independent job capture.
- Dashboard is the primary source of truth.
- No automatic job applications.
- No unauthorized scraping of job platforms.
- User confirmation for important status transitions.
- Uncertain email matches must be reviewed.
- Every user's data must remain isolated.
- All integrations must be independently connectable and disconnectable.
- Missing information must remain null rather than being fabricated.

## 1.4 MVP scope

**Included:**

- User authentication.
- Dashboard and application management.
- Saved jobs.
- Company information.
- Application status and history.
- Manual job creation.
- Job URL capture.
- Chrome extension integration.
- Gmail application-event detection.
- Google Sheets one-way synchronization.
- Search, filtering, and basic analytics.

**Not included initially:**

- Automated job applications.
- Automated LinkedIn account scraping.
- Resume generation.
- AI career coaching.
- Complex multi-agent workflows.
- Two-way Google Sheets synchronization.
- Native mobile applications.

---

# 2. System architecture

## 2.1 High-level architecture

```text
                        INTERNET
                           |
                        NGINX
                           |
              +------------+------------+
              |                         |
          React App                FastAPI Backend
              |                         |
              |                  +------+------+
              |                  |             |
              |              PostgreSQL      Redis
              |                  |             |
              |                  |          ARQ Worker
              |                  |             |
              +------------------+-------------+
                                 |
                       Integration Services
                                 |
                  +--------------+--------------+
                  |              |              |
                Gmail        Google Sheets   Job Extraction
                  |              |              |
                  +--------------+--------------+
                                 |
                          Chrome Extension
```

## 2.2 Architectural approach

Use a **modular monolith**.

Do not split this into microservices. Authentication, jobs, applications, integrations, and analytics should live in one FastAPI application.

Background operations should run in separate ARQ worker processes.

This gives us:

- Simple deployment.
- Shared domain logic.
- Easier debugging.
- Database transactions across modules.
- A clean path to extract services later if necessary.

## 2.3 Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Data fetching | TanStack Query |
| Routing | React Router |
| Forms | React Hook Form + Zod |
| Backend | FastAPI |
| Validation | Pydantic v2 |
| ORM | SQLAlchemy 2.0 async |
| Migrations | Alembic |
| Database | PostgreSQL |
| Background jobs | ARQ |
| Queue/cache | Redis |
| Authentication | JWT + Google OAuth |
| Browser extension | Chrome Manifest V3 |
| Email | Gmail API |
| Spreadsheet | Google Sheets API |
| Deployment | Docker Compose + Nginx |

---

# 3. Domain model

The domain should distinguish between a job listing and an application.

A user may save a job without applying. A user may also apply to multiple different roles at the same company.

## 3.1 Core entities

### User

Represents an ApplyTrack account.

### Company

Represents an employer. Company information can be reused by multiple jobs belonging to the same user, subject to the chosen ownership model.

For the initial implementation, company records should be user-scoped. This avoids accidental cross-user data exposure and simplifies ownership.

### Job

Represents a job listing discovered by a user.

Examples:

- Backend Engineer at Company A.
- Python Developer at Company B.
- AI Engineer at Company A.

A job can exist without an application.

### Application

Represents a user's application to a particular job.

Contains the current status, applied date, source, notes, and other tracking information.

### ApplicationEvent

Represents an event in an application's lifecycle.

Examples:

- Application submitted.
- Assessment received.
- Interview scheduled.
- Rejection received.
- Offer received.

Events provide a historical timeline.

### Integration

Represents an external connection such as Gmail or Google Sheets.

### SyncOutbox

Stores pending external synchronization tasks reliably.

### EmailRecord

Stores the minimal information required to track processed Gmail messages and prevent duplicate processing.

---

# 4. Database specification

Use PostgreSQL as the primary database.

All user-owned records must contain `user_id`. Never trust a user ID supplied in an ordinary request body to establish ownership; derive it from the authenticated principal.

Use UUID primary keys and UTC timestamps.

## 4.1 Entity relationship overview

```text
users
  |
  +---- companies
  |
  +---- jobs
  |       |
  |       +---- applications
  |                 |
  |                 +---- application_events
  |
  +---- integrations
  |
  +---- email_records
  |
  +---- sync_outbox
  |
  +---- follow_up_reminders
```

A job can have multiple applications over time if the product later supports re-applying. For the MVP, enforce one active application per user and job, with an explicit re-application workflow rather than silently creating duplicates.

## 4.2 Database enums

```python
from enum import StrEnum

class ApplicationStatus(StrEnum):
    INTERESTED = "interested"
    SAVED = "saved"
    APPLIED = "applied"
    ASSESSMENT = "assessment"
    INTERVIEW = "interview"
    OFFER = "offer"
    REJECTED = "rejected"
    WITHDRAWN = "withdrawn"
    NO_RESPONSE = "no_response"


class JobSource(StrEnum):
    MANUAL = "manual"
    BROWSER_EXTENSION = "browser_extension"
    EMAIL = "email"
    IMPORT = "import"


class IntegrationProvider(StrEnum):
    GMAIL = "gmail"
    GOOGLE_SHEETS = "google_sheets"


class IntegrationStatus(StrEnum):
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"
    ERROR = "error"
    REAUTH_REQUIRED = "reauth_required"


class ApplicationEventType(StrEnum):
    JOB_SAVED = "job_saved"
    APPLICATION_SUBMITTED = "application_submitted"
    ASSESSMENT_RECEIVED = "assessment_received"
    ASSESSMENT_COMPLETED = "assessment_completed"
    INTERVIEW_SCHEDULED = "interview_scheduled"
    INTERVIEW_COMPLETED = "interview_completed"
    OFFER_RECEIVED = "offer_received"
    APPLICATION_REJECTED = "application_rejected"
    APPLICATION_WITHDRAWN = "application_withdrawn"
    FOLLOW_UP_SENT = "follow_up_sent"
    STATUS_CHANGED = "status_changed"
    NOTE_ADDED = "note_added"
    EMAIL_RECEIVED = "email_received"
```

## 4.3 SQLAlchemy models

The following schemas define the initial persistent data model. Add standard SQLAlchemy relationships, indexes, and constraints when implementing the models.

### users

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| email | VARCHAR(255) | Unique, not null |
| name | VARCHAR(150) | Not null |
| avatar_url | TEXT | Nullable |
| password_hash | TEXT | Nullable |
| google_sub | VARCHAR(255) | Unique, nullable |
| is_active | BOOLEAN | Default true |
| created_at | TIMESTAMPTZ | Not null |
| updated_at | TIMESTAMPTZ | Not null |

Google sign-in should be the initial authentication method. Password authentication can be added separately if required.

### companies

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | FK users.id |
| name | VARCHAR(255) | Not null |
| normalized_name | VARCHAR(255) | Not null |
| website | TEXT | Nullable |
| domain | VARCHAR(255) | Nullable |
| description | TEXT | Nullable |
| industry | VARCHAR(150) | Nullable |
| location | VARCHAR(255) | Nullable |
| linkedin_url | TEXT | Nullable |
| created_at | TIMESTAMPTZ | Not null |
| updated_at | TIMESTAMPTZ | Not null |

Indexes:

- `(user_id, normalized_name)`
- `(user_id, domain)`

### jobs

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | FK users.id |
| company_id | UUID | FK companies.id, nullable |
| title | VARCHAR(255) | Not null |
| description | TEXT | Nullable |
| location | VARCHAR(255) | Nullable |
| workplace_type | VARCHAR(30) | Nullable |
| employment_type | VARCHAR(50) | Nullable |
| salary_min | NUMERIC(12,2) | Nullable |
| salary_max | NUMERIC(12,2) | Nullable |
| salary_currency | VARCHAR(10) | Nullable |
| job_url | TEXT | Nullable |
| normalized_url | TEXT | Nullable |
| external_job_id | VARCHAR(255) | Nullable |
| source_platform | VARCHAR(100) | Nullable |
| source_type | VARCHAR(30) | Not null |
| posted_at | TIMESTAMPTZ | Nullable |
| extracted_data | JSONB | Default `{}` |
| created_at | TIMESTAMPTZ | Not null |
| updated_at | TIMESTAMPTZ | Not null |

Indexes:

- `(user_id, created_at DESC)`
- `(user_id, company_id)`
- `(user_id, normalized_url)`
- `(user_id, title)`

`extracted_data` is for variable metadata that does not justify a dedicated column. Important searchable and filterable fields should remain normal columns.

### applications

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | FK users.id |
| job_id | UUID | FK jobs.id |
| status | VARCHAR(30) | Not null |
| applied_at | TIMESTAMPTZ | Nullable |
| source | VARCHAR(30) | Not null |
| external_reference | VARCHAR(255) | Nullable |
| notes | TEXT | Nullable |
| follow_up_at | TIMESTAMPTZ | Nullable |
| last_activity_at | TIMESTAMPTZ | Not null |
| created_at | TIMESTAMPTZ | Not null |
| updated_at | TIMESTAMPTZ | Not null |

Constraints:

- Composite foreign key or application-level validation must ensure the referenced job belongs to the same user.
- Unique `(user_id, job_id)` for the initial one-application-per-job model.
- Index `(user_id, status, updated_at DESC)`.
- Index `(user_id, applied_at DESC)`.

Do not store a company name or job title independently in the application unless a deliberate historical snapshot is needed. Retrieve these through the job and company relationships.

### application_events

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | FK users.id |
| application_id | UUID | FK applications.id |
| event_type | VARCHAR(50) | Not null |
| title | VARCHAR(255) | Not null |
| description | TEXT | Nullable |
| source | VARCHAR(30) | Not null |
| metadata | JSONB | Default `{}` |
| occurred_at | TIMESTAMPTZ | Not null |
| created_at | TIMESTAMPTZ | Not null |

Indexes:

- `(user_id, application_id, occurred_at DESC)`
- `(user_id, event_type, occurred_at DESC)`

Events should be append-only. Correcting a mistake should create a correction or compensating event rather than silently rewriting historical events.

### integrations

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | FK users.id |
| provider | VARCHAR(50) | Not null |
| status | VARCHAR(30) | Not null |
| external_account_id | VARCHAR(255) | Nullable |
| access_token_encrypted | TEXT | Nullable |
| refresh_token_encrypted | TEXT | Nullable |
| token_expires_at | TIMESTAMPTZ | Nullable |
| scopes | JSONB | Default `[]` |
| settings | JSONB | Default `{}` |
| last_synced_at | TIMESTAMPTZ | Nullable |
| last_error | TEXT | Nullable |
| created_at | TIMESTAMPTZ | Not null |
| updated_at | TIMESTAMPTZ | Not null |

Unique constraint:

`(user_id, provider)`

Encrypt OAuth tokens using an application-managed encryption key or managed KMS. Never log tokens.

### email_records

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | FK users.id |
| integration_id | UUID | FK integrations.id |
| gmail_message_id | VARCHAR(255) | Not null |
| gmail_thread_id | VARCHAR(255) | Nullable |
| sender | VARCHAR(255) | Nullable |
| subject | TEXT | Nullable |
| received_at | TIMESTAMPTZ | Nullable |
| detected_type | VARCHAR(50) | Nullable |
| matched_application_id | UUID | FK applications.id, nullable |
| confidence | NUMERIC(4,3) | Nullable |
| review_status | VARCHAR(30) | Not null |
| extracted_data | JSONB | Default `{}` |
| processed_at | TIMESTAMPTZ | Nullable |
| created_at | TIMESTAMPTZ | Not null |

Unique constraint:

`(user_id, gmail_message_id)`

`review_status` values: pending, matched, needs_review, ignored, processed.

Do not persist complete email bodies by default. Keep only the metadata and extracted information needed for the product.

### email_sync_state

| Column | Type |
|---|---|
| integration_id | UUID, primary key and FK |
| history_id | VARCHAR(255) |
| watch_expires_at | TIMESTAMPTZ |
| last_checked_at | TIMESTAMPTZ |
| updated_at | TIMESTAMPTZ |

### sheet_sync_state

| Column | Type |
|---|---|
| integration_id | UUID, primary key and FK |
| spreadsheet_id | VARCHAR(255) |
| worksheet_name | VARCHAR(255) |
| last_synced_at | TIMESTAMPTZ |
| last_error | TEXT |
| updated_at | TIMESTAMPTZ |

### sync_outbox

| Column | Type | Constraints |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | FK users.id |
| event_type | VARCHAR(100) | Not null |
| aggregate_type | VARCHAR(50) | Not null |
| aggregate_id | UUID | Not null |
| payload | JSONB | Not null |
| status | VARCHAR(20) | Not null |
| attempts | INTEGER | Default 0 |
| available_at | TIMESTAMPTZ | Not null |
| processed_at | TIMESTAMPTZ | Nullable |
| last_error | TEXT | Nullable |
| created_at | TIMESTAMPTZ | Not null |

Indexes:

- `(status, available_at)`
- `(user_id, created_at DESC)`

### follow_up_reminders

| Column | Type |
|---|---|
| id | UUID, primary key |
| user_id | UUID, FK |
| application_id | UUID, FK |
| title | VARCHAR(255) |
| remind_at | TIMESTAMPTZ |
| completed_at | TIMESTAMPTZ, nullable |
| created_at | TIMESTAMPTZ |

---

# 5. Backend implementation structure

Use a feature-oriented modular architecture.

```text
backend/
├── app/
│   ├── main.py
│   ├── core/
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── security.py
│   │   ├── encryption.py
│   │   ├── dependencies.py
│   │   └── logging.py
│   │
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── router.py
│   │   │   ├── service.py
│   │   │   ├── schemas.py
│   │   │   └── models.py
│   │   │
│   │   ├── users/
│   │   ├── companies/
│   │   ├── jobs/
│   │   ├── applications/
│   │   ├── events/
│   │   ├── reminders/
│   │   │
│   │   ├── integrations/
│   │   │   ├── gmail/
│   │   │   │   ├── router.py
│   │   │   │   ├── service.py
│   │   │   │   ├── client.py
│   │   │   │   ├── schemas.py
│   │   │   │   └── tasks.py
│   │   │   │
│   │   │   └── google_sheets/
│   │   │       ├── router.py
│   │   │       ├── service.py
│   │   │       ├── client.py
│   │   │       ├── mapper.py
│   │   │       └── tasks.py
│   │   │
│   │   ├── extraction/
│   │   │   ├── service.py
│   │   │   ├── json_ld.py
│   │   │   ├── metadata.py
│   │   │   ├── generic_parser.py
│   │   │   └── schemas.py
│   │   │
│   │   ├── matching/
│   │   │   ├── service.py
│   │   │   ├── job_matcher.py
│   │   │   └── email_matcher.py
│   │   │
│   │   └── analytics/
│   │       ├── router.py
│   │       └── service.py
│   │
│   ├── workers/
│   │   ├── worker.py
│   │   ├── email_tasks.py
│   │   ├── sheets_tasks.py
│   │   ├── outbox_tasks.py
│   │   └── reminder_tasks.py
│   │
│   ├── shared/
│   │   ├── enums.py
│   │   ├── exceptions.py
│   │   ├── pagination.py
│   │   └── schemas.py
│   │
│   └── tests/
│
├── migrations/
├── scripts/
├── pyproject.toml
├── alembic.ini
├── Dockerfile
└── .env.example
```

## 5.1 Module responsibilities

Each domain module should separate:

- `router.py`: HTTP endpoints.
- `schemas.py`: Pydantic request and response models.
- `models.py`: SQLAlchemy persistence models.
- `service.py`: Business logic and transaction boundaries.
- `repository.py`: Optional database query abstraction when queries become complex.

Do not create unnecessary repository classes for every simple CRUD operation. Keep the architecture understandable.

## 5.2 Dependency management

Use FastAPI dependencies for:

- Database sessions.
- Current authenticated user.
- Permission checks.
- Integration lookup.
- Pagination and filtering.

Every query involving user-owned records must include the authenticated user's ID.

---

# 6. API contracts

Base URL:

`/api/v1`

Format: JSON.

Use UUIDs for resource IDs and ISO 8601 UTC timestamps for dates.

All protected endpoints require authentication.

## 6.1 Authentication

### GET /auth/google/login

Starts the Google OAuth sign-in flow.

### GET /auth/google/callback

Handles OAuth callback, validates state, creates or retrieves the user, and establishes an application session.

### POST /auth/refresh

Refreshes the access token using a secure refresh-token cookie.

### POST /auth/logout

Revokes the refresh session and clears authentication cookies.

### GET /auth/me

Response:

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "Example User",
  "avatar_url": null
}
```

Use secure, HttpOnly, SameSite cookies in production. Keep OAuth login scopes separate from Gmail integration scopes.

## 6.2 Jobs

### POST /jobs

Create a job manually.

Request:

```json
{
  "title": "Backend Engineer",
  "company": {
    "name": "Example Technologies",
    "website": "https://example.com"
  },
  "description": "Job description...",
  "location": "Remote",
  "workplace_type": "remote",
  "employment_type": "full_time",
  "job_url": "https://example.com/careers/123",
  "source_type": "manual"
}
```

Response:

```json
{
  "id": "uuid",
  "title": "Backend Engineer",
  "company_id": "uuid",
  "source_type": "manual",
  "created_at": "2026-11-28T10:00:00Z"
}
```

### POST /jobs/capture

Used by the Chrome extension and URL capture workflow.

Request:

```json
{
  "idempotency_key": "capture-unique-key",
  "source": "browser_extension",
  "action": "save",
  "page_url": "https://jobs.example.com/123",
  "job": {
    "title": "Backend Engineer",
    "company_name": "Example Technologies",
    "company_website": "https://example.com",
    "location": "Remote",
    "description": "Job description..."
  }
}
```

Allowed actions:

- `save`
- `applied`

The backend should:

1. Validate the request.
2. Normalize the URL and company name.
3. Find an existing matching job.
4. Create or update the job.
5. Create an application if the action is `applied`.
6. Append the appropriate event.
7. Create outbox records for external synchronization.
8. Return the canonical job and application IDs.

Repeated requests with the same idempotency key must not create duplicate records.

### GET /jobs

Query parameters:

- `search`
- `company_id`
- `source`
- `page`
- `page_size`
- `sort`

### GET /jobs/{job_id}

### PATCH /jobs/{job_id}

### DELETE /jobs/{job_id}

Use soft deletion initially if jobs are referenced by applications. Do not delete an application history accidentally.

## 6.3 Applications

### POST /applications

Request:

```json
{
  "job_id": "uuid",
  "status": "applied",
  "applied_at": "2026-11-28T09:30:00Z",
  "source": "manual",
  "notes": "Applied through company website"
}
```

The backend creates the application and its initial event in one transaction.

### GET /applications

Query parameters:

- `search`
- `status`
- `company_id`
- `source`
- `applied_from`
- `applied_to`
- `page`
- `page_size`
- `sort`

Response:

```json
{
  "items": [
    {
      "id": "uuid",
      "job": {
        "id": "uuid",
        "title": "Backend Engineer"
      },
      "company": {
        "id": "uuid",
        "name": "Example Technologies"
      },
      "status": "applied",
      "applied_at": "2026-11-28T09:30:00Z",
      "last_activity_at": "2026-11-28T09:30:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "page_size": 20
}
```

### GET /applications/{application_id}

Returns full application details, job, company, and current status.

### PATCH /applications/{application_id}

Request:

```json
{
  "status": "interview",
  "notes": "Technical interview scheduled"
}
```

A status change must append an `application_events` record in the same transaction.

### GET /applications/{application_id}/events

Returns chronological application history.

### POST /applications/{application_id}/events

Adds a manual event.

### POST /applications/{application_id}/reminders

Creates a follow-up reminder.

## 6.4 Companies

### GET /companies

### POST /companies

### GET /companies/{company_id}

### PATCH /companies/{company_id}

### GET /companies/{company_id}/applications

Company information should be reusable across jobs belonging to the same user.

## 6.5 Integrations

### GET /integrations

Returns connected integrations and their status.

### POST /integrations/gmail/connect

Starts a separate Google OAuth consent flow requesting only the required Gmail permissions.

### POST /integrations/gmail/sync

Requests an incremental Gmail synchronization.

### POST /integrations/gmail/disconnect

Revokes or removes the integration and stops future ingestion.

### POST /integrations/sheets/connect

Starts Google Sheets authorization.

### POST /integrations/sheets/configure

Request:

```json
{
  "spreadsheet_id": "google-spreadsheet-id",
  "worksheet_name": "Applications",
  "auto_sync": true
}
```

### POST /integrations/sheets/sync

Enqueues synchronization.

### POST /integrations/sheets/disconnect

Disconnects Sheets synchronization.

Integration actions should return an operation status rather than pretending a background synchronization has already completed.

## 6.6 Email review

### GET /emails/review

Returns unmatched or ambiguous email records.

### POST /emails/{email_id}/match

Request:

```json
{
  "application_id": "uuid",
  "confirm": true
}
```

### POST /emails/{email_id}/ignore

Marks a message as irrelevant.

## 6.7 Dashboard analytics

### GET /analytics/overview

Example response:

```json
{
  "total_applications": 42,
  "active_applications": 28,
  "interviews": 5,
  "offers": 1,
  "rejections": 8,
  "response_rate": 0.35,
  "recent_activity": []
}
```

### GET /analytics/application-trends

Returns application counts grouped by day, week, or month.

### GET /analytics/source-performance

Returns application and response metrics grouped by source.

All analytics must be scoped to the authenticated user.

## 6.8 Common API behavior

Use consistent error responses:

```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Application not found",
    "details": null
  }
}
```

Suggested status codes:

- `200`: Successful read/update.
- `201`: Resource created.
- `202`: Background operation accepted.
- `400`: Invalid request.
- `401`: Unauthenticated.
- `403`: Unauthorized.
- `404`: Resource not found.
- `409`: Conflict or duplicate.
- `422`: Validation error.
- `429`: Rate limit exceeded.
- `500`: Unexpected server error.

Use consistent pagination and sorting across list endpoints.

---

# 7. Frontend specification

The dashboard is the primary interface. The first usable release should not depend on the extension or Gmail integration being available.

## 7.1 Frontend structure

```text
frontend/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── providers.tsx
│   │
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   └── PageContainer.tsx
│   │   ├── ui/
│   │   └── shared/
│   │
│   ├── features/
│   │   ├── dashboard/
│   │   ├── applications/
│   │   ├── jobs/
│   │   ├── companies/
│   │   ├── activity/
│   │   ├── email-review/
│   │   ├── integrations/
│   │   └── settings/
│   │
│   ├── hooks/
│   ├── lib/
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   ├── query-client.ts
│   │   └── utils.ts
│   │
│   ├── types/
│   └── styles/
│
├── package.json
└── vite.config.ts
```

## 7.2 Pages

### 1. Overview

Purpose: Show the user's job search activity at a glance.

Components:

- Total applications.
- Active applications.
- Interviews.
- Offers.
- Rejections.
- Application trend chart.
- Recent activity timeline.
- Upcoming follow-ups.
- Quick-add job action.

### 2. Applications

The most important page.

Components:

- Searchable application table.
- Status filters.
- Company filters.
- Application date filters.
- Sorting.
- Pagination.
- Status badges.
- Quick status update.
- Application detail drawer or page.

Suggested columns:

| Company | Role | Status | Applied date | Source | Last activity |
|---|---|---|---|---|---|

Add a Kanban view later. The table should be the initial default because it supports high-density tracking.

### 3. Saved Jobs

Shows jobs the user has saved but not yet applied to.

Actions:

- Open original listing.
- Mark as applied.
- Edit job.
- Remove saved job.
- Create an application.

### 4. Application Details

Show:

- Job title.
- Company details.
- Job description.
- Current status.
- Applied date.
- Notes.
- Application history.
- Related emails.
- Follow-up reminders.

### 5. Companies

A list of companies with:

- Company name.
- Website.
- Number of applications.
- Latest application status.
- Notes.

### 6. Email Review

Shows Gmail messages that could not be confidently matched.

Actions:

- Link to application.
- Ignore message.
- View extracted details.
- Confirm suggested status change.

### 7. Integrations

Cards for:

- Gmail.
- Google Sheets.
- Chrome extension.

Show connection state, last sync, errors, and configuration actions.

### 8. Settings

- Profile.
- Account security.
- Integration permissions.
- Data export.
- Account deletion.

---

# 8. Chrome extension specification

Use Chrome Manifest V3 with TypeScript.

The extension is a capture interface, not a separate application tracker.

## 8.1 Extension structure

```text
extension/
├── manifest.json
├── src/
│   ├── background/
│   │   └── service-worker.ts
│   │
│   ├── content/
│   │   ├── index.ts
│   │   ├── extractor.ts
│   │   ├── application-detector.ts
│   │   └── extractors/
│   │       ├── json-ld.ts
│   │       ├── metadata.ts
│   │       ├── generic-dom.ts
│   │       └── platform-adapters/
│   │
│   ├── popup/
│   │   ├── App.tsx
│   │   └── components/
│   │
│   ├── lib/
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   └── normalizer.ts
│   │
│   └── types/
│       └── job.ts
│
├── package.json
└── tsconfig.json
```

## 8.2 Job extraction order

Use this extraction order:

1. Schema.org `JobPosting` JSON-LD.
2. OpenGraph and metadata.
3. Generic DOM extraction.
4. Platform-specific adapters.
5. Optional LLM fallback.

Do not start with dozens of platform-specific scrapers.

The extractor should return a normalized structure:

```typescript
interface ExtractedJob {
  title: string | null;
  companyName: string | null;
  companyWebsite: string | null;
  description: string | null;
  location: string | null;
  employmentType: string | null;
  workplaceType: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  jobUrl: string;
  sourcePlatform: string | null;
  confidence: number;
}
```

The extension UI should allow users to review and correct extracted fields before saving.

## 8.3 Extension actions

- Save Job.
- Mark as Applied.
- Edit extracted details.
- Open ApplyTrack dashboard.
- Authenticate with ApplyTrack.

Do not automatically mark a job as applied merely because the user clicked a website's Apply button. Only explicit user confirmation or a sufficiently reliable submission confirmation should trigger an application status update.

---

# 9. Gmail integration

Gmail is responsible for detecting events, not deciding application state without sufficient confidence.

## 9.1 OAuth

Use a separate authorization flow for Gmail integration.

Request the minimum Gmail scope needed to read relevant messages. Prefer the narrowest available read-only scope and verify whether Google's restricted-scope verification requirements apply before production release.

## 9.2 Email processing pipeline

```text
Gmail Notification / Polling
            |
       Fetch Message
            |
      Deduplicate Message
            |
       Extract Metadata
            |
     Classify Email Type
            |
       Match Application
            |
      Confidence Check
            |
      +-----+------+
      |            |
  High Confidence  Uncertain
      |            |
  Create Event   Review Queue
      |
  Update Status
      |
  Enqueue Sheets Sync
```

## 9.3 Supported email types

- Application confirmation.
- Assessment invitation.
- Assessment completion.
- Interview invitation.
- Interview rescheduling.
- Rejection.
- Offer.
- General recruiter communication.

## 9.4 Matching strategy

Use signals in this order:

1. Exact job URL or ATS job ID.
2. Exact company domain and normalized job title.
3. Company name and job title.
4. Email thread history.
5. Other extracted details.

Do not match based on company name alone.

If the match is ambiguous, send it to the review queue.

## 9.5 Processing implementation

Separate the following responsibilities:

- Gmail client: API communication.
- Email parser: extract sender, subject, dates, and relevant content.
- Classifier: determine event type.
- Matcher: identify the related application.
- Event service: create application events and update status.
- Review service: handle ambiguous messages.

Use deterministic rules first and an LLM structured-output fallback only when necessary.

## 9.6 Synchronization strategy

For the MVP, use incremental Gmail synchronization with stored History API IDs.

For production:

- Gmail `users.watch`.
- Google Cloud Pub/Sub notifications.
- Gmail History API for incremental changes.
- Periodic watch renewal.
- Recovery polling for missed notifications.

A Gmail notification should enqueue a worker task. Do not process email content directly inside the webhook request.

---

# 10. Google Sheets integration

Google Sheets is an optional external view, not the source of truth.

## 10.1 Initial behavior

One-way synchronization:

`ApplyTrack → Google Sheets`

The user can:

1. Connect Google Sheets.
2. Select an existing spreadsheet or create one.
3. Select a worksheet.
4. Configure automatic synchronization.
5. Trigger manual synchronization.

## 10.2 Suggested worksheet columns

| Column | Description |
|---|---|
| Application ID | Stable internal UUID |
| Company | Company name |
| Role | Job title |
| Job URL | Original job listing |
| Location | Job location |
| Status | Current status |
| Applied Date | Application date |
| Source | Job discovery source |
| Last Activity | Latest application activity |
| Notes | User notes |
| Updated At | Latest ApplyTrack update |

Keep the Application ID column as a stable identifier. It can be hidden from the normal worksheet view, but it must not be removed.

## 10.3 Synchronization algorithm

1. Application changes in the database.
2. Transaction creates an outbox event.
3. Worker reads pending outbox events.
4. Worker retrieves the current application record.
5. Worker finds the matching spreadsheet row by Application ID.
6. Worker updates the existing row or appends a new row.
7. Worker records synchronization success or failure.

Never use row numbers as permanent identifiers.

If users edit or delete rows externally, do not overwrite arbitrary records. Reconcile by stable IDs and report conflicts.

---

# 11. Background job architecture

Use ARQ with Redis.

Suggested task groups:

| Task | Responsibility |
|---|---|
| process_outbox | Dispatch pending synchronization events |
| sync_application_to_sheet | Upsert a spreadsheet row |
| sync_gmail | Fetch incremental Gmail changes |
| process_email | Parse and classify a message |
| match_email | Find the related application |
| renew_gmail_watch | Renew Gmail notifications |
| process_reminders | Find due follow-up reminders |
| retry_failed_syncs | Retry eligible failures |

## 11.1 Transactional outbox

Do not rely on a Redis enqueue happening after a database commit without a recovery mechanism.

When an application changes, write both the application update and an outbox record in the same database transaction.

An outbox worker dispatches pending tasks and marks them processed only after successful handling.

Redis is the delivery mechanism; PostgreSQL is the durable record of pending work.

## 11.2 Reliability requirements

Every worker must be idempotent.

Examples:

- Processing the same Gmail message twice must not create duplicate events.
- Synchronizing the same application twice must not create duplicate sheet rows.
- Repeated extension capture requests must not create duplicate jobs.
- Failed external API calls must be retryable.

Use exponential backoff and a maximum retry policy. Retain failed operations for inspection rather than silently discarding them.

---

# 12. Job deduplication and matching

A job may be captured from multiple platforms or multiple times.

Normalize before comparing.

## 12.1 URL normalization

- Remove known tracking parameters.
- Normalize trailing slashes.
- Normalize host casing.
- Preserve meaningful ATS job IDs.
- Avoid removing parameters that identify the actual listing.

## 12.2 Matching signals

| Signal | Confidence |
|---|---|
| Exact normalized job URL | Very high |
| Exact ATS job ID and platform | Very high |
| Same company + normalized title | High |
| Same company domain + title | High |
| Similar description | Medium |
| Same company only | Low |

A low-confidence match should not automatically merge records.

## 12.3 Company normalization

Normalize company names for comparison, but preserve the original display name.

Examples:

- `Example Technologies Pvt Ltd`
- `Example Technologies`
- `Example Tech`

These may be related, but normalization should not automatically merge unrelated legal entities.

---

# 13. Security and privacy

Security must be part of the first implementation phase.

## 13.1 User isolation

Every query involving a user-owned resource must be scoped to the authenticated user.

A user must not be able to access another user's:

- Jobs.
- Applications.
- Companies.
- Emails.
- Integrations.
- Reminders.
- Sync records.

Add tests for cross-user access to every major resource.

Consider PostgreSQL Row-Level Security as an additional defense later. It does not replace application-level authorization.

## 13.2 OAuth security

- Validate OAuth state.
- Validate redirect URIs.
- Encrypt access and refresh tokens.
- Never expose integration tokens to the frontend.
- Never log OAuth credentials.
- Support token revocation and disconnect.
- Keep login scopes separate from integration scopes.

## 13.3 API security

- Secure authentication cookies.
- CSRF protection for cookie-authenticated mutations.
- Rate limiting.
- Request validation.
- CORS allowlist.
- HTTPS only in production.
- Input size limits.
- Audit important account and integration operations.

## 13.4 Job URL extraction security

If the backend fetches a user-provided job URL:

- Allow only HTTP and HTTPS.
- Block private, loopback, link-local, and internal network destinations.
- Validate DNS resolution and redirect destinations.
- Apply response size and timeout limits.
- Do not forward internal credentials.
- Protect against SSRF.

Prefer extension-side extraction of the current page rather than blindly fetching arbitrary URLs from the backend.

## 13.5 Data lifecycle

Provide:

- Disconnect Gmail.
- Disconnect Sheets.
- Export user data.
- Delete account and associated data.
- Remove stored OAuth credentials when an integration is disconnected.
- Defined retention for email metadata and logs.

---

# 14. Testing strategy

## 14.1 Backend unit tests

- Job URL normalization.
- Company normalization.
- Job deduplication.
- Application status transitions.
- Email classification.
- Email matching confidence.
- Sheets row mapping.
- Outbox retry logic.

## 14.2 API integration tests

- Create and retrieve jobs.
- Create applications.
- Update application status.
- Append application events.
- Filter and paginate applications.
- Connect and disconnect integrations.
- Create reminders.
- Access control.

## 14.3 Multi-user tests

- User A cannot retrieve User B's job.
- User A cannot update User B's application.
- User A cannot access User B's Gmail integration.
- User A cannot read User B's email records.
- User A cannot synchronize User B's spreadsheet.

## 14.4 Integration tests

- Duplicate Gmail message.
- Unmatched email.
- Ambiguous application match.
- Gmail authorization revoked.
- Sheets API unavailable.
- Repeated outbox event.
- Duplicate browser capture.
- Expired OAuth token.

## 14.5 Extension tests

Test against different kinds of pages:

- JSON-LD job pages.
- Pages with only metadata.
- Generic career websites.
- ATS job listings.
- Pages with dynamically rendered content.
- Pages with incomplete job information.

---

# 15. Repository structure

Use a monorepo.

```text
applytrack/
│
├── apps/
│   ├── api/
│   ├── web/
│   └── extension/
│
├── packages/
│   ├── shared-types/
│   └── config/
│
├── infrastructure/
│   ├── docker/
│   ├── nginx/
│   └── scripts/
│
├── docs/
│   ├── architecture.md
│   ├── database.md
│   ├── api-contracts.md
│   ├── integrations.md
│   └── development.md
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

Keep the shared package limited to genuinely shared contracts and utilities. The backend's Pydantic models and frontend's Zod schemas should not become tightly coupled to each other's runtime implementation.

## 15.1 Local development services

Docker Compose should provide:

- PostgreSQL.
- Redis.
- FastAPI.
- ARQ worker.
- React development server.

The Chrome extension can run through its own development/build command.

Example commands:

```bash
# Start infrastructure
docker compose up -d postgres redis

# Backend
cd apps/api
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload

# Worker
uv run arq app.workers.worker.WorkerSettings

# Frontend
cd apps/web
pnpm install
pnpm dev

# Extension
cd apps/extension
pnpm install
pnpm dev
```

---

# 16. Phased implementation roadmap

Build in vertical slices. Each phase should result in something working, not just a large collection of unfinished modules.

## Phase 0 — Project foundation

**Goal:** Establish a reliable development environment.

Tasks:

- Create monorepo.
- Configure Python and frontend tooling.
- Configure Docker Compose.
- Add PostgreSQL and Redis.
- Configure FastAPI.
- Configure React and Vite.
- Configure environment settings.
- Add structured logging.
- Add health endpoints.
- Configure Alembic.
- Add CI checks for formatting, linting, and tests.

**Acceptance criteria:**

- Entire project starts locally.
- API health check works.
- Frontend loads.
- PostgreSQL connection works.
- Redis connection works.
- Database migrations run successfully.

## Phase 1 — Authentication and database

**Goal:** Establish multi-user ownership correctly.

Tasks:

- Create user model.
- Implement Google OAuth login.
- Implement secure session handling.
- Add authenticated-user dependency.
- Create database models.
- Add migrations.
- Add user ownership validation.
- Add tests for cross-user access.

**Acceptance criteria:**

- User can sign in.
- User can retrieve their profile.
- Protected routes reject unauthenticated requests.
- Users cannot access each other's records.

## Phase 2 — Core job and application management

**Goal:** Make ApplyTrack useful without external integrations.

Tasks:

- Company CRUD.
- Job CRUD.
- Application CRUD.
- Application event service.
- Application status transitions.
- Job and company association.
- URL normalization.
- Job deduplication.
- Application filtering and pagination.
- Follow-up reminders.

**Acceptance criteria:**

- User can create a company.
- User can save a job.
- User can mark a job as applied.
- Application status can be updated.
- Every status change appears in the timeline.
- Duplicate job captures are handled safely.

## Phase 3 — Dashboard MVP

**Goal:** Deliver the primary product interface.

Tasks:

- Application layout and navigation.
- Overview page.
- Application table.
- Search and filtering.
- Application details.
- Saved jobs page.
- Company page.
- Manual job creation.
- Status update interactions.
- Empty, loading, and error states.
- Responsive layout.

**Acceptance criteria:**

A user can sign in, manually add jobs, track applications, update statuses, view application history, and see dashboard metrics without installing anything else.

This is the first major product milestone.

## Phase 4 — Chrome extension

**Goal:** Capture jobs from arbitrary websites.

Tasks:

- Configure Manifest V3.
- Implement content script.
- Implement JSON-LD extraction.
- Implement metadata extraction.
- Implement generic DOM extraction.
- Add platform adapters only when required.
- Implement popup UI.
- Implement extension authentication.
- Add Save Job and Mark as Applied actions.
- Integrate with `/jobs/capture`.
- Add idempotency.
- Add user correction workflow.

**Acceptance criteria:**

A user can visit a job listing, open the extension, review extracted information, and save the job to ApplyTrack.

The extension must work on multiple unrelated job websites.

## Phase 5 — Google Sheets integration

**Goal:** Provide an external tracking spreadsheet.

Tasks:

- Implement Sheets OAuth.
- Select or create spreadsheet.
- Select worksheet.
- Implement column mapping.
- Implement stable application IDs.
- Implement transactional outbox.
- Implement ARQ synchronization worker.
- Add retry and error reporting.
- Add manual synchronization.
- Add integration management UI.

**Acceptance criteria:**

Creating or updating an application in ApplyTrack eventually creates or updates the corresponding spreadsheet row. Repeated synchronization must not create duplicate rows.

## Phase 6 — Gmail integration

**Goal:** Automatically detect application-related events.

Tasks:

- Implement Gmail OAuth.
- Encrypt stored credentials.
- Implement incremental email synchronization.
- Store Gmail History API state.
- Implement email parsing.
- Implement event classification.
- Implement application matching.
- Implement review queue.
- Implement event creation.
- Implement status updates.
- Add integration settings.
- Implement watch renewal and Pub/Sub notifications for production.

**Acceptance criteria:**

Application confirmation, interview, assessment, offer, and rejection emails can be detected and associated with the correct application. Ambiguous messages must be reviewed by the user.

## Phase 7 — Analytics and automation

**Goal:** Improve job-search visibility.

Tasks:

- Application trend analytics.
- Response rate.
- Interview conversion.
- Source performance.
- Time-to-response metrics.
- Follow-up reminders.
- Recent activity improvements.
- Optional Kanban view.
- Export functionality.

**Acceptance criteria:**

Users can understand their application activity and upcoming follow-ups from the dashboard.

## Phase 8 — Production readiness

**Goal:** Make the SaaS reliable and safe to operate.

Tasks:

- Production Docker configuration.
- Nginx reverse proxy.
- HTTPS.
- OAuth production configuration and verification.
- Rate limiting.
- Background worker monitoring.
- Error reporting.
- Database backups.
- Data export and deletion.
- Integration revocation.
- Retention policies.
- Load and security testing.
- Deployment documentation.

**Acceptance criteria:**

The application can be deployed, monitored, backed up, and operated without relying on a developer's local environment.

---

# 17. First end-to-end milestone

Do not attempt to implement every integration before validating the core domain model.

The first complete workflow should be:

```text
User signs in
      |
Creates a job manually
      |
Creates an application
      |
Updates status to Applied
      |
Application event is created
      |
Dashboard updates
      |
User sees application history
```

Then build the extension capture workflow:

```text
User opens any job listing
      |
Extension extracts job information
      |
User reviews and confirms
      |
POST /jobs/capture
      |
Backend deduplicates
      |
Job saved to PostgreSQL
      |
Dashboard displays the job
```

After this works, add Sheets and Gmail.

---

# 18. Engineering decisions and constraints

| Decision | Choice |
|---|---|
| Primary database | PostgreSQL |
| Variable extraction metadata | JSONB |
| Backend architecture | Modular monolith |
| Frontend priority | Dashboard first |
| Source of truth | PostgreSQL |
| Job capture | Chrome extension + manual |
| Email detection | Gmail API |
| Spreadsheet output | Google Sheets |
| Background processing | ARQ + Redis |
| Synchronization reliability | Transactional outbox |
| Duplicate prevention | Idempotency + unique constraints |
| Uncertain email matches | Manual review |
| Deployment | Docker Compose + Nginx |

## Implementation rules

1. Do not put business logic inside FastAPI route handlers.
2. Do not let the extension communicate directly with PostgreSQL.
3. Do not let integrations modify application state without using domain services.
4. Do not trust user IDs from request payloads.
5. Do not use Redis as the only record of pending synchronization work.
6. Do not store application history as a mutable JSON array.
7. Do not silently merge uncertain job records.
8. Do not silently attach ambiguous emails to applications.
9. Do not implement two-way Sheets synchronization in the MVP.
10. Do not introduce microservices or multi-agent architecture without a demonstrated need.

---

# 19. Definition of MVP completion

ApplyTrack MVP is complete when a user can:

- Sign in.
- Open a functional dashboard.
- Manually create and save jobs.
- Capture jobs using the Chrome extension.
- Mark jobs as applied.
- Track application status.
- View application history.
- Search and filter applications.
- Connect Google Sheets and synchronize records.
- Connect Gmail and detect application-related emails.
- Review uncertain email matches.
- Disconnect integrations.
- Export or delete their account data.

**The priority is a dependable tracking system, not the number of integrations.** A polished dashboard backed by a correct application model is more valuable than a collection of integrations that produce duplicate or incorrect records.