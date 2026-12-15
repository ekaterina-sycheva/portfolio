// Minimal vector PDF output for RU/EN reports. TrueType glyph IDs, embedded font,
// explicit ToUnicode map and real text objects; no browser print or screenshots.
const ascii = value => Uint8Array.from(String(value),c=>c.charCodeAt(0)&255);
const concat = arrays => {const out=new Uint8Array(arrays.reduce((s,a)=>s+a.length,0));let at=0;for(const a of arrays){out.set(a,at);at+=a.length;}return out;};
const num = n => Number(n.toFixed(3)).toString();
const color = hex => hex.replace('#','').match(/../g).map(v=>num(parseInt(v,16)/255)).join(' ');
const literal = s => '('+String(s).replace(/[\\()\r\n]/g,c=>({'\\':'\\\\','(':'\\(',')':'\\)','\r':'','\n':'\\n'}[c]))+')';
function unicodeHex(code){if(code<=65535)return code.toString(16).padStart(4,'0');const c=code-65536;return (55296+(c>>10)).toString(16)+(56320+(c&1023)).toString(16);}
export class TrueTypeFont {
  constructor(bytes){
    this.bytes=new Uint8Array(bytes);this.dv=new DataView(this.bytes.buffer,this.bytes.byteOffset,this.bytes.byteLength);this.tables={};
    for(let i=0;i<this.u16(4);i++){const at=12+i*16,tag=String.fromCharCode(...this.bytes.slice(at,at+4));this.tables[tag]=this.u32(at+8);}
    const h=this.tables.head,hh=this.tables.hhea;this.units=this.u16(h+18);this.box=[this.i16(h+36),this.i16(h+38),this.i16(h+40),this.i16(h+42)].map(n=>Math.round(n*1000/this.units));this.ascent=Math.round(this.i16(hh+4)*1000/this.units);this.descent=Math.round(this.i16(hh+6)*1000/this.units);this.metrics=this.u16(hh+34);this.used=new Map();
    const cmap=this.tables.cmap;let candidates=[];
    for(let i=0;i<this.u16(cmap+2);i++){const at=cmap+4+i*8,offset=cmap+this.u32(at+4),format=this.u16(offset);if([4,12].includes(format))candidates.push({offset,format,rank:(format===12?10:0)+(this.u16(at)===3?2:0)});}
    candidates.sort((a,b)=>b.rank-a.rank);this.cmap=candidates[0];if(!this.cmap)throw Error('Unsupported TrueType character map');
  }
  u16(a){return this.dv.getUint16(a);}i16(a){return this.dv.getInt16(a);}u32(a){return this.dv.getUint32(a);}
  glyph(code){const {offset:o,format}=this.cmap;
    if(format===12){let lo=0,hi=this.u32(o+12)-1;while(lo<=hi){const m=(lo+hi)>>1,at=o+16+m*12,start=this.u32(at),end=this.u32(at+4);if(code<start)hi=m-1;else if(code>end)lo=m+1;else return this.u32(at+8)+code-start;}return 0;}
    if(code>65535)return 0;const n=this.u16(o+6)/2,end=o+14,start=end+2*n+2,delta=start+2*n,range=delta+2*n;
    for(let i=0;i<n;i++){if(code>this.u16(end+2*i))continue;if(code<this.u16(start+2*i))return 0;const d=this.i16(delta+2*i),r=this.u16(range+2*i);if(!r)return (code+d)&65535;const gid=this.u16(range+2*i+r+2*(code-this.u16(start+2*i)));return gid?(gid+d)&65535:0;}return 0;
  }
  width(gid){return this.u16(this.tables.hmtx+Math.min(gid,this.metrics-1)*4)*1000/this.units;}
  measure(text,size){return [...String(text)].reduce((s,c)=>s+this.width(this.glyph(c.codePointAt(0)))*size/1000,0);}
  encode(text){let out='';for(const char of String(text)){const code=char.codePointAt(0),gid=this.glyph(code);this.used.set(gid,code);out+=gid.toString(16).padStart(4,'0');}return '<'+out+'>';}
}
export class VectorPDF {
  constructor(fontBytes){this.font=new TrueTypeFont(fontBytes);this.pages=[];this.objects=[null];this.fontId=this.reserve();this.images=[];this.width=842;this.height=595;}
  reserve(){this.objects.push(null);return this.objects.length-1;}
  object(value){const id=this.reserve();this.objects[id]=typeof value==='string'?ascii(value):value;return id;}
  stream(dict,bytes){return this.object(concat([ascii(`<< ${dict} /Length ${bytes.length} >>\nstream\n`),bytes,ascii('\nendstream')]));}
  page(){const p={ops:[],images:[],links:[]};this.pages.push(p);this.current=p;return p;}
  command(s){this.current.ops.push(s);}
  text(text,x,y,size=11,fill='#202522'){if(!text)return;this.command(`BT /F1 ${num(size)} Tf ${color(fill)} rg 1 0 0 1 ${num(x)} ${num(this.height-y-size*.8)} Tm ${this.font.encode(text)} Tj ET`);}
  line(x1,y1,x2,y2,stroke='#dce2da',width=1,dash=false){this.command(`q ${color(stroke)} RG ${num(width)} w ${dash?'[4 3] 0 d ':''}${num(x1)} ${num(this.height-y1)} m ${num(x2)} ${num(this.height-y2)} l S Q`);}
  rect(x,y,w,h,fill='#ffffff',stroke=null){this.command(`q ${color(fill)} rg ${stroke?color(stroke)+' RG ':''}${num(x)} ${num(this.height-y-h)} ${num(w)} ${num(h)} re ${stroke?'B':'f'} Q`);}
  circle(x,y,r,fill='#254dd4'){const k=r*.55228475,cy=this.height-y;this.command(`q ${color(fill)} rg ${num(x+r)} ${num(cy)} m ${num(x+r)} ${num(cy+k)} ${num(x+k)} ${num(cy+r)} ${num(x)} ${num(cy+r)} c ${num(x-k)} ${num(cy+r)} ${num(x-r)} ${num(cy+k)} ${num(x-r)} ${num(cy)} c ${num(x-r)} ${num(cy-k)} ${num(x-k)} ${num(cy-r)} ${num(x)} ${num(cy-r)} c ${num(x+k)} ${num(cy-r)} ${num(x+r)} ${num(cy-k)} ${num(x+r)} ${num(cy)} c f Q`);}
  jpeg(bytes,width,height,x,y,w,h){const id=this.stream(`/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,bytes),name='Im'+id;this.current.images.push({name,id});this.command(`q ${num(w)} 0 0 ${num(h)} ${num(x)} ${num(this.height-y-h)} cm /${name} Do Q`);}
  link(url,x,y,w,h){this.current.links.push(this.object(`<< /Type /Annot /Subtype /Link /Rect [${num(x)} ${num(this.height-y-h)} ${num(x+w)} ${num(this.height-y)}] /Border [0 0 0] /A << /S /URI /URI ${literal(url)} >> >>`));}
  wrap(text,size,maxWidth){
    const lines=[];
    for(const para of String(text||'').split('\n')){let line='';for(const word of para.split(/\s+/)){const next=line?line+' '+word:word;if(this.font.measure(next,size)<=maxWidth){line=next;continue;}if(line){lines.push(line);line='';}if(this.font.measure(word,size)<=maxWidth){line=word;continue;}for(const char of word){if(this.font.measure(line+char,size)>maxWidth&&line){lines.push(line);line='';}line+=char;}}lines.push(line);}
    return lines;
  }
  finish(){
    const fileId=this.stream('/Length1 '+this.font.bytes.length,this.font.bytes);
    const descriptor=this.object(`<< /Type /FontDescriptor /FontName /Inter-Regular /Flags 32 /FontBBox [${this.font.box.join(' ')}] /ItalicAngle 0 /Ascent ${this.font.ascent} /Descent ${this.font.descent} /CapHeight ${this.font.ascent} /StemV 80 /FontFile2 ${fileId} 0 R >>`);
    const glyphs=[...this.font.used.entries()].sort((a,b)=>a[0]-b[0]);
    const widths=glyphs.map(([gid])=>`${gid} [${num(this.font.width(gid))}]`).join(' ');
    const descendant=this.object(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /Inter-Regular /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descriptor} 0 R /CIDToGIDMap /Identity /DW 1000 /W [${widths}] >>`);
    let cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Inter-ToUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
    for(let at=0;at<glyphs.length;at+=100){const group=glyphs.slice(at,at+100);cmap+=group.length+' beginbfchar\n'+group.map(([g,u])=>`<${g.toString(16).padStart(4,'0')}> <${unicodeHex(u)}>`).join('\n')+'\nendbfchar\n';}
    cmap+='endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
    const unicodeId=this.stream('',ascii(cmap));this.objects[this.fontId]=ascii(`<< /Type /Font /Subtype /Type0 /BaseFont /Inter-Regular /Encoding /Identity-H /DescendantFonts [${descendant} 0 R] /ToUnicode ${unicodeId} 0 R >>`);
    const pagesId=this.reserve(),kids=[];
    for(const page of this.pages){const contentId=this.stream('',ascii(page.ops.join('\n')));const id=this.object(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${this.width} ${this.height}] /Resources << /Font << /F1 ${this.fontId} 0 R >> /XObject << ${page.images.map(i=>`/${i.name} ${i.id} 0 R`).join(' ')} >> >> /Contents ${contentId} 0 R ${page.links.length?'/Annots ['+page.links.map(i=>i+' 0 R').join(' ')+']':''} >>`);kids.push(id);}
    this.objects[pagesId]=ascii(`<< /Type /Pages /Kids [${kids.map(id=>id+' 0 R').join(' ')}] /Count ${kids.length} >>`);const rootId=this.object(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
    const pieces=[ascii('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n')],offsets=[0];let length=pieces[0].length;
    for(let id=1;id<this.objects.length;id++){offsets[id]=length;const part=concat([ascii(`${id} 0 obj\n`),this.objects[id],ascii('\nendobj\n')]);pieces.push(part);length+=part.length;}
    const xref=length;pieces.push(ascii(`xref\n0 ${this.objects.length}\n0000000000 65535 f \n${offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${this.objects.length} /Root ${rootId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`));return concat(pieces);
  }
}
