"""选题和图片规则。仅在补录或显式合并时应用，不在每次构建时改动资料。"""
import re
from urllib.parse import urlsplit
from madex import canonical, normalized as key, need

def tag_kind(tags):
    values=[key(tag).replace(' ','').replace('靜','静').replace('畫','画') for tag in tags]
    if any('混合系' in v for v in values):return 'mixed'
    if any('静止画' in v or '静止系' in v for v in values):return 'still'
    if any(v in {'amv','asmv','动画系','动画系mad'} for v in values):return 'amv'
    return ''

def handdrawn(title,tags):
    return any(re.search(r'手[书書]',s) for s in [title,*tags])

def source_rank(link,role):
    if role in ('作者投稿','作者长版'):
        site=canonical(link).split('/')[0]
        return 0 if site=='bili' else 1 if site=='youtube' else 2
    if role=='原稿暂不可用':return 5
    return 4 if role=='转载' else 3

def madmax_title(item):
    """Use the event post as the heading, with one translated title below it."""
    titles=item.get('linkTitles',{})
    roles=item.get('linkRoles',{})
    links=[l for l in item.get('links',[]) if titles.get(l)]
    sources=[l for l in links if roles.get(l)=='主办方发布']
    official=next((l for l in sources if 'nicovideo.jp/watch/' in l),None)
    if not official and sources:official=sources[0]
    if not official:
        # Some entrants posted the official Nico entry from their own account.
        official=next((l for l in links if item['id'].startswith(('sm','nm')) and
                       l.rstrip('/').split('?')[0].endswith('/watch/'+item['id']) and 'nicovideo.jp/' in l),None)
    if official:
        item['title']=titles[official]
        item['titleSource']=official
    else:
        # A removed edition upload can have an archived title without a working URL.
        pass
    def comparable(v):
        t=key(v or '')
        t=re.sub(r'mad\s*max\s*(?:20\d\d)?|静止[系画畫]|靜止[系畫]|(?:a?s?mv|mad)(?![a-z])','',t)
        return re.sub(r'[\W_]+','',t)
    original=comparable(item['title'])
    def translated(v):
        t=comparable(v)
        if not t or t in original:return False
        return bool(re.search(r'[\u3400-\u9fff]',t)) and not re.search('[ぁ-ゟ]',t)
    def choose(l):
        return (source_rank(l,roles.get(l)),0 if 'bilibili.com/' in l else 1)
    for l in sorted(links,key=choose):
        if l==official or roles.get(l) not in ('作者投稿','作者长版','合作投稿','转载'):continue
        if translated(titles[l]):
            item['subtitle']=titles[l]
            item['translationSource']=l
            return
    sub=item.get('subtitle','')
    item['subtitle']=sub if translated(sub) else ''

def choose_title(item):
    if any(re.fullmatch(r'MADMAX \d{4}',n) for n in item.get('events',[])):
        madmax_title(item)
        return
    titles=item.get('linkTitles',{})
    roles=item.get('linkRoles',{})
    ranked=sorted((l for l in item['links'] if titles.get(l)),key=lambda l:source_rank(l,roles.get(l)))
    # A repost's title is metadata, never an automatic translation.
    if ranked and source_rank(ranked[0],roles.get(ranked[0]))<3:
        item['title']=titles[ranked[0]]
        item['titleSource']=ranked[0]
    def plain(v):return re.sub(r'[\W_]+','',key(v))
    sub=plain(item.get('subtitle',''))
    if sub and sub in plain(item['title']):item['subtitle']=''

def cover_sources(work):
    """Retain the exact upload behind a cover before merging two works."""
    explicit=work.get('coverSources',{})
    if not isinstance(explicit,dict):raise ValueError('封面来源格式有误')
    links=work.get('links',[])
    out={l:explicit[l] for l in links if explicit.get(l)}
    cover=work.get('cover','')
    if not cover or cover in out.values():return out
    path=urlsplit(cover)
    host=path.hostname or ''
    nico=re.search(r'/thumbnails/(\d+)/',path.path)
    yt=re.search(r'/vi(?:_webp)?/([-\w]{11})/',path.path)
    if host.endswith('.hdslb.com'):
        hits=[l for l in links if canonical(l).startswith('bili/')]
    elif host.endswith('.nimg.jp') and nico:
        hits=[l for l in links if canonical(l) in ('nico/'+code+nico[1] for code in ('sm','nm','so'))]
    elif host.endswith('.ytimg.com') and yt:
        hits=[l for l in links if canonical(l)=='youtube/'+yt[1]]
    else:
        hits=[l for l in links if urlsplit(l).hostname==host]
    if len(hits)==1:out.setdefault(hits[0],cover)
    return out


stock={'cd52d4ac1d336c940cc4958120170f7928d9e606','9ccc0447aebf0656809b339b41aa5b3705f27c47',
       'cb1c3ef50e22b6096fde67febe863494caefebad','f49642b3683a08e3190f29d5a095386451f8952c',
       '44873d3568bdcb3d850d234e02a19602972450f1','70ce28bcbcb4b7d0b4f644b6f082d63a702653c1','PbkbCjh7cV'}

def finish(w):
    """从明确的原投稿信息补分类，合作分工优先。"""
    need(not handdrawn(w["title"], w["tags"]), "手书不纳入自动导入")
    choose_title(w)
    need(not handdrawn(w["title"], w["tags"]), "手书不纳入自动导入")
    tags = tag_kind(w["tags"])
    if tags == "mixed" or (not tags and "混合系" in w["title"]):
        w["mixed"] = True
    if w["kind"] == "unknown":
        title = key(w["title"])
        hint = tag_kind([title]) or ("amv" if re.search(r"\b(?:asmv|amv)\b", title) else "")
        if re.search(r"(?<![a-z])mep(?![a-z])", title):
            w["kind"] = "collab"
        elif w["mixed"]:
            w["kind"] = "still"
        elif tags or hint:
            w["kind"] = tags or hint
    if not w.get("subtitle"):
        w.pop("translationSource", None)
    images = w.get("coverSources", {})
    roles = w.get("linkRoles", {})
    usable = [u for u in w["links"] if images.get(u) and roles.get(u) != "原稿暂不可用"]
    if usable:
        # 同档保留原先人工选中的封面。无法归属来源的人工封面不覆盖。
        candidate = min(usable, key=lambda u: (source_rank(u, roles.get(u)), images[u] != w["cover"]))
        if not w["cover"] or w["cover"] in images.values():
            w["cover"] = images[candidate]
