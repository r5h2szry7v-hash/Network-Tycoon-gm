# Remove CSS rules whose selectors name a class or id that no longer appears anywhere
# (page markup, game scripts, shared scripts, or markup scripts/build_site.py injects).
import re,tinycss2,glob,os
REPO='/home/claude/network-tycoon-gm'
def alive_corpus(html,js_sources):
    parts=[re.sub(r'<style[^>]*>.*?</style>','',html,flags=re.S)]+js_sources
    for f in glob.glob(REPO+'/public/*.js'):parts.append(open(f,encoding='utf-8').read())
    for f in glob.glob(REPO+'/.github/workflows/*.yml')+glob.glob(REPO+'/scripts/*.py')+glob.glob(REPO+'/scripts/*.html'):parts.append(open(f,encoding='utf-8').read())
    return '\n'.join(parts)
TOK=re.compile(r'(?<![\w-])([.#])(-?[_a-zA-Z][\w-]*)')
def split_sel(p):
    out,depth,cur=[],0,''
    for ch in p:
        if ch in '([':depth+=1
        elif ch in ')]':depth-=1
        if ch==',' and depth==0:out.append(cur);cur=''
        else:cur+=ch
    out.append(cur);return [x.strip() for x in out if x.strip()]
def prune(css,corpus,stats):
    words=set(re.findall(r'[\w-]+',corpus))
    # class names assembled in code (`palette-${p}`, 'speed-'+id, `${x}-mode`) are kept by prefix or suffix
    pre=set(re.findall(r'([a-zA-Z][\w-]*-)\$\{',corpus))|set(re.findall(r"['\"`]([a-zA-Z][\w-]*-)['\"`]\s*\+",corpus))
    suf=set(re.findall(r'\}(-[\w-]+)',corpus))
    stats['prefixes']=len(pre)
    def alive(name):return name in words or any(name.startswith(p) for p in pre) or any(name.endswith(x) for x in suf if len(x)>3)
    def dead(sel):
        clean=re.sub(r'\[[^\]]*\]','',sel)  # attribute values are not class names
        return any(not alive(name) for _,name in TOK.findall(clean))
    def walk(rules):
        out=[]
        for r in rules:
            if r.type=='qualified-rule':
                sels=split_sel(tinycss2.serialize(r.prelude))
                keep=[s for s in sels if not dead(s)]
                stats['sel']+=len(sels);stats['dropsel']+=len(sels)-len(keep)
                if not keep:stats['droprule']+=1;continue
                out.append(', '.join(keep)+'{'+tinycss2.serialize(r.content)+'}')
            elif r.type=='at-rule' and r.lower_at_keyword in ('media','supports','container','layer') and r.content is not None:
                inner=walk(tinycss2.parse_rule_list(r.content,skip_comments=True,skip_whitespace=True))
                if inner:out.append('@'+r.at_keyword+tinycss2.serialize(r.prelude)+'{'+''.join(inner)+'}')
                else:stats['droprule']+=1
            elif r.type=='at-rule':out.append(tinycss2.serialize([r]))
            elif r.type=='error':out.append('')
        return out
    rules=tinycss2.parse_stylesheet(css,skip_comments=True,skip_whitespace=True)
    return ''.join(walk(rules))
def prune_html(html,js_sources):
    corpus=alive_corpus(html,js_sources);stats={'sel':0,'dropsel':0,'droprule':0};before=0;after=0
    def sub(m):
        nonlocal before,after
        css=m.group(2);before+=len(css);new=prune(css,corpus,stats);after+=len(new);return m.group(1)+new+m.group(3)
    html=re.sub(r'(<style[^>]*>)(.*?)(</style>)',sub,html,flags=re.S)
    print(f"css (kept {stats.get('prefixes')} built-name prefixes) {before}->{after} bytes · selectors dropped {stats['dropsel']}/{stats['sel']} · rules dropped {stats['droprule']}")
    return html
