import re,json,os
S='./work/'
near={b['id']:b for b in json.load(open(S+'work/near.json'))}
U='https://assets.cms.plateau.reearth.io/assets/fd/21cbf7-ee57-42bb-a445-ea9c46f8c1b3/13113_shibuya-ku_pref_2025_citygml_1_op/udx/bldg/'
out=[];m2={}
for m in ['53393585','53393586','53393595','53393596']:
    s=open(S+f'raw/plateau/{m}_bldg_6697_op.gml',encoding='utf8').read()
    # 面の id → 建物
    own={}
    for b in s.split('<bldg:Building ')[1:]:
        i=re.search(r'gml:id="([^"]+)"',b).group(1)
        if i in near:
            for g in re.findall(r'gml:id="([^"]+)"',b): own[g]=i
    for p in re.split(r'<app:ParameterizedTexture',s)[1:]:
        im=re.search(r'imageURI>([^<]+)<',p)
        if not im: continue
        t=re.findall(r'<app:target uri="#([^"]+)"',p);bs={own[x] for x in t if x in own}
        for b in bs:
            k='w' if 'Wall' in im.group(1) else 'r' if 'Roof' in im.group(1) else 'o'
            if k=='o': continue
            uv=[]
            for tt in re.finditer(r'<app:target uri="#([^"]+)">(.*?)</app:target>',p,re.S):
                if own.get(tt.group(1))!=b: continue
                for c in re.findall(r'ring="#([^"]+)">([^<]+)<',tt.group(2)): uv.append([tt.group(1),c[0],[float(x) for x in c[1].split()]])
            m2.setdefault(b,{})[k]={'f':os.path.basename(im.group(1)),'uv':uv};out.append((U+im.group(1),os.path.basename(im.group(1))))
out=sorted(set(out));print(len(out),len(m2),'/',len(near))
json.dump(m2,open(S+'work/tex.json','w'))
with open(S+'raw/ptex.cfg','w') as f:
    for u,n in out:
        if not os.path.exists(S+'raw/ptex/'+n): f.write(f'url = "{u}"\noutput = "{S}raw/ptex/{n}"\n')
