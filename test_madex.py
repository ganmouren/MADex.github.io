import copy, unittest
import madex as m

class TestCatalog(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.c=m.check()
    def test_duplicate_json_keys(self):
        with self.assertRaises(ValueError):
            m.unique([('title','one'),('title','two')])
    def test_versions(self):
        bv='https://www.bilibili.com/video/BV1iV2Fz4EHA/'
        self.assertEqual(m.canonical(bv),m.canonical(bv+'?p=1&spm_id_from=tracking'))
        self.assertNotEqual(m.canonical(bv),m.canonical(bv+'?p=2'))
        self.assertEqual(m.canonical('https://youtu.be/RKNMj_Uj4zA'),m.canonical('https://www.youtube.com/watch?v=RKNMj_Uj4zA'))
        self.assertEqual(m.canonical('https://nico.ms/sm1234'),m.canonical('https://www.nicovideo.jp/watch/sm1234'))
    def test_duplicate_video(self):
        work=copy.deepcopy(next(r for r in self.c['works'] if r['links']))
        work['id']='local-test'
        with self.assertRaisesRegex(ValueError,'视频重复'):
            m.validate({**self.c,'works':[work,*self.c['works']]})
    def test_missing_author(self):
        w={**self.c['works'][0],'authors':['missing-local-test']}
        with self.assertRaisesRegex(ValueError,'作者不存在'):
            m.validate({**self.c,'works':[w,*self.c['works'][1:]]})
    def test_unsafe_url(self):
        with self.assertRaises(ValueError):m.url('javascript:alert(1)')
