# SAC COMMUNITY

## Development

```powershell
npm install
npm run dev
```

The local development gateway serves SAC at `http://localhost:8080/` and Appthon under the same address at `http://localhost:8080/appthon/`.
Vite hot-reload WebSockets use this gateway port too, including when opening the site from another device on the LAN.

Run `npm run build` to create the production build.
