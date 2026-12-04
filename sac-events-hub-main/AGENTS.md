## Project rules

- Imported from github.com/AnayaAcharya24/sac-events-unite; the app has no backend, and visitor state (saved events, profile edits, follows) lives in localStorage behind `src/lib/*` stores. Why: keeps the UI unchanged if a backend replaces them later.
- `/u/$handle` is an intentionally blank white page (no header, footer or content, only a top-left back arrow) that the header profile icon opens; keep the route. Why: the Instagram-style feed and profile were removed at the user's request.
- There is no `/explore` route; do not link to it. Why: the Explore feed was removed; never rebuild it or a replacement.
