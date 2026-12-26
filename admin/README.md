# Acolyte Admin

This dashboard uses Acolyte’s existing email-code login. FastAPI
checks the active session, role in the token, and current role in the database.
The browser keeps its admin session in an HttpOnly, SameSite=Strict cookie
scoped to the admin API. A session survives refreshes and browser restarts until
the original access token expires, capped at eight hours. Sign-out revokes it.

## Local preview

Start the existing FastAPI app on loopback port 8000 with a development database,
cache, and email configuration. Then, in this directory:

```sh
npm ci
npm run dev
```

Visit http://127.0.0.1:5173/admin/. Use an existing development admin, not a
production account. The dev server passes the auth and dashboard routes to
FastAPI. No additional database migrations are needed.

## Task management

Use the Tasks tab to look up tasks, create one for an active account, or
edit its title, UTC schedule, priority, status, and reminder settings.
The existing task status rules apply. Delete requires confirmation and marks
the task deleted rather than removing its database row. Task notes and account
reassignment are not exposed by the admin editor.

## Server release checklist

- Build on a workstation or in CI with `npm ci && npm run build`. Publish only
  `dist/` under `/admin/` on the existing HTTPS origin. Redirect `/admin` to
  `/admin/`. Node is not needed on the production server.
- Deploy the FastAPI change through the existing release process. On the same
  host, route `/auth/` and `/api/admin/` to FastAPI without stripping their
  prefixes; preserve the Authorization header. Do not cache dashboard or auth API responses.
- Restrict staff dashboard routes at the network edge where available, without
  restricting the shared mobile auth routes. The API role checks remain required.
- Before going live, sign in with a staging admin, compare the count with the
  database, verify sign-out, and check signed-out and normal-user requests.
