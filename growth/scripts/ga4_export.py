"""Weekly GA4 export for the growth log (run by .github/workflows/ga4-export.yml, Mondays 06:15 UTC).

    python3 growth/scripts/ga4_export.py                       last full week (Monday to Sunday, UTC)
    python3 growth/scripts/ga4_export.py --week-start 2026-12-14
    python3 growth/scripts/ga4_export.py --dry-run             print the rows instead of writing them

Reads the GA4 Data API with a service account:
  GA4_SA_KEY       the service account's JSON key (the whole file's text). Give the account Viewer on the property.
  GA4_PROPERTY_ID  the numeric property id (GA4 Admin -> Property details), not the G- measurement id.
If either is missing it prints why and exits 0, so the scheduled job stays green until the secrets are added.

Writes, replacing any rows already there for the same week (so a re-run is safe):
  growth/data/ga4_weekly.csv   one row per game per week:
    week_start, game, users, new_users, sessions, avg_engagement_sec, first_win_rate, returning_rate
  growth/data/ga4_sources.csv  one row per game, source and medium per week:
    week_start, game, source, medium, sessions, users

How each number is worked out (a game is the pages under its route, e.g. /flow/):
  users, new_users, sessions   GA4 totalUsers, newUsers, sessions on that game's pages
  avg_engagement_sec           userEngagementDuration / users
  first_win_rate               players with a first_win event / new_users (share of new players who win a level)
  returning_rate               players with a return_visit event / users
  first_win and return_visit are read by the event parameter `game` (custom dimension customEvent:game).
"""
import argparse
import csv
import datetime as dt
import json
import os
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
WEEKLY = DATA / "ga4_weekly.csv"
SOURCES = DATA / "ga4_sources.csv"
WEEKLY_FIELDS = ["week_start", "game", "users", "new_users", "sessions", "avg_engagement_sec", "first_win_rate", "returning_rate"]
SOURCE_FIELDS = ["week_start", "game", "source", "medium", "sessions", "users"]
# Game slug -> the page path its pages start with. The retired /tycoon/ and /tinker/ are left out. "play" is the /play/ landing pages together; "home" is the picker.
GAMES = {"flow": "/flow/", "match": "/match/", "paws": "/paws/", "daily": "/daily/", "rescue": "/rescue/",
         "starlight": "/starlight/", "tangle": "/tangle/", "tinker2": "/tinker2/", "tycoon2": "/tycoon2/", "play": "/play/"}


# The first and last day to read. Default: the last complete Monday-to-Sunday week before `today` (UTC), so a late or
# re-run job never picks a week still in progress. An explicit week_start stops at `today` if that week isn't over.
def week_range(week_start=None, today=None):
    today = today or dt.datetime.now(dt.timezone.utc).date()
    start = dt.date.fromisoformat(week_start) if week_start else today - dt.timedelta(days=today.weekday() + 7)
    return start, min(start + dt.timedelta(days=6), max(today, start))


class Ga4:
    """A thin wrapper over the GA4 Data API: run(dimensions, metrics, filter) -> list of row dicts."""

    def __init__(self, key_json, property_id):
        from google.analytics.data_v1beta import BetaAnalyticsDataClient
        from google.oauth2 import service_account
        creds = service_account.Credentials.from_service_account_info(
            json.loads(key_json), scopes=["https://www.googleapis.com/auth/analytics.readonly"])
        self.client = BetaAnalyticsDataClient(credentials=creds)
        self.property = f"properties/{property_id}"

    def run(self, start, end, dimensions, metrics, path_prefix=None, events=None):
        from google.analytics.data_v1beta import types as t
        filters = []
        if path_prefix:
            filters.append(t.FilterExpression(filter=t.Filter(field_name="pagePath", string_filter=t.Filter.StringFilter(
                match_type=t.Filter.StringFilter.MatchType.BEGINS_WITH, value=path_prefix))))
        if events:
            filters.append(t.FilterExpression(filter=t.Filter(field_name="eventName", in_list_filter=t.Filter.InListFilter(values=events))))
        where = None if not filters else filters[0] if len(filters) == 1 else t.FilterExpression(and_group=t.FilterExpressionList(expressions=filters))
        request = t.RunReportRequest(property=self.property, date_ranges=[t.DateRange(start_date=str(start), end_date=str(end))],
                                     dimensions=[t.Dimension(name=d) for d in dimensions], metrics=[t.Metric(name=m) for m in metrics],
                                     dimension_filter=where, limit=10000)
        response = self.client.run_report(request)
        return [{**{d: v.value for d, v in zip(dimensions, row.dimension_values)},
                 **{m: float(v.value or 0) for m, v in zip(metrics, row.metric_values)}} for row in response.rows]


# All rows for one week, from any object with Ga4.run's shape (tests pass a fake).
def collect(ga, start, end):
    week = str(start)
    by_event = {}
    for row in ga.run(start, end, ["eventName", "customEvent:game"], ["totalUsers"], events=["first_win", "return_visit"]):
        by_event[(row["eventName"], row["customEvent:game"])] = row["totalUsers"]
    weekly, sources = [], []
    for game, prefix in GAMES.items():
        totals = ga.run(start, end, [], ["totalUsers", "newUsers", "sessions", "userEngagementDuration"], path_prefix=prefix)
        t = totals[0] if totals else {}
        users, new_users = int(t.get("totalUsers", 0)), int(t.get("newUsers", 0))
        rate = lambda part, whole: round(min(part / whole, 1), 4) if whole else 0  # noqa: E731
        weekly.append({"week_start": week, "game": game, "users": users, "new_users": new_users, "sessions": int(t.get("sessions", 0)),
                       "avg_engagement_sec": round(t.get("userEngagementDuration", 0) / users, 1) if users else 0,
                       "first_win_rate": rate(by_event.get(("first_win", game), 0), new_users),
                       "returning_rate": rate(by_event.get(("return_visit", game), 0), users)})
        for row in ga.run(start, end, ["sessionSource", "sessionMedium"], ["sessions", "totalUsers"], path_prefix=prefix):
            sources.append({"week_start": week, "game": game, "source": row["sessionSource"], "medium": row["sessionMedium"],
                            "sessions": int(row["sessions"]), "users": int(row["totalUsers"])})
    sources.sort(key=lambda r: (r["game"], -r["sessions"], r["source"], r["medium"]))
    return weekly, sources


# Rewrites `path` with `rows` in place of any rows for the same week, oldest week first.
def merge(path, fields, rows, week):
    kept = []
    if path.is_file():
        with path.open(newline="") as f:
            kept = [r for r in csv.DictReader(f) if r.get("week_start") != week]
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="") as f:
        out = csv.DictWriter(f, fieldnames=fields, lineterminator="\n")
        out.writeheader()
        for r in sorted(kept, key=lambda r: r["week_start"]) + rows:
            out.writerow({k: r.get(k, "") for k in fields})


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--week-start", help="Monday of the week to export, YYYY-MM-DD (default: last full week)")
    parser.add_argument("--dry-run", action="store_true", help="print the rows instead of writing the CSV files")
    args = parser.parse_args(argv)
    key, prop = os.environ.get("GA4_SA_KEY", "").strip(), os.environ.get("GA4_PROPERTY_ID", "").strip()
    missing = [name for name, value in (("GA4_SA_KEY", key), ("GA4_PROPERTY_ID", prop)) if not value]
    if missing:
        print(f"GA4 export skipped: secret{'s' if len(missing) > 1 else ''} {' and '.join(missing)} not set. "
              "Add them under GitHub -> Settings -> Secrets and variables -> Actions (see growth/README.md).")
        return 0
    start, end = week_range(args.week_start)
    print(f"GA4 export: property {prop}, {start} to {end}")
    weekly, sources = collect(Ga4(key, prop), start, end)
    if args.dry_run:
        for r in weekly + sources:
            print(r)
        return 0
    merge(WEEKLY, WEEKLY_FIELDS, weekly, str(start))
    merge(SOURCES, SOURCE_FIELDS, sources, str(start))
    print(f"Wrote {len(weekly)} rows to {WEEKLY.name} and {len(sources)} rows to {SOURCES.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
