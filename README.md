# ADH — PR & Satisfaction Dashboard (SQLite Edition)

Single-page React app with an embedded **SQLite** database and a built-in **CRUD Editor** for all sections.-

## Run locally
```bash
npm install
npm run db:reset   # optional first run
npm run dev        # frontend at http://localhost:5173
# in another terminal
API_TOKEN=devtoken DB_PATH=./server/data.sqlite npm run serve  # http://localhost:8080
```
Use the same `API_TOKEN` value inside the editor (click **Edit → Verify**).  
If you start the server without `API_TOKEN`, the app will detect that writes are open and tell you no token is needed.

For a production build:
```bash
npm run build
API_TOKEN=prodtoken DB_PATH=./server/data.sqlite npm run serve
```

## Docker (Synology-friendly)
```bash
docker build -t adh/pr-satisfaction-dashboard:sqlite .
docker run -d --name adh-dashboard   -e API_TOKEN="set-a-strong-token"   -e DB_PATH="/app/server/data.sqlite"   -p 8080:8080   adh/pr-satisfaction-dashboard:sqlite
```

## API overview (all JSON; protected with x-api-token for writes)
- Resorts: `GET /api/resorts`, `POST /api/resorts`, `PUT /api/resorts/:key`, `DELETE /api/resorts/:key`
- PR: `GET /api/pr`, `POST /api/pr`, `PUT /api/pr/:id`, `DELETE /api/pr/:id`
- Satisfaction: `GET /api/satisfaction`, `POST /api/satisfaction/point`, `DELETE /api/satisfaction/point`
- Reputation: `GET /api/reputation`, `POST /api/reputation`, `PUT /api/reputation/:id`, `DELETE /api/reputation/:id`
- Weather: `GET /api/weather`, `POST /api/weather`, `PUT /api/weather/:id`, `DELETE /api/weather/:id`
- News: `GET /api/news`, `POST /api/news`, `PUT /api/news/:id`, `DELETE /api/news/:id`
- Other news: `GET /api/other-news`, `POST /api/other-news`, `PUT /api/other-news/:id`, `DELETE /api/other-news/:id`
- Report links: `GET /api/report-links`, `POST /api/report-links/:section`
- Config: `GET /api/config` (returns whether writes require a token)
- Auth check: `POST /api/auth/check` (verifies the `x-api-token` header)

## Editor
- Click **Edit** in the header to open the data editor panel.
- Use the **News Ticker** tab to add announcements and toggle whether each headline is active.
- Use **Other News** to maintain VIP visits, events, and optional external links.
- Paste your token and press **Verify** to confirm access; the token is remembered locally for future sessions.
- Each tab now lists existing rows with inline **Edit** and **Delete** controls plus a form to add new records.
- The Satisfaction tab works on the raw `satisfaction_points` table (CSAT & NPS) and the chart updates automatically after every save.
- Use **Report Links** to manage the shared folders for Satisfaction and Reputation reports.

The dashboard visual is still powered by the same schema; the editor simply gives you full CRUD over each table.

## Schema (SQLite)
- `resorts(key TEXT PK, name TEXT)`
- `pr_releases(title, date, status, type, brand, url)`
- `satisfaction_points(resort_key, month, csat, nps)` unique on `(resort_key, month)`
- `reputation(resort_key, sentiment, google, tripadvisor, tripadvisor_destination_rank, tripadvisor_country_rank, highlight)`
- `weather_status(resort_key, status, status_text, distance_km)`
- `news_items(title, active, created_at)`
- `other_news(title, description, link, created_at)`
- `report_links(section, label, url)`
