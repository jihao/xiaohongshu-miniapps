# 关卡验算与试玩验收

[玩法总览](./README.md) · [开局表与送达单](./levels.md)

## 如何判定一关合格

先枚举每件礼物的去向，再枚举每件跨场礼物的帮手。只要有共同场次就必须亲送。否则需要一名能先接后送的帮手，每人最多替别人带一件。同一帮手在不同合法时间交付算同一种送法。判定合页时只看收件结果。

表内前三个数字都统计**归属方案**，逐列加条件。最后一列统计**完整送法**，会区分不同的代送人。提交顺序、操作步数、提示次数均不影响解数。

| 关 | 仅心愿与一人一件 | 再查能否到达 | 再查背包容量 | 再查合页并区分帮手 |
| --- | ---: | ---: | ---: | ---: |
| 01 | 1 | 1 | 1 | 1 |
| 02 | 2 | 1 | 1 | 1 |
| 03 | 2 | 1 | 1 | 1 |
| 04 | 2 | 2 | 2 | 1 |
| 05 | 5 | 5 | 5 | 1 |
| 06 | 4 | 2 | 2 | 1 |
| 07 | 2 | 2 | 1 | 1 |
| 08 | 7 | 4 | 3 | 1 |
| 09 | 6 | 1 | 1 | 1 |
| 10 | 6 | 3 | 3 | 1 |
| 11 | 16 | 4 | 4 | 1 |
| 12 | 16 | 6 | 6 | 1 |
| 13 | 9 | 9 | 9 | 9 |

- 07 的两个候选分配中，有一个要求小鹿同时带雨和月。单看每件都送得到，合在一起就不行。
- 09 引入第三场，因此刻意取消合页，让玩家只关注交接顺序。
- 12 的正确归属在不考虑背包容量时有两种代送选择。只有南枝捎雨、小鹿捎云能同时完成。表中第三列条件没有减少归属数量，但确实排除了错误的帮手组合。
- 13 必须接受全部九种送法。四人均收回自己礼物的分配、含一人自收的分配都不能通过。

## 人工验收用例

每次从空盘开始，除非用例中特别说明。01–10 的本地检查结果见[试玩记录](./playtest.md)。11–13 仅为备选设计用例。

| 场景 | 玩家动作 | 预期反馈 |
| --- | --- | --- |
| 01 误放 | 先把雨交给可可，再点提示 | 试放合法。提示指出阿桃没有替代品，允许取回雨。不能进入永久死局 |
| 01 改送 | 雨已放给可可，再将雨移动到阿桃，随后撤销 | 雨回到可可处，桌上和两封信合计只有一枚雨 |
| 02 逆向交接 | 尝试把可可的云送给小满 | 解释收件人先离开，绝不把云放进背包 |
| 03 无包同行 | 试着请阿桃替可可捎星 | 阿桃不会成为可用帮手。小满是唯一合法帮手，自动接件 |
| 04 合页冲突 | 小满收云、阿桃收星、可可收雨、七喜收花、南枝收月 | 个人心愿全部通过，指出小满与七喜边框不同，调整可可与七喜两封即可 |
| 07 容量 | 雨给七喜后，尝试把月送给可可 | 小鹿的包已被雨占用。取消后盘面不变。将叶改给七喜后，雨可以由小鹿捎给可可 |
| 08 反证 | 先给可可叶，再让七喜拿月 | 小满已收不到任何礼物。提示先指出小满的困难，允许撤销。单纯重置不能代替解释 |
| 09 二次转交 | 想让雨先给阿桃带，再托七喜送南枝 | 不支持两名帮手接力。雨不能送到③。无包的小鹿也不能代送 |
| 12 改派 | 先选小鹿捎雨给可可，再送云给七喜 | 提示小鹿的包已占用。把雨改派给南枝后再送云可行。先送云时，雨自动交给唯一空闲的南枝 |
| 12 恢复与回放 | 改派前后各退出并恢复一次，再按正确送法确认 | 原有帮手和占用状态一致。①南枝接雨，②南枝交雨、小鹿接云，③小鹿交云。重复播放不增加通关数 |
| 13 多解 | 先两两互赠，再完成一次四人环，再按不同操作顺序重复第二次 | 解锁两个不同缩略图。重复组合不重复计数。不能把另一个合法结果提示为错误 |
| 出题卡 | 12 过关后切换「出题卡」和「回信卡」 | 前者保留心愿、场次、背包与合页，但没有落位、路线或回信剧透。后者有明确答案标记 |
| 小屏与无声 | 关闭音效和动画，使用点选完成六人题 | 无需拖动，无需分辨颜色，能看清两组条件和两个帮手的占用情况 |

## 收藏与痛包验收

在 `gift-exchange/` 运行 `node test.cjs` 可检查关卡解、通关记录对应的物品、旧版数据、非法布局过滤、重复摆放与预设。下列交互还需在小红书容器和真机复测。

| 场景 | 操作及期望 |
| --- | --- |
| 初见 | 空存档显示 0/14，图鉴只见轮廓，痛包编辑未开放 |
| 首通 | 01 跳过交接仍能拆礼。02 直接收好后可在图鉴查看月牙，已布置的雨滴位置不变 |
| 双重回礼 | 03 拆出云和星，雨夜系列 4/4，总数 4/14。即使未点第二次拆礼，星夜包和星也应解锁 |
| 合页 | 第四关试放两种边框后保留盘面、标红并禁用送出。点提示可取回。第六关同边和南枝捎雨须同时成立 |
| 市集手帐 | 第 4–6 关每次解锁两张，跳过揭贴也入册。测试跨页拖动、撤销、盖章、成品图及与痛包独立存储 |
| 双帮手 | 09、10 的雨由阿桃从①到②，月由七喜从②到③。回放不得提前接月或占用同一个背包 |
| 收尾 | 通关第十关后总数 14/14，回到手帐不出现第十一关 |
| 防重复 | 重播、重复送出、重玩和取下后数量不变，已放物品再次选中不会复制 |
| 触摸 | 从托盘拖动和点选均可放置。拖出包外取消，叠放后可从托盘选回下层物品再置顶 |
| 恢复 | 换包、旋转、缩放并重进，确认位置、大小、角度和顺序一致。旧版前两关已通过时应为 2/14 且只有蜜桃包 |
| 成品图 | 预览不露出操作按钮与解谜答案。取消相册授权或关闭笔记编辑器，布局仍在 |

## 可重复验算

以下是设计文档的检查程序。它直接从逐关表读取人物、场次、帮手、心愿和合页约定，核对本页的统计、主线送达单及番外环形分布。中文提示和语气还需要人工复读。若刻意调整关卡，先核对新解，再同步修改统计和剧本。

在仓库根目录使用 Python 3 运行本段，只依赖标准库。可将代码块单独保存成临时文件执行。

```python
from pathlib import Path
from itertools import permutations, product
import re

root = Path("gift-exchange/docs")
text = (root / "levels.md").read_text(encoding="utf-8")
report = (root / "verification.md").read_text(encoding="utf-8")
expected = {row[0]: tuple(map(int, row[1:])) for row in re.findall(
    r"^\| (\d\d) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \|$", report, re.M)}
chapters = re.split(r"^### (\d\d)　", text, flags=re.M)[1:]
assert chapters[::2] == list(expected) == [f"{i:02}" for i in range(1, 14)]
cast = dict(zip("小满 阿桃 可可 七喜 南枝 小鹿".split(), "雨月云星花叶"))

for num, section in zip(chapters[::2], chapters[1::2]):
    rows = [line.split(" | ") for line in section.splitlines()
            if line.startswith(tuple("| " + n + " | " for n in cast))]
    people, items, times, wishes, bags = [], [], {}, {}, set()
    for row in rows:
        name, gift, visits, bag, want, note = row
        name = name[2:]
        assert gift == cast[name] and bag in ("包", "—") and note[:-2].strip()
        people.append(name)
        items.append(gift)
        times[name] = set(visits)
        wishes[name] = set(want.split("/"))
        if bag == "包":
            bags.add(name)
    assert people == list(cast)[:len(people)] and 4 <= len(people) <= 6
    schedule = next(s for s in section.splitlines() if s.startswith("**碰面**"))
    ticks = set(schedule) & set("①②③")
    assert all(times[n] and times[n] <= ticks for n in people)
    assert all(wishes[n] <= set(items) - {cast[n]} for n in people)
    pairs = []
    pair_text = schedule.split("**合页**")[1].strip()
    if pair_text != "无":
        for rule in pair_text.split("、"):
            x, y, kind = re.fullmatch(r"(.+)与(.+)(同|异)边", rule).groups()
            pairs.append((x, y, kind == "同"))

    def routes(giver, receiver):
        if times[giver] & times[receiver]:
            return [None]
        return [b for b in bags if any(
            i < j for i in times[giver] & times[b]
                  for j in times[b] & times[receiver])]

    first = reachable = capacity = 0
    answers = []
    for owners in permutations(people):
        got = {n: cast[o] for n, o in zip(people, owners)}
        if any(got[n] not in wishes[n] or got[n] == cast[n] for n in people):
            continue
        first += 1
        options = [routes(o, n) for n, o in zip(people, owners)]
        if not all(options):
            continue
        reachable += 1
        legal = [q for q in product(*options) if all(q.count(b) <= 1 for b in bags)]
        if not legal:
            continue
        capacity += 1
        gold = {n for n in people if got[n] in "月星花"}
        if all(((x in gold) == (y in gold)) == same for x, y, same in pairs):
            answers.extend((got, q) for q in legal)

    counts = (first, reachable, capacity, len(answers))
    assert counts == expected[num], (num, counts)
    assert len(re.findall(r"^[123]\. ", section, re.M)) == 3
    if num != "13":
        (got, via), = answers
        answer = "、".join(n + "收" + got[n] + (f"〔{b}捎〕" if b else "")
                          for n, b in zip(people, via))
        assert "**送达单**　" + answer + "。" in section, (num, answer)
    else:
        assert len(answers) == 9
        owner = {cast[n]: n for n in people}
        assert sum(all(owner[g[owner[g[n]]]] == n for n in people)
                   for g, _ in answers) == 3
    print(num, counts)
```
