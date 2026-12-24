# python3 gen.py out|in|open KIND  -> out/KIND.png, out/KIND-b.png, out/KIND_o.png ; usage and cost go to cost.log
import sys,base64,requests,json
P=open('p_out.txt').read();I=open('p_in.txt').read();O=open('p_open.txt').read()
D=json.load(open('desc.json'))
def go(name,srcs,prompt):
    r=requests.post('https://api.openai.com/v1/images/edits',headers={'Authorization':'Bearer sk-dummy'},files=[('image[]',(f'{i}.png',open(s,'rb'),'image/png')) for i,s in enumerate(srcs)],data={'model':'gpt-image-2.6-sunburst','prompt':prompt,'size':'1536x1024','quality':'high','n':1},timeout=280)
    if not r.ok:print(name,r.status_code,r.text[:300]);return
    j=r.json();u=j.get('usage',{});d=u.get('input_tokens_details',{});c=(d.get('text_tokens',0)*5+d.get('image_tokens',0)*8+u.get('output_tokens',0)*30)/1e6
    open(f'out/{name}.png','wb').write(base64.b64decode(j['data'][0]['b64_json']));s=f'{name} ${c:.4f} {json.dumps(u)}';print(s,flush=True);open('cost.log','a').write(s+'\n')
m,k=sys.argv[1:3] if __name__=="__main__" else ("","")
if m=='out':go(k,[f'in/{k}.png',f'../raw/{k}_1.png'],P.format(d=D[k]['out']))
if m=='in':go(k+'-b',[f'in/{k}-b.png',f'../raw/{k}-b.png'],I.format(d=D[k]['in']))
if m=='open':go(k+'_o',[f'out/{k}.png'],O)
