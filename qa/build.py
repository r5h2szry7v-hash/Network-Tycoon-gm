import yaml, subprocess, sys, shutil, os
src, dst = sys.argv[1], sys.argv[2]
shutil.rmtree(dst, ignore_errors=True)
shutil.copytree(src, dst, ignore=shutil.ignore_patterns('.git'))
wf = yaml.safe_load(open(os.path.join(src, '.github/workflows/firebase-hosting-live.yml')))
for step in wf['jobs']['deploy']['steps']:
    run = step.get('run'); name = step.get('name', step.get('uses'))
    if not run or 'firebase-tools' in run: continue
    run = run.replace('${{ github.sha }}', os.environ.get('VERSION','localtest1234'))
    r = subprocess.run(['bash', '-e', '-c', run], cwd=dst, capture_output=True, text=True)
    print(f"[{r.returncode}] {name}: {(r.stdout+r.stderr).strip()[-300:]}")
    if r.returncode: sys.exit(1)
