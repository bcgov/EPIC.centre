# EPIC.centre Database

Last reviewed: 2026-09-17

EPIC.centre uses PostgreSQL with SQLAlchemy models and Alembic migrations through Flask-Migrate. In OpenShift, the database is provided by the Patroni chart under `deployment/charts/centre-patroni/`.

## Runtime Databases

| Environment | Database |
| --- | --- |
| Local development | PostgreSQL from `centre-api/docker-compose.yml`, exposed on host port `54332` |
| Local tests | PostgreSQL from `centre-api/docker-compose.yml`, exposed on host port `54333`, or another configured test DB |
| OpenShift | Patroni-backed PostgreSQL service consumed by `centre-api` |

## Main Tables

| Table | Model | Purpose |
| --- | --- | --- |
| `applications` | `Application` | EPIC application registry |
| `user_applications` | `UserApplication` | Per-user application metadata, sort order, and bookmarks |
| `access_requests` | `AccessRequests` | User access request status; `updated_by` names the admin who approved or denied it |
| `access_audit` | `AccessAudit` | One row per access change made through Centre (approve, deny, grant, revoke, user update): who, to whom, when, and whether EPIC.auth applied it. Never updated or deleted. Admins read it on the EPIC.auth page's Access Log tab |
| `user_settings` | `UserSettings` | Per-user UI preferences |
| `login_histories` | `EaoAnalytics` | Last login/launch timestamp by user and application |
| `email_queue` | `EmailQueue` | Queued notification payloads |
| `application_urls` | `ApplicationUrl` | Application/environment URLs; one active URL per app and environment, linked to its certificate |
| `ssl_certificates` | `SslCertificate` | One row per https origin: last check results and renewal tracking |
| `ssl_notifications` | `SslNotification` | SSL renewal reminders already sent, one row per reminder and recipient |

## Seeded Applications

Application rows are seeded by migrations:

| Application name | Display title |
| --- | --- |
| `condition_repository` | Condition Repository |
| `epic_compliance` | EPIC.compliance |
| `document_search` | Document Search |
| `epic_track` | EPIC.track |
| `epic_public` | EPIC.public |
| `epic_submit` | EPIC.submit |
| `epic_engage` | EPIC.engage |
| `intranet` | Intranet |
| `epic_centre` | EPIC.centre, inactive row used for Centre analytics |

## Migration Note

Migrations live in `centre-api/migrations/versions/`. The `centre-api` OpenShift deployment runs `flask db upgrade` in an init container through `centre-api/pre-hook-update-db.sh` before the API container starts.
