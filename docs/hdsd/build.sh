#!/usr/bin/env bash
# Dựng HDSD hai lượt để mục lục có số trang. Dùng: bash docs/hdsd/build.sh <thư_mục_ra>   (cần soffice, pdftotext)
set -e; H=$(cd "$(dirname "$0")" && pwd); O=$1; mkdir -p "$O"; rm -f "$O/trang.json"
for k in 1 2; do node "$H/build.mjs" "$O"; (cd "$O" && soffice --headless --convert-to pdf HDSD_T17_Timeline_v3.16.7.docx >/dev/null 2>&1)
python3 - "$O" "$H" <<'P'
import subprocess,sys,json,glob,re
o,h=sys.argv[1:];n=lambda s:re.sub(r'\s+','',s)
pg=[n(x) for x in subprocess.run(['pdftotext','-layout',o+'/HDSD_T17_Timeline_v3.16.7.pdf','-'],capture_output=True,text=True).stdout.split('\f')]
first=max(i for i,x in enumerate(pg) if n('Chương 1. Bắt đầu nhanh') in x);cur=first;r={}
for i,f in enumerate(sorted(glob.glob(h+'/noi_dung/*.md')),1):
    k=0
    for l in open(f,encoding='utf-8'):
        l=l.rstrip();t=None
        if l.startswith('# '):t=f'Chương {i}. {l[2:]}'
        elif l.startswith('## '):k+=1;t=f'{i}.{k}. {l[3:]}'
        if t:
            q=next((j for j in range(cur,len(pg)) if n(t) in pg[j]),None)
            if q is None:print('KHÔNG THẤY',t);continue
            cur=q;r[t]=q+1
json.dump(r,open(o+'/trang.json','w'),ensure_ascii=False);print(len(r),'mục,',len(pg)-1,'trang')
P
done
