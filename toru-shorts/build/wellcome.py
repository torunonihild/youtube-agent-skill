import json,sys,urllib.request,urllib.parse
def q(s):
    u="https://api.wellcomecollection.org/catalogue/v2/images?"+urllib.parse.urlencode({"query":s,"pageSize":10,"locations.license":"pdm,cc-0"})
    d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=40))
    print("##",s,d.get("totalResults"))
    for r in d["results"]:
        loc=r["locations"][0]
        print(r["id"],"|",(r.get("source",{}).get("title") or "")[:80],"|",loc["license"]["id"],"|",loc["url"].split("/iiif")[0][-12:] and loc["url"])
for s in sys.argv[1:]: q(s)
