import json,sys,urllib.request,urllib.parse,time
UA="TORU-Shorts-research/1.0 (educational history shorts)"
def api(**p):
    p["format"]="json"
    u="https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(p)
    for i in range(4):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":UA}),timeout=30))
        except Exception as e:
            time.sleep(3*(i+1)); err=e
    print("ERR",err); return {}
for q in sys.argv[1:]:
    d=api(action="query",generator="search",gsrsearch=q+" filetype:bitmap",gsrnamespace=6,gsrlimit=8,prop="imageinfo",iiprop="url|size|extmetadata",iiextmetadatafilter="LicenseShortName|Artist")
    print("##",q)
    for p in (d.get("query",{}).get("pages",{}) or {}).values():
        ii=p["imageinfo"][0]; m=ii.get("extmetadata",{})
        print(p["title"],ii["width"],ii["height"],m.get("LicenseShortName",{}).get("value"),sep=" | ")
