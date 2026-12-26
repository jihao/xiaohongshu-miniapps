"""Export the existing Markdown screenplay into a small offline classic script."""
import json
import re
from pathlib import Path

from play import (finales, responses, bridges, snow, leave, duo, duels, dances, messages, invitations, missed, dance_intro, chat_intro, dance_skip, chat_skip, decline, rest, echo, key_line, photos, backs, hints, photo_prompt, pier_before, pier_after,
                  group_before, group_after, story, split_scene, table, private, door, sections, read)


def matches(pattern, text):
    return re.findall(pattern, text, re.M)


def exchange(scene, depth=3):
    intro, options = split_scene(scene, depth)
    parts = {}
    for title, body in options.items():
        moves = matches(r'^- (.+?) —— (.+?)〔(♥|结)〕$', body)
        assert len(moves) == 2
        parts[title.split(' · ')[0]] = [body.split('\n- ')[0], moves]
    return [intro.split('**四选一')[0].split('**八选一')[0], parts]


def locations(number):
    return [[*label.split(' · '), body] for label,body in sections(story[number],3).items()]


def replies(body, indent=''):
    return matches('^'+indent+r'- (.+?) —— (.+?)\*\*(留下|告辞|再选一次)\*\*$',body)


def pack():
    dinner, note = split_scene(story[6])
    note = note['只发给一个人']
    morning, rain = split_scene(story[8])
    booth, gate = {}, {}
    for name, chapter in private.items():
        intro, options = split_scene(chapter)
        variants = matches(r'^\*\*.+?\*\*　(.+)', intro)
        content = intro.split(variants[-1], 1)[1] if variants else intro
        moves = matches(r'^- \*\*(.+?)\*\* (.+)', intro)
        ids = []
        for title, text in options.items():
            code, desc = title.split(' ', 1)
            ids.append(code)
        booth[name] = [variants,content.split('\n- ')[0],moves,ids]
        if name in door:
            block = door[name]
            gate[name] = [dict(matches(r'^\*\*(.+?)\*\*　(.+)', block)),
                          replies(block),replies(block,'  ')]
    assert len(duels) == 16
    for rows,count in [(dances,3), (messages,9), (invitations,5)]:
        assert list(rows) == list(private)[:8] and all(len(r)==count for r in rows.values())
    for key,width in {"私聊":9,"约会":10,"合照":5,"入场":1,"偏心":6,"余音":2,"挽回":7,"回头":7}.items():
        assert set(duo[key]) == set(messages) and all(len(r)==width for r in duo[key].values()), key
    for key,width in {"相遇":6, "换搭档":8}.items():
        assert set(duo[key]) == {"贺闻","陆遥"} and all(len(r)==width for r in duo[key].values()), key
    pairs = {a+" × "+b for i,a in enumerate(messages) for b in list(messages)[i+1:]}
    assert set(duo["碰面"]) == pairs - {"贺闻 × 陆遥"}
    assert all(len(row)==3 for row in duo["碰面"].values())
    assert set(duo["解围"]) == {row[0] for row in duo["碰面"].values()}
    assert all(len(row)==3 for row in duo["解围"].values())
    assert len(duo["电梯"]) == 4 and all(len(r)==3 for r in duo["电梯"].values())
    return dict(
        leave=leave, duo={k:v for k,v in duo.items() if k!="换搭档"}, duels=duels, dances=dances, messages=messages, dates=invitations, missed=missed, danceIntro=dance_intro,
        chatIntro=chat_intro, danceSkip=dance_skip, chatSkip=chat_skip, decline=decline, rest=rest,
        names=list(private), photoPrompt=photo_prompt, photos=[[k,*v] for k,v in photos.items()],
        pierBefore=pier_before, pierAfter=pier_after, groupBefore=group_before, groupAfter=group_after,
        hints=hints, backs=backs, echo=echo, keyLine=key_line,
        titles=list(sections(read('wedding'),2)),
        start=story[1].split('**这回')[0],
        mic=matches(r'^- \*\*(.+?)（.）\*\* (.+)',story[1]),
        letter=story[3],
        soda=exchange(story[4]), horn=exchange(story[5]),
        dinner=[dinner.split('**只读')[0],matches(r'^- \*\*.\*\*　(.+)',dinner),
                dinner.split('**导**')[1].split('\n\n',1)[1].split('**只读')[0],
                table(dinner), dinner.split('|')[-1]],
        note=[note.split('**在两位')[0],note.split('\n\n')[2],table(note),note.split('|')[-1]],
        night=locations(7), morning=morning, rain=exchange(rain['雨停后的十分钟'],4),
        bell=story[9].split('**四选一')[0], day=locations(9),
        wedding=story[10].split('\n- ')[0], truth=story[11].split('**记下')[0],
        respond=matches(r'^- (「.+?」)(.+)',story[11]),
        invite=list(table(story[12])),
        gate=gate,booth=booth,endings=finales,responses=responses,bridges=bridges,snow=snow)


if __name__ == '__main__':
    dest=Path(__file__).parent/'web'/'story.js'
    dest.write_text('var STORY = '+json.dumps(pack(),ensure_ascii=False,indent=1)+';\n',encoding='utf-8')
