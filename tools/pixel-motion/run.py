import json,base64,io,sys,time,os,subprocess
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
S=os.path.dirname(os.path.abspath(__file__)); R=S+'/../../src/art/units/'
L=json.load(open(R+'sheets.json')); L=L.get('sheets',L)
def call(m,p,b=None):
    a=['curl','-s','-m','90','-X',m,'https://api.pixellab.ai/v2/'+p,'-H','Content-Type: application/json']
    if b is not None: a+=['--data-binary','@-']
    r=subprocess.run(a,input=json.dumps(b).encode() if b is not None else None,capture_output=True).stdout
    try: return json.loads(r)
    except Exception: return {'raw':r[:300].decode('utf8','replace')}
def cel(sheet,row,i,W,H,dx=0):
    d=L[sheet]; y=0
    im=Image.open(R+sheet+'.png').convert('RGBA'); lines=0
    for r in d['rows']:
        if r==row: break
        lines+=-(-d['counts'][r]//d['perRow'])
    x0=(i%d['perRow'])*d['w']; y0=(lines+i//d['perRow'])*d['h']
    c=im.crop((x0,y0,x0+d['w'],y0+d['h'])); o=Image.new('RGBA',(W,H)); o.alpha_composite(c,((W-d['w'])//2+dx,H-d['h']-4)); return o
def b64(im):
    f=io.BytesIO(); im.save(f,'PNG'); return {'type':'base64','base64':base64.b64encode(f.getvalue()).decode(),'format':'png'}
def job(j):
    name,sheet,first,last,W,H,n,action,seed=j
    b={'first_frame':b64(cel(sheet,*first,W,H)),'action':action,'frame_count':n,'seed':seed,'no_background':True}
    if last: b['last_frame']=b64(cel(sheet,*last,W,H))
    r=call('POST','animate-with-text-v3',b); i=r.get('background_job_id')
    if not i: return name,'refused',json.dumps(r)[:400]
    for _ in range(80):
        time.sleep(5); r=call('GET','background-jobs/'+i)
        if r.get('status') in('completed','failed'): break
    json.dump(r,open(f'{S}/{name}.json','w'))
    if r.get('status')!='completed': return name,r.get('status'),json.dumps(r)[:300]
    ims=r['last_response'].get('images') or []
    fr=[]
    for k,m in enumerate(ims):
        s=m['base64'] if isinstance(m,dict) else m
        s=s.split(',')[-1]; raw=base64.b64decode(s)
        try: im=Image.open(io.BytesIO(raw)).convert('RGBA')
        except Exception: im=Image.frombytes('RGBA',(W,H),raw)
        fr.append(im)
    w,h=fr[0].size; o=Image.new('RGBA',(w*len(fr),h))
    for k,im in enumerate(fr): o.paste(im,(k*w,0))
    o.save(f'{S}/{name}.png'); return name,'ok',len(fr),(w,h),json.dumps(r.get('usage'))
if __name__=='__main__':
    jobs=json.load(open(sys.argv[1])); print('before',call('GET','balance')['subscription']['generations'])
    with ThreadPoolExecutor(6) as ex:
        for r in ex.map(job,jobs): print(*r,flush=True)
    print('after',call('GET','balance')['subscription']['generations'])
