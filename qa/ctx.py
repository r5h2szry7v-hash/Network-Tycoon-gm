import re,sys
f,pat=sys.argv[1],sys.argv[2]; w=int(sys.argv[3]) if len(sys.argv)>3 else 150; n=int(sys.argv[4]) if len(sys.argv)>4 else 5
s=open(f,encoding='utf-8',errors='ignore').read()
for i,m in enumerate(re.finditer(pat,s)):
    if i>=n: break
    print(f'@{m.start()}:',s[max(0,m.start()-w):m.end()+w].replace('\n','⏎')); print('---')
