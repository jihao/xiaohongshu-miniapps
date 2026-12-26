"""Regression runs use the same numbered choices and text as a human player."""
import io
import re
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

import play


class StoryTests(unittest.TestCase):
    def run_path(self, path, expected, photo="4"):
        # Earlier fixtures omit the newly inserted second decision.
        # Decline the dance, get some sleep and take a break alone.
        return self.play_digits(path[:1] + photo + path[1:6] + "3" + path[6] + "9" +
                                path[7:9] + "1" + path[9:], expected)

    def play_digits(self, digits, expected):
        log = io.StringIO()
        with redirect_stdout(log), patch("builtins.input", side_effect=digits) as answers:
            actual = play.play()
        self.assertEqual(answers.call_count, len(digits), digits)
        self.assertEqual(actual, play.ending_code(expected), digits)
        transcript = log.getvalue()
        for spoiler in ("〔", "♥", "](.", "四选一", "八选一", "仅限", "记下", "只读"):
            self.assertNotIn(spoiler, transcript)
        return transcript

    def test_ten_finales(self):
        self.assertEqual(list(play.finales), [f"E{i:02}" for i in range(1, 11)])
        self.assertEqual([play.ending_code(f"E{i:02}") for i in range(1, 22)],
                         [f"E{i:02}" for n in range(1, 9) for i in (n, 9)] +
                         ["E08", "E09", "E10", "E09", "E09"])

    def test_photo_callbacks(self):
        for n, (_, immediate, callback) in enumerate(play.photos.values(), 1):
            log = self.run_path("4123124714711", "E13", str(n))
            self.assertEqual(log.count(immediate), 1)
            self.assertEqual(log.count(callback), 1)
            self.assertLess(log.index(immediate), log.index(callback))
            self.assertIn(play.backs["陆遥"][0], log)

    def test_both_photo_backs(self):
        for man, rec, rain in zip(range(1, 9), "21211212", "12121212"):
            first = str(man) + rec if man <= 4 else "12"
            second = str(man-4) + rec if man > 4 else "11"
            send = "1" if man <= 4 else "2"
            path = f"1{first}{second}{send}4{man}{rain}4{man}"
            for i, note in enumerate(list(play.backs.values())[man-1], 1):
                log = self.run_path(path + str(i) + "1", f"E{2*man-1:02}")
                self.assertIn(note, log)
                self.assertNotIn("\n>\n", log)

    def test_dance_chat_and_morning(self):
        names = list(play.messages)
        for a in range(4):
            for b in range(4, 8):
                # Rotate the dance partner through both groups and reply both ways.
                partner = (a + b) % 2
                man = (a, b)[partner]
                name = names[man]
                rec = "21211212"
                for reply in (1, 2):
                    path = (f"14{a+1}{rec[a]}{b-3}{rec[b]}{2-partner}{partner+1}4"
                            f"{man+1}{reply}11{man+1}{'12121212'[man]}21143{man+1}11")
                    log = self.play_digits(path, f"E{man*2+1:02}")
                    self.assertIn(play.duels[names[a] + " × " + names[b]][0], log)
                    self.assertIn(play.dances[name][2], log)
                    self.assertIn(play.messages[name][2 * reply + 1], log)
                    self.assertIn(play.duo["合照"][name][0], log)
                    self.assertIn(play.duo["私聊"][name][4+reply], log)

    def test_six_dates_and_switches(self):
        for man, rival in [(0,4),(1,5),(3,7),(4,1),(5,0),(7,3)]:
            a,b = sorted((man,rival))
            side = int(man==b)+1
            name = list(play.messages)[man]
            code = f"E{man*2+1:02}"
            for memory, actions in enumerate(("11","12","21","22")):
                first, last = actions
                start = (f"14{a+1}{'21211212'[a]}{b-3}{'21211212'[b]}{3-side}{side}4"
                         f"{man+1}{first}1{last}{man+1}{'12121212'[man]}")
                own = start+"2"+actions+"4"
                log = self.play_digits(own+f"{side}{man+1}11", code)
                for line in (play.duo["私聊"][name][4+int(first)],play.duo["私聊"][name][6+int(last)],
                             play.duo["合照"][name][memory],play.duo["合照"][name][4]):
                    self.assertIn(line, log)
                for label,prefix in [("回头",own+str(3-side)),("挽回",start+"3"+actions+"4"+str(memory+1))]:
                    for choice in ("1","2","3"):
                        path = prefix + str(man+1) + choice
                        log = self.play_digits(path + ("11" if choice!="3" else ""), code if choice!="3" else "E21")
                        self.assertIn(play.duo[label][name][0], log)
                        self.assertIn(play.duo[label][name][2*int(choice)], log)

    def test_private_invite_changes_a_late_switch(self):
        # Lu Yao wasn't a recording partner. Accepting his invitation gives one heart.
        path = "141211134711111311437111"
        log = self.play_digits(path, "E13")
        self.assertIn(play.duo["合照"]["陆遥"][0], log)
        self.assertIn(play.invitations["陈放"][4], log)

    def test_two_suitors_and_private_boundary(self):
        for path, code, winner in [("32323112371123121142711", "E13", "陆遥"),
                                   ("323231123722312114311", "E05", "贺闻")]:
            log = self.play_digits(path, code)
            self.assertIn(play.duo["合照"][winner][0], log)
            self.assertIn(play.invitations["贺闻"][1], log)
            self.assertEqual(play.invitations["陆遥"][1] in log, winner == "陆遥")
            self.assertEqual(play.invitations["贺闻"][4] in log, winner == "陆遥")

    def test_elevator_and_reconciliation(self):
        for chat, date, other, dest, number, extra, code in (
                ("323231123711231", "陆遥", "贺闻", "2", "3", "", "E05"),
                ("323231123711231", "贺闻", "陆遥", "3", "7", "1", "E13"),
                ("323231213311171", "陆遥", "贺闻", "3", "3", "1", "E05"),
                ("323231213311171", "贺闻", "陆遥", "2", "7", "", "E13")):
            for memory, actions in enumerate(("11","12","21","22")):
                for choice in ("1","2","3"):
                    path = chat + dest + actions + "4" + str(memory+1) + number + choice
                    log = self.play_digits(path + (extra+"11" if choice!="3" else ""),
                                           code if choice!="3" else "E21")
                    self.assertIn(play.duo["电梯"][str(memory)][1], log)
                    self.assertIn(play.duo["合照"][date][memory], log)
                    self.assertIn(play.duo["挽回"][other][int(choice)*2], log)
                    if choice=="3":
                        self.assertNotIn("倒计时还在走", log)

    def test_changing_mind_in_elevator(self):
        for date, lift, target, name, code in (("3","2","3","贺闻","E05"), ("2","1","7","陆遥","E13")):
            for choice in ("1","2","3"):
                path = "323231123711231" + date + "224" + lift + target + choice
                log = self.play_digits(path + ("11" if choice!="3" else ""), code if choice!="3" else "E21")
                self.assertIn(play.duo["回头"][name][2*int(choice)], log)

    def test_links(self):
        for document in play.DOCS.glob("*.md"):
            for link in re.findall(r"\]\(([^)]+)\)", document.read_text(encoding="utf-8")):
                path, _, anchor = link.partition("#")
                dest = document.parent / path if path else document
                self.assertTrue(dest.is_file(), link)
                if anchor:
                    headings = re.findall(r"^#+ (.+)$", dest.read_text(encoding="utf-8"), re.M)
                    self.assertIn(anchor, [h.lower().replace(" ", "-") for h in headings], link)

    def test_previous_six_runs(self):
        # Same companions and clues as v0.2. The new scenes need additional inputs.
        for path, ending in (
            ("441422382111813", "E17"),
            ("4414223823812", "E16"),
            ("4414223823811", "E15"),
            ("112111411481", "E20"),
            ("221222221111831", "E20"),
            ("441422382111812", "E16"),
        ):
            with self.subTest(path=path):
                log = self.run_path(path, ending)
                if path == "4414223823812":
                    self.assertNotIn("你今晚赔我一场电影吧", log)
                if ending == "E20":
                    self.assertNotIn("后来见面的第一年", log)

    def test_all_personal_endings_and_rejection(self):
        # Positive recording and rain responses. Each hero has two distinct answers.
        for man, rec, rain in zip(range(1, 9), "21211212", "12121212"):
            first = str(man) + rec if man <= 4 else "12"
            second = str(man-4) + rec if man > 4 else "11"
            send = "1" if man <= 4 else "2"
            start = f"1{first}{second}{send}4{man}{rain}4{man}"
            for ending in (1, 2):
                with self.subTest(man=man, ending=ending):
                    self.run_path(start + str(ending)*2, f"E{2*man-2+ending:02}")
            # Break trust twice, despite sending the private recording.
            refused = list(start)
            for index in (2 if man <= 4 else 4, 8):
                refused[index] = str(3-int(refused[index]))
            self.run_path("".join(refused), "E21")

    def test_change_of_heart_and_repair(self):
        for man, rain, answer in zip(range(1, 9), "12121212", "12122111"):
            # Meet for the first time after the rain, then address his doubts.
            prefix = "1212114" if man in (1, 5) else "1121114"
            start = prefix + f"{man}{rain}4{man}"
            with self.subTest(man=man):
                self.run_path(start + answer + "21", f"E{2*man-1:02}")
                self.run_path(start + str(3-int(answer)), "E21")
        # A hurtful first response, followed by a repair at the booth.
        self.run_path("4414123821118113", "E17")
        self.run_path("44141238211182", "E21")

    def test_friendship(self):
        self.run_path("312111411491", "E18")
        self.run_path("312111411492", "E19")
        self.run_path("312111111191", "E18")

    def test_hidden_ending_needs_both_histories(self):
        # Find the author, but skip swimming. Or skip recognition.
        for path in ("441422311111811", "44142238212811"):
            log = self.run_path(path, "E15")
            self.assertNotIn("你今晚赔我一场电影吧", log)
        self.run_path("221222221111832", "E21")


if __name__ == "__main__":
    unittest.main()
