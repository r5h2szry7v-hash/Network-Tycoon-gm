# Lists CSS rules that paint a light background with no dark-mode override for the same selector.
import re,sys,tinycss2
import os
html=open(os.path.join(os.environ.get('QA_REPO', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')), 'tycoon-src', 'page.html')).read()
css='\n'.join(re.findall(r'<style[^>]*>(.*?)</style>',html,re.S))
rules=tinycss2.parse_stylesheet(css,skip_comments=True,skip_whitespace=True)
def flat(rs,out):
    for r in rs:
        if r.type=='qualified-rule':out.append((tinycss2.serialize(r.prelude).strip(),tinycss2.serialize(r.content)))
        elif r.type=='at-rule' and r.content and r.at_keyword in('media','supports'):flat(tinycss2.parse_rule_list(r.content,skip_comments=True,skip_whitespace=True),out)
    return out
R=flat(rules,[])
def lum(hexs):
    h=hexs.lstrip('#')
    if len(h) in(3,4):h=''.join(c*2 for c in h[:3])
    h=h[:6]
    try:r,g,b=(int(h[i:i+2],16)/255 for i in(0,2,4))
    except:return 0
    f=lambda x:x/12.92 if x<=.03928 else((x+.055)/1.055)**2.4
    return .2126*f(r)+.7152*f(g)+.0722*f(b)
def light_bg(decl):
    m=re.findall(r'background(?:-color|-image)?\s*:\s*([^;]+)',decl)
    for v in m:
        cols=re.findall(r'#[0-9a-fA-F]{3,8}\b',v)+[c for c in re.findall(r'\b(white)\b',v)]
        if any((c=='white' or lum(c)>.72) for c in cols):return v.strip()[:60]
    return None
dark=[(s,d) for s,d in R if 'dark-mode' in s and re.search(r'background',d)]
darksel=' '.join(s for s,_ in dark)
cands=[]
for s,d in R:
    if 'dark-mode' in s:continue
    v=light_bg(d)
    if not v:continue
    for part in s.split(','):
        part=part.strip();cls=re.findall(r'\.([a-zA-Z][\w-]*)',part)
        if not cls:continue
        last=cls[-1]
        if re.search(r'\.'+re.escape(last)+r'\b',darksel):continue
        cands.append((last,part,v))
seen={};[seen.setdefault(c[0],c) for c in cands]
pre=sys.argv[1] if len(sys.argv)>1 else ''
for k,(c,part,v) in sorted(seen.items()):
    if k.startswith(pre):print(f'{c:34s} {part[:60]:60s} {v}')
print(len(seen),'classes')
