"""Puts main.js, route.js, attacks.js, start.js, hud.js, dash.js, event.js, relics.js, combos.js, extra.js, talents.js, treedata.js (made by treegen.py), tree.js, powers.js, train.js, stats.js and fight.js together into ../../mods/roguelike.js. With a path as argument it also writes a copy with a way in for the automatic tests."""
import base64,os,sys
D=os.path.dirname(os.path.abspath(__file__)); r=lambda n:open(os.path.join(D,n),encoding="utf8").read()
s=(r("main.js")+r("route.js")+r("attacks.js")+r("start.js")+r("hud.js")+r("dash.js")+r("event.js")+r("relics.js")+r("combos.js")+r("mega.js")+r("level.js")+r("extra.js")+r("talents.js")+r("treedata.js")+r("tree.js")+r("powers.js")+r("train.js")+r("stats.js")+r("fight.js")).replace("FONTURL","data:font/woff2;base64,"+base64.b64encode(open(os.path.join(D,"font.woff2"),"rb").read()).decode()).replace('"NEWGAMEDATA"',r("newgame.json"))
open(os.path.join(D,"../../mods/roguelike.js"),"w",encoding="utf8").write(s.replace("/*TEST*/",""))
if len(sys.argv)>1: open(sys.argv[1],"w",encoding="utf8").write(s.replace("/*TEST*/","window.__rl=function(c){return eval(c)};\n"))
print(len(s))
