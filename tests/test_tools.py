import contextlib
import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import madex
from tools import transaction as tx
from tools.catalog import defaults
from tools.media import suggest
from tools.rules import finish

BV = "BV1iV2Fz4EHA"
LINK = "https://www.bilibili.com/video/"+BV+"/"
PAGE = "https://space.bilibili.com/12345"
NICO = "https://www.nicovideo.jp/watch/sm123"
EVENT = "MADMAX 2026"


class TestTools(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root=Path(temp.name)
        def put(name, data):
            path=self.root/"data"/(name+".json")
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(tx.serialize(data),encoding="utf8")
        put("authors/a", [dict(defaults("authors"),id="a",name="A",profiles=[PAGE]),
                          dict(defaults("authors"),id="b",name="B")])
        put("organizations/o",[dict(defaults("organizations"),id="x",name="X",members=["b"],
                                   relations={"b":{"role":"成员"}},works=["w2"])])
        put("events/2026/madmax",{EVENT:{
            "slug":"madmax","logo":"","matches":[{"left":[{"workId":"w2"}],"right":[]}],
            "pending":[{"slot":"p","title":"T","credits":["A"],"result":{"score":7}}]}})
        put("works/w",[dict(defaults("works"),id="w1",title="T",authors=["a"],links=[LINK]),
                       dict(defaults("works"),id="w2",title="T",authors=["b"],links=[NICO],
                            events=[EVENT],results={EVENT:{"rank":2}})])
        put("authorRedirects",{"prior":"b"})
        put("orgRedirects",{})
        put("coverage",{"authors":{"a":2,"b":1},"events":{EVENT:1}})
        self.base={"batch":"case","sources":[LINK]}
        self.before=tx.snapshot(self.root)
        self.capture=contextlib.redirect_stdout(io.StringIO())
        self.capture.__enter__()
        self.addCleanup(self.capture.__exit__,None,None,None)

    def apply(self, **kw):
        return tx.execute(self.root,{**self.base,**kw},True)

    def test_preview_apply_repeat(self):
        batch={"authors":[{"id":"a","aliases":["新别名"]}]}
        tx.execute(self.root,{**self.base,**batch})
        self.assertEqual(tx.snapshot(self.root),self.before)
        self.assertFalse((self.root/".local").exists())
        self.assertEqual(self.apply(**batch),["data/authors/a.json"])
        self.assertEqual(self.apply(**batch),[])
        self.assertTrue((self.root/".local/history/case/data/authors/a.json").exists())

    def test_merge_references(self):
        self.apply(mergeAuthors=[["b","a"]],mergeWorks=[["w2","w1"]])
        c=madex.check(self.root)
        self.assertEqual(c["authorRedirects"],{"prior":"a","b":"a"})
        self.assertEqual(c["authors"][0]["aliases"],["B"])
        self.assertEqual(c["coverage"]["authors"],{"a":3})
        o=c["organizations"][0]
        self.assertEqual(o["works"],["w1"])
        self.assertEqual(o["members"],["a"])
        self.assertIn("a",o["relations"])
        self.assertEqual(c["works"][0]["links"],[LINK,NICO])
        self.assertEqual(c["works"][0]["results"][EVENT]["rank"],2)
        self.assertEqual(c["editions"][EVENT]["matches"][0]["left"][0]["workId"],"w1")

    def test_edition(self):
        name="Demo 2025"
        self.apply(editions={name:{"series":"Demo","slug":"demo","announcements":[{"label":"公告","url":PAGE}]}},
                   authors=[{"id":"q","name":"Q"}],
                   works=[{"id":"new","title":"T","authors":["q"],"tags":["混合系","AMV"],
                           "events":[name],"links":[LINK+"?p=2"]}])
        c=madex.check(self.root)
        self.assertIn(name,c["editions"])
        self.assertTrue(next(w for w in c["works"] if w["id"]=="new")["mixed"])
        self.assertEqual(c["coverage"]["authors"]["q"],3)

    def test_promote(self):
        self.apply(promote=[{"slot":"p","event":EVENT,"work":"w1"}])
        c=madex.check(self.root)
        self.assertFalse(c["editions"][EVENT]["pending"])
        self.assertEqual(c["works"][0]["results"][EVENT]["score"],7)

    def test_reject_duplicate(self):
        with self.assertRaisesRegex(ValueError,"视频重复"):
            self.apply(works=[{"id":"w2","links":[LINK+"?p=1"]}])
        self.assertEqual(tx.snapshot(self.root),self.before)

    def test_conflict(self):
        with self.assertRaisesRegex(ValueError,"人工核对"):
            self.apply(authors=[{"id":"a","aliases":["Z"]}], works=[{"id":"w2","results":{EVENT:{"rank":3}}}])
        self.assertEqual(tx.snapshot(self.root),self.before)

    def test_review(self):
        with self.assertRaises(ValueError):
            self.apply(review=[{"group":"events","id":EVENT,"flags":0,"reason":"未核"}])
        self.apply(review=[{"group":"authors","id":"a","flags":0,"reason":"已核对全部公开主页及稿件"}])
        self.assertEqual(madex.check(self.root)["coverage"]["authors"]["a"],0)

    def test_restore_on_io_error(self):
        save=tx.replace
        def fail_second(path,data,scratch):
            if path.name=="w.json":
                raise OSError("out of space")
            save(path,data,scratch)
        with patch.object(tx,"replace",fail_second),self.assertRaises(OSError):
            self.apply(authors=[{"id":"a","aliases":["Z"]}], works=[{"id":"w1","tags":["静止系"]}])
        self.assertEqual(tx.snapshot(self.root),self.before)

    def test_media(self):
        c=madex.check(self.root)
        draft=suggest(c,"authors","a","12345",lambda _:{"card":{"mid":12345,
              "face":"http://i0.hdslb.com/bfs/face/abc123def123.jpg"},
              "space":{"l_img":"https://i2.hdslb.com/bfs/space/9ccc0447aebf0656809b339b41aa5b3705f27c47.jpg"}})
        self.assertNotIn("cover",draft["authors"][0])
        self.assertTrue(draft["authors"][0]["avatar"].startswith("https://"))
        with self.assertRaises(ValueError):
            suggest(c,"works","w1",BV,lambda _:{"bvid":"wrong"})
        with self.assertRaises(ValueError):
            suggest(c,"works","w1",BV,lambda _:{"bvid":BV,"videos":2})
        delta=suggest(c,"works","w1",BV,lambda _:{"bvid":BV,"videos":1,
                      "pic":"http://i2.hdslb.com/bfs/archive/abc.jpg@80w"})
        self.apply(**delta)
        self.assertEqual(madex.check(self.root)["works"][0]["cover"],"https://i2.hdslb.com/bfs/archive/abc.jpg")

    def test_rules(self):
        w=dict(defaults("works"),id="sm123",title="T",events=[EVENT],links=[NICO,LINK],
               linkTitles={NICO:"Tour",LINK:"旅行"},linkRoles={NICO:"主办方发布",LINK:"作者投稿"},
               coverSources={NICO:"https://example.org/n.jpg",LINK:"https://example.org/b.jpg"})
        finish(w)
        self.assertEqual((w["title"],w["subtitle"],w["cover"]),("Tour","旅行","https://example.org/b.jpg"))
        w["tags"]=["手书"]
        with self.assertRaises(ValueError):
            finish(w)

    def test_invalid_paths(self):
        for batch in ("../test","C:/temp",""):
            with self.assertRaises(ValueError):
                self.apply(batch=batch)
