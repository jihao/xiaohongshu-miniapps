"""Read the Markdown screenplay as a choice-based story. No external packages."""
import re
from pathlib import Path

DOCS = Path(__file__).parent / "docs"


def sections(text, depth):
    parts = re.split(r"^" + "#" * depth + r" (.+)$", text, flags=re.M)
    return {parts[i]: parts[i + 1].strip() for i in range(1, len(parts), 2)}


def read(name):
    return (DOCS / (name + ".md")).read_text(encoding="utf-8")


story = {int(k[:2]): v for k, v in sections(read("wedding"), 2).items()}
door = sections(read("invitation"), 2)
private = {k.split()[1]: v for k, v in sections(read("afterparty"), 2).items()}


def split_scene(body, depth=3):
    intro = body.split("#" * depth + " ")[0].strip()
    return intro, sections(body, depth)


def table(body):
    rows = [row.strip("| ").split(" | ") for row in body.splitlines() if row.startswith("|")]
    return {key: rest for key, *rest in rows[2:]}


extras = sections(read("keepsakes"), 2)
photos = table(extras["码头连拍"])
hints = table(extras["录音本"])
backs = table(extras["相纸背面"])
echo = {k: row[0] for k, row in table(extras["放映前的犹豫"]).items()}
key_line = "她从车筐里摸出放映室的备用钥匙，绕在我手腕上。"
photo_prompt = "白砚递过相机。「连拍的。挑一张，发你。」"
pier_before, pier_after = story[2].split("旁边有个卷头发", 1)
pier_after = "旁边有个卷头发" + pier_after
group_before, group_after = story[12].split("接驳船还有", 1)
group_after = "接驳船还有" + group_after.split("**今晚")[0]


duo = {k: table(body) for k, body in sections(read("duo"), 2).items()}
for title, body in sections(read("heartbeats"), 2).items():
    duo.setdefault(title, {}).update(table(body))
# Adapt the lines that mention the other man by name or describe a specific action.
for name, changes in duo["换搭档"].items():
    for key, offset in (("挽回", 0), ("回头", 3)):
        lines = duo[key][name].copy()
        lines[:3] = changes[offset:offset+3]
        if offset:
            lines[3:5] = changes[6:]
        duo.setdefault(key + "通用", {})[name] = lines
leave = "「让我单独透口气。婚礼上见。」"
signals = {k: table(body) for k, body in sections(read("signals"), 2).items()}
duels, dances, messages, invitations = (signals[k] for k in ("露台交锋", "舞伴", "私人聊天", "他先开口"))
dance_intro = "晚上八点四十五。方桃拉着贺嘉试明天的第一支舞。音响师说还剩一遍，谁帮忙走下位？我刚脱掉高跟鞋，面前同时多出两只手。"
chat_intro = "夜里十一点四十八，婚礼群终于安静了。我把手机亮度调到最低。今晚想留一会儿给谁？"
dance_skip = "我一手拉过方桃，让那两位替我们拿鞋。跳完一看，他俩一人拎着一只，还在商量谁送我回去。"
chat_skip = "我把手机翻了个面。今晚到这里，明天的事睡醒再说。"
decline = "明天我想自己待一会儿，先别来找我啦。"
rest = "我把这十分钟留给自己，去树下躺了一会儿。等我睁眼，裙子上落了两朵小白花。"


def dance_and_chat(pair, sent):
    show(dance_intro)
    show(duels[" × ".join(pair)][0])
    i = choose("最后一支舞，我牵谁的手？", pair + ["和方桃跳"])
    partner = pair[i] if i < 2 else None
    if partner:
        show(dances[partner][0])
        show(dances[pair[1-i]][1])
        if sent != partner:
            show("我这才想起来，刚才收下我那声晚安的，是站在场外的那个人。")
    else:
        show(dance_skip)
    night = investigate(7)
    who = choose(chat_intro, list(messages) + ["关灯睡觉"])
    if who == 8:
        show(chat_skip)
        return night, partner, None, None, None
    name = list(messages)[who]
    line = messages[name]
    if name == partner:
        show(dances[name][2])
    elif partner and name in pair:
        show("刚才那支舞，我还以为你会选我。")
    show(name + "　" + line[0] + "　（已撤回）")
    show(name + "　" + line[1])
    reply = choose("我怎么回？", [line[2], line[4]])
    show(name + "　" + line[3 + 2 * reply])
    yes = choose("明天呢？", [line[6], decline]) == 0
    show(name + "　" + line[7 if yes else 8])
    secret = None
    if yes and name in duo["私聊"]:
        script = duo["私聊"][name]
        show(name + "　" + script[0])
        secret = choose("睡前最后一句", [script[1], script[3]])
        show(name + "　" + script[2 + secret*2])
    return night, partner, name, yes, (reply, secret)


missed = "手机亮了一下，是他发来的消息。「刚才那句话，我还得想想。今天先不来占你的十分钟了。」"


def pursuit(notes, partner, chat, yes, rain, texts):
    def score(n):
        return notes.get(n, "").count("♥") + (partner == n) + 2 * (chat == n and yes is True)
    people = [n for n in invitations if score(n) >= 2 and "结" not in notes.get(n, "")
              and not (n == chat and not yes)]
    people.sort(key=lambda n: (score(n), n == chat, n == rain, n == partner), reverse=True)
    people = people[:2]
    show("十点二十。彩排空出十分钟。")
    if yes and chat not in people:
        show(chat + "　" + missed)
    for n in people:
        if n == chat and n in duo["私聊"]:
            show(duo["私聊"][n][5+texts[0]])
        show(invitations[n][1])
    pick = choose("这十分钟给谁？", ["我想自己待一会儿"] + [n + " · " + invitations[n][0] for n in people])
    if not pick:
        show(rest)
        return None, None, None
    who, other = people[pick-1], people[2-pick] if len(people) == 2 else None
    memory = None
    if who in duo["约会"]:
        show(duo["入场"][who][0])
        if who == chat:
            show(duo["私聊"][who][7+texts[1]])
        lines = duo["约会"][who]
        memory = 0
        for i in (0, 5):
            pick = choose(lines[i], [lines[i+1], lines[i+3]])
            show(lines[i+2+2*pick])
            memory = memory*2 + pick
    else:
        show(invitations[who][2])
    notes[who] = notes.get(who, "") + "♥"
    return who, other, memory


def encounter(date, rivals):
    if rivals == ["贺闻", "陆遥"]:
        for text in duo["相遇"][date][:2]:
            show(text)
        rows = list(duo["电梯"].values())
        i = choose("电梯门合上了。", [row[0] for row in rows])
        for text in rows[i][1:]:
            show(text)
        return i
    place, first, second = duo["碰面"][" × ".join(rivals)]
    show("下午三点四十，" + place + "。")
    show(first)
    show(second)
    rows = [duo["偏心"][n] for n in rivals]
    joke = duo["解围"][place]
    i = choose("他们都看向我。", [r[0] for r in rows] + [joke[0], leave])
    for k, row in enumerate(rows):
        show(joke[k+1] if i==2 else row[3 if i==3 else (1 if k==i else 2)])
    return i


def reconcile(target, lift, partner, chat, returning, rivals):
    special = rivals == ["贺闻", "陆遥"]
    key = "回头" if returning else "挽回"
    if not special and target in duo["换搭档"]:
        key += "通用"
    script = duo[key][target]
    if not returning:
        reaction = lift if lift >= 2 else int(rivals[lift] != target)
        if special:
            show(duo["相遇"][target][2+reaction])
        elif lift >= 2:
            show(duo["余音"][target][lift-2])
        else:
            show(duo["偏心"][target][4+reaction])
    show(script[0])
    tease = script[3]
    if not returning and target == partner == chat == "陆遥":
        tease = "我在他手背上敲了敲。「从欠我的十九秒开始，行吗？」"
    choice = choose("我把代币攥紧了一点。", [script[1], tease, script[5]])
    show(script[2+choice*2])
    return choice != 2


def show(text):
    print("\n" + re.sub(r"^> *", "", text.strip().replace("**", ""), flags=re.M))


def choose(prompt, options):
    show(prompt)
    for number, line in enumerate(options, 1):
        print(f"  {number}. {line}")
    while True:
        selected = input("› ").strip()
        if selected in ("q", "退出"):
            raise SystemExit
        if selected in map(str, range(1, len(options) + 1)):
            return int(selected) - 1
        print("请输入选项编号，或输入 q 退出。")


def interaction(scene, prompt):
    opening, choices = split_scene(scene, 4 if "#### " in scene else 3)
    show(opening.split("**四选一")[0].split("**八选一")[0])
    key = list(choices)[choose(prompt, [k.split(" · ")[0] for k in choices])]
    body = choices[key]
    show(body.split("\n- ")[0])
    actions = re.findall(r"^- (.+?) —— (.+?)〔(♥|结)〕$", body, re.M)
    _, result, mark = actions[choose("我怎么回应？", [a for a, _, _ in actions])]
    show(result)
    return key.split(" · ")[0], mark


def dinner(start, pair):
    scene, message = split_scene(story[6])
    show(scene.split("**只读")[0])
    show(re.findall(r"^- \*\*.\*\*　(.+)", scene, re.M)[start])
    show(scene.split("**导**")[1].split("\n\n", 1)[1].split("**只读")[0])
    show(table(scene)[" × ".join(pair)][0])
    show(scene.split("|")[-1])
    body = message["只发给一个人"]
    show(body.split("**在两位")[0])
    show(body.split("\n\n")[2])
    index = choose("这条晚安发给谁？", pair)
    responses = table(body)
    sent, missed = pair[index], pair[1 - index]
    show(sent + "　" + responses[sent][0])
    show(missed + "　" + responses[missed][1])
    show(body.split("|")[-1])
    return sent


def investigate(number, previous=None):
    intro, choices = split_scene(story[number])
    if number == 9:
        show(intro.split("**四选一")[0])
    labels = []
    for title in choices:
        place, clue = title.split(" · ")
        repeated = "（昨晚查过这条线）" if clue == previous and clue != "钥匙" else ""
        labels.append(place + " · " + hints[clue][int(number == 9)] + repeated)
    key = list(choices)[choose("去哪儿？", labels)]
    clue = key.split(" · ")[1]
    text = choices[key]
    if previous == clue == "钥匙":
        text = text.replace(key_line, echo[clue])
        show(text)
        show("方桃和我约好，散场去放映室。")
        return clue
    show(text)
    show(("仍是同一条线索 · " if clue == previous else "录音本 · ") + hints[clue][2])
    return clue


def approach(hearts, knots):
    if knots >= 2:
        return "停步"
    if hearts >= 2 and not knots:
        return "赴约"
    return "有结" if knots else "迟疑"


def answer(body, recognized, follow_up=False):
    indent = "  " if follow_up else ""
    options = re.findall("^" + indent + r"- (.+?) —— (.+?)\*\*(留下|告辞|再选一次)\*\*$", body, re.M)
    options = [opt for opt in options if recognized or not opt[0].startswith("**仅限")]
    _, reaction, action = options[choose("我怎么回他？", [s.split("** ")[-1] for s, _, _ in options])]
    show(reaction)
    if action == "再选一次":
        return answer(body, recognized, True)
    return action == "留下"


def invite(name, marks, recognized):
    hearts, knots = marks.count("♥"), marks.count("结")
    label = approach(hearts, knots)
    body = door[name]
    lines = dict(re.findall(r"^\*\*(.+?)\*\*　(.+)", body, re.M))
    if label == "赴约":
        show(lines[label])
        return None
    if label != "停步":
        show(lines[label])
        if answer(body, recognized):
            if hearts:
                return None
            show(lines["改天"])
            return "E20"
    show(lines["停步"])
    return "E21"


# The draft's original scene numbers are stable choice and photo keys.
def ending_code(beat):
    n = int(beat[1:])
    slot = 10 if n == 19 else min(8, (n + 1)//2) if n <= 17 and n % 2 else 9
    return f"E{slot:02}"


def collect_finales():
    finales, responses = {}, {}
    for chapter in private.values():
        for title, text in split_scene(chapter)[1].items():
            beat, caption = title.split(" ", 1)
            responses[beat] = re.search(r"选 \*\*(.+?)\*\*", text)[1]
            body = text.split("\n\n", 1)[1].split("\n---")[0].strip()
            if beat == "E17":
                snow = body
            elif beat == "E18" or ending_code(beat) != "E09":
                finales[ending_code(beat)] = [caption, body]
    bridges = {k.split()[0]: v.split("**结局")[0].strip() for k, v in door.items() if k.startswith("E")}
    bridges.update(dict(row.split(" ", 1) for row in read("goodbyes").splitlines() if row.startswith("E")))
    assert len(bridges) == len(finales) == 10
    return finales, responses, bridges, snow


finales, responses, bridges, snow = collect_finales()


def show_finale(beat):
    code = ending_code(beat)
    title, body = finales[code]
    if beat in bridges:
        show(bridges[beat])
    if beat == "E17":
        film, winter = snow.split("十二月的第一场雪")
        show(film.strip())
        show(body)
        show("十二月的第一场雪" + winter)
    else:
        show(body)
    show("结局 · " + code + " " + title)
    return code


def final_scene(name, recorded, recognized, key, hidden):
    intro, endings = split_scene(private[name])
    if name == "许愿":
        show(intro)
    else:
        variants = re.findall(r"^\*\*.+?\*\*　(.+)", intro, re.M)
        show(variants[0 if recorded else 1])
        if name == "梁朔":
            show(variants[2 if recognized else 3])
        show(intro.split(variants[-1], 1)[1].split("\n- ")[0])
        moves = re.findall(r"^- \*\*(.+?)\*\* (.+)", intro, re.M)
        move = choose("倒计时还在走。", [m[0] for m in moves])
        show(moves[move][1])
    allowed = [(title, text) for title, text in endings.items()
               if (not title.startswith("E17") or hidden) and (not title.startswith("E19") or key)]
    lines = [re.search(r"选 \*\*(.+?)\*\*", text).group(1) for _, text in allowed]
    title, text = allowed[choose("最后，我说……", lines)]
    code = show_finale(title.split()[0])
    if name != "许愿":
        show("相纸背面 · " + name + "　" + backs[name][move])
    return code


def play():
    show(story[1].split("**这回")[0])
    opening = re.findall(r"^- \*\*(.+?)（.）\*\* (.+)", story[1], re.M)
    start = choose("这回我自己按住通话键。", [o[0] for o in opening])
    show(opening[start][1])
    show(pier_before)
    photo = list(photos.values())[choose(photo_prompt, list(photos))]
    show(photo[1])
    show(pier_after)
    show(story[3])
    notes = dict([interaction(story[4], "谁来开汽水？"), interaction(story[5], "我把录音杆递给谁？")])
    recorded = list(notes)
    sent = dinner(start, recorded)
    notes[sent] += "♥"
    night, partner, chat, yes, texts = dance_and_chat(recorded, sent)
    morning, rain = split_scene(story[8])
    show(morning)
    companion, mark = interaction(rain["雨停后的十分钟"], "把毛巾送给谁？")
    notes[companion] = notes.get(companion, "") + mark
    date, other, memory = pursuit(notes, partner, chat, yes, companion, texts)
    clues = {night, investigate(9, night)}
    rivals = sorted([date, other], key=list(messages).index) if other else []
    lift = encounter(date, rivals) if rivals else None
    show(story[10].split("\n- ")[0])
    if len(clues) == 1 and night != "钥匙":
        show(echo[night])
    recognized = False
    if len(clues & set("ABC")) == 2:
        recognized = choose("我看向后排。", ["过去问他", "暂时放下，去抢花"]) == 0
        if recognized:
            show(story[11].split("**记下")[0])
            replies = re.findall(r"^- (「.+?」)(.+)", story[11], re.M)
            show(replies[choose("我想告诉他……", [r[0] for r in replies])][1])
    if other:
        show(invitations[other][4])
    if memory is not None:
        show(duo["合照"][date][memory])
        if chat == date:
            show(duo["合照"][date][4])
    elif date:
        show(invitations[date][3])
    show(group_before)
    show(photo[2])
    show(group_after)
    requests = table(story[12])
    targets = [re.search(r"\[(.+?)\]", link).group(1) for link, in requests.values()]
    target = targets[choose("我想单独留住谁？", [
        person + "  " + line for person, line in zip(targets, requests)])]
    if target == "我自己和方桃":
        target = "许愿"
    marks = notes.get(target, "")
    if target != "许愿":
        switched = lift is not None and (target == other or (
            target == date and lift < 2 and rivals[lift] == other))
        if switched and not reconcile(target, lift, partner, chat, target == date, rivals):
            result = "E21"
        else:
            result = invite(target, marks, recognized)
        if result:
            return show_finale(result)
    hidden = recognized and marks.count("♥") >= 2 and companion == "梁朔" and mark == "♥"
    return final_scene(target, target in recorded, recognized, "钥匙" in clues, hidden)


if __name__ == "__main__":
    print("《婚礼请关麦》 输入编号回车，q 退出。")
    try:
        while True:
            play()
            if choose("再来一次吗？", ["重新开麦", "收工"]) == 1:
                break
    except (EOFError, KeyboardInterrupt):
        print()
