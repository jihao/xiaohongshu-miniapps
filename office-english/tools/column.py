"""Typeset one four-page bilingual column from story.json and the comic panels."""
import json,sys
from pathlib import Path
from docx import Document
from docx.shared import Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.enum.text import WD_TAB_ALIGNMENT, WD_ALIGN_PARAGRAPH
folder,tmp=map(Path,sys.argv[1:])
d=json.loads((folder/'story.json').read_text())
doc=Document()
ink,blue,gray='151722','123ED1','495163'
s=doc.sections[0]
s.page_width,s.page_height=Pt(595),Pt(842)
s.left_margin=s.right_margin=Pt(49)
s.top_margin,s.bottom_margin=Pt(60),Pt(53)
s.header_distance=s.footer_distance=Pt(27)
s.different_first_page_header_footer=True
doc.core_properties.title='职场英语潜台词 '+d['no']+'　'+d['title']
doc.core_properties.author='六猫办公室'
def el(tag,**values):
    e=OxmlElement('w:'+tag)
    for k,v in values.items(): e.set(qn('w:'+k),str(v))
    return e
def font(o,size,color=ink,bold=False):
    o.font.name='Arial'
    f=o._element.get_or_add_rPr().rFonts
    for k in ['eastAsiaTheme','asciiTheme','hAnsiTheme']: f.attrib.pop(qn('w:'+k),None)
    f.set(qn('w:eastAsia'),'Hiragino Sans GB')
    o.font.size=Pt(size);o.font.color.rgb=RGBColor.from_string(color);o.font.bold=bold
for sty,z,col,b in [('Normal',12,ink,False),('Title',27,ink,True),('Heading 1',26,ink,True),('Heading 2',17,blue,True)]:
    font(doc.styles[sty],z,col,b)
    pr=doc.styles[sty]._element.get_or_add_pPr()
    for x in pr.findall(qn('w:pBdr')):pr.remove(x)
def run(p,t,z=12,col=ink,b=False):
    r=p.add_run(t);font(r,z,col,b);return r
def para(t='',z=12,col=ink,b=False,lh=21,before=0,after=0,sty='Normal',p=None):
    if p is None:p=doc.add_paragraph(style=sty)
    f=p.paragraph_format
    f.space_before,f.space_after=Pt(before),Pt(after)
    f.line_spacing=Pt(lh) if lh else 1.0
    if t:run(p,t,z,col,b)
    return p
def tab(p):
    p.style="Normal"
    p.paragraph_format.tab_stops.add_tab_stop(Pt(497),WD_TAB_ALIGNMENT.RIGHT)
def img(p,path,w,alt):
    shape=p.add_run().add_picture(str(path),width=Pt(w))
    shape._inline.docPr.set('descr',alt)
def art(numbers,w=159):
    p=para(lh=0,before=10,after=3);p.alignment=1
    for i,n in enumerate(numbers):
        if i:run(p,'　　 ',12)
        img(p,tmp/(str(n)+'.png'),w,d['frames'][n-1][3].replace('*',''))
def heading(section,title):
    p=para(section,12,blue,True,22,after=4);p.paragraph_format.page_break_before=True
    para(title,25,ink,True,37,after=10,sty='Heading 1')
def mini(t):
    para(t,15,ink,True,24,13,4,'Heading 2')
def phrase(t,link=None):
    p=para(lh=25,before=13,after=2,sty='Heading 2')
    r=run(p,t,17,blue,True)
    if link:
        url=d.get('links',{}).get(link) or {
            'just':'https://dictionary.cambridge.org/grammar/british-grammar/just',
            'could':'https://dictionary.cambridge.org/us/grammar/british-grammar/requests',
            'wrap up':'https://dictionary.cambridge.org/us/thesaurus/wrap-up',
            'call it a day':'https://dictionary.cambridge.org/dictionary/english/call-it-a-day'
        }[link]
        a=el('hyperlink');a.set(qn('r:id'),p.part.relate_to(url,RT.HYPERLINK,is_external=True))
        a.append(r._r);p._p.append(a)
def tip(title,copy):
    p=para(lh=21,before=16);run(p,title+'　',12,blue,True);run(p,copy,12)
p=para('职场英语潜台词',10,blue,True,15,p=s.header.paragraphs[0]);tab(p)
run(p,'\t'+d['no']+'    /    '+d['topic'],10,ink,True)
p=para('六猫办公室     /     '+d['title'],10,gray,False,16,p=s.footer.paragraphs[0]);tab(p)
run(p,'\t',10)
p._p.append(el('fldSimple',instr='PAGE'))
p=para(lh=0);p.alignment=1
img(p,folder/'comic.png',497,' '.join(f'{a} {b} {c.replace("|"," ")} {e.replace("*","")} {f}' for a,b,c,e,f in d['frames']))
if d.get('edition')==3:
    def rich(copy,z=13,lh=23,above=0):
        p=para(lh=lh,before=above)
        for i,part in enumerate(copy.split('*')):
            if part:run(p,part,z,blue if i%2 else ink,bool(i%2))
        return p
    def exchange(en,cn,n):
        p=para(lh=21,before=10)
        p.paragraph_format.left_indent=Pt(27)
        p.paragraph_format.first_line_indent=Pt(-27)
        p.paragraph_format.tab_stops.add_tab_stop(Pt(27))
        run(p,n+'\t',12,blue,True)
        run(p,en,14,ink,True)
        para(cn,12,gray,False,20).paragraph_format.left_indent=Pt(27)
    def marker(text):
        p=para(lh=23,before=14,after=2,sty='Heading 2')
        r=run(p,' '+text+' ',14,ink,True)
        r._r.get_or_add_rPr().append(el('shd',fill='FFE369',val='clear'))
    p=para('本期练习',11,blue,True,20,15);tab(p);run(p,'　'+d['practice'],12,ink,True);run(p,'\t04',11,blue,True)
    heading('01    /    听懂潜台词',d['feature'])
    rich(d['lead'])
    art(d.get('spot',[1,3]),194)
    rich(d['lesson'],13,23,9)
    i,meaning,reply,gloss=d['response']
    marker('听到这句，怎么接？')
    p=para(lh=22,before=6)
    run(p,d['frames'][i-1][2].replace('|',' '),14,blue,True)
    run(p,'　'+meaning,12,gray)
    para(reply,14,ink,True,21,5,1)
    para(gloss,12,gray,False,20)
    marker('换到工位上')
    para(d['office'],12,gray,False,20,5)
    for i,(en,zh) in enumerate(d['example']):exchange(en,zh,'AB'[i])
    heading('02    /    双人对话',d['dialogueTitle'])
    rich(d['intro'])
    for i,(title,*lines) in enumerate(d['pairs']):
        mini(str(i+1).zfill(2)+'    '+title)
        for name,en,cn in [lines[:3],lines[3:]]:
            p=para(lh=21,before=4);p.paragraph_format.tab_stops.add_tab_stop(Pt(52))
            p.paragraph_format.left_indent=Pt(52);p.paragraph_format.first_line_indent=Pt(-52)
            run(p,name+'\t',11,blue,True);run(p,en,14,ink,True)
            p=para(cn,12,gray,False,19);p.paragraph_format.left_indent=Pt(52)
    art(d.get('middle',[4]),151)
    tip('加哥批注',d['tip'])
    heading('03    /    换个场景',d['practice'])
    rich(d['task'])
    marker('先试着自己说')
    for en,cn in d['tools']:
        para(en,15,blue,True,22,10)
        para(cn,12,gray,False,20,1)
    marker('参考回答')
    para(d['answer'],14,ink,True,22,7,3)
    para(d['gloss'],12,gray,False,20)
    art(d.get('final',[5,6]),160)
    tip('下班彩蛋',d['end'].replace('*',''))
    tip('轮到你了',d['question'])
    doc.save(folder/('EP'+d['no']+'-'+d['title']+'.docx'))
    sys.exit(0)
p=para('本期练习',11,blue,True,20,15);tab(p);run(p,'　'+d['practice'],12,ink,True);run(p,'\t04',11,blue,True)
heading('听懂对白',d['feature'])
para(d['lead'],13,ink,False,23)
art(d.get('spot',[2,3]),162)
for t,cn,ex,*link in d['notes']:
    phrase(t,*link);para(cn,12,ink,True,20,after=2);para(ex,12,gray,False,20)
tip('换一句试试',d['swap'])
heading('双人对话',d['dialogueTitle'])
para(d['intro'],13,ink,False,23)
for i,(title,*lines) in enumerate(d['pairs']):
    mini(str(i+1).zfill(2)+'    '+title)
    for name,en,cn in [lines[:3],lines[3:]]:
        p=para(lh=21,before=4);p.paragraph_format.tab_stops.add_tab_stop(Pt(52))
        p.paragraph_format.left_indent=Pt(52);p.paragraph_format.first_line_indent=Pt(-52)
        run(p,name+'\t',11,blue,True);run(p,en,14,ink,True)
        p=para(cn,12,gray,False,19);p.paragraph_format.left_indent=Pt(52)
art(d.get('middle',[4]),141)
tip('加哥批注',d['tip'])
heading('换个场景',d['practice'])
for t,ex,*link in d['tools']:
    phrase(t,*link);para(ex,12,ink,False,21)
mini('轮到你开口了')
para(d['task'],12,ink,False,21)
para(d['answer'],14,blue,True,21,11,4)
para(d['gloss'],12,gray,False,20)
tip('再换个说法',d['extra'])
art(d.get('final',[6]),169)
tip('下班彩蛋',d['end'])
doc.save(folder/('EP'+d['no']+'-'+d['title']+'.docx'))
