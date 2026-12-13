# Known Limitations — GrafanaJalali

`GrafanaJalali` uses only public `@grafana/data`, `@grafana/ui`, and `@grafana/runtime` APIs and avoids fragile DOM hacks. Because of Grafana's plugin architecture:

1. **Built-in Top-Bar Time Picker Cannot Be Replaced:**
   Grafana does not expose a public extension point to replace or localize the global header time picker. Instead, place a `Jalali (Shamsi) Date Panel` in **Picker** mode on your dashboard — it drives the real dashboard time range via `PanelProps.onChangeTimeRange`.
2. **Core Grafana Panels Cannot Be Rewritten:**
   Core panels (core Time Series, core Table, Logs, Alerting) use Grafana's internal date formatting functions, which frontend plugins cannot hook. Use this plugin's **Table** and **Time Series** modes for Jalali timestamps and axis labels.
3. **Display-Only Conversion:**
   All queries and URL `from`/`to` parameters remain standard Unix epoch milliseconds / Gregorian ISO timestamps so every Grafana datasource (Prometheus, InfluxDB, Loki, PostgreSQL, Zabbix, etc.) works without modification.
4. **Timezone Fallback:**
   When a dashboard timezone is set to `browser`, the panel resolves the browser's IANA timezone via `Intl.DateTimeFormat().resolvedOptions().timeZone`. If unset or invalid, it defaults to `Asia/Tehran`, and can be overridden per panel.
