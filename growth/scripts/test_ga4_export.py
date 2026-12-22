"""Checks for ga4_export.py with a fake GA4 client (no network):  python3 -m unittest growth/scripts/test_ga4_export.py"""
import datetime as dt
import io
import os
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ga4_export as ex  # noqa: E402


class FakeGa:
    def run(self, start, end, dimensions, metrics, path_prefix=None, events=None):
        if events:
            return [{"eventName": "first_win", "customEvent:game": "flow", "totalUsers": 6.0},
                    {"eventName": "return_visit", "customEvent:game": "flow", "totalUsers": 5.0}]
        if not dimensions:
            return [{"totalUsers": 20.0, "newUsers": 12.0, "sessions": 30.0, "userEngagementDuration": 2410.0}] if path_prefix == "/flow/" else []
        return [{"sessionSource": "tiktok", "sessionMedium": "social", "sessions": 4.0, "totalUsers": 3.0},
                {"sessionSource": "(direct)", "sessionMedium": "(none)", "sessions": 9.0, "totalUsers": 8.0}] if path_prefix == "/flow/" else []


class Ga4ExportTest(unittest.TestCase):
    def test_default_week_is_the_last_full_week(self):
        last_week = (dt.date(2026, 12, 14), dt.date(2026, 12, 20))
        self.assertEqual(ex.week_range(today=dt.date(2026, 12, 20)), (dt.date(2026, 12, 7), dt.date(2026, 12, 13)))  # Sunday: its own week isn't over
        self.assertEqual(ex.week_range(today=dt.date(2026, 12, 21)), last_week)  # Monday
        self.assertEqual(ex.week_range(today=dt.date(2026, 12, 23)), last_week)  # Wednesday

    def test_explicit_week_start(self):
        self.assertEqual(ex.week_range("2026-12-14", today=dt.date(2026, 12, 16)), (dt.date(2026, 12, 14), dt.date(2026, 12, 16)))
        self.assertEqual(ex.week_range("2026-12-07", today=dt.date(2026, 12, 20)), (dt.date(2026, 12, 7), dt.date(2026, 12, 13)))

    def test_rows(self):
        weekly, sources = ex.collect(FakeGa(), dt.date(2026, 12, 14), dt.date(2026, 12, 20))
        flow = next(r for r in weekly if r["game"] == "flow")
        self.assertEqual(flow, {"week_start": "2026-12-14", "game": "flow", "users": 20, "new_users": 12, "sessions": 30,
                                "avg_engagement_sec": 120.5, "first_win_rate": 0.5, "returning_rate": 0.25})
        self.assertEqual(len(weekly), len(ex.GAMES))
        self.assertEqual([r["source"] for r in sources], ["(direct)", "tiktok"])

    def test_current_games_only(self):
        self.assertEqual((ex.GAMES.get("tycoon2"), ex.GAMES.get("tinker2")), ("/tycoon2/", "/tinker2/"))
        self.assertFalse({"tycoon", "tinker"} & set(ex.GAMES))  # retired originals

    def test_merge_replaces_the_same_week(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "w.csv"
            ex.merge(path, ["week_start", "game", "users"], [{"week_start": "2026-12-07", "game": "flow", "users": 1}], "2026-12-07")
            ex.merge(path, ["week_start", "game", "users"], [{"week_start": "2026-12-14", "game": "flow", "users": 2}], "2026-12-14")
            ex.merge(path, ["week_start", "game", "users"], [{"week_start": "2026-12-14", "game": "flow", "users": 3}], "2026-12-14")
            self.assertEqual(path.read_text(), "week_start,game,users\n2026-12-07,flow,1\n2026-12-14,flow,3\n")

    def test_missing_secrets_exit_cleanly(self):
        saved = {k: os.environ.pop(k, None) for k in ("GA4_SA_KEY", "GA4_PROPERTY_ID")}
        try:
            out = io.StringIO()
            with redirect_stdout(out):
                self.assertEqual(ex.main([]), 0)
            self.assertIn("GA4 export skipped: secrets GA4_SA_KEY and GA4_PROPERTY_ID not set", out.getvalue())
        finally:
            os.environ.update({k: v for k, v in saved.items() if v is not None})


if __name__ == "__main__":
    unittest.main()
