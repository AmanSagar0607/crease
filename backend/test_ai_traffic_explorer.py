"""Read-shaping regressions; no API import, live database, or network requests."""
from datetime import date, datetime, timezone
import unittest
from unittest.mock import patch

import ai_traffic_reporting as reporting


class Result:
    def __init__(self, rows=None, scalar=None):
        self.rows, self.scalar = rows or [], scalar

    def mappings(self):
        return self

    def all(self):
        return self.rows

    def scalar_one(self):
        return self.scalar


class ReadDatabase:
    def __init__(self, responses):
        self.responses, self.calls = iter(responses), []

    def execute(self, statement, params):
        # The production INSERT bug was a missing named parameter. Enforce the
        # same invariant for all explorer/log statements without touching data.
        missing = set(statement.compile().params) - set(params)
        if missing:
            raise AssertionError(f'Missing SQL parameters: {missing}')
        self.calls.append((str(statement), dict(params)))
        return next(self.responses)


class ExplorerTests(unittest.TestCase):
    def test_period_hour_buckets_and_explicit_truncation(self):
        at = datetime(2026, 12, 3, 7, 10, tzinfo=timezone.utc)
        crawler = dict(date=at.replace(minute=0, tzinfo=None), crawler='ChatGPT-User',
                       organization='OpenAI', category='ai_assistant_fetcher', path='/blog',
                       verification_status='unverified', requests=2, first_seen=at, last_seen=at)
        session = dict(session_id='session-one', visitor_id='opaque-one', platform='ChatGPT',
                       path='/blog', started_at='2026-12-03T07:10:00+00:00')
        db = ReadDatabase([Result([crawler, crawler]), Result([session]), Result()])
        with patch.object(reporting, 'EXPLORER_LIMIT', 1):
            value = reporting._explorer_period(db, 'project-one', date(2026, 12, 3),
                                               date(2026, 12, 3), 'first_touch')
        self.assertTrue(value['truncated'])
        self.assertEqual(len(value['crawler_buckets']), 1)
        self.assertEqual(value['crawler_buckets'][0]['date'], '2026-12-03T07:00:00Z')
        self.assertEqual(value['crawler_buckets'][0]['requests'], 2)
        self.assertEqual(value['referral_sessions'][0]['visitor_id'], 'opaque-one')
        for sql, params in db.calls:
            self.assertEqual(params['project'], 'project-one')
            self.assertEqual(params['snapshot_limit'], 2)
            self.assertNotIn('client_ip', sql.lower())

    def test_previous_period_has_equal_length_and_health_is_all_time(self):
        latest = datetime(2026, 12, 4, 10, tzinfo=timezone.utc)
        db = ReadDatabase([Result(scalar=latest), Result(), Result(), Result(), Result(), Result(), Result()])
        value = reporting.explorer_snapshot(db, 'project-one', date(2026, 12, 1),
                                            date(2026, 12, 3), 'first_touch')
        self.assertEqual(value['collector_latest_at'], '2026-12-04T10:00:00Z')
        self.assertEqual(value['timezone'], 'UTC')
        self.assertNotIn('requested_at>=', db.calls[0][0])
        current, previous = db.calls[1][1], db.calls[4][1]
        self.assertEqual(current['start'], '2026-12-01T00:00:00+00:00')
        self.assertEqual(current['end'], '2026-12-04T00:00:00+00:00')
        self.assertEqual(previous['start'], '2026-11-28T00:00:00+00:00')
        self.assertEqual(previous['end'], current['start'])
        self.assertFalse(value['current']['truncated'])
        self.assertFalse(value['previous']['truncated'])

    def test_visitor_activity_does_not_require_a_session_started_in_range(self):
        activity = dict(visitor_id='returning-visitor', platform='ChatGPT', path='/blog',
                        occurred_at=datetime(2026, 12, 3, 0, tzinfo=timezone.utc))
        db = ReadDatabase([Result(), Result(), Result([activity])])
        value = reporting._explorer_period(db, 'project-one', date(2026, 12, 3),
                                           date(2026, 12, 3), 'first_touch')
        self.assertEqual(value['referral_sessions'], [])
        self.assertEqual(value['referral_visitors'][0]['visitor_id'], 'returning-visitor')
        sql, params = db.calls[-1]
        self.assertIn('FROM events e JOIN ai_visitors', sql)
        self.assertNotIn('FROM analytics_sessions', sql)
        self.assertEqual(params['project'], 'project-one')

    def test_log_filters_remain_bound_and_zero_status_is_not_dropped(self):
        malicious = "x' OR 1=1 --"
        db = ReadDatabase([Result(scalar=1), Result([{'path': '/blog'}])])
        value = reporting.crawler_details(db, 'project-one', date(2026, 12, 1), date(2026, 12, 3),
                                          page=2, page_size=50, q=malicious, crawler='ChatGPT-User',
                                          category='ai_assistant_fetcher', verification='unverified',
                                          method='GET', status=0, order='oldest')
        self.assertEqual(value['total_rows'], 1)
        for sql, params in db.calls:
            self.assertNotIn(malicious, sql)
            self.assertEqual(params['search'], '%' + malicious + '%')
            self.assertEqual(params['status'], 0)
            self.assertEqual(params['project'], 'project-one')
            self.assertIn('status_code=:status', sql)
        sql, params = db.calls[-1]
        self.assertIn('ORDER BY requested_at ASC,request_id ASC', sql)
        self.assertEqual(params['offset'], 50)

    def test_all_verification_filter_does_not_hide_unverified_rows(self):
        db = ReadDatabase([Result(scalar=0), Result()])
        reporting.crawler_details(db, 'project-one', date(2026, 12, 1), date(2026, 12, 3),
                                  verification='all', order='invalid-sort')
        self.assertNotIn('verification_status=:', db.calls[0][0])
        self.assertIn('ORDER BY requested_at DESC', db.calls[-1][0])


if __name__ == '__main__':
    unittest.main()
