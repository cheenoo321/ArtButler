// Portable editable project: small JSON header followed by original binary image blobs.
const PARTS_MAGIC='ARTBUTLERPARTS1\n';
function partsProjectBlob(){
 if(!active||!layers.length)throw Error('No artwork to save.');
 active.nodes=nodes;const payloads=layers.map(l=>l.file);if(referenceFile)payloads.push(referenceFile);
 const meta={format:'art-butler-parts',version:1,w:W,h:H,active:active.id,view:[z,ox,oy,angle],layers:layers.map(l=>({id:l.id,name:l.name,include:l.include,settings:l.settings,nodes:l.nodes,trace:l.trace||null})),reference:!!referenceFile,blobs:payloads.map(b=>({size:b.size,type:b.type||'image/png'}))};
 const header=new TextEncoder().encode(JSON.stringify(meta)),length=new Uint8Array(4);new DataView(length.buffer).setUint32(0,header.length,true);
 return new Blob([PARTS_MAGIC,length,header,...payloads],{type:'application/octet-stream'});
}
async function readPartsProject(file){
 const magic=new TextDecoder().decode(await file.slice(0,PARTS_MAGIC.length).arrayBuffer());if(magic!==PARTS_MAGIC)throw Error('Not an Art Butler Parts project.');
 const len=new DataView(await file.slice(PARTS_MAGIC.length,PARTS_MAGIC.length+4).arrayBuffer()).getUint32(0,true),offset=PARTS_MAGIC.length+4;if(!len||len>file.size-offset||len>128*1024*1024)throw Error('Invalid project header.');
 const m=JSON.parse(new TextDecoder().decode(await file.slice(offset,offset+len).arrayBuffer()));
 if(m.format!=='art-butler-parts'||m.version!==1||!Number.isInteger(m.w)||!Number.isInteger(m.h)||m.w<1||m.h<1||m.w*m.h>40000000||!Array.isArray(m.layers)||!m.layers.length||!Array.isArray(m.blobs)||m.blobs.length!==m.layers.length+Number(!!m.reference))throw Error('Unsupported project format.');
 const data=[];let at=offset+len;
 for(const b of m.blobs){if(!Number.isSafeInteger(b.size)||b.size<=0||at+b.size>file.size||!String(b.type).startsWith('image/'))throw Error('Invalid image data.');data.push(file.slice(at,at+b.size,b.type));at+=b.size}
 if(at!==file.size)throw Error('Project length mismatch.');
 for(const l of m.layers){if(typeof l.id!=='string'||typeof l.name!=='string'||!Array.isArray(l.nodes)||!l.settings||!Array.isArray(l.settings.marks))throw Error('Invalid layer data.');if(l.trace){const g=l.trace;if(!Array.isArray(g.paths)||!Array.isArray(g.regions)||g.paths.some(p=>!Array.isArray(p.nodes)||p.nodes.length<2||p.nodes.some(n=>['x','y','ix','iy','ox','oy'].some(k=>!Number.isFinite(n[k]))))||g.regions.some(r=>!Array.isArray(r.rings)||r.rings.some(ring=>!Array.isArray(ring)||ring.some(v=>!Number.isInteger(v)||v===0||Math.abs(v)>g.paths.length))))throw Error('Invalid vector data.')}}
 return {meta:m,data};
}
function savePartsProject(){if(!active||loading||exporting)return;try{const blob=partsProjectBlob(),name=(active.name||'artwork').replace(/[^\p{L}\p{N} _-]/gu,'_')+'.abparts';download(new File([blob],name,{type:blob.type}));say('Editable Parts project saved. Keep the .abparts file before updating.')}catch(e){say('Save failed: '+e.message)}}
async function openPartsProject(file){
 if(loading||exporting)return;if(layers.length&&!confirm('Replace the current workspace? Save your current project first if needed.'))return;
 loading=true;controls();const prevW=W,prevH=H,temp=[];let ref=null;
 try{const {meta:m,data}=await readPartsProject(file);W=m.w;H=m.h;
  for(let i=0;i<m.layers.length;i++){say('Opening layer '+(i+1)+' / '+m.layers.length+'…');const l=await createLayer(data[i],m.layers[i].name),v=m.layers[i];Object.assign(l,{id:v.id,include:!!v.include,settings:{...defaults(),...v.settings},nodes:v.nodes,trace:v.trace});temp.push(l)}
  if(m.reference){ref=await bitmap(data.at(-1));if(ref.width!==W||ref.height!==H)throw Error('Reference size mismatch.')}
  for(const l of layers)l.thumb.width=l.thumb.height=1;layers=temp;active=null;nodes=[];undo=[];redo=[];referenceVersion++;reference?.close();reference=ref;ref=null;referenceFile=m.reference?data.at(-1):null;setMode('navigate');select(layers.find(l=>l.id===m.active)||layers[0]);$('notice').style.display='none';fit();if(Array.isArray(m.view)&&m.view.length===4&&m.view.every(Number.isFinite)&&m.view[0]>0){[z,ox,oy,angle]=m.view;draw()}say('Editable Parts project reopened · '+layers.length+' layer(s).');
 }catch(e){W=prevW;H=prevH;for(const l of temp)l.thumb.width=l.thumb.height=1;ref?.close();say('Open failed: '+e.message)}finally{loading=false;controls();draw()}
}
function initPartsProject(){$('saveParts').onclick=savePartsProject;$('openParts').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)openPartsProject(file)}}
