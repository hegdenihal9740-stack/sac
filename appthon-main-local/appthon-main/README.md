# APPTHON

## Development

```powershell
npm install
npm run dev
```

Run `npm run build` to create this site's production build, or `npm test` to run tests. For the combined static `dist` export, build from the workspace root; Appthon's static files are placed under `dist/appthon/`. Server-backed features require the shared PHP API and are not included in the static export.

## Local development with XAMPP

Start Apache and MySQL from the XAMPP Control Panel. The local Apache virtual host should serve the PHP API from `shared-php-backend` and proxy `/appthon/` to the Vite server on port `8084`. The PHP backend uses the existing `sac_suite` database; do not import `schema.sql` over an existing database.

From this project directory, start the app in PowerShell:

```powershell
$env:PHP_API_ORIGIN = "http://appthon.sac.localhost"
npm run dev
```

Open `http://appthon.sac.localhost/` (redirects to `/appthon/`). The XAMPP virtual host is machine-local and is not included in this repository.
