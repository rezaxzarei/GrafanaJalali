# GrafanaJalali (`rezaxzarei-grafanajalali`)

Production-ready Persian (**Jalali / Shamsi**) date panel plugin for **Grafana 12.x and 13.x** (React 19 compatible), built strictly with public `@grafana/*` APIs.

- **Frontend-only:** No backend binary, no database changes, no Grafana core modifications.
- **Display-only conversion:** All datasource queries and dashboard time ranges stay in standard Unix epoch / Gregorian time, ensuring full compatibility with Prometheus, Loki, InfluxDB, PostgreSQL, Zabbix, and any other Grafana datasource.
- **Themes & RTL:** Native Light and Dark Grafana theme support (`useTheme2` / `useStyles2`) with scoped Persian RTL layout.

---

## Panel Modes

Add **Jalali (Shamsi) Date Panel** to any dashboard and select one of three modes in **Panel options → View Mode**:

| Mode | Purpose |
|---|---|
| **انتخابگر بازه زمانی (`picker`)** | Persian RTL calendar & `HH:mm:ss` range picker plus Jalali quick ranges (**امروز**, **این ماه**, **ماه گذشته**, **امسال**). Updates the dashboard time range via `onChangeTimeRange` so all panels on the dashboard re-query automatically. |
| **جدول شمسی (`table`)** | Sortable, paginated table that automatically detects `FieldType.time` columns and renders timestamps in Jalali (with optional Gregorian hover tooltips). |
| **نمودار سری زمانی (`timeseries`)** | `uPlot`-powered multi-series chart with adaptive Jalali X-axis ticks, Persian RTL hover tooltip, legend, and drag-to-zoom. |

### Panel Options

| Option | Values / Default |
|---|---|
| **Date Format** | `YYYY/MM/DD` (default), `YYYY-MM-DD`, `D MMMM YYYY` |
| **Digits** | Persian (`۰۱۲۳۴۵۶۷۸۹`, default) or Latin (`0123456789`) |
| **Time Zone Override** | Optional IANA timezone; when blank, uses the dashboard timezone and falls back to `Asia/Tehran` |
| **Show Seconds** | On / Off |
| **Gregorian Tooltip** | On / Off (hover any Jalali timestamp to view the exact Gregorian equivalent) |

---

## Production Build & Packaging

Requires **Node.js >= 24.5** on your build machine (not required on the Grafana server):

```bash
git clone git@github.com:rezaxzarei/GrafanaJalali.git
cd GrafanaJalali
npm ci
npm run build
npm run package
```

This outputs the production bundle in `dist/` and the distributable archive at `release/rezaxzarei-grafanajalali.zip`.

---

## Production Deployment

### 1. Private Plugin Signing (Recommended)

Grafana verifies plugin signatures in production. To sign `dist/` for your private Grafana URL(s):

```bash
export GRAFANA_ACCESS_POLICY_TOKEN="<your-grafana-cloud-token>"
npx @grafana/sign-plugin@latest --rootUrls https://grafana.example.com
npm run package
```

Verify `dist/MANIFEST.txt` exists before deploying.

### 2. Linux (`grafana-server`)

```bash
sudo unzip release/rezaxzarei-grafanajalali.zip -d /var/lib/grafana/plugins/
sudo chown -R grafana:grafana /var/lib/grafana/plugins/rezaxzarei-grafanajalali
sudo systemctl restart grafana-server
```

### 3. Docker / Kubernetes (Production)

Mount the extracted `rezaxzarei-grafanajalali/` directory read-only into `/var/lib/grafana/plugins/rezaxzarei-grafanajalali`:

```yaml
services:
  grafana:
    image: grafana/grafana:13.0.0
    volumes:
      - ./rezaxzarei-grafanajalali:/var/lib/grafana/plugins/rezaxzarei-grafanajalali:ro
```

### 4. Unsigned Internal / Air-Gapped Deployment

If you deploy without signing `MANIFEST.txt`, explicitly allowlist the plugin ID in `/etc/grafana/grafana.ini`:

```ini
[plugins]
allow_loading_unsigned_plugins = rezaxzarei-grafanajalali
```

Or via environment variable:

```bash
GF_PLUGINS_ALLOW_LOADING_UNSIGNED_PLUGINS=rezaxzarei-grafanajalali
```

Restart Grafana after changing the configuration.

---

## Known Limitations

Using public Grafana plugin APIs (without unsupported DOM hacks):
- A plugin **cannot replace** Grafana's built-in top-bar time picker.
- A plugin **cannot modify** dates or axes inside core Grafana panels (core Time Series, core Table, Logs, Alerting).

See [docs/LIMITATIONS.md](docs/LIMITATIONS.md) for details.

---

## Verification & Unit Tests

```bash
npm run lint
npm run typecheck
npm run test:ci
```

Tests verify leap-year boundaries (`1399/12/30`, `1403/01/01`, `1403/12/30`, `1404/01/01`), Nowruz quick ranges (`thisMonth` / `lastMonth` / `thisYear`), `Asia/Tehran` midnight & pre-2022 DST transitions, and React panel rendering.

---

## License

[MIT](LICENSE)
