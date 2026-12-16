# Experiments

One row per experiment. The Planner adds rows (status in `result`: `running` until done); the Analyst fills `result`
with the number and a verdict (win / no change / loss) once the experiment has run at least one full week.
Metrics are columns of `data/ga4_weekly.csv` or `data/ga4_sources.csv`.

| id | hypothesis | change | start date | metric | result |
|---|---|---|---|---|---|
| E-001 | A Share button on the win screen with a tagged link brings new players | Win-strip Share and Daily Pack result card share `utm_source=share` links (this PR) | (merge date) | `ga4_sources.csv` sessions with source `share`; `share_click` count in GA4 | running |
