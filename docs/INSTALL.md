# Installation, Packaging & Private Signing — GrafanaJalali

## 1. Local Development with Docker (Grafana 13)

```bash
npm install
npm run build
docker compose up --build
```

Visit `http://localhost:3000` and open **Dashboards → Jalali (Shamsi) Demo Dashboard**.

To watch for TypeScript/React changes while developing:

```bash
npm run dev
```

---

## 2. Packaging for Private Installation

Build the production bundle and create a distributable `.zip`:

```bash
npm run build
npm run package
```

This produces `release/rezaxzarei-jalali-panel.zip` containing the `rezaxzarei-jalali-panel/` folder ready for Grafana's plugins directory.

---

## 3. Private Plugin Signing (Recommended for Production)

Grafana requires plugins to be signed in production unless explicitly allowlisted. To create a **Private** signature bound to your Grafana server's root URL(s):

1. Create a Grafana Cloud Access Policy token with `plugins:write` scope (free Grafana Cloud account).
2. Run `@grafana/sign-plugin` against `dist/`:

```bash
export GRAFANA_ACCESS_POLICY_TOKEN="<your-token>"
npx @grafana/sign-plugin@latest --rootUrls https://grafana.example.com
```

3. Confirm `dist/MANIFEST.txt` was generated, then re-run `npm run package` to include `MANIFEST.txt` in the zip.

---

## 4. Installing on a Production Grafana Server (12.x / 13.x)

### Option A — Signed Private Plugin (Recommended)
```bash
sudo unzip release/rezaxzarei-jalali-panel.zip -d /var/lib/grafana/plugins/
sudo chown -R grafana:grafana /var/lib/grafana/plugins/rezaxzarei-jalali-panel
sudo systemctl restart grafana-server
```

### Option B — Unsigned Internal Deployment (Without Cloud Token)
If you run an air-gapped or internal Grafana instance without signing `MANIFEST.txt`, explicitly allowlist the plugin ID in `/etc/grafana/grafana.ini`:

```ini
[plugins]
allow_loading_unsigned_plugins = rezaxzarei-jalali-panel
```

Or via Docker environment variable:

```yaml
environment:
  GF_PLUGINS_ALLOW_LOADING_UNSIGNED_PLUGINS: rezaxzarei-jalali-panel
```

Then restart Grafana.
