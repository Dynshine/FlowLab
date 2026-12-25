"""Full classroom smoke test. Requires playwright, Microsoft Edge and openpyxl."""
import sys,os,subprocess,time,tempfile,socket,urllib.request,math
from pathlib import Path
from playwright.sync_api import sync_playwright
from openpyxl import load_workbook
from io import BytesIO
ROOT=Path(__file__).resolve().parents[1]
TMP=Path(os.environ.get('FLOWLAB_TEST_ARTIFACTS',tempfile.gettempdir()))
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0))
    port=sock.getsockname()[1]
url='http://127.0.0.1:'+str(port)
errors=[]
def watch(p):
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda e:print('console',e.type,e.text[:180]) if e.type in ('error','warning') else None)
    p.set_default_timeout(15000)
def click(p,sel,idx=0):
    p.locator(sel).nth(idx).click()
def fill(p,sel,v,idx=0):
    p.locator(sel).nth(idx).fill(v)
def login(p,role='student'):
    click(p,'.topright button',1)
    if role=='teacher':
        click(p,'.dialog .seg button',1)
        fill(p,'.login input','testTeacher')
    else:
        for j,x in enumerate(['演示组','learn2026','testClass']):fill(p,'.login input',x,j)
    click(p,'.dialog .primary')
    p.locator('.dialog').wait_for(state='hidden')
def ss(p,name):
    p.screenshot(path=str(TMP/(name+'.png')),full_page=True)
with tempfile.TemporaryDirectory() as tmp:
    server=subprocess.Popen([os.environ.get("TEST_PYTHON",sys.executable),"server/main.py"],cwd=ROOT,env=dict(os.environ,FLOWLAB_DATA=tmp,FLOWLAB_TEACHER='testTeacher',FLOWLAB_CLASS='testClass',FLOWLAB_OPEN='0',FLOWLAB_PORT=str(port),FLOWLAB_HOST='127.0.0.1',FLOWLAB_HTTPS='0',FLOWLAB_CHAT_URL=''))
    try:
        for n in range(70):
            try:
                urllib.request.urlopen(url+'/api/me',timeout=1);break
            except OSError: time.sleep(.2)
        with sync_playwright() as pw:
            b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
            p=b.new_page(viewport={'width':1392,'height':925});watch(p)
            p.goto(url);p.get_by_text('进入课堂',exact=True).first.wait_for()
            login(p)
            click(p,'.stage-controls button',2)
            assert '拦截' in p.inner_text('.prompt')
            for k in range(4):
                click(p,'.pin.live span')
            p.wait_for_timeout(1180)
            ss(p,'operating')
            for k in range(5):
                if k:
                    click(p,'.presets button',k)
                    p.wait_for_timeout(1020)
                click(p,'#collect')
            click(p,'#collect')
            assert '已记录' in p.inner_text('.prompt')
            click(p,'.presets .danger')
            click(p,'nav button',2)
            assert p.locator('table tbody tr').count()==5
            with p.expect_download() as dl:
                click(p,'.actions .primary')
            wb=load_workbook(dl.value.path().open('rb'))
            ws=wb.active
            assert ws.max_row==10 and ws.max_column==9 and ws['G6'].value==None and ws['C6'].value==6.3
            results=[]
            for row in list(ws.values)[5:]:
                q,a,y,pwr=row[2:6]
                results.append([(y-a)*1000/(996.23*9.81),pwr*.75,100*q*(y-a)/3600/(pwr*.75)])
            print("XLSX OK",ws.title,ws.max_row,results[0])
            for k,v in enumerate(results[0]):fill(p,'td input',str(v/1000 if k==0 else v),k)
            click(p,'td button')
            assert '1000' in p.inner_text('.callout')
            click(p,'.callout button')
            assert '14.60' in p.inner_text('.dialog')
            click(p,'.dlghead button')
            click(p,'.data-actions button')
            fill(p,'.bulk','\n'.join('\t'.join(str(round(v,6)) for v in row) for row in results))
            click(p,'.dialog .primary')
            assert not p.locator('td input.bad').count()
            print('data verified')
            p.wait_for_timeout(600);ss(p,'data')
            click(p,'nav button',3)
            for i,v in enumerate(['测量离心泵的扬程与效率。','试算 H = 14.60 m。','流量由 2 增大至 6.3，扬程有所下降。','教学仿真中的舍入精度影响结果。']):
                fill(p,'.report textarea',v,i)
            p.pdf(path=str(TMP/'demo-report.pdf'),format='A4')
            click(p,'.actions .primary')
            click(p,'.dialog .primary')
            p.locator('.dialog').wait_for(state='hidden')
            print('submitted')
            t=b.new_page(viewport={'width':1350,'height':900});watch(t);t.goto(url)
            t.get_by_text('进入课堂',exact=True).first.wait_for()
            login(t,'teacher')
            t.locator('td button').first.wait_for()
            assert '5 / 5' in t.inner_text('tbody')
            ss(t,'teacher')
            click(t,'td button')
            fill(t,'.dialog input','92')
            fill(t,'.dialog textarea','请补充低流量测点。')
            click(t,'.dialog .primary')
            t.locator('.dialog').wait_for(state='hidden')
            print('graded')
            click(p,'.topright button',1);p.get_by_text('92 分').wait_for()
            click(p,'.dialog .switcher')
            p.get_by_text('请补充低流量测点。',exact=False).wait_for()
            print('teacher feedback OK')
            click(p,'.dlghead button')
            click(p,'nav button',0)
            for lab in [1,2]:
                click(p,'.lesson button',lab)
                for j in range(4):click(p,'.stage-controls button',j)
                p.wait_for_timeout(1200);click(p,'#collect')
                ss(p,'lab'+str(lab))
                click(p,'nav button',0)
            t.close()
            p.close()
            p=b.new_page(viewport={'width':390,'height':844});watch(p)
            p.goto((ROOT/'dist'/'index.html').as_uri())
            click(p,'.stage-controls button')
            p.wait_for_timeout(900)
            ss(p,'phone')
            print('body width',p.evaluate('document.body.scrollWidth'))
            assert p.evaluate('document.body.scrollWidth')<=390
            b.close()
            print('Browser errors',errors)
            assert not errors
    finally:
        server.terminate()
        server.wait(timeout=12)
