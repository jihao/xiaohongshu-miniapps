"""Compile the reviewed issues into bookmarked readers, ZIP bundles and index."""
from edition import OUT,ROOT,package,files
from pypdf import PdfReader,PdfWriter
from zipfile import ZipFile,ZIP_STORED
from PIL import Image
import re,json,sys

def pack(a,b,folders):
    suffix=f'{a:02}-{b:02}'
    for kind in ['complete','pdf']:package(folders,kind)
    for kind in ['word','slides']:
        path=OUT/f'office-english-{kind}-{suffix}.zip'
        with ZipFile(path,'w',compression=ZIP_STORED) as z:
            for f in folders:
                word=files(f)[1]
                if kind=='word':z.write(word,word.name)
                else:
                    for k in range(1,7):
                        z.write(f/'slides'/f'{k:02}.png',word.stem+f'/{k:02}.png')
        with ZipFile(path) as z:
            assert z.testzip() is None and len(set(z.namelist()))==len(folders)*(1 if kind=='word' else 6)

def collect(a,b):
    folders=[next(OUT.glob(f'{n:02}-[a-z]*')) for n in range(a,b+1)]
    docs=PdfWriter()
    comics=PdfWriter()
    prefix=f'{a:02}-{b:02}'
    index=['# 职场英语潜台词 · 六猫办公室','', '[返回系列目录](../README.md)　·　[漫画合订本](comics-'+prefix+'.pdf)　·　[图文专栏合订本](columns-'+prefix+'.pdf)','',
           '每期配六张独立竖图、一张六格合图、一篇可编辑 Word 专栏、配套 PDF 和小红书文稿。合订本可用 PDF 书签跳转到单期。','',
           '[全部成品](office-english-complete-'+prefix+'.zip)　·　[Word 单行本](office-english-word-'+prefix+'.zip)　·　[PDF 单行本](office-english-pdf-'+prefix+'.zip)　·　[全部竖图](office-english-slides-'+prefix+'.zip)','']
    sections={7:'加哥的办公室日常',11:'苹果快闪店',21:'第一次带新人出差'}
    for f in folders:
        d=json.loads((f/'story.json').read_text())
        nn=d['no']
        num=int(nn)
        comic,word,pdf=files(f)
        check=PdfReader(pdf)
        assert len(check.pages)==4,nn
        for i,mark in enumerate(['本期练习','听懂潜台词','双人对话','换个场景']):
            assert mark in re.sub(r'\s','',check.pages[i].extract_text()),(nn,mark)
        assert Image.open(comic).size==(1800,2400)
        for j in range(1,7):
            assert Image.open(f/'slides'/f'{j:02}.png').size==(1080,1440)
        if num in sections:
            index+=['## '+sections[num],'','| 期数 | 标题与六图预览 | 漫画 | 图文专栏 | 文稿 |','| --- | --- | --- | --- | --- |']
        fslug=f.name
        index.append(f"| {nn} · {d['topic']} | [{d['title']}]({fslug}/preview.png) | [合图]({fslug}/comic.png) · [竖图]({fslug}/slides/) | [Word]({fslug}/{word.name}) · [PDF]({fslug}/{pdf.name}) | [发布文稿]({fslug}/note.md) · [策划](../docs/v3/{fslug}.md) |")
        if num in (10,20,30):index.append('')
        label=f"{nn}　{d['title']}"
        docs.append(check,outline_item=label,import_outline=False)
        comics.append(check,pages=[0],outline_item=label,import_outline=False)
    for writer,kind,book,k in [(docs,'columns','图文专栏',4),(comics,'comics','六格漫画',1)]:
        path=OUT/f'{kind}-{prefix}.pdf'
        writer.add_metadata({'/Title':'职场英语潜台词 · '+book+' '+prefix,'/Author':'六猫办公室'})
        writer.page_mode='/UseOutlines'
        writer.write(path)
        r=PdfReader(path)
        assert len(r.pages)==len(folders)*k and len(r.outline)==len(folders)
        print(path,len(r.pages),flush=True)
    pack(a,b,folders)
    index+=['## 排版源文件','','每期目录内的 `story.json` 保存排版正文与裁切坐标，`art.png` 是无字原画。手改 Word 后请先另存，重排会替换同名成品。','',
            '在 office-english 目录下运行以下命令，可以重排指定期并重新打包。使用现有 story.json 和原画，无需重新生成插图。','','```sh','python3 tools/edition.py build 7 7','python3 tools/edition.py pack 7 10','python3 tools/collect-edition.py 7 30','```','']
    target=OUT/('README.md' if b==30 and a==7 else f'index-{prefix}.md')
    text='\n'.join(index)
    for ref in re.findall(r'\]\(([^)]+)\)',text):assert (OUT/ref).exists(),ref
    target.write_text(text)
if __name__=='__main__':collect(*map(int,sys.argv[1:]))
