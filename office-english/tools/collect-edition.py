"""Compile the reviewed issues into bookmarked readers, ZIP bundles and index."""
from build import OUT, ROOT, NOTE, files, package, stories
from pypdf import PdfReader,PdfWriter
from PIL import Image
import re,json,sys

def collect(a,b):
    folders = stories(a, b)
    docs=PdfWriter()
    comics=PdfWriter()
    prefix=f'{a:02}-{b:02}'
    index=['# 职场英语潜台词 · 六猫办公室','', '[返回系列目录](../README.md)　·　[漫画合订本](comics-'+prefix+'.pdf)　·　[图文专栏合订本](columns-'+prefix+'.pdf)','',
           '每期配六张独立竖图、一张六格合图、一篇可编辑 Word 专栏、配套 PDF 和小红书文稿。合订本可用 PDF 书签跳转到单期。','',
           '[全部成品](office-english-complete-'+prefix+'.zip)　·　[Word 单行本](office-english-word-'+prefix+'.zip)　·　[PDF 单行本](office-english-pdf-'+prefix+'.zip)　·　[全部竖图](office-english-slides-'+prefix+'.zip)','']
    sections = {1: '加哥的办公室日常', 11: '苹果快闪店', 21: '第一次带新人出差'}
    section = None
    for f in folders:
        d=json.loads((f/'story.json').read_text())
        nn=d['no']
        num=int(nn)
        comic,word,pdf=files(f)
        check=PdfReader(pdf)
        assert len(check.pages)==4,nn
        lesson = '听懂潜台词' if d.get('edition') == 3 else '听懂对白'
        for i,mark in enumerate(['本期练习',lesson,'双人对话','换个场景']):
            assert mark in re.sub(r'\s','',check.pages[i].extract_text()),(nn,mark)
        assert Image.open(comic).size==(1800,2400)
        for j in range(1,7):
            assert Image.open(f/'slides'/f'{j:02}.png').size==(1080,1440)
        group = max(start for start in sections if start <= num)
        if group != section:
            section = group
            index+=['', '## '+sections[group],'','| 期数 | 标题与六图预览 | 漫画 | 图文专栏 | 文稿 |','| --- | --- | --- | --- | --- |']
        fslug = f.name
        plan = ROOT / 'docs/v3' / (fslug + '.md')
        source = f'[策划](../docs/v3/{plan.name})' if plan.is_file() else f'[脚本]({fslug}/story.json)'
        index.append(f"| {nn} · {d['topic']} | [{d['title']}]({fslug}/preview.png) | [合图]({fslug}/comic.png) · [竖图]({fslug}/slides/) | [Word]({fslug}/{word.name}) · [PDF]({fslug}/{pdf.name}) | [发布文稿]({fslug}/{NOTE}) · {source} |")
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
    for kind in ('complete', 'pdf', 'word', 'slides'):
        package(folders, kind)
    index += ['', '## 排版源文件', '',
              '每期的 `story.json` 保存排版正文与裁切坐标，`art.png` 是无字原画，`note.txt` 是发布文案。手改 Word 后请先另存，重排会替换同名成品。', '',
              '在 office-english 目录运行以下命令。第一条重排本组首期，第二条用现有成品重新生成本组合订本、压缩包和索引。', '',
              '```sh', f'python3 tools/edition.py build {a} {a}', f'python3 tools/collect-edition.py {a} {b}', '```', '']
    target = OUT / ('README.md' if (a, b) == (1, 30) else f'index-{prefix}.md')
    text='\n'.join(index)
    for ref in re.findall(r'\]\(([^)]+)\)',text):assert (OUT/ref).exists(),ref
    target.write_text(text)
if __name__=='__main__':collect(*map(int,sys.argv[1:]))
