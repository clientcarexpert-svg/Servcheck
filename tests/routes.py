"""Offline smoke checks. Build with VITE_SUPABASE_URL=https://mock.supabase.co and a synthetic publishable key."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from urllib.parse import urlparse
import re,time,json,os
paths=re.findall('Route path="(/[^"]*)"', Path('src/App.jsx').read_text().replace('{/* HIDDEN: <Route',''))
paths+=['/vs/'+x for x in re.findall(r'slug: "(.*?)"',Path('src/lib/competitors.js').read_text())]+['/missing']
root=Path('dist').resolve()
failures=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN','/usr/bin/chromium'),args=['--no-sandbox'])
 for role in ['guest','user','pending','mechanic','admin']:
  page=browser.new_page(viewport={'width':390,'height':844},service_workers='block',reduced_motion='reduce')
  page.set_default_timeout(3500)
  user={'id':'test-account','email':'test@example.invalid','role':'authenticated','user_metadata':{},'app_metadata':{}}
  profile={**user,'role':'mechanic' if role=='pending' else role,'terms_accepted':True,'full_name':'Workshop Test','state':'NSW','credits':5}
  mechanic={'id':'m','review_due_on':(datetime.now(ZoneInfo('Australia/Sydney')).date()+timedelta(days=30)).isoformat(),'mechanic_type':'workshop','user_email':user['email'],'business_name':'Demo Garage','is_active':role=='mechanic','verification_status':'verified' if role=='mechanic' else 'pending','state':'NSW','suburb':'Auburn'}
  quote={'id':'q','car_make':'Toyota','car_model':'Corolla','car_year':'2019','service_type':'Brake pads','state':'NSW','suburb':'Auburn','price_low':380,'price_average':470,'price_high':560,'quoted_price':620,'verdict':'high','created_at':'2026-10-15T00:00:00Z'}
  if role!='guest':
   sess={'access_token':'test.local.mock','refresh_token':'offline','user':user,'expires_at':int(time.time())+7200,'token_type':'bearer'}
   page.add_init_script("localStorage.setItem('sb-mock-auth-token',"+json.dumps(json.dumps(sess))+");localStorage.setItem('legal_accepted_2026-12-19:test-account','1')")
  errors=[];calls=[]
  page.on("pageerror",lambda e:errors.append(str(e)[:120]))
  page.route_web_socket("**/*", lambda ws:None)
  def route(r):
   u=urlparse(r.request.url)
   if u.hostname=='localhost':
    f=(root/u.path.lstrip('/')).resolve()
    if not f.is_relative_to(root):return r.abort()
    if not f.is_file(): f=Path(str(f)+'.html') if u.path!='/' else root/'index.html'
    return r.fulfill(path=f if f.is_file() else root/'404.html')
   if u.hostname!='mock.supabase.co':return r.abort()
   data=[]
   if u.path.startswith('/auth/'):data=user
   elif '/functions/' in u.path:
    cmd=(r.request.post_data_json or {}).get('fn')
    calls.append(cmd)
    data={'credits':5,'mechanics':[],'leads':[],'success':True,'requests':[],'offers':[],'posts':[]}
   elif u.path.endswith('/profiles'):data=profile if 'object' in r.request.headers.get('accept','') else [profile]
   elif u.path.endswith('/mechanic_profiles'):data=[mechanic] if role in ['mechanic','pending','admin'] else []
   elif u.path.endswith('/quote_checks'):data=[quote]
   r.fulfill(json=data,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'})
  page.route('**/*',route)
  targets=paths if role=='guest' else [x for x in paths if not x.startswith('/vs/') and x not in ['/missing','/login']] if role=='user' else ['/','/mechanic-portal','/admin','/history','/mechanic-signup']
  for path in targets:
   errors.clear();calls.clear()
   page.goto('http://localhost'+path+('?id=q' if path in ['/results','/estimate-result'] else ''))
   page.wait_for_timeout(390)
   body=page.locator('body').inner_text()
   dest=urlparse(page.url).path
   if not body.strip():page.wait_for_timeout(450);body=page.locator('body').inner_text()
   if not body.strip(): errors.append('empty')
   if role=='pending' and ('getMechanicLeads' in calls or 'getOpenDiagnosticRequests' in calls):errors.append('pending account requested jobs')
   if path=='/admin' and (dest==path)!=(role=='admin'):errors.append('admin routing')
   if role=='user' and path=='/results' and 'Above Typical Range' not in body:errors.append('missing verdict')
   if role=='guest' and path=='/':
    page.screenshot(path='/tmp/guest.png')
    if page.locator('#demo-price').count():
     page.locator('#demo-price').press('Home')
     if 'Well below range' not in page.locator('body').inner_text():errors.append('range control')
    else:
     assert page.locator('a[href="/guides/compare-mechanic-quotes"]').count()
   if role=='user' and path=='/results':page.screenshot(path='/tmp/results.png')
   if page.evaluate('document.documentElement.scrollWidth>innerWidth+2'):errors.append('overflow')
   if errors:failures.append((role,path,dest,list(errors),body[:35]))
   print(role,path,dest,len(body),errors,flush=True)
  page.close()
 browser.close()
print(failures)
assert not failures
