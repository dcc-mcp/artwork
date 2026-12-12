// Generate the existing DCC Buddy Desktop distribution from the Desktop symbol.
import { group, save, read, system, svg, png, rect, path } from './art.mjs';
import { app, symbol, wordmark } from './identity.mjs';
import { join } from 'node:path';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';


const scratch=mkdtempSync(join(tmpdir(),'studio-kit-'));
const file=(p,b)=>{mkdirSync(join(scratch,p,'..'),{recursive:true});writeFileSync(join(scratch,p),b)};
const data=(p,b)=>{file(p,Buffer.from(b))};
const tile=app('desktop').replace('DCC-MCP Desktop','DCC Buddy');
const {ink,signal}=system.color;
const full=svg('DCC Buddy',96,96,rect(0,0,96,96,0,ink)+group(12,12,symbol('desktop','dark'),.75));
const mask=read('brand/desktop/mark-mono.svg').toString();
const font={fontFiles:[join(process.env.WINDIR||'C:/Windows','Fonts','NotoSansSC-VF.ttf')],defaultFontFamily:'Noto Sans SC',loadSystemFonts:false};
const ico=read('brand/desktop/app.ico');
for(const s of [16,20,24,32,48,64,128,256,512,1024]) file('desktop/png/icon-'+s+'.png',png(tile,s));
for(const s of [16,22,32]) for(const c of ['white','black']) file('desktop/tray/'+c+'-'+s+'.png',png(mask.replaceAll(ink,c),s));
function chunk(type,buf){
  const hdr=Buffer.alloc(8);
  hdr.write(type);
  hdr.writeUInt32BE(buf.length+8,4);
  return Buffer.concat([hdr,buf]);
}
const icns=chunk('icns',Buffer.concat([['icp4',16],['icp5',32],['icp6',64],['ic07',128],['ic08',256],['ic09',512],['ic10',1024]]
  .map(([key,size])=>chunk(key,png(tile,size)))));
file('desktop/macos/icon.icns',icns);
file('desktop/windows/icon.ico',ico);
file('web/favicon.ico',ico);
data('web/favicon.svg',tile);
for(const n of ['app-icon','app-icon-small'])data('svg/'+n+'.svg',tile);
file('press/avatar-1024.png',png(full,1024));
for(const [name,s] of [['web/maskable-192.png',192],['web/maskable-512.png',512],['web/apple-touch-icon.png',180],['mobile/ios/app-icon-1024.png',1024]])file(name,png(full,s));
for(const theme of ['light','dark','mono']){
  const src=wordmark('desktop',theme,'DCC Buddy');
  save('brand/desktop/dcc-buddy-'+theme+'.svg',src);
  data('svg/lockup-'+theme+'.svg',src);
  file('press/lockup-'+theme+'.png',png(src,1540));
  file('svg/mark-'+theme+'.svg',read('brand/desktop/mark-'+theme+'.svg'));
}
for(const locale of ['en','zh']) for(const square of [true,false]){
  const name=(square?'social-square-':'link-preview-')+locale;
  const h=square?1200:630;
  const lines=wordmark('desktop','dark','DCC Buddy').split('</title>')[1].split('</svg>')[0];
  const subtitle=locale==='en'?'A workspace for digital artists':'数字艺术家的创作工作台';
  const graphic=svg('DCC Buddy',1200,h,rect(0,0,1200,h,0,ink)+
    path('M-10 '+(h-132)+'Q270 '+(h-260)+' 584 '+(h-130)+'T1230 '+(h-152),'none',signal,4)+
    group(138,h/2-151,lines,2.1)+
    `<text x="600" y="${h/2+109}" fill="#EDF6F8" text-anchor="middle" font-family="Noto Sans SC" font-size="38">${subtitle}</text>`);
  data('svg/'+name+'.svg',graphic);
  file('press/'+name+'.png',png(graphic,1200,font));
}
const ns='xmlns:android="http://schemas.android.com/apk/res/android"';
const res='mobile/android/res/';
for(const mono of [false,true]){
  const paths=[...symbol('desktop',mono?'mono':'dark').matchAll(/<path d="([^"]+)" fill="([^"]+)"/g)];
  const nodes=paths.map(([,d,fill])=>`<path android:pathData="${d}" android:fillColor="${mono?'#000000':fill}"/>`).join('\n');
  data(res+'drawable/brand_'+(mono?'monochrome':'foreground')+'.xml',
    `<vector ${ns} android:width="108dp" android:height="108dp" android:viewportWidth="144" android:viewportHeight="144"><group android:translateX="24" android:translateY="24">${nodes}</group></vector>`);
  data(res+'mipmap-anydpi-v'+(mono?'33':'26')+'/brand_launcher.xml',
    `<adaptive-icon ${ns}><background android:drawable="@color/studio_ground"/><foreground android:drawable="@drawable/brand_foreground"/>${mono?'<monochrome android:drawable="@drawable/brand_monochrome"/>':''}</adaptive-icon>`);
}
data(res+'values/studio.xml','<resources><color name="studio_ground">'+ink+'</color></resources>');
data('README.md','# DCC Buddy / Desktop\n\nDCC-MCP artwork '+system.version+'. Review kit. Desktop symbol with the shipping edition name. Do not use the server or client icon as a replacement. Test OS masks before distribution. Social SVG uses Noto Sans SC, use the supplied raster if unavailable.\n');
const archive=join(scratch,'..',scratch.split(/[\\/]/).at(-1)+'.zip');
execFileSync('uv',['run','--no-project','--python','3.12','python','-c',
  'import pathlib,zipfile,sys; root=pathlib.Path(sys.argv[1]); z=zipfile.ZipFile(sys.argv[2],"w"); [z.writestr(zipfile.ZipInfo(p.relative_to(root).as_posix()),p.read_bytes(),compress_type=8) for p in sorted(root.rglob("*")) if p.is_file()]; z.close()',scratch,archive]);
save('brand/desktop/kit.zip',readFileSync(archive));

console.log(scratch);
