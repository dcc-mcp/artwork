# /// script
# requires-python = ">=3.11"
# dependencies = ["reportlab==5.1.3", "svglib==2.5.0", "pillow==13.0.0", "pypdf>=6"]
# ///
"""Typeset the Chinese art direction and shop books and convert true-size patterns."""
import json
import os
import subprocess
from tempfile import TemporaryDirectory
from pathlib import Path
import extra_pages as plates

from PIL import Image
from pypdf import PdfReader
from reportlab.graphics import renderPDF
from reportlab.lib.colors import HexColor
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from svglib.svglib import svg2rlg

ROOT=Path(__file__).resolve().parents[1]
S=ROOT/'studio'
SYS=json.loads((S/'system.json').read_text(encoding='utf8'))
OUT=ROOT/'output/pdf'
OUT.mkdir(exist_ok=True,parents=True)
font_path=Path(os.environ.get('ART_FONTS','C:/Windows/Fonts'))
for name,file in [('regular','msyh.ttc'),('heavy','msyhbd.ttc')]:
    fonts.registerFont(TTFont(name,str(font_path/file),subfontIndex=0))
W,H=1152,720
navy,cyan,cream='#102544','#16B9E6','#FFFAF0'
muted,teal='#46617B','#046984'
white='#FFFFFF'

def box(x,y,w,h,col):
    c.setFillColor(HexColor(col))
    c.rect(x,H-y-h,w,h,fill=1,stroke=0)

def txt(x,y,text,size=16,color=navy,font='regular',limit=None):
    width=fonts.stringWidth(text,font,size)
    assert width <= (limit if limit is not None else W-x-16)+.1,(text,width,limit)
    c.setFont(font,size)
    c.setFillColor(HexColor(color))
    c.drawString(x,H-y,text)

def art(file,x,y,w,h):
    # Retain alpha and UI text. Only the full-bleed illustrations use JPEG encoding.
    if (file.startswith(('art/sources/','portraits/sources/')) and Path(file).stem not in ('l','x')) or file.startswith(('production/models/','production/maya/','ui/hosts/proofs/','specialists/','wardrobe/','merch/review/')):
        with TemporaryDirectory() as tmp:
            jpg=Path(tmp)/'page.jpg'
            subprocess.run(['magick',str(S/file),'-resize','1920x1600>','-sampling-factor','4:4:4','-quality','92',str(jpg)],check=True)
            im=ImageReader(str(jpg))
    else:
        im=ImageReader(str(S/file))
    iw,ih=im.getSize()
    scale=min(w/iw,h/ih)
    iw,ih=iw*scale,ih*scale
    c.drawImage(im,x+(w-iw)/2,H-y-(h+ih)/2,iw,ih,mask='auto')

def start(path,title):
    global c
    c=Canvas(str(path),pagesize=(W,H),invariant=1,pageCompression=1)
    c.setTitle(title)
    c.setAuthor('DCC-MCP / Artwork')

def page(section,title,dark=False):
    global fg,sub,accent
    fg,sub,accent=(white,'#BFD2E2','#7EE1F4') if dark else (navy,muted,teal)
    box(0,0,W,H,navy if dark else cream)
    n=c.getPageNumber()
    name=f'p{n}'
    c.bookmarkPage(name)
    c.addOutlineEntry(title,name,0)
    txt(48,42,'DCC Buddy    /    '+section,13,accent,'Helvetica-Bold')
    txt(48,99,title,34,fg,'heavy')
    txt(985,42,'DESIGN   /   R4',12,sub,'Helvetica-Bold')
    box(48,670,1056,1,'#395573' if dark else '#CDDBDA')
    txt(48,695,'DCC-MCP    /    2026.12     +     '+SYS['version'],11,sub,'Helvetica-Bold')
    txt(1040,696,f'{n:02d}   /   CN',12,sub,'Helvetica-Bold')

def note(x,y,title,lines,w=318):
    txt(x,y,title,20,accent,'heavy',w)
    for i,t in enumerate(lines):
        txt(x,y+33+24*i,t,15,fg,'regular',w)

def feature(group,title,file,notes,caption,dark=False):
    page(group,title,dark)
    art(file,48,133,706,436)
    for i,(head,lines) in enumerate(notes):
        note(790,168+158*i,head,lines)
    txt(48,618,caption,15,sub,'regular',705)
    c.showPage()

def proof(group,title,file,caption):
    page(group,title)
    art('proofs/'+file+'.png',40,115,1072,507)
    txt(48,646,caption,15,sub)
    c.showPage()

def intro():
    box(0,0,W,H,navy)
    art('art/sources/cover.png',0,0,W,648)
    txt(39,694,'DCC Buddy',25,cream,'heavy')
    txt(235,692,'小L、小X、小C  /  角色、产品与衍生设计手册',17,cream)
    txt(858,692,'DCC-MCP     /     STUDIO     01',15,cyan,'Helvetica-Bold')
    c.showPage()
    page('01    /    CHARACTERS','两个搭档，四个叫法')
    for i,(p,lines) in enumerate([
        ('小L   /   方糖',['他习惯先把问题拆成可以试的小步骤。','蓝色挑染呼应方体切面，方拉链像一枚键帽。','“我先跑一遍，看看哪一帧卡住了。”']),
        ('小X   /   折角团',['她先找画面里的重心，再动手改线条。','额前的奶白挑染、折签和信封袋一直保留。','“翅尖再轻一点，风就进来了。”'])]):
        x=48+540*i
        box(x,132,514,348,'#E0EFF9' if not i else '#F9E6D8')
        art('art/sources/'+('x' if i else 'l')+'.png',x+30,144,280,322)
        art('pets/'+('fold' if i else 'classic')+'/work.png',x+303,264,174,174)
        note(x,520,p,lines,510)
    c.showPage()
    feature('01    /    ACTING','用眼神和手势讲清楚情绪','art/sources/faces.png',[
        ('先读表情',['从左到右依次是平静、专注、惊讶、','担心和大笑。眉眼先变，嘴慢两帧。']),
        ('两种节奏',['小L先停顿，再快速连敲。小X先看','轮廓，手腕顺着一条长弧落笔。']),
        ('保持识别',['金冠只随小L。小X的折签在角色左侧，','正面朝向观众右侧。翻身要重画。'])],
        '先用黑白缩略图看动作，再检查色彩。情绪无需通过整张脸换色来表达。')
    feature('01    /    MODEL SHEET','动画人形的四个方向','art/sources/turn.png',[
        ('定比例',['两人都约两头身，鞋底共线。冠饰不计','身高。小L夹克收腰，小X罩衫向外展开。']),
        ('换形',['程序方块收进键盘，小L从蓝色方体里','站起。小X用折签展开速写本，再入画。']),
        ('建模校正',['先对齐眼线、肩点和脚底。保持袖口、','衣摆和口袋的位置。侧视图仅供造型参考。'])],
        '卡通线稿决定人物表演。立体转面用于检查体积，衣扣以三枚为准。')
    plates.crew(feature,proof)
    feature('02    /    COSTUMES','雨后邮局  /  角色换装','wardrobe/rain/limited.png',[
        ('团团',['荷叶帽沿留出折签。雨披和邮袋分层，','检查投信时手臂能否越过背带。']),
        ('方糖',['保留方眼与方形轮廓，安全帽和信件','用不同明度分开。']),
        ('小C',['轻盈版仍有圆腹，雨帽避开双耳罩。','服装只改变外观，不改变任务权限。'])],
        '限定造型概念稿。实物开版、纸样与许可另审，不新增报价款号。')
    proof('02    /    COMPANIONS','桌宠与常用 DCC 工具','pets','小尺寸保留可识别的脸和动作。软件名由文字说明，图形描绘工作内容。')
    proof('02    /    COMPANIONS','同一对搭档的八种工作','workflows','用中间的道具讲清楚操作。新增宿主只替换操作图，不给角色加厂商标记。')
    proof('03    /    IDENTITY','从总品牌到产品入口','identity','Desktop 用取景框和折起的底边，Buddy 的对话框里是一方一圆两只眼睛。总标把一枚关键帧放入 D 的留白。')

def palette():
    page('03    /    UI TOKENS','工作界面安静，故事画面有温度')
    for j,(mode,t) in enumerate(SYS['theme'].items()):
        x=48+542*j
        box(x,135,514,293,t['panel'])
        txt(x+24,177,'浅色界面' if not j else '深色界面',20,t['text'],'heavy')
        for k,key in enumerate(['text','secondary','action','success','warning','danger']):
            xx=x+25+158*(k%3)
            y=204+100*(k//3)
            box(xx,y,142,32,t[key])
            txt(xx,y+54,key,14,t['text'],'Helvetica-Bold')
            txt(xx,y+74,t[key],13,t['secondary'],'Helvetica')
    note(48,484,'产品面积建议  80 / 15 / 5',['80% 背景与面板，15% 文字和结构，5% 强调。','一屏一个主操作。成功、警示和失败同时给出文字。','摄影、视口和用户作品不计入面积。'],502)
    note(590,484,'剧场面积建议  60 / 30 / 10',['60% 环境，30% 主角，10% 关键道具和高光。','深蓝舞台衬暖光，金色指向故事线索。','产品的状态色不随镜头或软件主题改变。'],510)
    c.showPage()
    for mode in ['dark','light']:
        feature('04    /    DESKTOP','审阅镜头  /  '+('深色' if mode=='dark' else '浅色'),'proofs/desktop-'+mode+'.png',[
            ('先看作品',['左栏找镜头，中间看帧，右侧确认版本。','角色只在建议和身份位置出现。']),
            ('不打断创作',['默认不占用视口焦点，抓图或真人接管','时隐藏叠层。关闭动效后仍保留文字反馈。']),
            ('可以撤回',['在预览上显示帧号和版本。审批失败时','保留意见，给出重试和返回版本列表。'])],
            '界面设计稿，示例数据。'+('  ·  夜间审片' if mode=='dark' else '  ·  日间管理'),mode=='dark')

    proof('04    /    DESKTOP','双端对话和图片布局','conversation','同一份回复与图库组件在桌面和宿主内复用，图稿显示两列并排、完整比例和键盘入口。')
    proof('04    /    DESKTOP','宿主面板与恢复路径','panels','窄面板把对象和结果放在首屏，显示当前状态、主要操作和退出方式。')
    feature('04    /    MOTION','二维动效  /  从对话头像到工具执行','portraits/proof.png',[
        ('对话',['思考、检索、普通命令、等待和回应','始终显示人物。历史消息保持静态。']),
        ('工具',['当前会话真实执行 MCP 或 CUA 时换宠。','工具完成、取消和断开时及时收回。']),
        ('动作',['每段两秒，共 120 格。按时间取帧。','失败和成功只播一次。低动态模式','保留静态表情和状态文字。'])],
        '图集为 60 Hz 取样。实际显示帧率由宿主和设备决定。')
    motion_page()
    for tag,title,file,desc in [
        ('VIEWPORT','视口旁的助理','01-viewport','Maya 保留通道盒的紧凑排布。Blender 采用属性区和修改器习惯。'),
        ('NODES','节点编辑器里的焦点','02-nodes','在可编辑区域处理输入法和回车。离开面板后把焦点交还宿主。'),
        ('ENGINES','从场景树到属性面板','04-engines','按引擎自己的区域、停靠和选择方式安排主操作。'),
        ('TIMELINE','让时间线和预览保有空间','05-timeline','窄屏优先保留时间码、当前任务和恢复入口。')]:
        page('04    /    '+tag,title)
        art('ui/hosts/proofs/'+file+'.png',42,119,1068,491)
        txt(48,648,desc+'  宿主交互设计示意。',15,sub)
        c.showPage()

def reading_pages():
    feature('04    /    MAYA','同一条回复，装进 Maya 侧栏','ui/reading/maya.png',[
        ('沿用宿主',['只读样例，使用真实 Maya 视口。','保留工具栏、时间轴与停靠区。']),
        ('按可用空间排版',['物理宽度 748 px，系统缩放 200%。','阅读区按 374 个逻辑像素重排。']),
        ('看图与对话',['参考图横滑，单图按比例显示。','点带图标的文字可直接打开图片。'])],
        'Maya 2026.3.4 / Qt 6.5.3 / DCC Buddy 开发包。截图中的对话为本地演示。')
    page('04    /    READING','从正文到第 3 张图')
    for i,(asset,label) in enumerate([
            ('narrow','01   正文中的图片入口'),('link','02   直达第 3 张'),
            ('next','03   向后翻一张'),('return','04   关闭，回到原位')]):
        x=48+266*i
        art('ui/reading/'+asset+'.png',x,133,245,407)
        txt(x,570,label,16,navy,'heavy',248)
    txt(48,633,'同一窗口的四次核验。约 220 个逻辑像素宽，图片标题和操作栏分行。只有当前回复已发布的图片可以打开。',15,muted)
    c.showPage()
    page('04    /    MEDIA','参考图和作品图，各自怎样显示')
    for i,(asset,label,explanation) in enumerate([
            ('rail','浏览参考图','统一高度，保留横竖比例。'),
            ('collapsed','折起查看记录','行内代码可断行，保留原文。'),
            ('dock-result','返回作品','完整显示画面，图名在下方。')]):
        x=48+357*i
        art('ui/reading/'+asset+'.png',x,134,335,379)
        txt(x,557,label,19,navy,'heavy',324)
        txt(x,596,explanation,15,muted,'regular',324)
    c.showPage()


def motion_page():
    page('04    /    CEL','三位搭档  /  从二维图集读动作')
    cols=[('idle','待机'),('thinking','思考'),('searching','检索'),('executing','普通执行'),
          ('waiting','等待'),('speaking','回应'),('success','成功'),('failed','失败'),
          ('mcp','MCP'),('cua','CUA')]
    for k,(_,label) in enumerate(cols):
        txt(141+96*k,154,label,15,accent,'heavy',86)
    for j,key in enumerate(('classic','fold','chick')):
        y=177+125*j
        box(48,y,1056,108,white if j!=1 else navy)
        txt(66,y+60,SYS['profiles'][key]['person'],19,navy if j!=1 else white,'heavy',60)
        for k,(state,_) in enumerate(cols):
            with Image.open(S/'portraits/motion'/key/(state+'.webp')) as sheet:
                assert sheet.size==(1536,1280)
                i=119 if state in ('success','failed') else 42
                x0,y0=i%12*128,i//12*128
                tile=sheet.crop((x0,y0,x0+128,y0+128))
                c.drawImage(ImageReader(tile),128+96*k,H-y-101,96,96,mask='auto')
    txt(48,589,'30 套透明 WebP。按行读 12 列 × 10 行，每格 128 px。上图取第 42 格，成功与失败取第 119 格，从 0 计。',15,sub)
    txt(48,625,'最后两列仅作外观对照。历史消息和减弱动效使用静态图。界面示意不作为宿主调用或性能证明。',15,sub)
    c.showPage()

def theater():
    for title,slug,notes,caption in [
        ('第一集《纸鹤试飞》  /  绑定','rig',[
         ('01   起稿   0–4 秒',['小X画了一只翅膀不对称的纸鹤。','小L把她的线稿接到三点连杆上。']),
         ('02   试翼   4–8 秒',['第一下，右翅穿过纸面。小L停在第 48 帧，','小X用控制环换了一个支点。']),
         ('验收动作',['关掉控制器，剪影仍读得出折翼、展开、','回弹。依次检查中立位、极限位和复位。'])],
         'Maya 绑定工作流意向。紫色骨链、青色控制器、琥珀色当前手柄分层管理。'),
        ('第一集《纸鹤试飞》  /  粒子','fx',[
         ('03   点灯   8–12 秒',['小X倾斜星灯，粒子沿铅笔画过的弧线','向上走。小L用胶片盘控制节奏。']),
         ('04   起飞   12–16 秒',['纸鹤逆风抬头，右翼抖了一下才跟上。','最后一颗光点落回小L的回车键。']),
         ('保留表演空间',['灯口、轨迹、成形分三拍。粒子单独输出，','不盖住眼睛、手指和纸鹤轮廓。'])],
         'Houdini 特效意向。锁定随机种子，单独交付主体、粒子、遮罩与预览。'),
        ('同一个故事，换成二维动画','cel',[
         ('镜头',['改用低机位，让纸鹤从头顶掠过。','前景翅膀可以出框，主角视线必须相交。']),
         ('重画和借用',['保留发形、冠、折签、配色与关键事件。','二创可以改线条、纸纹、道具与镜头节奏。']),
         ('对白',['小L：“这回，两边同时动了。”','小X：“留那一下抖动吧，它在学飞。”'])],
         '原创二维方向。展翅瞬间切到低视点，保留金色弧线作为衔接。'),
        ('角色换装，能力跟随道具','gear',[
         ('绑定师',['连杆修好关节，控制环改变角度。背包','挂在背部，线轴固定在腰侧。']),
         ('放映师',['星灯照出隐线，胶片回放最近一次动作。','罩衣压住肩带，不盖住脸与胸前识别点。']),
         ('交换装备',['男女主都能完成整关。交换工具时保持','握点、触发距离和碰撞高度一致。'])],
         '两套装备，两种穿法。关卡内主角换装不改变角色名、性别或工种权限。'),
        ('游戏试关  /  让纸鹤变成桥','level',[
         ('教学',['左侧试连杆，摆正关节后桥面放平。','先给清晰的桥面剪影，再开放通行。']),
         ('选择',['主路可直接走到星灯。折翼抬高时可选','跳到上层取胶片，能原路返回。']),
         ('恢复',['跌落回到最近的安全台，不清掉已解锁的','机关。出口有光，不用颜色单独提示方向。'])],
         '关卡氛围稿。精确平台与跳跃距离见 production/episode.json。'),
        ('真人衍生只作站位参考','live',[
         ('取景',['中近景双人同框，小L在左、小X在右，','桌面纸鹤居中。分开视线与道具轮廓。']),
         ('服装',['金冠缩成领针。小X保留折签、浅色发束','与绗缝细节，避免整套复制卡通头身。']),
         ('使用范围',['只供衍生短视频前期讨论。主线、头像、','表情包和包装继续使用卡通设定。'])],
         '虚构成人的生成式概念图，不对应演员或真人选角。')]:
        feature('05    /    PAPER THEATRE',title,'art/sources/'+slug+'.png',notes,caption,slug in ('rig','fx','cel','level'))

def merch_intro():
    feature('07    /    OBJECTS','把两种轮廓带到桌面上','art/sources/goods.png',[
        ('P01 / P02   毛绒',['小L的冠改为缝入式软片，小X的折签','贴缝固定。眼睛与方扣都用绣线表达。']),
        ('M 与 K   平面制品',['冰箱贴直径 58 mm，挂件为 50 × 58 mm','椭圆。套色与白墨以分层矢量图为准。']),
        ('F01–03   打印',['摆件采用连体造型。金冠、折签和球爪','都与主体连在一起，不留悬空小件。'])],
        '概念效果图。尺寸、表情、工艺和结构以各款工程文件及签样为准。')
    feature('07    /    ADDITIVE','打印样件  /  P1 原稿对照','proofs/printed.png',[
        ('F01   方糖',['宽 54，深 44.28，高 60 mm。','金冠落在顶部，脸部保留眉、眼与嘴形。']),
        ('F02   折角团',['宽 54，深 44.28，高 49.84 mm。','方扣在正面右上。底座宽度与方糖相同。']),
        ('交样',['F03 小C深 46.39，高 57.2 mm。','检查支撑痕和底座平稳度后再上色。'])],
        '早期三件组图供比例对照。旧单耳图不作新版签样依据，双耳方向见下页。')

    if (S/'merch/review/f03/pair.png').is_file():
        feature('07    /    F03','男生小C  /  标准件与轻盈验证件','merch/review/f03/pair.png',[
            ('F03 标准件',['默认保留圆腹。双耳压线开口朝鸭嘴，','正面看两道弧的缺口相向。']),
            ('F03-Active',['仅作体型对照。两款底座相同，','在离底 18 mm 处比腹宽，约为 85%。']),
            ('分开记录',['沿用 40 款基础报价。验证件另记样号。','不按外包尺寸缩放，不加贴字。'])],
            '离线涂装示意，非实物样。见 merch/review/f03/FACTORY.md。两款均待工艺验证及签样。')
    else:
        feature('07    /    F03','小C  /  双耳方向待对版','wardrobe/xiaoc/direction-study.png',[
            ('正面',['屏幕左侧开口向右，右侧开口向左。','侧视开口朝鸭嘴。']),
            ('工艺',['弧线沿壳缘压出，颜色随装扮调整。','勿外贴高亮字母。']),
            ('待核对',['未附双款工程页。旧单耳件不可代签。','轻盈造型不增加基础款号。'])],
            '方向参考图，压线厚度以复核后的工程件为准。')

def factory():
    start(S/'merch/specification.pdf','DCC Buddy  /  工厂首样单 P1')
    merch_intro()
    plates.merch(feature,page,art,txt,note,c)
    page('FACTORY    /    P1','编号 03–10  /  双片印花抱枕')
    for i in range(8):
        x=48+(i%4)*268
        y=139+(i//4)*206
        key=list(SYS['profiles'])[i+2]
        art('pets/'+key+'/idle.png',x+53,y,137,137)
        txt(x+40,y+172,f"P{i+3:02d}   "+SYS['profiles'][key]['pet'],16)
    txt(48,574,'前片使用对应印稿，后片同底色。印后居中裁切，净直径 138，裁片直径 150，含单侧 6 mm 缝份。',16)
    txt(48,611,'双片正面相对车合，底留 45 mm 返口，填棉后暗缝。每款首样 1 件。P03 按印稿对中，试印后检查绒面上两道细弧是否清晰。',16)
    c.showPage()
    for title,rows in [
        ('首样单  /  毛绒与刺绣',[
        ('成品方向','两款均为短绒立体靠垫式公仔，首样各 1 件。目标约 15 cm，按未填充缝线制版，回报填充后的三向尺寸。'),
        ('面料','1.5–2 mm 短毛绒，建议 240–280 g/m²。聚酯纤维填充。面背顺毛向下。配色从实物色卡选样。'),
        ('P01 方糖','青色正背片，钴蓝围条。A/B 净 140 × 122，R30。C 净 236.248 × 78 两片。金冠两片软毡贴合，底边埋 5。'),
        ('P02 折角团','奶白正背片及围条。A/B 净直径 138。C 净 216.77 × 72 两片。签条净 34 × 14，正青背蓝，方扣绣 8 × 8。'),
        ('车缝','单位 mm。A–D 含 6 缝份，围条短边相接。对齐上、侧、下中心。后片下缘留 50 返口。球爪四片两两车合、填棉、暗缝。'),
        ('定位','按 A 片十字固定球爪。先绣脸再拼片。折签沿定位框贴缝，章角朝正面右上。绣花厂按面料打版出针带及绣样。'),
        ('验样','建议同批外形尺寸相对签样 ±5 mm，五官中心 ±2 mm。目检漏绣、拼缝歪斜、露棉与左右倒置。')]),
        ('首样单  /  冰箱贴与挂件',[
        ('M01–10','58 mm 圆形，0.8 mm 整片柔性磁片背材，印刷面哑膜。正面文件 62 × 62，每侧出血 2。禁用散装小磁粒。'),
        ('K01–10','3 mm 透明亚克力，椭圆成品 50 × 58。中心孔直径 3.5，孔心距成品顶端 5。配 25 mm 银色开口圈与连接环。'),
        ('图层','所有文件以左上角和相同页面框对位。PRINT 正读，CutContour 洋红仅切割。K 白墨专版以黑示印，较彩图内缩 0.2。'),
        ('背印','K 背面 UV 印刷时，制版端将彩稿和白墨一并镜像一次，先彩后白。正面看折签在右。小C双耳开口相向。刀线不入印，透明边保留。'),
        ('颜色','sRGB 交付。供应商按实际设备和材料转换并回传色样。同款同时送印刷样和套准放大图，不按屏幕直接定色。'),
        ('验样','建议轮廓 ±0.3 mm，套印偏差 ≤0.2 mm。边缘无毛刺，挂圈可自由转动。磁贴竖挂 24 小时无滑移或翘边。'),
        ('首样数量','每个 SKU 1 件，先报材料、工艺、起订量、交期和打样费用。替代材料需标明差异。')]),
        ('首样单  /  打印与放行',[
        ('模型','STL 按 mm 导入，比例 100%。F01–03 摆件正面朝负 Y，F04–10 浮雕章图案朝正 Z。平底或平背在 Z=0。'),
        ('试制','建议先做哑光浅色树脂样，0.05 mm 层高起试。由工厂按机台安排方向和支撑，接点避开脸与徽记。'),
        ('检查','切片预览核对冠、折签、眼部、爪下和底面。未经确认不抽壳、不缩放。高度及宽度建议 ±0.5 mm。'),
        ('表面','清除支撑痕及残料，检查翘曲、开裂、摇晃和尖角。供应商提供工艺记录、材料资料和样件照片。'),
        ('适用范围','本包只用于工程打样。未定销售地区与目标年龄。量产前须确认用途、材料、磁性件、连接强度、标识与适用检测。'),
        ('样件确认','样号 ____________________      实测 ____________________       色样 ____________________       修改项 ____________________'),
        ('签样记录','供应商 __________________      项目方 __________________       日期 ____________________       结论 ______________________')])]:
        page('FACTORY    /    P1',title)
        for j,(a,b) in enumerate(rows):
            y=157+j*72
            box(48,y-24,1056,1,'#D1DCD9')
            txt(48,y+11,a,15,accent,'heavy',137)
            txt(195,y+11,b,13.6,fg,'regular',908)
        c.showPage()
    c.save()
    for f in sorted((S/'merch/plush').glob('*pattern.svg')):
        drawing=svg2rlg(str(f))
        assert abs(drawing.width/mm-420)<.01 and abs(drawing.height/mm-297)<.01
        pdf=Canvas(str(f.with_suffix('.pdf')),pagesize=(drawing.width,drawing.height),invariant=1)
        renderPDF.draw(drawing,pdf,0,0)
        pdf.showPage()
        pdf.save()

if __name__=='__main__':
    path=OUT/'DCC-MCP-Studio.pdf'
    start(path,'DCC Buddy  /  三位搭档与七位工匠')
    intro()
    plates.type_pages(feature,page,art,txt,note,c)
    palette()
    reading_pages()
    plates.production(feature)
    plates.orbit(feature,proof)
    theater()
    plates.chat(feature)
    merch_intro()
    plates.merch(feature,page,art,txt,note,c)
    c.save()
    factory()
    reader=PdfReader(path)
    assert 'DCC Buddy' in reader.pages[0].extract_text()
    print(len(reader.pages),'pages',path)
