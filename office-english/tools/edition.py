"""Assemble the revised edition. Run inside office-english with python3 tools/edition.py prepare|build|pack FIRST LAST."""
import sys,json,subprocess,re
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from build import build,files,ROOT
OUT=ROOT/'edition-v3'
def bilingual(line):
    return re.split(r' (?=[\u4e00-\u9fff「])',line,maxsplit=1)
def parse(n):
    num=f'{n:02}'
    p,=sorted((ROOT/'docs/v3').glob(num+'-[a-z]*.md'))
    lines=p.read_text().splitlines()
    def after(prefix):
        return next(l for l in lines if l.startswith(prefix)).split('　',1)[1]
    def title(page):
        return next(l for l in lines if l.startswith(f'**第 {page} 页')).split('｜')[1].split('**')[0]
    d=dict(edition=3,no=num,title=lines[0].split('　')[1],topic=lines[2].split('　·　')[1].replace('三稿',''),frames=[],pairs=[],directions=[])
    d['headline']=after('**小红书标题')
    d['lead']=lines[6].replace('**开场**　','')
    d['feature'],d['lesson']=title(2),after('**第 2 页')
    d['dialogueTitle'],d['intro']=title(3),after('**第 3 页')
    d['task']=after('**第 4 页')
    d['answer'],d['gloss']=[l[2:] for l in lines if l.startswith('> ')]
    d['end'],d['question']=after('**下班彩蛋'),after('**评论区接话')
    for l in lines:
        if l.startswith('| 回合'): names=[z.strip() for z in l.split('|')[2:4]]
        if re.match(r'^\| 0\d ',l):
            _,who,cn,action,cap=[x.strip() for x in l.split('|')[1:-1]]
            role,en=who.split('　')
            tm,caption=cap.split('　')
            d['directions'].append(action)
            d['frames'].append([tm,role,en.replace('<br>','|'),cn.replace('**','*'),caption])
        elif l.startswith('| ') and l.split('|')[1].strip() not in ['图','---','回合']:
            a,*b=[v.strip() for v in l.split('|')[1:-1]]
            pair=[a]
            for person,line in zip(names,b):pair.extend([person,*bilingual(line)])
            d['pairs'].append(pair)
    if n>10:
        d['office']=next(l.split('｜')[1][:-2] for l in lines if l.startswith('**换到工位'))
        d['example']=[bilingual(l[2:]) for l in lines if l.startswith('- ')]
    more=json.loads((ROOT/'tools/column-extras.json').read_text())[num]
    # Keep captions consistent with the final illustration, preserving the draft.
    for panel,caption in more.pop('captions',{}).items():
        d['frames'][int(panel)-1][-1]=caption
    d.update(more)
    assert len(d['frames'])==6 and len(d['pairs'])==3 and all(len(r)==7 for r in d['pairs'])
    assert len(d['example'])==2 and all(len(x)==2 for x in d['example'])
    return OUT/p.stem,d

def prepare(n):
    folder,d=parse(n)
    folder.mkdir(parents=True,exist_ok=True)
    story=folder/'story.json'
    if story.exists():d['crops']=json.loads(story.read_text()).get('crops',[])
    story.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
    note=[d['headline'],d['lead'],d['lesson'].replace('*',''),'换到工位上，'+d['office']+'。\n'+'\n'.join(' '.join(x) for x in d['example']),d['question'],'#职场英语潜台词 #职场英语 #英语口语 #打工人日常 #六猫办公室']
    (folder/'note.md').write_text('\n\n'.join(note)+'\n')
    return folder

def package(folders,kind):
    suffix=folders[0].name[:2]+'-'+folders[-1].name[:2]
    archive=OUT/f'office-english-{kind}-{suffix}.zip'
    with ZipFile(archive,'w',compression=ZIP_DEFLATED,compresslevel=3) as z:
        for folder in folders:
            comic,word,pdf=files(folder)
            slug=word.stem
            with ZipFile(word) as doc:
                assert doc.read('word/media/image1.png')==comic.read_bytes()
            if kind=='pdf': z.write(pdf,pdf.name)
            if kind=='complete':
                for p in [comic,word,pdf,folder/'note.md',*(folder/'slides'/f'{i:02}.png' for i in range(1,7))]:
                    z.write(p,slug+'/'+(p.name if p!=comic else slug+'.png'))
    with ZipFile(archive) as z:
        assert len(set(z.namelist()))==len(folders)*(1 if kind=='pdf' else 10) and z.testzip() is None
    print(archive)

if __name__=='__main__':
    op,start,stop=sys.argv[1:]
    numbers=range(int(start),int(stop)+1)
    folders=[]
    for n in numbers:
        folder=prepare(n) if op=='prepare' else next(OUT.glob(f'{n:02}-*'))
        folders.append(folder)
        if op=='build':
            build(folder)
            subprocess.run(['node',ROOT/'tools/slides.cjs',folder],check=True)
    if op=='pack':
        for kind in ('complete','pdf'):package(folders,kind)
