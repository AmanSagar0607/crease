"""Project-scoped API credentials. Raw secrets leave this module only at creation/rotation."""
import hashlib
import ipaddress
import json
import re
import secrets
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from fastapi import Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field, field_validator, model_validator
from sqlalchemy import JSON, bindparam, text

SCOPES = {'analytics:read': 'Read analytics', 'events:write': 'Collect events', 'crawlers:write': 'Collect crawler requests'}
PUBLIC_COLUMNS = 'id,project_id,name,prefix,last4,last8,scopes,permission,project_ids,expires_at,created_by,created_at,revoked_at,rotated_from,last_used_at,last_used_meta'

def utcnow(): return datetime.now(timezone.utc)
def aware(value):
    if isinstance(value,str): value=datetime.fromisoformat(value.replace('Z','+00:00'))
    return value.replace(tzinfo=timezone.utc) if value and value.tzinfo is None else value

def fingerprint(raw): return hashlib.sha256(raw.encode()).hexdigest()
def generate(): return 'zp_live_' + secrets.token_urlsafe(32)
def decoded(value): return json.loads(value) if isinstance(value,str) else value

def public(row):
    value={key:row[key] for key in PUBLIC_COLUMNS.split(',')}
    for key in ('scopes','project_ids','last_used_meta'): value[key]=decoded(value[key]) if value[key] is not None else None
    value['status']='revoked' if row['revoked_at'] else 'expired' if row['expires_at'] and aware(row['expires_at'])<=utcnow() else 'active'
    return value

def ip_prefix(host):
    try:
        address=ipaddress.ip_address(host)
        return str(ipaddress.ip_network(f'{address}/{24 if address.version==4 else 48}',strict=False))
    except ValueError:return None

class KeyInput(BaseModel):
    name:str=Field(min_length=1,max_length=60)
    permission:str='read_write'
    scopes:list[str]=Field(min_length=1,max_length=3)
    expires_at:datetime|None=None
    @field_validator('name')
    @classmethod
    def clean_name(cls,value):
        value=value.strip()
        if not value or any(ord(c)<32 or ord(c)==127 for c in value):raise ValueError('Enter a key name without control characters')
        return value
    @model_validator(mode='after')
    def valid(self):
        if self.permission not in ('read_write','read_only'):raise ValueError('Unsupported permission')
        if len(set(self.scopes))!=len(self.scopes) or any(s not in SCOPES for s in self.scopes):raise ValueError('Unsupported scopes')
        if self.permission=='read_only' and any(s.endswith(':write') for s in self.scopes):raise ValueError('Read only keys cannot write')
        if self.expires_at:
            if self.expires_at.tzinfo is None:raise ValueError('Expiration requires a timezone')
            if self.expires_at.date()<=utcnow().date():raise ValueError('Expiration must be tomorrow or later')
        return self

class ApiKeys:
    def __init__(self,engine,limiter):self.engine,self.limiter=engine,limiter
    def audit(self,db,project,actor,key,event):
        db.execute(text('INSERT INTO api_key_audit (id,project_id,key_id,actor,action,created_at) VALUES (:id,:project,:key,:actor,:event,:at)'),{'id':str(uuid4()),'project':project,'key':key,'actor':actor,'event':event,'at':utcnow()})
    def row(self,db,project,key):
        row=db.execute(text(f'SELECT {PUBLIC_COLUMNS} FROM api_keys WHERE project_id=:project AND id=:id'),{'project':project,'id':key}).mappings().first()
        if not row:raise HTTPException(404,'Key not found')
        return row
    def verify(self,request,scope=None,project=None):
        raw=request.headers.get('x-zappa-api-key','')
        if not raw and request.headers.get('authorization','').lower().startswith('bearer '):raw=request.headers['authorization'][7:].strip()
        peer=request.client.host if request.client else 'unknown'
        if not self.limiter.consume('api-auth:'+fingerprint(peer),240):raise HTTPException(429,'Too many credential attempts')
        hashed=fingerprint(raw[:256])
        with self.engine.begin() as db:
            row=db.execute(text('''SELECT k.* FROM api_keys k JOIN projects p ON p.id=k.project_id
                JOIN clerk_profiles c ON c.clerk_id=k.created_by WHERE k.key_hash=:hash AND p.user_id=k.created_by AND c.deleted_at IS NULL'''),{'hash':hashed}).mappings().first()
            match=secrets.compare_digest(hashed,row['key_hash'] if row else '0'*64)
            if not raw.startswith('zp_live_') or len(raw)>128 or not match or not row or row['revoked_at'] or (row['expires_at'] and aware(row['expires_at'])<=utcnow()):raise HTTPException(401,'Invalid API key')
            scopes=decoded(row['scopes'])
            if (project and project!=row['project_id']) or (scope and (scope not in scopes or (scope.endswith(':write') and row['permission']=='read_only'))):raise HTTPException(403,'API key does not permit this request')
            # Metadata contains only a network prefix and a short, sanitized UA summary.
            at=utcnow();cutoff=at-timedelta(minutes=1)
            ua_value=re.sub(r'zp_live_[A-Za-z0-9_-]+','redacted',request.headers.get('user-agent',''))
            product=re.match(r'[A-Za-z][A-Za-z0-9._-]{0,30}(?:/[0-9.]{1,20})?',ua_value)
            ua=product.group(0) if product else 'Unknown client'
            meta={'endpoint':request.url.path[:256],'user_agent':ua,'ip_prefix':ip_prefix(peer)}
            db.execute(text('''UPDATE api_keys SET last_used_at=:at,last_used_meta=:meta WHERE id=:id
                AND (last_used_at IS NULL OR last_used_at<:cutoff)''').bindparams(bindparam('meta',type_=JSON)),{'at':at,'meta':meta,'id':row['id'],'cutoff':cutoff})
            return {'id':row['id'],'project_id':row['project_id'],'created_by':row['created_by'],'scopes':scopes,'permission':row['permission']}
    def optional(self,request,scope,project):
        auth=request.headers.get('authorization','')
        if request.headers.get('x-zappa-api-key') or auth.lower().startswith('bearer zp_'):
            return self.verify(request,scope,project)
        return None
    def install(self,app,session_user,owned):
        def own(db,project,user):
            owned(db,project,user['id'])
            if db.dialect.name=='postgresql':db.execute(text('SELECT id FROM projects WHERE id=:id FOR UPDATE'),{'id':project})
        def limited(user):
            if not self.limiter.consume('api-key-create:'+fingerprint(user['id']),10):raise HTTPException(429,'Too many key changes')
        def available(db,project,name,exclude=''):
            if db.execute(text('SELECT id FROM api_keys WHERE project_id=:project AND name_key=:name AND id<>:exclude'),{'project':project,'name':name.casefold(),'exclude':exclude}).first():raise HTTPException(409,'A key with this name already exists')
        @app.get('/api/projects/{project_id}/api-keys')
        async def list_keys(project_id:str,cursor:str|None=Query(default=None,max_length=36),user=Depends(session_user)):
            with self.engine.connect() as db:
                owned(db,project_id,user['id'])
                # ID cursor, ordered by creation then id; fetch rows once and filter on client.
                conditions='project_id=:project';params={'project':project_id}
                if cursor:
                    previous=self.row(db,project_id,cursor)
                    conditions+=' AND (created_at<:created OR (created_at=:created AND id<:cursor))';params.update(created=previous['created_at'],cursor=cursor)
                rows=db.execute(text(f'SELECT {PUBLIC_COLUMNS} FROM api_keys WHERE {conditions} ORDER BY created_at DESC,id DESC LIMIT 51'),params).mappings().all()
                count=db.execute(text('SELECT COUNT(*) FROM api_keys WHERE project_id=:project'),{'project':project_id}).scalar()
                return {'keys':[public(row) for row in rows[:50]],'total':count,'next_cursor':rows[49]['id'] if len(rows)>50 else None}
        @app.post('/api/projects/{project_id}/api-keys',status_code=201)
        async def create_key(project_id:str,data:KeyInput,user=Depends(session_user)):
            limited(user);raw=generate();key=str(uuid4())
            with self.engine.begin() as db:
                own(db,project_id,user);available(db,project_id,data.name)
                count=db.execute(text('SELECT COUNT(*) FROM api_keys WHERE project_id=:project AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>:at)'),{'project':project_id,'at':utcnow()}).scalar()
                if count>=20:raise HTTPException(409,'Limit of 20 active keys reached')
                db.execute(text('''INSERT INTO api_keys (id,project_id,name,name_key,prefix,last4,last8,key_hash,scopes,permission,project_ids,expires_at,created_by,created_at)
                    VALUES (:id,:project,:name,:name_key,:prefix,:last4,:last8,:hash,:scopes,:permission,:project_ids,:expires,:actor,:at)''').bindparams(bindparam('scopes',type_=JSON),bindparam('project_ids',type_=JSON)),{'project_ids':[project_id],'id':key,'project':project_id,'name':data.name,'name_key':data.name.casefold(),'prefix':raw[:14],'last4':raw[-4:],'last8':raw[-8:],'hash':fingerprint(raw),'scopes':data.scopes,'permission':data.permission,'expires':data.expires_at,'actor':user['id'],'at':utcnow()})
                self.audit(db,project_id,user['id'],key,'create');result=public(self.row(db,project_id,key))
            return {'key':result,'secret':raw}
        @app.patch('/api/projects/{project_id}/api-keys/{key_id}')
        async def edit_key(project_id:str,key_id:str,data:KeyInput,user=Depends(session_user)):
            with self.engine.begin() as db:
                own(db,project_id,user);row=self.row(db,project_id,key_id)
                if row['revoked_at']:raise HTTPException(409,'Revoked keys cannot be edited')
                available(db,project_id,data.name,key_id)
                db.execute(text('UPDATE api_keys SET name=:name,name_key=:name_key,scopes=:scopes,permission=:permission,expires_at=:expires WHERE id=:id').bindparams(bindparam('scopes',type_=JSON)),{'id':key_id,'name':data.name,'name_key':data.name.casefold(),'scopes':data.scopes,'permission':data.permission,'expires':data.expires_at})
                
                if row['name']!=data.name:self.audit(db,project_id,user['id'],key_id,'rename')
                if decoded(row['scopes'])!=data.scopes or row['permission']!=data.permission:self.audit(db,project_id,user['id'],key_id,'permissions')
                if aware(row['expires_at'])!=data.expires_at:self.audit(db,project_id,user['id'],key_id,'expiry')
                return {'key':public(self.row(db,project_id,key_id))}
        @app.post('/api/projects/{project_id}/api-keys/{key_id}/rotate',status_code=201)
        async def rotate_key(project_id:str,key_id:str,user=Depends(session_user)):
            limited(user);raw=generate()
            with self.engine.begin() as db:
                own(db,project_id,user);row=self.row(db,project_id,key_id)
                if public(row)['status']!='active':raise HTTPException(409,'Only active keys can rotate')
                db.execute(text('UPDATE api_keys SET key_hash=:hash,prefix=:prefix,last4=:last4,last8=:last8,last_used_at=NULL,last_used_meta=NULL WHERE id=:id'),{'id':key_id,'hash':fingerprint(raw),'prefix':raw[:14],'last4':raw[-4:],'last8':raw[-8:]})
                self.audit(db,project_id,user['id'],key_id,'rotate');result=public(self.row(db,project_id,key_id))
            return {'key':result,'secret':raw}
        @app.delete('/api/projects/{project_id}/api-keys/{key_id}')
        async def revoke_key(project_id:str,key_id:str,user=Depends(session_user)):
            with self.engine.begin() as db:
                own(db,project_id,user);row=self.row(db,project_id,key_id)
                if not row['revoked_at']:
                    db.execute(text('UPDATE api_keys SET revoked_at=:at WHERE id=:id'),{'at':utcnow(),'id':key_id});self.audit(db,project_id,user['id'],key_id,'revoke')
                return {'key':public(self.row(db,project_id,key_id))}
        @app.get('/api/keys/verify')
        async def verify_key(request:Request):return self.verify(request)
