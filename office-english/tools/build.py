"""Build one issue from its artwork and story, or zip all finished issues."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED
import json, os, subprocess, sys

ROOT=Path(__file__).resolve().parents[1]
def files(folder):
    story=json.loads((folder/'story.json').read_text())
    stem='EP'+story['no']+'-'+story['title']
    return [folder/'comic.png', folder/(stem+'.docx'), folder/(stem+'.pdf')]

def build(folder):
    with TemporaryDirectory() as work:
        temp=Path(work)
        env=os.environ.copy()
        if sys.platform=='darwin':
            config=temp/'fonts.conf'
            config.write_text(f'<fontconfig><dir>/System/Library/Fonts</dir><dir>/Library/Fonts</dir><cachedir>{temp}/cache</cachedir></fontconfig>')
            env['FONTCONFIG_FILE']=str(config)
        _,word,pdf=files(folder)
        for cmd in [
            ['node',ROOT/'tools/comic.cjs',folder,temp],
            [sys.executable,ROOT/'tools/column.py',folder,temp],
            ['soffice','-env:UserInstallation='+(temp/'profile').as_uri(),'--headless','--convert-to','pdf','--outdir',temp,word]
        ]:
            subprocess.run(cmd,check=True,env=env)
        (temp/pdf.name).replace(pdf)

def stories(first, last):
    folders = []
    for n in range(first, last + 1):
        docs = list(ROOT.glob(f'{n:02d}-*/**/story.json'))
        if len(docs) != 1 or json.loads(docs[0].read_text())['no'] != f'{n:02d}':
            raise ValueError(f'Expected one matching story for issue {n:02d}')
        folders.append(docs[0].parent)
    return folders

def pack(mode,first,last):
    folders=stories(first,last)
    if mode=='slides':
        subprocess.run(['node',ROOT/'tools/slides.cjs',*folders],check=True)
    entries=[]
    for folder in folders:
        comic,word,pdf=files(folder)
        prefix=word.stem+'/'
        if mode in ('slides','all'):
            for i in range(1,7):
                name=f'{i:02d}.png'
                entries.append((folder/'slides'/name,prefix+name))
        if mode=='all' and (folder/'note.md').is_file():
            entries.append((folder/'note.md',prefix+'note.md'))
        if mode in ('zip','all'):
            with ZipFile(word) as doc:
                if doc.read('word/media/image1.png')!=comic.read_bytes():
                    raise ValueError('Outdated cover in '+word.name)
            for file in (comic,word,pdf):
                entries.append((file,prefix+(word.stem+'.png' if file==comic else file.name)))
    category={'slides':'slides-', 'zip':'', 'all':'complete-'}[mode]
    archive=ROOT/f'office-english-{category}{first:02d}-{last:02d}.zip'
    for file,_ in entries:
        if not file.is_file():
            raise FileNotFoundError(file)
    with ZipFile(archive,'w',compression=ZIP_DEFLATED) as z:
        for file,name in entries:
            z.write(file,name)
    with ZipFile(archive) as z:
        assert len(set(z.namelist()))==len(entries) and z.testzip() is None
    print(archive)

if __name__=='__main__':
    if len(sys.argv) in (2,4) and sys.argv[1] in ('--slides','--zip','--all'):
        first,last=map(int,sys.argv[2:]) if len(sys.argv)==4 else (1,6)
        if not 1<=first<=last<=99:
            sys.exit('Expected a range from 1 to 99')
        pack(sys.argv[1][2:],first,last)
    elif len(sys.argv)==2 and not sys.argv[1].startswith('--'):
        build(Path(sys.argv[1]).resolve())
    else:
        sys.exit('python3 tools/build.py <issue-folder> | (--zip | --slides | --all) [first last]')
