// A read-only contract check for either consumer. Import only after verifying local bytes.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [dir] = process.argv.slice(2);
if (!dir) throw new Error('Usage: node tools/hosts/verify.mjs <Studio or consumer conversation directory>');
const studio = new URL('../../studio/ui/hosts/', import.meta.url);
const read = async path => (await readFile(path, 'utf8')).replaceAll('\r\n','\n');
const manifest = JSON.parse(await read(new URL('manifest.json', studio)));
for (const file of ['HostTheme.ts','host.css']) {
  const input = await read(resolve(dir,file));
  assert.equal(createHash('sha256').update(input).digest('hex'), manifest.files[file], file+' differs from the Studio snapshot');
}
const {hostTheme,hostPolicy,hostSubmitMode,nativeHostStyle,hostComposerKey,hostFields} = await import(pathToFileURL(resolve(dir,'HostTheme.ts')).href);
const {hosts} = JSON.parse(await read(new URL('profiles.json', studio)));
const identities = JSON.parse(await read(new URL('assistants.json', studio)));
for (const p of hosts) {
  const {id,style,density,surface,input} = hostTheme(p.id);
  assert.deepEqual([id,density,surface,input],[p.id,p.density,p.surface,p.input]);
  for (const alias of [p.name,...p.aliases]) assert.equal(hostTheme(alias).id,id,alias);
  for (const mode of ['dark','light']) {
    for (const [key,value] of Object.entries(p[mode])) assert.equal(style['--dcc-host-'+mode+'-'+key],value,id);
  }
  const policy = hostPolicy(p.id);
  assert.equal(policy.focus,p.focus);
  assert.equal(policy.defaultProfile, identities[id].profile);
  assert.equal(policy.specialty, identities[id].specialty);
  for (const mode of ['enter','ctrlEnter']) {
    const effective = hostSubmitMode(policy,mode);
    assert.ok(!p.reserve.includes(effective === 'enter' ? 'Enter' : 'Ctrl+Enter'), id);
    assert.equal(hostComposerKey({key:'Enter',ctrlKey:effective==='ctrlEnter'},mode,id),'send');
  }
  for (const dpi of [96,120,144,192]) {
    const style = nativeHostStyle({id,dpi,fontSize:14*dpi/96,fontSizeUnit:'device-px'});
    assert.equal(style['--dcc-native-type'],'14px');
    assert.equal(nativeHostStyle({id,dpi,fontSize:14})['--dcc-native-type'],'14px');
  }
  assert.equal(hostComposerKey({key:'Escape'},policy.submitMode,id), p.reserve.includes('Escape') ? undefined : 'return');
  assert.equal(hostComposerKey({key:'Enter',isComposing:true},policy.submitMode),undefined);
  assert.equal(hostComposerKey({key:'Enter',ctrlKey:policy.submitMode==='ctrlEnter'},policy.submitMode),'send');
  for (const key of p.reserve.filter(key=>key!=='Enter'&&key!=='Escape')) assert.equal(hostComposerKey({key},policy.submitMode),undefined);
}
for (const unknown of [undefined,'desktop','browser','constructor','Maya in a prompt']) assert.equal(hostTheme(unknown),undefined);
assert.deepEqual(nativeHostStyle({id:'maya',colors:{text:'url(private)'}}),{});
assert.deepEqual(hostFields({id:'maya',fields:[{label:'RX',value:'0',extra:'private'}]}),[{label:'RX',value:'0'}]);
console.log('Verified exact Studio files and behavior for',hosts.length,'host products.');
