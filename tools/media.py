"""只按指定的 BV 或 UID 读公开元数据，不保存图片或登录信息。"""
import re
import json
from urllib.request import HTTPRedirectHandler, Request, build_opener

_PROFILE = re.compile(
    r"https://space\.bilibili\.com/([1-9][0-9]{0,19})(?:/(?:video|dynamic|article|channel|favlist|lists)?/?)?(?:[?#][^\s]*)?",
    re.IGNORECASE | re.ASCII,
)
_FACE = re.compile(
    r"(?:https?:)?//(i[0-9]\.hdslb\.com/bfs/face/[a-z0-9_-]{12,128}\.(?:jpg|jpeg|png|gif|webp))(?:@[a-z0-9._-]+)?(?:\?[^#\s]*)?",
    re.IGNORECASE | re.ASCII,
)
def _face_url(candidate):
    if not isinstance(candidate, str):
        return ""
    match = _FACE.fullmatch(candidate.strip())
    return "https://" + match[1] if match else ""


class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def space_image(value):
    if not isinstance(value,str):return ''
    match=re.fullmatch(r'(?:https?:)?//(i\d\.hdslb\.com/bfs/(?:space|activity-plat/static)/[\w-]{6,100}\.(?:png|webp|jpg|jpeg))',value,re.ASCII)
    if not match or value.endswith('/cb1c3ef50e22b6096fde67febe863494caefebad.png'):return ''
    return 'https://'+match[1]

def pic_for(bvid,info):
    if not re.fullmatch(r'BV[A-Za-z0-9]{10}',bvid) or info.get('bvid')!=bvid:return ''
    url=(info.get('pic') or '').split('@')[0].replace('http://','https://')
    if not re.fullmatch(r'https://i\d\.hdslb\.com/bfs/(?:archive|archive/app|album)/[a-zA-Z0-9._/-]+\.(?:jpg|jpeg|webp|png)',url,re.I):return ''
    return url

from madex import canonical, need
from .rules import stock


def fetch(path):
    request = Request("https://api.bilibili.com/x/web-interface/" + path,
                      headers={"User-Agent":"MADex public metadata", "Accept":"application/json"})
    with build_opener(_NoRedirect()).open(request, timeout=8) as response:
        body = json.loads(response.read(2_000_000))
    need(body.get("code") == 0, f"平台未返回可用资料（{body.get('code')}），停止本轮请求")
    return body["data"]


def suggest(catalog, group, key, value, read=fetch):
    """已有记录 + 站点返回的 ID 双向核对。调用者可传入离线读取器。"""
    row = next((r for r in catalog[group] if r["id"]==key), None)
    need(row is not None, "没有对应的记录 " + key)
    delta = {"id":key}
    if group == "works":
        need(re.fullmatch(r"BV[A-Za-z0-9]{10}",value), "请提供完整 BV 号")
        refs = [u for u in row["links"] if canonical(u).startswith("bili/"+value+"/")]
        need(len(refs)==1, "现有作品中找不到唯一对应的 B 站链接")
        ref = refs[0]
        info = read("view?bvid=" + value)
        need(info.get("bvid")==value, "返回的 BV 不匹配")
        part = int(canonical(ref).split("/")[-1])
        count = int(info.get("videos") or len(info.get("pages", [])) or 1)
        need(part <= count, "缺少对应分 P")
        # 不用整辑的图或标题冒充其中一项。
        need(count == 1, "多 P 作品请核对分 P 后手工补图")
        image = pic_for(value, info)
        if image and not row.get("coverSources",{}).get(ref):
            delta["coverSources"] = {ref:image}
        if info.get("title") and not row.get("linkTitles",{}).get(ref):
            delta["linkTitles"] = {ref:info["title"]}
    else:
        need(re.fullmatch("[1-9][0-9]{0,19}",value), "请提供数字 UID")
        ref = next((u for u in row["profiles"] if (m:=_PROFILE.fullmatch(u)) and m[1]==value), None)
        need(ref, "此 UID 未登记为该作者或组织的主页")
        info = read("card?mid="+value+"&photo=true")
        need(str(info["card"]["mid"])==value, "返回的 UID 不匹配")
        face = _face_url(info["card"].get("face"))
        cover = space_image((info.get("space") or {}).get("l_img"))
        if face and not row["avatar"]:
            delta["avatar"] = face
        if cover and not row["cover"] and cover.split("/")[-1].split(".")[0] not in stock:
            delta["cover"] = cover
    need(len(delta)>1, "未发现可补的空字段")
    return {"batch":"media-"+value.lower(),"sources":[ref],group:[delta]}
