# APPTHON

## Development

```powershell
npm install
npm run dev
```

Run `npm run build` to create the production build, or `npm test` to run tests.

## Local development with XAMPP

Start Apache and MySQL from the XAMPP Control Panel. The local Apache virtual host should serve the PHP API from `shared-php-backend` and proxy `/appthon/` to the Vite server on port `8084`. The PHP backend uses the existing `sac_suite` database; do not import `schema.sql` over an existing database.

From this project directory, start the app in PowerShell:

```powershell
$env:PHP_API_ORIGIN = "http://appthon.sac.localhost"
npm run dev
```

Open `http://appthon.sac.localhost/` (redirects to `/appthon/`). The XAMPP virtual host is machine-local and is not included in this repository.
