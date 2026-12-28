<div align="center">


# GrafanaJalali
  <img width="5120" height="2560" alt="GrafanaJalali" src="https://github.com/user-attachments/assets/f2671118-0b47-4f34-9b10-67a4630465bc" />

**Persian (Jalali / Shamsi) date range picker, table, and time-series panel plugin for Grafana 12.x & 13.x**

[![CI](https://github.com/rezaxzarei/GrafanaJalali/actions/workflows/ci.yml/badge.svg)](https://github.com/rezaxzarei/GrafanaJalali/actions/workflows/ci.yml)
[![Grafana](https://img.shields.io/badge/Grafana-12.x%20%7C%2013.x-F46800?style=flat&logo=grafana&logoColor=white)](https://grafana.com/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-2ea44f?style=flat)](LICENSE)

[![LinkedIn](https://img.shields.io/badge/LinkedIn-rezaxzarei-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/rezaxzarei)
[![Telegram](https://img.shields.io/badge/Telegram-%40rezaxzarei-26A5E4?style=flat&logo=telegram&logoColor=white)](https://t.me/rezaxzarei)

[Overview](#overview) • [Panel Modes](#panel-modes) • [Production Deployment](#production-deployment) • [Configuration](#configuration) • [Testing](#testing) • [Limitations](#limitations) • [Author](#author)

</div>

---

## Overview

**GrafanaJalali** brings native Persian (**Jalali / Shamsi**) calendar support to Grafana dashboards without modifying Grafana core, database schemas, or datasource queries.

- **Zero core modifications** — Built exclusively with public `@grafana/data`, `@grafana/ui`, and `@grafana/runtime` APIs.
- **Display-only conversion** — All queries and dashboard time ranges remain standard Unix epoch / Gregorian, ensuring full compatibility with Prometheus, Loki, InfluxDB, PostgreSQL, Zabbix, and every other Grafana datasource.
- **Frontend-only architecture** — No backend binary required; runs entirely in the browser using native `Intl.DateTimeFormat` (`persian` calendar) and `jalaali-js`.
- **Native Grafana UX** — Full Light & Dark theme integration (`useTheme2` / `useStyles2`) with scoped Persian RTL layout.

---

## Panel Modes

Add **Jalali (Shamsi) Date Panel** to any dashboard and select its mode under **Panel options → View Mode**:

| Mode | Identifier | Capabilities |
| :--- | :--- | :--- |
| **Jalali Time Range Picker** | `picker` | Persian RTL calendar & `HH:mm:ss` selector plus Jalali quick ranges (**امروز**, **این ماه**, **ماه گذشته**, **امسال**). Drives the dashboard time range via `PanelProps.onChangeTimeRange`. |
| **Jalali Table** | `table` | Auto-detects `FieldType.time` columns, formats timestamps in Jalali with Gregorian hover tooltips, and supports raw-value sorting & pagination. |
| **Jalali Time Series** | `timeseries` | `uPlot`-powered multi-series chart with adaptive Jalali X-axis ticks, Persian RTL hover tooltip, series legend, and drag-to-zoom. |

---

## Production Deployment

### 1. Build & Package

> **Build requirement:** Node.js `>= 24.5` on your CI/build machine (not required on the Grafana server).

```bash
git clone git@github.com:rezaxzarei/GrafanaJalali.git
cd GrafanaJalali
npm ci
npm run build
npm run package
```

Output archive: `release/rezaxzarei-grafanajalali.zip`

### 2. Private Signing (Recommended)

Bind a private signature (`dist/MANIFEST.txt`) to your Grafana root URL(s):

```bash
export GRAFANA_ACCESS_POLICY_TOKEN="<your-grafana-cloud-token>"
npx @grafana/sign-plugin@latest --rootUrls https://grafana.example.com
npm run package
```

### 3. Install on Grafana Server

<details open>
<summary><strong>Linux (<code>grafana-server</code>)</strong></summary>

```bash
sudo unzip release/rezaxzarei-grafanajalali.zip -d /var/lib/grafana/plugins/
sudo chown -R grafana:grafana /var/lib/grafana/plugins/rezaxzarei-grafanajalali
sudo systemctl restart grafana-server
```

</details>

<details>
<summary><strong>Docker / Kubernetes (Read-Only Volume Mount)</strong></summary>

```yaml
services:
  grafana:
    image: grafana/grafana:13.0.0
    volumes:
      - ./rezaxzarei-grafanajalali:/var/lib/grafana/plugins/rezaxzarei-grafanajalali:ro
```

</details>

<details>
<summary><strong>Air-Gapped / Unsigned Internal Deployment</strong></summary>

If deploying without `MANIFEST.txt`, allowlist the plugin ID in `/etc/grafana/grafana.ini`:

```ini
[plugins]
allow_loading_unsigned_plugins = rezaxzarei-grafanajalali
```

Or via environment variable:

```bash
GF_PLUGINS_ALLOW_LOADING_UNSIGNED_PLUGINS=rezaxzarei-grafanajalali
```

</details>

---

## Configuration

| Panel Option | Supported Values | Default |
| :--- | :--- | :--- |
| **View Mode** | `picker`, `table`, `timeseries` | `picker` |
| **Date Format** | `YYYY/MM/DD`, `YYYY-MM-DD`, `D MMMM YYYY` | `YYYY/MM/DD` |
| **Digits** | Persian (`۰-۹`), Latin (`0-9`) | Persian |
| **Time Zone Override** | Any valid IANA timezone (e.g. `Asia/Tehran`, `UTC`) | Dashboard TZ → fallback `Asia/Tehran` |
| **Show Seconds** | `true` / `false` | `true` |
| **Gregorian Tooltip** | `true` / `false` | `true` |

---

## Testing

```bash
npm run lint
npm run typecheck
npm run test:ci
```

Automated Jest unit tests validate:
- Leap-year & Nowruz boundaries: `1399/12/30 = 2021-03-20`, `1403/01/01 = 2024-03-20`, `1403/12/30 = 2025-03-20`, `1404/01/01 = 2025-03-21`
- Jalali quick ranges (`thisMonth`, `lastMonth`, `thisYear`) across Nowruz and leap Esfand
- `Asia/Tehran` midnight boundaries and historical pre-2022 DST transitions
- React 19 component rendering and `onChangeTimeRange` integration

---

## Limitations

To remain upgrade-safe and avoid fragile DOM hacks, this plugin uses only public Grafana APIs:

- **Cannot replace** Grafana's built-in top-bar time picker.
- **Cannot alter** dates or axes inside core Grafana panels (core Time Series, core Table, Logs, Alerting).

See [docs/LIMITATIONS.md](docs/LIMITATIONS.md) for full details.

---

## Author

**Reza Zarei**

[![GitHub](https://img.shields.io/badge/GitHub-rezaxzarei-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/rezaxzarei)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-rezaxzarei-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/rezaxzarei)
[![Telegram](https://img.shields.io/badge/Telegram-%40rezaxzarei-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://t.me/rezaxzarei)

---

## License

Released under the [MIT License](LICENSE).
