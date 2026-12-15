import { uid } from './domain.js';
import { extractPalette } from './color.js';
export async function inspectImage(blob){
  if(!(blob instanceof Blob)||blob.size>10*1024*1024||blob.size<12)throw Error('PNG / JPEG / WebP, до 10 МБ / up to 10 MB');
  const head=new Uint8Array(await blob.slice(0,16).arrayBuffer());
  const png=[137,80,78,71,13,10,26,10].every((v,i)=>head[i]===v),jpg=head[0]===255&&head[1]===216&&head[2]===255,webp=String.fromCharCode(...head.slice(0,4))==='RIFF'&&String.fromCharCode(...head.slice(8,12))==='WEBP';
  if(!png&&!jpg&&!webp)throw Error('Неподдерживаемый формат изображения / Unsupported image format');
  const image=await createImageBitmap(blob,{imageOrientation:'from-image'});
  if(image.width*image.height>25000000){image.close();throw Error('Не больше 25 мегапикселей / Maximum 25 megapixels');}
  return {image,type:png?'image/png':jpg?'image/jpeg':'image/webp'};
}
export function previews(image){
  const ratio=Math.min(1,1000/Math.max(image.width,image.height)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);const thumbnail=canvas.toDataURL('image/png');
  ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);
  return {thumbnail,reportImage:canvas.toDataURL('image/jpeg',.88),previewWidth:canvas.width,previewHeight:canvas.height};
}
let worker,sequence=0;const pending=new Map();
export async function analyzeImage(blob,k=5,crop=null){
  const {image}=await inspectImage(blob);
  const area=crop||{x:0,y:0,w:1,h:1};
  const sw=Math.max(1,Math.round(image.width*area.w)),sh=Math.max(1,Math.round(image.height*area.h)),scale=Math.min(1,512/Math.max(sw,sh));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(sw*scale));canvas.height=Math.max(1,Math.round(sh*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,Math.round(image.width*area.x),Math.round(image.height*area.y),sw,sh,0,0,canvas.width,canvas.height);image.close();
  const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  if(!worker){try{const workerURL=globalThis.ATLAS_WORKER_SOURCE?URL.createObjectURL(new Blob([globalThis.ATLAS_WORKER_SOURCE],{type:'text/javascript'})):new URL('./color.worker.js',import.meta.url);worker=new Worker(workerURL,{type:'module'});worker.onmessage=e=>{const job=pending.get(e.data.id);if(!job)return;pending.delete(e.data.id);clearTimeout(job.timer);e.data.error?job.reject(Error(e.data.error)):job.resolve(e.data.result);};worker.onerror=e=>{for(const job of pending.values()){clearTimeout(job.timer);job.reject(Error(e.message||'Color worker failed'));}pending.clear();worker.terminate();worker=null;};}catch{return {...extractPalette(rgba,k),crop:area,analyzedAt:new Date().toISOString()};}}
  const id=++sequence;const result=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(id);reject(Error('Color analysis timed out'));},20000);pending.set(id,{resolve,reject,timer});worker.postMessage({id,k,buffer:rgba.buffer},[rgba.buffer]);});
  return {...result,crop:area,analyzedAt:new Date().toISOString()};
}
export async function makeMaterial(file,brandId,meta={}){
  const {image,type}=await inspectImage(file),preview=previews(image),width=image.width,height=image.height;image.close();
  const palette=await analyzeImage(file);
  return {id:uid(),brandId,medium:meta.medium||'logo',sourceUrl:meta.sourceUrl||'',sourceTitle:meta.sourceTitle||'',capturedAt:meta.capturedAt||new Date().toISOString().slice(0,10),caption:meta.caption||'',tags:[],fileName:file.name||'material.png',fileBlob:new Blob([file],{type}),mime:type,width,height,...preview,palette,includeColor:true,demo:!!meta.demo};
}
export async function demoProject(project){
  project.title='Айдентика дизайн-студий / Design studio identities';project.demo=true;project.researcher='';project.market='Учебная выборка / Educational sample';
  project.objective='Сравнить визуальный характер шести вымышленных студий. / Compare the visual character of six fictional studios.';
  const configs=[['FORM','#d9e8bb','#27382c',1,2,2],['NORTH','#183bdf','#eef0ff',2,5,4],['UNIT','#332b26','#e6d7c9',2,3,5],['ORBIT','#eb744c','#fbe8dc',5,4,3],['FIELD','#e8ece3','#586b57',5,1,2],['BASIS','#e7eafb','#243759',1,3,2]];
  for(let i=0;i<configs.length;i++){
    const [name,bg,fg,geometry,contrast,density]=configs[i],brandId=uid();
    project.brands.push({id:brandId,name,role:'competitor',competitorType:'direct',website:'',market:'',inclusionReason:'Учебный образец / Educational sample',parentBrandId:null});
    const c=document.createElement('canvas');c.width=900;c.height=650;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,900,650);ctx.fillStyle=fg;ctx.font='400 18px Inter';ctx.fillText('INDEPENDENT CREATIVE PRACTICE',55,60);ctx.font='500 135px Inter';
    if(i===0){ctx.fillRect(338,140,94,94);ctx.fillRect(441,140,129,94);ctx.fillRect(338,243,94,94);ctx.fillText('form',300,475);}
    else if(i===1){ctx.fillText('north',135,300);ctx.fillText('of now.',135,425);}
    else if(i===2){ctx.save();ctx.translate(450,320);ctx.rotate(-.25);ctx.strokeStyle=fg;ctx.globalAlpha=.3;ctx.lineWidth=9;for(let y=-200;y<240;y+=25){ctx.beginPath();ctx.moveTo(-650,y);ctx.lineTo(650,y);ctx.stroke();}ctx.restore();ctx.fillText('unit.',315,375);}
    else if(i===3){ctx.strokeStyle=fg;ctx.lineWidth=55;ctx.beginPath();ctx.ellipse(450,310,260,100,-.4,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#3d362e';ctx.fillText('orbit',295,365);}
    else if(i===4){ctx.fillStyle='#c3d1bf';ctx.beginPath();ctx.ellipse(600,320,220,260,.6,0,Math.PI*2);ctx.fill();ctx.fillStyle=fg;ctx.fillText('field',155,360);}
    else{ctx.fillText('basis',110,310);ctx.globalAlpha=.5;ctx.font='400 100px Inter';ctx.fillText('& beyond',110,435);ctx.globalAlpha=1;}
    ctx.font='400 18px Inter';ctx.fillText(name+' / FICTIONAL BRAND',55,600);
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));const material=await makeMaterial(new File([blob],`${name}.png`,{type:'image/png'}),brandId,{demo:true,sourceTitle:'Учебный образец Identity Atlas / Identity Atlas sample',caption:'Вымышленный бренд. Материал создан для демонстрации. / Fictional brand. Created for demonstration.'});project.materials.push(material);
    for(const [criterionId,value] of [['geometry',geometry],['type-contrast',contrast],['density',density],['logo-kind',i===0||i===3?2:0],['graphic-media',[i===3?1:4]],['type-kind',[0]]])project.assessments.push({brandId,criterionId,revision:1,status:'value',value,notes:'Учебная оценка / Sample assessment',evidenceIds:[material.id],confidence:'medium',origin:'manual',updatedAt:new Date().toISOString()});
    project.maps[0].points[brandId]={x:15+i*13,y:[28,80,45,68,23,54][i],note:'Учебная позиция / Sample position',labelX:31,labelY:0};
  }
  project.findings.observations='В этой учебной выборке несколько брендов используют геометрические элементы. / Several brands in this educational sample use geometric elements.';
  return project;
}
