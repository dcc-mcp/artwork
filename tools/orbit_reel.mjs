// Combine matching decoded frames into a single six-chapter technical reel.
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { base, group, png, rect, svg, oval } from './art.mjs';
import { symbol } from './identity.mjs';
const theatre=resolve(process.argv[2],'docs/showcase/voxy-crane-theatre');
const scratch=mkdtempSync(join(tmpdir(),'studio-reel-'));
const delivery=resolve(base,'../output/kits');
mkdirSync(delivery,{recursive:true});
const item=(path,heading,detail)=>({path,heading,detail});
const chapters=[
  item(join(base,'production/review/heroes_REV.mp4'),'L + X    /    Character profiles','Hair volume, eye projection and sleeve clearance'),
  item(join(base,'production/review/pm_REV.mp4'),'PM    /    Prop construction','Clock back, glass supports, calendar stand and purse seam'),
  item(join(theatre,'qa/REV/cast.mp4'),'Voxy    /    Companions','Crown, folded tab, headset and paper crane'),
  item(join(theatre,'qa/REV/stage.mp4'),'Theatre    /    Stage orbit','Sidewalls, canopy and reverse panel. Each stage is framed to its own bounds.'),
  item(join(base,'merch/review/REV/figures.mp4'),'F01 - F03    /    Desk figures','Curved crown, seamless seed, duck tail and headband'),
  item(join(base,'merch/review/REV/medals.mp4'),'F04 - F10    /    Relief depth','Rim roll, raised linework and flat mounting face'),
];
const run=(...args)=>execFileSync('ffmpeg',['-loglevel','error','-y','-filter_complex_threads','3',...args],{windowsHide:true});
const ink='#102544',blue='#93E6F9';
const txt=(x,y,msg,size,fill='white',weight=false)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="Buddy Ink${weight?' Display':''}">${msg}</text>`;
const inputs=[];
for(const [i,c] of chapters.entries()){
  const sec=i<4?6:4;
  const label=rect(0,0,1920,1080,0,ink)+group(60,28,symbol('family','dark'),.64)+txt(137,73,'DCC-MCP     /     360   REVIEW',28,blue)+
    txt(1690,73,'0'+(i+1)+'   /   06',31,blue)+txt(64,164,c.heading,56,'white',true)+
    txt(64,246,'01    BEFORE',27,'#FFA589',true)+txt(979,246,'02    AFTER',27,blue,true)+
    rect(62,278,880,495,4,'#16273A')+rect(978,278,880,495,4,'#16273A')+
    txt(64,867,c.detail,30,'#E0F2F8')+rect(64,924,1792,2,0,'#61778D')+
    Array.from({length:13},(_,n)=>oval(64+n*149.3,925,5,5,blue)+txt(n===12?1800:64+n*149.3,990,String(n*30),23,blue)).join('');
  const bg=join(scratch,'bg.png');
  writeFileSync(bg,png(svg('Review',1920,1080,label),1920,{loadSystemFonts:false,
    fontFiles:['BuddyInk','BuddyInkDisplay'].map(s=>join(base,'font',s+'.ttf'))}));
  const clip=join(scratch,i+'.mp4');
  const filter=[0,1].map(n=>'['+n+':v]fps=24,scale=880:494:force_original_aspect_ratio=decrease,setsar=1[a'+n+']').join(';')+
    ';[2:v][a0]overlay=x=62:y=526-h/2:shortest=1[l];[l][a1]overlay=x=978:y=526-h/2:shortest=1[full];'+
    'color=c=0xFFCE4B:size=18x24:rate=24[c];[full][c]overlay=x=55+1792*t/'+sec+':y=913:shortest=1';
  run('-i',c.path.replace('REV','before'),'-i',c.path.replace('REV','after'),'-loop','1','-framerate','24','-i',bg,
    '-filter_complex',filter,'-frames:v',String(sec*24),'-c:v','libx264','-threads','4','-crf','16','-pix_fmt','yuv420p','-an',clip);
  inputs.push("file '"+i+".mp4'");
}
const list=join(scratch,'reel.txt');
writeFileSync(list,inputs.join('\n'));
const dest=join(delivery,'07-360-Review.mp4');
run('-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',dest);
console.log(execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height,duration,nb_frames','-of','csv=p=0',dest],{encoding:'utf8'}));
