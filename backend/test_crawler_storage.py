"""Exercise the collector's actual INSERT without importing the live API/database."""
import ast
from datetime import datetime, timezone
from pathlib import Path
import unittest

from sqlalchemy import create_engine, text

import ai_traffic


class CrawlerStorageTests(unittest.TestCase):
    def test_edge_request_insert_has_all_bindings_and_deduplicates(self):
        tree = ast.parse(Path(__file__).with_name('main.py').read_text(encoding='utf-8'))
        handler = next(node for node in tree.body if isinstance(node, ast.AsyncFunctionDef)
                       and node.name == 'ingest_ai_crawlers')
        insert = next(node for node in ast.walk(handler) if isinstance(node, ast.Call)
                      and isinstance(node.func, ast.Attribute) and node.func.attr == 'execute'
                      and node.args and isinstance(node.args[0], ast.Call)
                      and isinstance(node.args[0].args[0], ast.Constant)
                      and 'INSERT INTO ai_crawler_requests' in str(node.args[0].args[0].value))
        ua = 'ChatGPT-User/1.0 ZappaDiagnostic/1.0'
        context = dict(project_id='isolated-test', request_id='diagnostic-request-001',
                       dt=datetime.now(timezone.utc), timezone=timezone,
                       found=ai_traffic.classify_crawler(ua), host='example.com',
                       path='/diagnostic', method='GET', status=0, ua=ua)
        params = eval(compile(ast.Expression(insert.args[1]), '<collector-bindings>', 'eval'), context)
        statement = text(insert.args[0].args[0].value)
        engine = create_engine('sqlite://')
        try:
            with engine.begin() as db:
                db.execute(text('''CREATE TABLE ai_crawler_requests (
                    project_id TEXT, request_id TEXT, requested_at TEXT, crawler_name TEXT,
                    organization TEXT, category TEXT, hostname TEXT, path TEXT, method TEXT,
                    status_code INTEGER, user_agent TEXT, detection_method TEXT,
                    verification_status TEXT, PRIMARY KEY (project_id, request_id))'''))
                self.assertEqual(db.execute(statement, params).rowcount, 1)
                self.assertEqual(db.execute(statement, params).rowcount, 0)
                row = db.execute(text('SELECT * FROM ai_crawler_requests')).mappings().one()
                self.assertEqual(row['crawler_name'], 'ChatGPT-User')
                self.assertEqual(row['status_code'], 0)
                self.assertEqual(row['detection_method'], 'known_user_agent_match')
                self.assertEqual(row['verification_status'], 'unverified')
        finally:
            engine.dispose()


if __name__ == '__main__':
    unittest.main()
