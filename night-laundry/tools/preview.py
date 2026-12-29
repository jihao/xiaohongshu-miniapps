"""Assemble the local publication index from the four hand-written drafts."""
from html import escape
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1] / "docs/发布计划"
drafts = sorted(root.glob("[0-9][0-9]-*/笔记.md"))
pages = []
for i, draft in enumerate(drafts, 1):
    content = draft.read_text().split("\n## ")[1:]
    fields = dict(section.strip().split("\n\n", 1) for section in content)
    title = fields["标题"]
    assert len(title.encode("utf-16-le")) // 2 <= 20
    assert all(re.fullmatch(r"#[^#\[\]]+\[话题\]#", tag) for tag in fields["话题"].split())
    links = []
    for image, label in [("01-封面.jpg", "封面"), ("02-互动题卡.jpg", "互动题卡")]:
        assert (draft.parent / image).is_file()
        url = escape(draft.parent.name+'/'+image)
        links.append(f'<a href="{url}"><img alt="{label}" src="{url}"><small>0{len(links)+1}　{label}　↗</small></a>')
    body = escape(fields['正文']+'\n\n'+fields['话题'])
    pages.append(f'''<article id="p{i}">
      <div class="pictures">{''.join(links)}</div>
      <section><small>第 0{i} 期　 /　 本地草稿</small><h2>{escape(title)}</h2>
      <div class="buttons"><button data-field="h2">复制标题</button><button data-field=".body">复制正文和话题</button><button data-field=".comment">复制置顶评论</button></div>
      <p class="body">{body}</p>
      <h3>置顶评论</h3><p class="comment">{escape(fields["置顶评论"])}</p>
      <details><summary>内部备注 · 发布时不复制</summary><p>{escape(fields["内部备注"])}</p></details></section>
    </article>''')
assert len(pages)==4
html='''<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>规则怪谈洗衣店 · 四期发布计划</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#07191c;color:#f9ebd1;font:16px/1.7 system-ui}
main{max-width:1280px;margin:auto;padding:4vw}
header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;padding-bottom:24px}
small,summary,h3{color:#e8bf79}h1,h2{font-family:STSong,serif;margin:8px 0 16px;line-height:1.4}h1{font-size:clamp(26px,3.4vw,52px)}h2{font-size:25px}
a{color:inherit;text-decoration:none}nav a,button{border:1px solid #b49561aa;border-radius:8px;padding:9px 14px;background:#0c292d;color:#ffe4a8;font-size:14px;cursor:pointer;display:inline-block;margin:4px 6px 4px 0}
button:hover,nav a:hover{background:#efd198;color:#06181b}
article{display:grid;grid-template-columns:1.22fr 1fr;gap:4vw;padding:48px 0;border-top:1px solid #b4956188;align-items:start}
.pictures{display:grid;grid-template-columns:1fr 1fr;gap:14px;position:sticky;top:32px}
img{width:100%;height:auto;display:block;margin-bottom:10px;border:1px solid #b4956155}
p{white-space:pre-line;overflow-wrap:anywhere}h3{font-size:16px;margin:18px 0 4px}.comment{margin:0 0 22px;color:#e5d3b2}
summary{cursor:pointer}details{font-size:14px}#msg:not(:empty){position:fixed;bottom:25px;left:50%;transform:translateX(-50%);padding:10px 24px;background:#ffe6a8;color:#0b1b22;border-radius:8px;z-index:2}
@media(max-width:820px){article{grid-template-columns:1fr;padding:26px 0}.pictures{position:static}nav a,button{padding:9px 10px;font-size:13px}}
</style>
<main><header><div><small>夜 班 档 案　 /　 01 — 04</small><h1>规则怪谈洗衣店</h1>点击图片查看原图　·　1080 × 1440　·　未发布</div>
<nav><a href="#p1">第四台</a><a href="#p2">失踪</a><a href="#p3">纸船</a><a href="#p4">开门</a></nav></header>
''' + ''.join(pages) + '''
<div role="status" id="msg"></div></main>
<script>
let timer;
document.addEventListener('click',async event=>{
 const key=event.target.dataset.field;
 if(!key)return;
 const source=event.target.closest('section').querySelector(key);
 const msg=document.querySelector('#msg');
 try{await navigator.clipboard.writeText(source.textContent);msg.textContent='已复制';}
 catch(e){const range=document.createRange();range.selectNodeContents(source);const s=window.getSelection();s.removeAllRanges();s.addRange(range);msg.textContent='已选中文字，可手动复制';}
 clearTimeout(timer);timer=setTimeout(()=>msg.textContent='',2200);
});
</script></html>'''
(root/"预览.html").write_text(html)
print('Verified four drafts, topic syntax, eight local images and rendered the index')
