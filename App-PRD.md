# PRD — ADH PR & Satisfaction Dashboard (SQLite Edition)

Last updated: {{DATE}}

---

## 1. Product Overview

A web dashboard for **ATELIER de Hoteles (ADH)** leadership that consolidates the latest **PR activity, guest satisfaction (CSAT & NPS), reputation signals, weather readiness, and key announcements** across resorts. The experience is optimised for rapid comprehension, easy updates, and on-brand presentation.

---

## 2. Objectives

* Provide a single source of truth for PR, satisfaction, and reputation performance.
* Surface weather risks and operational highlights in the same context.
* Allow authorised staff to update data quickly through a built-in editor and secure APIs.
* Remain lightweight to deploy on internal infrastructure (e.g., Synology NAS using Docker).

---

## 3. Target Users

| Role | Need |
| --- | --- |
| CEO / COO / CMO | Daily snapshot of brand health, storm readiness, and initiatives. |
| PR & Communications Directors | Manage releases, track satisfaction trends, and share links to detailed reports. |
| Operations & Guest Experience Leaders | Monitor CSAT/NPS and reputation highlights with quick access to supporting documents. |

---

## 4. Experience Overview

### 4.1 Header
* Gradient header aligned with ADH colours.
* Live date/time (updates every minute).
* Storm status badges (one per resort) showing resort key, status colour, distance, and note.
* “Edit” button toggles the admin editor panel.

### 4.2 News Ticker
* Horizontal ticker (red, animated) displaying active headlines.
* Content controlled via editor (headlines can be toggled active/inactive).

### 4.3 Main Dashboard Grid (2 × 2 on desktop)

| Card | Content | Special Behaviour |
| --- | --- | --- |
| PR Releases | List of press items with status pill, title link, brand, type, and date formatted `YYYY-MMM-DD`. | Scrollable list ordered by latest date. |
| Satisfaction Overview | Multi-line Recharts graph plotting **CSAT (solid)** and **NPS (dashed)** per resort for the latest 12 months. | Legend uses resort keys (e.g., `ATPM CSAT`). Links column top-right configurable. |
| Other News | Notes on VIP visits, events, certifications, etc. | Optional external link per entry. |
| Reputation Summary | Cards per resort highlighting sentiment, review scores, and links to TripAdvisor rankings. | Report link (folder/drive) configurable. |

### 4.4 Footer
* ADH copyright line.

---

## 5. Admin Editor

Accessible via the “Edit” button (requires API token). Tabs include:

| Tab | Description |
| --- | --- |
| News Ticker | Manage headlines and toggle active state. |
| Report Links | Configure labels/URLs for Satisfaction & Reputation folders (displayed in cards). |
| Other News | CRUD for VIP visits/events with optional description & link. |
| PR Releases | CRUD for press entries. |
| Satisfaction | Filter by resort, edit CSAT & NPS per month in `YYYY-MM` format; latest 12 months visible. |
| Reputation | CRUD for sentiment, review metrics, TripAdvisor destination/country ranking, highlight. |
| Weather | CRUD for storm status per resort (status text, distance). |
| Resorts | Manage resort codes and names (used in dropdowns). |

Editor behaviour:
* Uses secure fetch helpers sending `x-api-token` headers.
* Persists token to `localStorage` and offers verification call.
* Refreshes dashboard data after saved mutations.

---

## 6. Data Model & Storage

| Table | Purpose (fields) |
| --- | --- |
| `pr_releases` | `title`, `date`, `status`, `type`, `brand`, `url`. |
| `satisfaction_points` | `resort_key`, `month (YYYY-MM)`, `csat`, `nps`. UNIQUE per resort/month. |
| `reputation` | Sentiment metrics, Google/TripAdvisor scores, highlights. |
| `weather_status` | Storm status, text, distance in km per resort. |
| `news_items` | Headlines with active flag for ticker. |
| `other_news` | Additional announcements with optional link. |
| `resorts` | Code-to-name reference. |
| `report_links` | `section` (`satisfaction`/`reputation`), label, URL. |

All persisted in **SQLite** (`server/data.sqlite`) via `better-sqlite3`.

Seed script (`npm run db:reset` with `--reset`, or `node server/db-init.js` without) initialises schema, ensures columns exist, normalises month formats, and backfills missing NPS values.

---

## 7. API Summary (JSON responses include `{ ok, data }`)

*Public Endpoints* (no auth required):
```
GET  /api/pr
GET  /api/satisfaction        # returns months, resorts, series[{key,name,csat[],nps[]}], points
GET  /api/reputation
GET  /api/weather
GET  /api/resorts
GET  /api/news
GET  /api/other-news
GET  /api/report-links
GET  /api/config
```

*Protected Endpoints* (require `x-api-token` header):
```
POST /api/pr                    PUT /api/pr/:id                  DELETE /api/pr/:id
POST /api/satisfaction/point    DELETE /api/satisfaction/point
POST /api/reputation            PUT /api/reputation/:id          DELETE /api/reputation/:id
POST /api/weather               PUT /api/weather/:id             DELETE /api/weather/:id
POST /api/resorts               PUT /api/resorts/:key            DELETE /api/resorts/:key
POST /api/news                  PUT /api/news/:id                DELETE /api/news/:id
POST /api/other-news            PUT /api/other-news/:id          DELETE /api/other-news/:id
POST /api/report-links/:section
POST /api/auth/check            # token validation helper
```

Auth token is configured via `API_TOKEN` env variable (stored in editor localStorage for reuse).

---

## 8. Technical Stack

| Layer | Details |
| --- | --- |
| Frontend | React + Vite + TailwindCSS, Recharts for visualisations. |
| Backend | Express server (ESM) serving API + static build. |
| Database | SQLite via `better-sqlite3` (WAL mode). |
| Security | API token enforced on mutating endpoints. |
| Deployment | Dockerfile + `docker-compose.yml`; recommended port 8080. |
| Build | `npm run build` (Vite), `npm run serve` to start API. |

---

## 9. Non-Functional Requirements

* **Performance:** Dashboard loads < 2s on internal network, responsive at 60fps interactions.
* **Brand Compliance:** Uses ADH palette, typography, rounded card design, minimal animations.
* **Reliability:** Editor mutations immediately refresh data; DB script safe to run without reset.
* **Security:** Keep API token secret; consider reverse proxy with auth for external access.

---

## 10. Deployment & Operations

1. `npm install`
2. `node server/db-init.js` (without `--reset`) to migrate schema/seed missing data.
3. `npm run build`
4. `API_TOKEN=<token> DB_PATH=./server/data.sqlite npm run serve`
5. (Optional) `npm run dev` in parallel for Vite HMR.
6. Docker: `docker build -t adh/pr-dashboard .` & run with mapped volume for `/server/data.sqlite`.

Back up `server/data.sqlite` before schema updates.

---

## 11. Future Enhancements

* Automate ingestion from external systems (PR tracker, BI exports).
* Integrate live weather API for automatic storm updates.
* Add alerting (Slack/email) for significant CSAT/NPS changes.
* Introduce user roles for editor vs viewer separation.

---

## 12. Success Metrics

| Metric | Target |
| --- | --- |
| Executive satisfaction survey | ≥ 9/10 |
| Update cycle time | < 2 minutes via editor |
| Data accuracy | 100% vs source tables |
| Uptime | 99% on internal network |

---

_Prepared for ADH internal teams to align product development, deployment, and operations._
