import { ALGORITHM } from './domain.js';
const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
export function oklab(r,g,b){r=linear(r);g=linear(g);b=linear(b);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];}
const distance=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
export function extractPalette(rgba,k=5){
  k=Math.max(3,Math.min(8,k));
  const histogram=new Map();
  for(let i=0;i<rgba.length;i+=4){const alpha=rgba[i+3]/255;if(alpha<.02)continue;const key=(rgba[i]>>3)*1024+(rgba[i+1]>>3)*32+(rgba[i+2]>>3);let bin=histogram.get(key);if(!bin){bin={weight:0,r:0,g:0,b:0,key};histogram.set(key,bin);}bin.weight+=alpha;bin.r+=rgba[i]*alpha;bin.g+=rgba[i+1]*alpha;bin.b+=rgba[i+2]*alpha;}
  const pixels=[...histogram.values()].sort((a,b)=>b.weight-a.weight||a.key-b.key).map(p=>({...p,r:p.r/p.weight,g:p.g/p.weight,b:p.b/p.weight}));
  if(!pixels.length)return {algorithm:ALGORITHM,parameters:{k,alpha:'weighted; skip alpha < 0.02',space:'OKLab'},automaticColors:[],correctedColors:null,confirmed:false};
  for(const p of pixels)p.lab=oklab(p.r,p.g,p.b);
  const centers=[pixels[0].lab.slice()];
  while(centers.length<Math.min(k,pixels.length)){let best=null,score=-1;for(const p of pixels){const d=Math.min(...centers.map(c=>distance(c,p.lab)))*Math.sqrt(p.weight);if(d>score){best=p;score=d;}}if(score<1e-10)break;centers.push(best.lab.slice());}
  let bins=[];
  for(let iter=0;iter<24;iter++){
    bins=centers.map(()=>({weight:0,lab:[0,0,0],r:0,g:0,b:0}));
    for(const p of pixels){let at=0,best=Infinity;centers.forEach((c,i)=>{const d=distance(c,p.lab);if(d<best){best=d;at=i;}});const bin=bins[at];bin.weight+=p.weight;bin.r+=p.r*p.weight;bin.g+=p.g*p.weight;bin.b+=p.b*p.weight;for(let j=0;j<3;j++)bin.lab[j]+=p.lab[j]*p.weight;}
    let movement=0;bins.forEach((b,i)=>{if(b.weight){const next=b.lab.map(v=>v/b.weight);movement+=distance(next,centers[i]);centers[i]=next;}});if(movement<1e-10)break;
  }
  const total=bins.reduce((s,b)=>s+b.weight,0);
  const colors=bins.filter(b=>b.weight).sort((a,b)=>b.weight-a.weight).map(b=>({hex:'#'+[b.r,b.g,b.b].map(v=>Math.round(v/b.weight).toString(16).padStart(2,'0')).join(''),share:Math.round(b.weight/total*1000)/10,role:''}));
  colors[0].share=Math.round((colors[0].share+100-colors.reduce((s,c)=>s+c.share,0))*10)/10;
  return {algorithm:ALGORITHM,parameters:{k,alpha:'weighted; skip alpha < 0.02',space:'OKLab'},automaticColors:colors,correctedColors:null,confirmed:false};
}
