import { validateProject, uid, VERSION, now } from './domain.js';
import { validateAIRecords } from './ai.js';
export let libraryPromise;
export function loadLibraries(){
  if(globalThis.JSZip&&globalThis.pptxgen)return Promise.resolve();
  if(!libraryPromise)libraryPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL('./vendor/export-libs.js',import.meta.url).href;s.onload=()=>globalThis.JSZip&&globalThis.pptxgen?resolve():reject(Error('Export components unavailable'));s.onerror=()=>{libraryPromise=null;reject(Error('Не удалось загрузить компоненты экспорта / Could not load export components'));};document.head.append(s);});return libraryPromise;
}
export function dataBytes(url){return Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0));}
export function bytesData(bytes,type){let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return `data:${type};base64,${btoa(binary)}`;}
export async function sha256(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');}
export async function exportArchive(project){
  validateProject(project);validateAIRecords(project);await loadLibraries();const zip=new JSZip(),data=structuredClone(project),files=[];delete data._rev;delete data.deletedAt;
  async function add(name,bytes,type){const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);zip.file(name,b);files.push({path:name,size:b.length,sha256:await sha256(b),type});}
  for(const m of data.materials){const original=project.materials.find(x=>x.id===m.id);const dir=`assets/${m.id}`;await add(`${dir}/original`,await original.fileBlob.arrayBuffer(),m.mime);await add(`${dir}/preview.png`,dataBytes(m.thumbnail),'image/png');await add(`${dir}/report.jpg`,dataBytes(m.reportImage),'image/jpeg');m.assetPath=dir;delete m.fileBlob;delete m.thumbnail;delete m.reportImage;}
  await add('project.json',new TextEncoder().encode(JSON.stringify(data)),'application/json');
  zip.file('manifest.json',JSON.stringify({format:'identity-atlas',schemaVersion:1,appVersion:VERSION,createdAt:now(),files},null,2));
  return new Blob([await zip.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:3}})],{type:'application/zip'});
}
export async function importArchive(file){
  if(file.size>150*1024*1024)throw Error('Архив больше 150 МБ / Archive exceeds 150 MB');await loadLibraries();const bytes=await file.arrayBuffer();let zip=await JSZip.loadAsync(bytes);const entries=Object.values(zip.files).filter(f=>!f.dir);
  if(entries.length>1202||entries.some(f=>/\\|(^|\/)\.\.(\/|$)/.test(f.unsafeOriginalName||f.name))||entries.reduce((sum,f)=>sum+(f._data?.uncompressedSize||0),0)>250*1024*1024)throw Error('Неподдерживаемый размер или структура архива / Unsupported archive structure or size');
  const mf=zip.file('manifest.json');if(!mf||mf._data.uncompressedSize>500000)throw Error('Manifest missing or invalid');const manifest=JSON.parse(await mf.async('string'));
  if(manifest.format!=='identity-atlas'||manifest.schemaVersion!==1||!Array.isArray(manifest.files)||manifest.files.length!==entries.length-1)throw Error('Неподдерживаемая версия архива / Unsupported archive version');
  const paths=new Set(),verified=new Map();
  for(const entry of manifest.files){if(!/^(project\.json|assets\/[\w-]+\/(original|preview\.png|report\.jpg))$/.test(entry.path)||paths.has(entry.path)||!Number.isInteger(entry.size)||entry.size<0||entry.size>35*1024*1024)throw Error('Invalid archive entry');paths.add(entry.path);const f=zip.file(entry.path);if(!f||f._data.uncompressedSize!==entry.size)throw Error('Archive file size mismatch');const data=await f.async('uint8array');if(data.length!==entry.size||await sha256(data)!==entry.sha256)throw Error('Повреждён файл архива / Archive checksum mismatch');verified.set(entry.path,data);}
  const p=JSON.parse(new TextDecoder().decode(verified.get('project.json')));validateProject(p);validateAIRecords(p);
  for(const m of p.materials){if(m.assetPath!==`assets/${m.id}`)throw Error('Invalid material reference');const original=verified.get(`${m.assetPath}/original`),thumb=verified.get(`${m.assetPath}/preview.png`),report=verified.get(`${m.assetPath}/report.jpg`);if(!original||original.length>10*1024*1024||!thumb||!report)throw Error('Missing image assets');if(!['image/png','image/jpeg','image/webp'].includes(m.mime))throw Error('Invalid image type');m.fileBlob=new Blob([original],{type:m.mime});m.thumbnail=bytesData(thumb,'image/png');m.reportImage=bytesData(report,'image/jpeg');delete m.assetPath;}
  // Imports are new copies; an imported ID can never overwrite a local project.
  p.id=uid();p._rev=0;p.updatedAt=now();delete p.deletedAt;return p;
}
