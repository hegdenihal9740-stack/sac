# SAC COMMUNITY

## Development

```powershell
npm install
npm run dev
```

The local development gateway serves SAC at `http://localhost:8080/` and Appthon under the same address at `http://localhost:8080/appthon/`.
Vite hot-reload WebSockets use this gateway port too, including when opening the site from another device on the LAN.

From the workspace root, run these commands to create the combined static `dist` folder:

```powershell
npm run install:all
npm run build
```

The output contains SAC at `dist/index.html` and Appthon at `dist/appthon/index.html`, plus prerendered static routes and assets. The Appthon pages that load live event settings need the shared PHP API available while building; set `PHP_API_ORIGIN` before `npm run build` if it is not at `http://127.0.0.1:8090`.

This is a static frontend export only. The PHP/MySQL API and Appthon server functions are not bundled, so login, registration, submissions, admin actions, and live data still require a separately hosted backend and host rules for `/api/*` and client-side route fallbacks. For full server-backed functionality, use `npm start` with the combined server after `npm run build:apps`.
