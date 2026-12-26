## Pre-launch Acolyte waitlist (feature branch)

The public landing page posts JSON to `POST /public/waitlist`:
`{"email":"person@example.com","consent":true,"source":"popup","website":""}`.
The source is either `popup` or `landing`; website is a honeypot. A 202
response means the consented signup was saved, not that an email was delivered.
Duplicate addresses receive the same response without another signup or
welcome email. The isolated public app has its own CORS allowlist and rate limits.

### Data and workflow

```mermaid
erDiagram
    WAITLIST_SIGNUPS {
        uuid id PK
        string email UK
        datetime consented_at
        string source
        string status
        datetime first_attempt_at
        datetime last_attempt_at
        datetime event_accepted_at
    }
```

No relationship with app users or auth sessions is needed. Statuses are
pending, dispatching, accepted (Resend accepted the event, not delivery),
or review_required. The database unique email and atomic claim prevent concurrent
duplicates. The stable signup UUID is the provider's idempotency key. Retries
are throttled and stop before the provider's 24-hour idempotency window expires.
Expired ambiguous requests require manual review, not another send.
The Resend automation handles consent, segment membership, repeat suppression,
welcome email, and unsubscribes. It is separate from OTP mail.

### Rollout (requires separate production approval)

1. Verify the Resend automation "Acolyte Waitlist Welcome" is disabled while
   preparing the server. The segment is "Acolyte Waitlist"; the event is
   `acolyte.waitlist.joined`.
2. Apply the new Alembic revision to the explicitly approved PostgreSQL target.
   Review generated SQL before running. Back up the database first; downgrade
   drops the waitlist table, so do not downgrade once genuine signups exist.
3. Set `WAITLIST_RESEND_API_KEY` server-side using a full-access Resend API key
   (Events API, never the frontend). Keep the existing OTP key/sender unchanged.
   Set `WAITLIST_ALLOWED_ORIGINS` to the approved production landing URLs.
   Enable the Resend workflow only after the public PNG logo and template are
   verified and a monitored Reply-To is set. Confirm privacy notice.
4. Set `WAITLIST_ENABLED=true` only when the automation and backend are ready.
   Configure `VITE_WAITLIST_API_URL=https://api.acolytee.com/public/waitlist`
   in the separate frontend, build, deploy, then test one authorized email twice.
   Verify one DB record, one Resend contact, one accepted event, one email run,
   and actual inbox delivery. No public activation occurred during local tests.
5. Failed dispatches remain pending. To reconcile them, set the explicitly
   approved `ACOLYTE_WAITLIST_RETRY_DATABASE_URL` and run
   `uv run python -m scripts.retry_waitlist_events --limit 20` (dry run);
   add `--apply` only after confirming the target. Review expired ambiguous
   attempts in Resend rather than automatically replaying them.
   Confirm reverse-proxy IP forwarding before production; in-process rate
   limits are per worker and a honeypot is not comprehensive bot protection.

Rollback before live signups: disable the feature flag and switch the frontend
back to simulation; disable the Resend automation after pending runs are reviewed.
