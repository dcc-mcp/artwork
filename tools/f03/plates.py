"""Use only the reopened STL sections and decoded motion evidence."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import numpy as np
from model import REVIEW as R,PRINT
from layers import open_stl
import csv
INK='#132d46';BLUE='#2360a9';TEAL='#047868';MUTED='#4f6677';BG='#f4f6f5'
def face(px,bold=False):
    return ImageFont.truetype('msyhbd.ttc' if bold else 'msyh.ttc',px)
def text(draw,x,y,s,size=22,color=INK,bold=False):
    draw.text((x,y),s,font=face(size,bold),fill=color)
def sections():
    canvas=Image.new('RGB',(1920,1376),BG);d=ImageDraw.Draw(canvas)
    d.rectangle((0,0,1920,158),fill=INK)
    text(d,62,25,'DCC Buddy     /     F03     +     F03-Active                                    03     /     PRINT     •     UNIT  mm',22,'#adcfdf')
    text(d,60,70,'小C   双耳摆件    /    等比例截面核对',40,'white',True)
    text(d,1400,87,'蓝线为标准版      绿线为轻盈版',24,'#ceece3')
    a=open_stl(PRINT/'F03-chick.stl')[1]
    b=open_stl(PRINT/'variants/F03-Active.stl')[1]
    for j,(x,y,sc,title) in enumerate([(364,621,10.0,'A    纵截面   Y = −3.16'),(985,635,12.2,'B    腹部横截   Z = 18'),(1590,630,13,'C    耳罩横截   Z = 38.30')]):
        d.rounded_rectangle([x-288,190,x+288,1024],20,fill='white')
        text(d,x-260,211,title,26,INK,True)
        text(d,x-260,258,['穿过卷毛与头梁，底面 Z0','上为尾羽，下为鸭嘴方向','两条箭头指向压线开口'][j],20,MUTED)
        for q in range(-20,21,10):
            r=q*sc
            d.line((x+r,y-275,x+r,y+275),'#e8edf0',1)
            d.line((x-267,y+r,x+267,y+r),'#e8edf0',1)
        for k,(m,col) in enumerate([(a,BLUE),(b,TEAL)]):
            section=m.rotate((90,0,0)).slice(-3.16) if not j else m.slice(18 if j==1 else 38.3)
            for line in section.to_polygons():
                u=line[:,0]*sc+x
                v=(line[:,1]+28.6)*sc+y if not j else y-line[:,1]*sc
                poly=list(zip(u,v))
                if not k:d.polygon(poly,fill='#e3edf9')
                if not (j==2 and k):d.line(poly+[poly[0]],fill=col,width=3 if k else 5,joint='curve')
        if j==1:
            for off,w,col in [(-26,39.43026,BLUE),(25,33.51567,TEAL)]:
                y0=y+off;left=x-sc*w/2;right=x+sc*w/2
                d.line((left,y0,right,y0),col,2)
                for q in (left,right):d.line((q,y0-8,q,y0+8),col,3)
                text(d,x-42,y0-36,'%.2f'%w,21,col,True)
        if j==2:
            for side in (-1,1):
                p=(x+side*193,y+93);e=(x+side*123,y+173)
                d.line([p,e],TEAL,5)
                d.polygon([e,(e[0]+side*19,e[1]-7),(e[0]+side*4,e[1]-22)],fill=TEAL)
            text(d,x-98,y+210,'前方    −Y    ↓',24,TEAL,True)
        text(d,x-260,948,['总高 57.20   ·   底厚 5.00','腹宽比 85.00%   ·   不含底座','两版重合   ·   头部共用'][j],23,INK,True)
    d.rounded_rectangle([76,1055,1878,1290],18,fill=INK)
    for k,deg in enumerate((90,0,270)):
        im=Image.open(R/'final/standard'/f'{deg:03}.png')
        half=im.crop((960,0,1920,960))
        patch=half.crop((157,235,803,465)) if not deg else half.crop((230,235,730,465))
        patch.thumbnail((580,179),Image.Resampling.LANCZOS)
        mid=(365,985,1590)[k]
        canvas.paste(patch,(mid-patch.width//2,1061))
        text(d,mid-124,1247,['90°   右耳开口向右  →','0°     双耳朝向面中','270°   左耳开口向左  ←'][k],22,'#cce1e8')
    text(d,79,1310,'STL 截面叠线    /    图表按标注读数，非纸面量规。底部为 H.264 成片解码局部。                       工程首样   ·   未签样',22,MUTED)
    canvas.save(R/'sections.png')
def compare():
    allshots=[('legacy','原版'),('trial/standard','01   标准'),('trial/active','01   轻盈'),('second/standard','02   标准'),('second/active','02   轻盈'),('final/standard','03   标准'),('final/active','03   轻盈')]
    for page in range(4):
        sheet=Image.new('RGB',(2180,1098),INK);dr=ImageDraw.Draw(sheet)
        for i,(folder,name) in enumerate(allshots):
            x=110+295*i
            text(dr,x+20,25,name,24,'#fdf7ec' if i<5 else '#89ddda',True)
            for row in range(3):
                deg=page*90+row*30
                frame=Image.open(R/folder/f'{deg:03}.png')
                crop=frame.crop((0,0,960,960))
                y=88+row*322
                sheet.paste(crop.resize((290,290),Image.Resampling.LANCZOS),(x,y))
                if i==0:text(dr,22,y+120,f'{deg}°',25,'#fff6dc')
        text(dr,110,1049,'F03   /   96 帧成片逐 8 帧解码     ·     正交同倍率     ·     素模看结构，涂装看分区     ·     03 为本次送验模型',21,'#cadde1')
        sheet.save(R/f'compare-{page+1}.jpg',quality=94,subsampling=0)
if __name__=='__main__':sections();compare()
