export const VERSION = '0.4.0';
export const ALGORITHM = 'oklab-alpha-kmeans-1';
export const uid = () => crypto.randomUUID();
export const clone = value => structuredClone(value);
export const now = () => new Date().toISOString();
export const clamp = (n, min=0, max=100) => Math.max(min, Math.min(max, Number(n) || 0));
export const escapeHTML = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const safeURL = value => { try { const u = new URL(value); return ['https:','http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } };
export const local = (value, lang) => Array.isArray(value) ? (value[lang==='ru'?0:1] || value[0]) : String(value ?? '');
export const SECTIONS = [['logo','Логотип','Logo'],['architecture','Архитектура','Architecture'],['color','Цвет','Color'],['type','Типографика','Typography'],['graphic','Графика','Graphics']];
export const MEDIA = [['logo','Логотип','Logo'],['website','Сайт','Website'],['type','Типографика','Typography'],['graphic','Графика','Graphics'],['packaging','Упаковка','Packaging'],['advertising','Реклама','Advertising'],['other','Другое','Other']];
export const REPORT_SECTIONS = [['brief','Цель и выборка','Brief and sample'],['materials','Материалы','Materials'],['analysis','Визуальный анализ','Visual analysis'],['colors','Цветовая схема','Color overview'],['maps','Карты','Positioning maps'],['findings','Выводы и рекомендации','Findings and recommendations'],['limits','Ограничения','Limitations'],['sources','Источники','Sources']];
export function defaultCriteria() {
  const c = (id, section, name, type, extra={}) => ({id,section,name,type,revision:1,description:'',archived:false,...extra});
  return [
    c('logo-kind','logo',['Тип логотипа','Logo type'],'single',{options:[['Словесный','Wordmark'],['Знак','Symbol'],['Комбинированный','Combination']]}),
    c('geometry','logo',['Характер формы','Form character'],'scale',{minLabel:['Геометрический','Geometric'],maxLabel:['Органический','Organic'],description:['1: строгая геометрия; 3: сочетание; 5: свободная органическая форма.','1: strict geometry; 3: mixed; 5: free organic forms.']}),
    c('adaptability','logo',['Варианты логотипа','Logo variations'],'text'),
    c('architecture','architecture',['Модель архитектуры','Brand architecture'],'single',{options:[['Единый бренд','Branded house'],['Самостоятельные бренды','House of brands'],['Поддержка основного бренда','Endorsed'],['Смешанная','Hybrid']]}),
    c('brand-links','architecture',['Связь брендов','Brand relationships'],'text'),
    c('color-system','color',['Цветовая система','Color system'],'single',{options:[['Ахроматическая','Achromatic'],['Один цвет и нейтральные','One color with neutrals'],['Несколько цветов','Multicolor']]}),
    c('type-kind','type',['Шрифтовая группа','Typeface group'],'multi',{options:[['Гротеск','Sans serif'],['Антиква','Serif'],['Акцидентный','Display'],['Рукописный','Script'],['Моноширинный','Monospace']]}),
    c('type-contrast','type',['Контраст типографики','Typographic contrast'],'scale',{minLabel:['Сдержанный','Subtle'],maxLabel:['Выраженный','Strong'],description:['1: близкие размеры и начертания; 3: умеренный; 5: резкий контраст.','1: similar sizes and weights; 3: moderate; 5: dramatic contrast.']}),
    c('graphic-media','graphic',['Фирменные элементы','Graphic elements'],'multi',{options:[['Фотография','Photography'],['Иллюстрация','Illustration'],['3D','3D'],['Паттерн','Pattern'],['Геометрия','Geometry']]}),
    c('density','graphic',['Плотность композиции','Composition density'],'scale',{minLabel:['Мало элементов','Sparse'],maxLabel:['Много элементов','Dense'],description:['1: мало элементов, много свободного пространства; 3: смешанный случай; 5: плотное заполнение.','1: few elements and ample space; 3: mixed; 5: densely filled.']})
  ];
}
export function newProject(title='Новое исследование') {
  return {schema:'identity-atlas',schemaVersion:1,appVersion:VERSION,methodologyVersion:'draft-1',id:uid(),title,objective:'',market:'',geography:'',researcher:'',createdAt:now(),updatedAt:now(),demo:false,brands:[],materials:[],criteria:defaultCriteria(),assessments:[],maps:[newMap()],findings:{observations:'',hypotheses:'',recommendations:''},aiAnalyses:[],report:REPORT_SECTIONS.map(([id])=>({id,included:true})),_rev:0};
}
export function newMap() { return {id:uid(),title:['Карта визуального характера','Visual character map'],mode:'manual',axes:{left:['Геометрический','Geometric'],right:['Органический','Organic'],bottom:['Сдержанный','Subtle'],top:['Выраженный','Strong']},xCriterion:'geometry',yCriterion:'type-contrast',points:{},notes:'',hypothesis:null}; }
export function assessment(project, brandId, criterionId) { return project.assessments.find(a=>a.brandId===brandId&&a.criterionId===criterionId); }
export function validAssessment(a, c) { return !!a && a.status==='value' && a.revision===c.revision && (c.type!=='scale'||(Number.isFinite(a.value)&&a.value>=1&&a.value<=5)); }
export function valueText(a,c,lang='ru') {
  if(!a || a.status==='missing') return lang==='ru'?'Нет данных':'No data';
  if(a.status==='na') return lang==='ru'?'Не применимо':'Not applicable';
  if(a.revision!==c.revision) return lang==='ru'?'Проверить оценку':'Review assessment';
  if(c.type==='single') return local(c.options[a.value],lang);
  if(c.type==='multi') return a.value.map(i=>local(c.options[i],lang)).join(', ');
  if(c.type==='scale') return `${a.value} / 5`;
  return String(a.value||'');
}
export function frequencies(p,c) {
  const all=p.brands.map(b=>assessment(p,b.id,c.id));
  const valid=all.filter(a=>validAssessment(a,c));
  const counts=new Map();
  for(const a of valid) for(const v of c.type==='multi'?a.value:[a.value]) counts.set(String(v),(counts.get(String(v))||0)+1);
  return {n:valid.length,N:p.brands.length,counts:[...counts.entries()].map(([value,count])=>({value,count,percent:valid.length?100*count/valid.length:0})).sort((a,b)=>b.count-a.count)};
}
export function mapPositions(p,map) {
  const x=p.criteria.find(c=>c.id===map.xCriterion&&!c.archived&&c.type==='scale');
  const y=p.criteria.find(c=>c.id===map.yCriterion&&!c.archived&&c.type==='scale');
  return p.brands.map(b=>{
    if(map.mode==='criteria') {
      const ax=x&&assessment(p,b.id,x.id), ay=y&&assessment(p,b.id,y.id);
      return {brand:b,point:x&&y&&validAssessment(ax,x)&&validAssessment(ay,y)?{x:(ax.value-1)*25,y:(ay.value-1)*25,note:[ax.notes,ay.notes].filter(Boolean).join('\n')}:null};
    }
    return {brand:b,point:map.points[b.id]||null};
  });
}
export function mapAxes(p,map,lang) {
  if(map.mode!=='criteria') return Object.fromEntries(Object.entries(map.axes).map(([k,v])=>[k,local(v,lang)]));
  const x=p.criteria.find(c=>c.id===map.xCriterion),y=p.criteria.find(c=>c.id===map.yCriterion);
  return {left:local(x?.minLabel,lang),right:local(x?.maxLabel,lang),bottom:local(y?.minLabel,lang),top:local(y?.maxLabel,lang)};
}
export function colorsOf(m) { return m.palette?.correctedColors ?? m.palette?.automaticColors ?? []; }
export function isNeutral(hex) { const a=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255); return Math.max(...a)-Math.min(...a)<.13; }
export function hue(hex) { const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min; if(!d)return 0;let h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;return (h*60+360)%360; }
export function brandPalette(p,brandId) {
  const materials=p.materials.filter(m=>m.brandId===brandId&&m.includeColor!==false&&colorsOf(m).length);
  const grouped=new Map();
  for(const m of materials) {
    const cs=colorsOf(m),hasShares=cs.every(c=>Number.isFinite(c.share));
    for(const c of cs) { const key=c.hex.toLowerCase(); const weight=(hasShares?c.share/100:1/cs.length)/materials.length; const old=grouped.get(key)||{hex:key,weight:0,role:c.role||'',materialIds:[]};old.weight+=weight;old.materialIds.push(m.id);grouped.set(key,old); }
  }
  return [...grouped.values()].sort((a,b)=>b.weight-a.weight).slice(0,8);
}
export function sourceGaps(p) {return p.materials.filter(m=>!m.sourceUrl.trim()&&!m.sourceTitle.trim()&&!m.demo).length;}

export function validateProject(p) {
  const fail=message=>{throw new Error(message);};
  const string=(v,max=10000)=>typeof v==='string'&&v.length<=max;
  const array=(v,max)=>Array.isArray(v)&&v.length<=max;
  const id=v=>string(v,100)&&/^[\w-]+$/.test(v)&&!['__proto__','constructor','prototype'].includes(v);
  if(!p||p.schema!=='identity-atlas'||p.schemaVersion!==1)fail('Unsupported project format / Неподдерживаемый формат проекта');
  if(!id(p.id)||!string(p.title,200)||!array(p.brands,100)||!array(p.materials,400)||!array(p.criteria,100)||!array(p.assessments,10000)||!array(p.maps,30))fail('Invalid project structure / Повреждена структура проекта');
  const unique=list=>{const ids=new Set();for(const item of list){if(!id(item.id)||ids.has(item.id))fail('Invalid or duplicate ID');ids.add(item.id);}return ids;};
  const brands=unique(p.brands),materials=unique(p.materials),criteria=unique(p.criteria);unique(p.maps);
  for(const b of p.brands)if(!string(b.name,150)||!['own','competitor'].includes(b.role)||!string(b.website||'',2048)||!string(b.inclusionReason||'',10000)||!string(b.market||'',1000)||(b.parentBrandId&&!brands.has(b.parentBrandId)))fail('Invalid brand');
  for(const m of p.materials) {
    if(!brands.has(m.brandId)||!MEDIA.some(x=>x[0]===m.medium)||!string(m.caption,10000)||!string(m.sourceUrl,2048)||!string(m.sourceTitle,1000)||!string(m.capturedAt,40)||!array(m.tags,30)||!m.tags.every(t=>string(t,100)))fail('Invalid material');
    if(m.sourceUrl&&!safeURL(m.sourceUrl))fail('Invalid source URL');
    if(!string(m.fileName,300)||!['image/png','image/jpeg','image/webp'].includes(m.mime)||![m.width,m.height,m.previewWidth,m.previewHeight].every(v=>Number.isFinite(v)&&v>0)||m.width*m.height>25000000||m.previewWidth>1000||m.previewHeight>1000)fail('Invalid image metadata');
    for(const list of [m.palette?.automaticColors,m.palette?.correctedColors].filter(Boolean)) if(!array(list,8)||!list.every(c=>/^#[a-f\d]{6}$/i.test(c.hex)&&(c.share==null||(Number.isFinite(c.share)&&c.share>=0&&c.share<=100))&&string(c.role||'',100)))fail('Invalid palette');
  }
  for(const c of p.criteria) {
    if(!SECTIONS.some(x=>x[0]===c.section)||!['text','single','multi','scale'].includes(c.type)||!Number.isInteger(c.revision)||c.revision<1)fail('Invalid criterion');
    for(const field of ['name','description','minLabel','maxLabel'])if(c[field]!=null&&!(string(c[field],2000)||Array.isArray(c[field])&&c[field].length===2&&c[field].every(x=>string(x,2000))))fail('Invalid criterion text');
    if(['single','multi'].includes(c.type)&&(!array(c.options,30)||!c.options.length||!c.options.every(x=>string(x,200)||Array.isArray(x)&&x.length===2&&x.every(s=>string(s,200)))))fail('Invalid criterion options');
  }
  const assessed=new Set();
  for(const a of p.assessments){
    const c=p.criteria.find(c=>c.id===a.criterionId),key=a.brandId+'/'+a.criterionId;
    if(!brands.has(a.brandId)||!c||assessed.has(key)||!['value','missing','na'].includes(a.status)||!Number.isInteger(a.revision)||!string(a.notes||'',10000)||!array(a.evidenceIds||[],400)||(a.evidenceIds||[]).some(i=>!materials.has(i)))fail('Invalid assessment');
    assessed.add(key);
    if(a.status==='value'&&a.revision===c.revision) {
      if(c.type==='scale'&&(!Number.isFinite(a.value)||a.value<1||a.value>5))fail('Invalid scale value');
      if(c.type==='text'&&!string(a.value,10000))fail('Invalid text value');
      if(c.type==='single'&&(!Number.isInteger(a.value)||a.value<0||a.value>=c.options.length))fail('Invalid option');
      if(c.type==='multi'&&(!array(a.value,30)||!a.value.every(v=>Number.isInteger(v)&&v>=0&&v<c.options.length)))fail('Invalid options');
    }
  }
  for(const map of p.maps){
    if(!['manual','criteria'].includes(map.mode)||!map.points||typeof map.points!=='object'||Array.isArray(map.points)||!map.axes||!string(map.notes||'',10000)||!(string(map.title,200)||Array.isArray(map.title)&&map.title.length===2&&map.title.every(v=>string(v,200))))fail('Invalid map');
    for(const [brandId,point] of Object.entries(map.points)){if(!brands.has(brandId)||!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<0||point.x>100||point.y<0||point.y>100||!string(point.note||'',10000)||['labelX','labelY'].some(k=>point[k]!=null&&(!Number.isFinite(point[k])||point[k]<-150||point[k]>150)))fail('Invalid map point');}
    if(map.hypothesis&&(!Number.isFinite(map.hypothesis.x)||!Number.isFinite(map.hypothesis.y)||map.hypothesis.x<0||map.hypothesis.x>100||map.hypothesis.y<0||map.hypothesis.y>100))fail('Invalid hypothesis');
    if(map.mode==='criteria'&&![map.xCriterion,map.yCriterion].every(i=>criteria.has(i)))fail('Invalid map criterion');
    for(const v of Object.values(map.axes))if(!(string(v,200)||Array.isArray(v)&&v.length===2&&v.every(x=>string(x,200))))fail('Invalid axis');
  }
  if(!p.findings||!['observations','hypotheses','recommendations'].every(k=>string(p.findings[k],50000))||!array(p.report,8)||new Set(p.report.map(s=>s.id)).size!==p.report.length||p.report.some(s=>!REPORT_SECTIONS.some(x=>x[0]===s.id)||typeof s.included!=='boolean'))fail('Invalid report');
  for(const key of ['objective','market','geography','researcher'])if(!string(p[key],10000))fail('Invalid project metadata');
  return true;
}
