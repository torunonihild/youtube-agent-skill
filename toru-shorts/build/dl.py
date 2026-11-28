import json,urllib.request,urllib.parse,time,re,os
UA="TORU-Shorts-research/1.0 (educational history shorts)"
F={
"cy1":"Annibale Carracci, The Cyclops Polyphemus.jpg",
"cy2":"Arnold Böcklin - Odysseus und Polyphemus (1896).jpg",
"cy3":"Palaeoloxodon falconeri (Sicilian dwarf elephant).jpg",
"un1":"Gesner Narwhal sea unicorn.jpg",
"un2":"Narwhal specimen displayed at the Canadian Museum of Nature (2010).jpg",
"un3":"The Ashmole Bestiary - Unicorn hunt.jpg",
"un4":"Unicornis.jpg",
"mm1":"Christopher Columbus on Santa Maria in 1492..jpg",
"mm2":"Columbus Taking Possession.jpg",
"mm3":"Manatee with calf.PD - colour corrected.jpg",
"mm4":"Endangered Florida manatee (Trichechus manatus) (7636816484).jpg",
}
def get(u):
    for i in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":UA}),timeout=60).read()
        except Exception as e: time.sleep(10*(i+1)); err=e
    raise err
cred={}
for k,t in F.items():
    have=os.path.exists(f"img/{k}.jpg") and os.path.getsize(f"img/{k}.jpg")>0
    q=urllib.parse.urlencode({"action":"query","format":"json","titles":"File:"+t,"prop":"imageinfo","iiprop":"url|extmetadata","iiurlwidth":1280,"iiextmetadatafilter":"LicenseShortName|Artist|AttributionRequired"})
    d=json.loads(get("https://commons.wikimedia.org/w/api.php?"+q))
    p=list(d["query"]["pages"].values())[0]; ii=p["imageinfo"][0]; m=ii["extmetadata"]
    if not have:
        open(f"img/{k}.jpg","wb").write(get(ii.get("thumburl") or ii["url"])); time.sleep(8)
    cred[k]=(t,m.get("LicenseShortName",{}).get("value"),re.sub("<[^>]+>","",m.get("Artist",{}).get("value","")))
    print(k,cred[k]); json.dump(cred,open("credits.json","w"),ensure_ascii=False,indent=1); time.sleep(1)
json.dump(cred,open("credits.json","w"),ensure_ascii=False,indent=1)
