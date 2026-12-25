"""Classroom identity, access, logbook and mock model checks; all data stays in a temporary directory."""
from pathlib import Path
from unittest.mock import patch,MagicMock
import os,sys,tempfile,math

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient
with tempfile.TemporaryDirectory() as tmp:
    os.environ.update(FLOWLAB_DATA=tmp,FLOWLAB_CLASS='sample',FLOWLAB_TEACHER='owner01',FLOWLAB_CHAT_URL='https://test.invalid/',FLOWLAB_MODEL='mock')
    from server.main import app
    def client():
        return TestClient(app,headers={'X-FlowLab':'client'})
    p,q,t=client(),client(),client()
    def login(s,n,role='student'):
        return s.post('/api/login',json=dict(name=n,pin='tester12',role=role,code='sample' if role=='student' else 'owner01'))
    assert q.get('/api/reports').status_code==401
    assert login(p,'group_a').status_code==200 and login(q,'group_b').status_code==200 and login(t,'teacher','teacher').status_code==200
    def trial(lab,flow,rough):
        if lab:
            d=.02 if lab==1 else .021
            u=flow/900/(math.pi*d*d)
            re=u*d*996.23/.000839
            if lab==1:
                raw=[flow,2]
                results=[u,re,2*2000*d/(1.2*996.23*u*u)]
            else:
                raw=[flow,3,5]
                results=[u,2000/(996.23*u*u),re]
        else:
            raw=[flow,-10,140,.7]
            results=[150000/(996.23*9.81),.525,flow*150*100/(3600*.525)]
        return dict(raw=raw,open=flow*12,rough=rough,answers=[str(v) for v in results],checked=False)
    for lab in [0,1,2]:
        rows=[trial(lab,i+1,False) for i in range(5)]
        if lab==1: rows.extend([trial(lab,i+1,True) for i in range(3)])
        rows[1]['answers'][0]='0'
        data=dict(lab=lab,phase=5,trials=rows,notes=['实验目的','计算','分析','误差'],log=[],helped=0,attempts=0,quiz=[])
        r=p.post('/api/reports',json=data)
        assert r.status_code==200 and r.json()['verified']==len(rows)-1,r.text
        link='/api/reports/'+str(r.json()['id'])
        assert q.get(link).status_code==404
        assert q.get('/api/reports').json()['reports']==[]
        assert p.post(link+'/review',json={'score':92}).status_code==403
        assert t.post(link+'/review',json={'score':91,'comment':'复核'}).status_code==200
        assert p.get(link).json()['comment']=='复核'
        assert t.post('/api/reports',json=data).status_code==403
        assert p.post('/api/reports',json=dict(data,phase=4)).status_code==422
    assert len(t.get('/api/reports').json()['reports'])==3
    stub=MagicMock()
    stub.json.return_value={'choices':[{'message':{'content':'请检查压差。'}}]}
    with patch('server.model_config.httpx.post',return_value=stub) as mock:
        assert p.post('/api/tutor',json={'aiVersion':'environment','q':'压差怎么计算','facts':{},'rule':'请复核'}).json()['answer']=='请检查压差。'
        mock.assert_called_once()
    assert p.post('/api/logout').status_code==200 and p.get('/api/reports').status_code==401
    print('Classroom and mock model tests passed.')

