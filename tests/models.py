"""Exercise configuration and chat against a loopback-only stub provider."""
import json
import os
from pathlib import Path
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from tempfile import TemporaryDirectory
from fastapi.testclient import TestClient

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
calls=[]
token='unit-test-credential'
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*_):pass
    def do_GET(self):
        self.record({})
    def do_POST(self):
        self.record(json.loads(self.rfile.read(int(self.headers['Content-Length']))))
    def record(self,body):
        key=self.headers.get('Authorization')
        calls.append((self.path,key,body))
        status=200 if key=='Bearer '+token else 401
        payload={'data':[{'id':'class-a'},{'id':'class-b'}]} if self.path.endswith('/models') else {'choices':[{'message':{'content':'请先检查入口表压的符号。'}}]}
        if status!=200:payload={'detail':key}
        self.send_response(status)
        self.send_header('Content-Type','application/json')
        self.end_headers()
        self.wfile.write(json.dumps(payload).encode())

def verify(base,tmp):
    from server.main import app
    from server import model_config
    def client():return TestClient(app,headers={'X-FlowLab':'client'})
    anon,student,teacher=client(),client(),client()
    assert teacher.post('/api/login',json={'role':'teacher','code':'teacher-dev'}).status_code==200
    assert student.post('/api/login',json={'role':'student','code':'class-dev','name':'A','pin':'000000'}).status_code==200
    route='/api/ai/settings'
    form={'url':base,'model':'class-a','key':token,'provider':'custom','prompt':'引导学生理解压差。'}
    for user,status in [(anon,401),(student,403)]:
        assert user.get(route).status_code==status
        for uri in [route,route+'/clear',route+'/enable','/api/ai/test','/api/ai/models']:
            assert user.post(uri,json=form).status_code==status
    assert not calls
    assert not teacher.get(route).json()['ai']
    assert teacher.post('/api/ai/models',json=form).json()['models']==['class-a','class-b']
    assert calls[-1][0]=='/v1/models'
    assert teacher.post('/api/ai/test',json=form).status_code==200
    assert calls[-1][0]=='/v1/chat/completions' and '入口' not in str(calls[-1][2])
    assert not teacher.get(route).json()['ai']
    bad=teacher.post('/api/ai/test',json=dict(form,key='wrong-key'))
    assert bad.status_code==502 and '401' in bad.text and 'wrong-key' not in bad.text
    saved=teacher.post(route,json=form)
    assert saved.status_code==200 and token not in saved.text and saved.json()['hasKey']
    assert token not in teacher.get(route).text
    if os.name=='nt':
        assert token not in Path(tmp,'ai-settings.json').read_text('utf8')
    version=saved.json()['aiVersion']
    assert student.get('/api/me').json()['ai']
    assert base not in student.get('/api/me').text
    form.update(key='',keepKey=True,revision=version)
    assert teacher.post('/api/ai/test',json=form).status_code==200
    before=len(calls)
    assert teacher.post('/api/ai/test',json=dict(form,url=base+'/other')).status_code==422
    assert teacher.post('/api/ai/test',json=dict(form,url=base+'?key=abc')).status_code==422
    assert len(calls)==before
    msg={'q':'如何计算压差？','rule':'检查压力','facts':{},'aiVersion':version}
    res=student.post('/api/tutor',json=msg)
    assert res.status_code==200 and '表压' in res.json()['answer']
    assert '引导学生理解压差' in calls[-1][2]['messages'][0]['content']
    assert calls[-1][1]=='Bearer '+token
    paused=teacher.post(route+'/disable',json={'revision':version}).json()
    assert not paused['ai'] and paused['hasKey']
    assert student.post('/api/tutor',json=msg).status_code==503
    on=teacher.post(route+'/enable',json={'revision':paused['aiVersion']}).json()
    assert on['ai'] and student.post('/api/tutor',json=msg).status_code==409
    assert teacher.post(route,json=form).status_code==409
    cleared=teacher.post(route+'/clear',json={'revision':on['aiVersion']}).json()
    assert not cleared['ai'] and not cleared['hasKey'] and not cleared['url']
    assert model_config.endpoint('https://example.org/v1/')=='https://example.org/v1/chat/completions'
    assert model_config.endpoint('https://example.org/v1/chat/completions/')=='https://example.org/v1/chat/completions'
    print('Passed: teacher-only settings, models, test, saved key, chat, revision, pause, re-enable, clear.')

if __name__=='__main__':
    with TemporaryDirectory() as tmp, ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
        os.environ.update(FLOWLAB_DATA=tmp,FLOWLAB_CLASS='class-dev',FLOWLAB_TEACHER='teacher-dev',
                          FLOWLAB_HTTPS='0',FLOWLAB_MODEL='',FLOWLAB_CHAT_URL='',FLOWLAB_API_KEY='',NO_PROXY='127.0.0.1,localhost')
        Thread(target=server.serve_forever,daemon=True).start()
        try:verify('http://127.0.0.1:'+str(server.server_port)+'/v1',tmp)
        finally:server.shutdown()
