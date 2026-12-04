## APPTHON architecture

- Keep Admin Demo Mode in browser memory only; every Live Mode read or mutation must pass the server-side administrator role check so evaluation access cannot reach production records.
- Keep Resend credentials and queue processing in server-only modules; delivery stays disabled until a verified sender, secure key, authorised worker caller, and explicit activation are configured.
- Logo images live in `public/` (not CDN pointers) so they also load on the local dev server; `Wordmark.tsx` picks the light version on dark surfaces.
- Opening logo splash is pure CSS in `__root.tsx` + `styles.css` so it renders in server HTML with no hydration flash; it plays on full page loads only.
- Admin registration, project, attendance, and event insights are pure functions in `src/lib/admin-logic.ts` tested in `src/test/admin-improvements.test.ts`.
