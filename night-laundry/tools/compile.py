"""Generate spoiler-free scene list and the walkthrough from the shipped script."""
import base64, json, pathlib, subprocess
root=pathlib.Path(__file__).resolve().parents[1]
docs=root/'docs'
data=json.loads(subprocess.check_output(['node','-e',
    'global.window={};require("./web/cases.js");require("./web/records.js");console.log(JSON.stringify(window.cases))'],cwd=root))
scenes=['# 规则怪谈洗衣店 · 二十幕','',
    '[玩法](./README.md) · [答案和结局](./answers.md)','',
    '每一幕可以先查现场，再决定怎么做。以下只展示题面和基础行动。']
notes=['# 规则怪谈洗衣店 · 剧透手册','',
    '[玩法](./README.md) · [无答案题面](./levels.md)','',
    '每次违规增加一只幽灵，第三只幽灵出现时立刻进入「下一班是你」。最后一幕按单独的开门逻辑判定。','',
    '## 盖有蓝章的原文','']
for i,text in enumerate(data['rules'],1):
    notes.append(f'{i}. {text}')
for i,l in enumerate(data['levels']):
    if i%5==0:
        scenes+=['','## '+data['chapters'][i//5]]
    heading='### %02d　%s · %s'%(i+1,l['time'],l['title'])
    scenes+=['',heading,'',l['line']]
    if l['kind']=='story':
        scenes+=['',l['ask'],'',' / '.join(choice[0] for choice in l['choices'])]
        notes+=['',heading,'',l['ask']+' 两种回答都不增加幽灵。']
        for label,line,memory in l['choices']:
            notes+=['','- **'+label+'**　'+line+' 后续调查可读到「'+memory+'」']
        continue
    scenes+=['','可调查「'+l['inspect'][0]+'」。','',' / '.join(choice[0] for choice in l['choices'][:2])]
    notes+=['',heading,'','调查「'+l['inspect'][0]+'」后，'+l['inspect'][2]]
    if 'item' in l:
        title,body,_=data['items'][l['item']]
        notes+=['',f'取得 **{title}**。{body}']
    if i==len(data['levels'])-1:
        notes+=['','直接开门进入普通结局，反锁进入循环结局。集齐三件信物后，打开柜台里的纸船，放入缺角旧币，再和小满一起离开。放入寄存单可以重试。']
        break
    if l.get('original')==8:
        notes+=['','恢复原文之前需先在纸上来回擦，或点三次「铅笔拓印」。']
    for j,(label,effect) in enumerate(l['choices']):
        notes+=['',('按守则' if j==l['safe'] else '违规')+' · **'+label+'**。'+effect]
notes+=['','## 四种结局']
for i,(title,body,_) in enumerate(data['endings'],1):
    notes+=['',f'### {i}　{title}','',body]
for name,content in [('levels',scenes),('answers',notes)]:
    (docs/(name+'.md')).write_text('\n'.join(content)+'\n')

# Standalone local edition uses the same scenes and an independent storage adapter.
template=(root/'web/index.html').read_text()
desktop=template.replace('<head>', '<head>\n<base href="./web/">').replace(
    '<script src="./game.js">','<script src="../tools/browser.js"></script>\n<script src="./game.js">')
# file:// image URLs taint exported canvases. Keep exportable artwork only
# in the desktop entry, never duplicate media in the mini tool ZIP.
templates=''.join('<template id="art-'+p.stem+'">data:image/jpeg;base64,'+
    base64.b64encode(p.read_bytes()).decode('ascii')+'</template>' for p in sorted((root/'web').glob('*.jpg')))
(root/'play.html').write_text(desktop.replace('</body>',templates+'</body>'))
