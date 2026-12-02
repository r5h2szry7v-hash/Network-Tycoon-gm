import re,json,base64,sys
html=open('/home/claude/network-tycoon-gm/index.html',encoding='utf-8').read()
m=re.search(r"atob\('([A-Za-z0-9+/=]+)'\)",html)
src=json.loads(base64.b64decode(m.group(1)).decode())
import os
os.makedirs('src',exist_ok=True)
for k,v in src.items():
    p=os.path.join('src',k); os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'w').write(v)
    print(k,len(v))
end=m.end()
print('AFTER:',html[end:end+1500])
