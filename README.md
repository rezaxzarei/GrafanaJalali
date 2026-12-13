# GrafanaJalali (`rezaxzarei-jalali-panel`)

Standalone Persian (**Jalali / Shamsi**) date panel plugin for **Grafana 12.x and 13.x** (React 19 compatible), scaffolded with `@grafana/create-plugin` using **only public `@grafana/*` APIs**.

- **Frontend-only** — no backend binary, no database changes, no core patches.
- **Display conversion only** — all datasource queries stay in standard Unix epoch / Gregorian time.
- **Three built-in panel modes:**
  1. **Jalali Time Range Picker (`picker`)** — Persian RTL calendar + `HH:mm:ss` range selector and Jalali quick ranges (**امروز**, **این ماه**, **ماه گذشته**, **امسال**) that update the dashboard time range via `PanelProps.onChangeTimeRange`.
  2. **Jalali Table (`table`)** — Sortable, paginated table converting all `FieldType.time` columns to Jalali (with Gregorian hover tooltips).
  3. **Jalali Time Series (`timeseries`)** — `uPlot`-powered multi-series chart with adaptive Jalali X-axis ticks, Persian RTL hover tooltip, legend, and drag-to-zoom (`onChangeTimeRange`).
- **Panel Options:** Date format (`YYYY/MM/DD`, `YYYY-MM-DD`, `D MMMM YYYY`), Persian or Latin digits, timezone override (defaults to dashboard timezone, fallback `Asia/Tehran`), show seconds, Gregorian tooltip toggle.
- **Light & Dark Themes:** Built with `useTheme2()` / `useStyles2()` from `@grafana/ui` and scoped `dir="rtl"`.

---

## What a Grafana Plugin Cannot Do

Using public plugin APIs (without unsupported DOM hacks):
- A plugin **cannot replace** Grafana's built-in top-bar time picker.
- A plugin **cannot rewrite** dates or axis labels inside core Grafana panels (core Time Series, core Table, Logs, Alerting).

Instead, drop a `Jalali (Shamsi) Date Panel` in **Picker** mode at the top of your dashboard to drive the dashboard time range, and use **Table** / **Time Series** modes for Jalali visualizations. See [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

---

## Development (Docker + Hot Reload)

```bash
npm install
npm run dev
```

In a second terminal, start Grafana 13 with the pre-provisioned Jalali demo dashboard:

```bash
docker compose up --build
```

Open `http://localhost:3000` (default credentials: `admin` / `admin`) and open **Jalali (Shamsi) Demo Dashboard**.

---

## Automated Tests & React 19 Check

Unit tests verify leap-year boundaries (`1399/12/30 = 2021-03-20`, `1403/01/01 = 2024-03-20`, `1403/12/30 = 2025-03-20`, `1404/01/01 = 2025-03-21`), Nowruz quick ranges (`thisMonth`, `lastMonth`, `thisYear`), `Asia/Tehran` midnight & pre-2022 DST transitions, and React panel rendering:

```bash
npm run test:ci
npm run typecheck
npm run build
npx -y @grafana/react-detect@latest
```

---

## Packaging & Private Signing

See [docs/INSTALL.md](docs/INSTALL.md) for full packaging (`npm run package`), private plugin signing (`npx @grafana/sign-plugin@latest --rootUrls ...`), and production installation steps.

---

## License

[MIT](LICENSE)
