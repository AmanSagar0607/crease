import importlib.util,json,secrets,unittest
from pathlib import Path
from datetime import timedelta
from unittest.mock import patch
from fastapi import FastAPI,HTTPException,Request
from fastapi.testclient import TestClient
from sqlalchemy import create_engine,text
from sqlalchemy.pool import StaticPool
from alembic.migration import MigrationContext
from alembic.operations import Operations
from api_keys import ApiKeys,utcnow,fingerprint,ip_prefix
class Limiter:
    allowed=True
    def consume(self,*args):return self.allowed
class ApiKeyTest(unittest.TestCase):
    def setUp(self):
        self.engine=create_engine('sqlite://',poolclass=StaticPool,connect_args={'check_same_thread':False})
        with self.engine.begin() as db:
            for sql in ['CREATE TABLE projects (id TEXT PRIMARY KEY,user_id TEXT)',"INSERT INTO projects VALUES ('p','owner'),('p2','other')",'CREATE TABLE clerk_profiles (clerk_id TEXT PRIMARY KEY,deleted_at TIMESTAMP)',"INSERT INTO clerk_profiles VALUES ('owner',NULL),('other',NULL)"]:db.execute(text(sql))
            spec=importlib.util.spec_from_file_location('migration',Path(__file__).parent/'migrations/versions/0014_api_keys.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
            with Operations.context(MigrationContext.configure(db)):m.upgrade()
        self.limiter=Limiter();self.service=ApiKeys(self.engine,self.limiter);app=FastAPI()
        async def session(request:Request):return {'id':request.headers.get('x-test-owner','owner')}
        def owned(db,project,user):
            if not db.execute(text('SELECT id FROM projects WHERE id=:id AND user_id=:user'),{'id':project,'user':user}).first():raise HTTPException(404,'Project not found')
        self.service.install(app,session,owned);self.client=TestClient(app)
    def tearDown(self):self.engine.dispose()
    def create(self,**changes):return self.client.post('/api/projects/p/api-keys',json={'name':'Production','permission':'read_write','scopes':['analytics:read','events:write','crawlers:write'],**changes})
    def auth(self,secret):return {'Authorization':'Bearer '+secret}
    def request(self,secret):return Request({'type':'http','method':'GET','path':'/api/projects/p/overview','headers':[(b'authorization',('Bearer '+secret).encode()),(b'user-agent',b'curl/8.0 private-details')],'client':('203.0.113.54',5000),'server':('test',80),'scheme':'http','query_string':b''})
    def query(self,sql):
        with self.engine.connect() as db:return [dict(r) for r in db.execute(text(sql)).mappings()]
    def test_real_create_verify_revoke_lifecycle_without_plaintext_storage(self):
        response=self.create();self.assertEqual(response.status_code,201);data=response.json();secret=data['secret'];key=data['key']['id']
        self.assertEqual(self.client.get('/api/keys/verify',headers=self.auth(secret)).status_code,200)
        row=self.query('SELECT * FROM api_keys')[0];self.assertEqual(row['key_hash'],fingerprint(secret));self.assertNotIn(secret,json.dumps(row,default=str));self.assertEqual(len(secret.removeprefix('zp_live_')),43)
        listed=self.client.get('/api/projects/p/api-keys').json();self.assertNotIn(secret,json.dumps(listed));self.assertNotIn('key_hash',json.dumps(listed))
        self.assertEqual(self.client.delete('/api/projects/p/api-keys/'+key).status_code,200);self.assertEqual(self.client.get('/api/keys/verify',headers=self.auth(secret)).status_code,401)
    def test_scopes_read_only_and_project_boundaries(self):
        secret=self.create(permission='read_only',scopes=['analytics:read']).json()['secret'];self.assertEqual(self.service.verify(self.request(secret),'analytics:read','p')['permission'],'read_only')
        for scope,project in [('events:write','p'),('crawlers:write','p'),('analytics:read','p2')]:
            with self.assertRaises(HTTPException) as error:self.service.verify(self.request(secret),scope,project)
            self.assertEqual(error.exception.status_code,403)
        self.assertEqual(self.create(name='Bad',permission='read_only').status_code,422)
    def test_owner_only_management_validation(self):
        key=self.create().json()['key']['id']
        for method,path in [('get',''),('patch','/'+key),('post','/'+key+'/rotate'),('delete','/'+key)]:
            response=getattr(self.client,method)('/api/projects/p/api-keys'+path,headers={'x-test-owner':'other'},**({'json':{'name':'Changed','scopes':['analytics:read']}} if method=='patch' else {}));self.assertEqual(response.status_code,404)
        for changes,status in [({'name':' production '},409),({'name':' '},422),({'name':'a'*61},422),({'name':'Other','scopes':['bad']},422)]:self.assertEqual(self.create(**changes).status_code,status)
    def test_rotation_edits_audits_and_no_plaintext_audit(self):
        first=self.create().json();key=first['key']['id'];rotated=self.client.post(f'/api/projects/p/api-keys/{key}/rotate').json()
        self.assertEqual(self.client.get('/api/keys/verify',headers=self.auth(first['secret'])).status_code,401);self.assertEqual(self.client.get('/api/keys/verify',headers=self.auth(rotated['secret'])).status_code,200)
        self.client.patch(f'/api/projects/p/api-keys/{key}',json={'name':'Renamed','permission':'read_only','scopes':['analytics:read']});self.client.delete(f'/api/projects/p/api-keys/{key}')
        audit=self.query('SELECT * FROM api_key_audit');self.assertEqual([r['action'] for r in audit],['create','rotate','rename','permissions','revoke'])
        for secret in [first['secret'],rotated['secret']]:self.assertNotIn(secret,json.dumps(audit,default=str))
    def test_expired_and_deleted_owner(self):
        data=self.create().json();secret=data['secret']
        with self.engine.begin() as db:db.execute(text('UPDATE api_keys SET expires_at=:at'),{'at':utcnow()-timedelta(days=1)})
        self.assertEqual(self.client.get('/api/keys/verify',headers=self.auth(secret)).status_code,401)
        with self.engine.begin() as db:db.execute(text('UPDATE api_keys SET expires_at=NULL'));db.execute(text('UPDATE clerk_profiles SET deleted_at=:at'),{'at':utcnow()})
        self.assertEqual(self.client.get('/api/keys/verify',headers=self.auth(secret)).status_code,401)
    def test_metadata_throttle_and_prefix(self):
        secret=self.create().json()['secret'];self.service.verify(self.request(secret),'analytics:read','p');first=self.query('SELECT last_used_at,last_used_meta FROM api_keys');self.service.verify(self.request(secret),'analytics:read','p');self.assertEqual(first,self.query('SELECT last_used_at,last_used_meta FROM api_keys'))
        meta=json.loads(first[0]['last_used_meta']);self.assertEqual(meta['ip_prefix'],'203.0.113.0/24');self.assertEqual(meta['user_agent'],'curl/8.0');self.assertEqual(ip_prefix('2001:db8:abcd::1'),'2001:db8:abcd::/48')
    def test_rate_limit_constant_compare_active_cap(self):
        self.limiter.allowed=False;self.assertEqual(self.create().status_code,429);self.assertEqual(self.client.get('/api/keys/verify',headers=self.auth('zp_live_bad')).status_code,429);self.limiter.allowed=True
        with patch('api_keys.secrets.compare_digest',wraps=secrets.compare_digest) as compare:self.assertEqual(self.client.get('/api/keys/verify',headers=self.auth('zp_live_bad')).status_code,401);compare.assert_called_once()
        for index in range(20):self.assertEqual(self.create(name=f'Key {index}').status_code,201)
        self.assertEqual(self.create(name='Too many').status_code,409)
if __name__=='__main__':unittest.main()
