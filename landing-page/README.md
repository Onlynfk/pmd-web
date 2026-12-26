# Acolyte landing page

Voice-first Acolyte product landing page, based on the reviewed private V4 concept. The black iPhone 18 Pro Max bezel is a licensed dimension-accurate mockup.

## Local development

```sh
npm install
npm run dev
npm test
npm run build
```

Local preview: http://127.0.0.1:5174/ (separate from the admin).
Production build: `dist/`.

The voice, call, task, integrations and waitlist demos are simulated. No actual signups, calls, emails or external actions occur. Keep the preview's noindex directive until the public launch requirements are approved. See DESIGN.md for provenance and design decisions. The existing admin app remains independent in ../admin.

## Firebase Hosting (separate Acolyte project)

Project ID and Hosting site: `acolytee-web`. The default preview URL is https://acolytee-web.web.app/.

```sh
npm run build
firebase deploy --only hosting --project acolytee-web
```

Hosting preview remains no-index and uses simulated signups until the waitlist is connected. No custom domain is attached by this configuration. Admin hosting and the backend are separate.

## Waitlist integration

The header/hero popup and the bottom form both call the same optional
`VITE_WAITLIST_API_URL` endpoint. Leave it unset for simulated review builds.
When the backend has been approved and deployed, point it to
`https://api.acolytee.com/public/waitlist`, rebuild, and deploy Hosting.
Only the public URL is in the frontend; the Resend key must remain server-side.
The API is disabled until the backend feature flag is enabled.

The email logo is available in the build at `/email/acolyte-logo.png`.
After a separately approved Hosting release, verify the PNG URL before updating
the Resend template to use it. The privacy notice is included at `/privacy.html`;
confirm the contact information and retention policy before accepting actual signups.
