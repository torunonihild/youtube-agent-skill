import json,urllib.request,urllib.parse,time,re,os
UA="TORU-Shorts-research/1.0 (educational history shorts)"
F={"p_hook":"Loch Ness - Urquhart Bay from Inverfarigaig - Scotland (3804558591).jpg","p_castle":"Urquhart Castle on Loch Ness.jpg","p_vita":"Vita Columbae.jpg",
"p_1933":"Loch Ness - Dores Bay - Great Glen Scotland (2272336826).jpg","p_mist":"Loch Ness Mist.jpg","p_view":"View-of-Loch-Ness-Scotland.jpg",
"p_water":"Fahrt entlang Loch Ness (38617370031).jpg","p_eel1":"Anguilla anguilla head.jpg","p_eel2":"Anguilla anguilla France 1.jpg",
"p_dark":"Loch Ness - panoramio (16).jpg","p_end":"The Loch Ness and Urquhart castle.jpg"}
def get(u,tries=6):
    for i in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":UA}),timeout=90).read()
        except Exception as e: err=e; time.sleep(30*(i+1))
    raise err
cred=json.load(open("credits2.json")) if os.path.exists("credits2.json") else {}
for k,t in F.items():
    if k in cred and os.path.exists(f"img2/{k}.jpg") and os.path.getsize(f"img2/{k}.jpg")>0: continue
    q=urllib.parse.urlencode({"action":"query","format":"json","titles":"File:"+t,"prop":"imageinfo","iiprop":"url|size|extmetadata","iiurlwidth":1920,"iiextmetadatafilter":"LicenseShortName|Artist|LicenseUrl"})
    ii=list(json.loads(get("https://commons.wikimedia.org/w/api.php?"+q))["query"]["pages"].values())[0]["imageinfo"][0]; m=ii["extmetadata"]
    data=get(ii.get("thumburl") or ii["url"])
    with open(f"img2/{k}.jpg","wb") as f: f.write(data)
    cred[k]={"file":t,"license":m.get("LicenseShortName",{}).get("value"),"author":re.sub("<[^>]+>","",m.get("Artist",{}).get("value","")).strip(),"page":ii.get("descriptionurl","")}
    json.dump(cred,open("credits2.json","w"),ensure_ascii=False,indent=1); print(k,len(data),cred[k]["license"],cred[k]["author"][:40]); time.sleep(20)
