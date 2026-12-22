const FCC='https://fccid.io/BCG-A3063/Internal-Photos/Internal-Photographs-8575669';
const AUDIO='https://www.52audio.com/archives/254569.html';
const CT='https://www.lumafield.com/first-article/posts/ct-teardown-airpods-pro-3rd-generation';
const APPLE='https://www.apple.com/airpods-pro/specs/';
const parts=[
 ['shell','Корпус','Герметичная оболочка','В модели видны шов и полости вокруг драйвера. Реальные размеры корпуса Apple: 30,9 × 19,2 × 27,0 мм. Геометрия шва и внутренние ребра здесь реконструированы.',APPLE,'Размеры Apple'],
 ['grille','Наружная сетка','На внешней стороне','Темное овальное окно на внешней стороне соответствует акустической сетке у стыка с ножкой по внешним снимкам разборки. Сетка и микрофон не одно и то же: за сеткой находится акустический тракт.',AUDIO,'Макрофото внешней стороны'],
 ['tip','Насадка и сопло','Со стороны уха','За съемной насадкой находятся выход звука и защитные элементы.',AUDIO,'Фото насадки и сопла'],
 ['driver','Драйвер','Мембрана · подвес · магнит','Apple указывает свой драйвер с большим ходом. 52audio измерили узел примерно в 11,9 мм на разобранном экземпляре. Разнесенные кольца показывают принцип устройства, а не инструкцию разбирать драйвер или точную геометрию магнита.',AUDIO,'Драйвер в разборке'],
 ['battery','Аккумулятор','Отдельный объем в головке','КТ и вскрытие показывают компактную круглую батарею. В разборке 52audio на экземпляре регионального варианта указано 3,81 В / 58 мА·ч.',CT,'Положение на КТ'],
 ['flex','Плата и шлейф','Модули в ножке','На фотографиях видны гибкий шлейф, контактные площадки и модули. Lumafield видит несколько участков пайки BGA вдоль ножки. Цвета дорожек и форма корпусов на 3D модели условны: ни разводку, ни распиновку по внешней фотографии восстановить нельзя.',FCC,'Внутренние фотографии A3063'],
 ['mics','Микрофоны','Внешний · внутренний · голосовой','Apple указывает два микрофона формирования луча и микрофон, направленный внутрь. 52audio показывает наружный MEMS, внутренний MEMS у звукового тракта и голосовой у торца ножки. Точки в модели помогают ориентироваться, а не диагностировать конкретный MEMS.',AUDIO,'Макрофото микрофонов'],
 ['contact','Торец ножки','Контакты и акустический вход','В торце располагаются зарядные контакты и акустическое отверстие. Не путай отверстие на торце с наружной сеткой выше на ножке.',FCC,'Документы экземпляра A3063']
];
const partMenu=document.querySelector('#select-part'),range=document.querySelector('#explode'),out=document.querySelector('#percent'),steps=document.querySelector('#steps'),selectBox=document.querySelector('#partButtons'),status=document.querySelector('#modelState');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let viewer=null,byScroll=true,current=null,xray=false, frame;
function textEl(tag,txt,cls){const n=document.createElement(tag);n.textContent=txt;if(cls)n.className=cls;return n}
function urlLink(href,label,cls){const a=textEl('a',label,cls);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function showPart(id,focus3D=false){
 if(!parts.some(p=>p[0]===id)||current===id&&!focus3D)return;
 current=id;
 const label=parts.find(p=>p[0]===id)[1];
 document.querySelector('#active-part').textContent=label;
 partMenu.value=id;
 document.querySelector('#active-read').href='#part-'+id;
 document.querySelectorAll('.step').forEach(e=>e.setAttribute('aria-current',String(e.dataset.key===id)));
 selectBox.querySelectorAll('button').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.key===id)));
 viewer?.select(id);
 if(focus3D) viewer?.focus?.(id);
}
function explode(val){val=Math.max(0,Math.min(1,val));const n=Math.round(val*100);range.value=String(n);out.textContent=n+'%';viewer?.setExplosion(val)}
function setAuto(on){byScroll=on;document.querySelector('#auto').setAttribute('aria-pressed',String(on));if(on){if(viewer?.getState?.().focus)viewer.reset();schedule()}}
const stepFor=id=>[...steps.children].find(x=>x.dataset.key===id);
function choosePart(id){
 const i=parts.findIndex(p=>p[0]===id);if(i<0)return;
 setAuto(false);explode(Math.min(.97,.19+i*.12));showPart(id,true)
}
partMenu.addEventListener('change',()=>choosePart(partMenu.value));
parts.forEach(([id,label,kind,desc,url,source],i)=>{
 const option=textEl('option',label);option.value=id;partMenu.append(option);
 const art=document.createElement('article');art.className='step';art.dataset.key=id;art.id='part-'+id;
 art.append(textEl('span',kind,'kind'),textEl('h3',label),textEl('p',desc),urlLink(url,source,'src'));
 steps.append(art);
 const button=textEl('button',label,'soft');button.type='button';button.dataset.key=id;button.setAttribute('aria-pressed','false');
 button.onclick=()=>choosePart(id);
 selectBox.append(button);
});
function track(){
 if(!byScroll)return;
 const stepList=[...steps.children], desktop=innerWidth>720, aim=innerHeight*(desktop ? .48 : .76);
 const values=stepList.map(el=>{const r=el.getBoundingClientRect();return r.top+r.height*.53});
 if(values[0]>innerHeight*.95){explode(0);showPart('shell');return}
 let seg=values.findIndex(v=>v>aim)-1;
 if(seg<0)seg=aim>=values.at(-1)?values.length-1:0;
 const t=(aim-values[seg])/Math.max(1,(values[seg+1]??(values[seg]+1))-values[seg]);
 const progress=Math.max(0,Math.min(values.length-1,seg+Math.max(0,Math.min(1,t))));
 explode(progress/(values.length-1));
 showPart(stepList[Math.round(progress)].dataset.key);
}
function schedule(){if(frame)return;frame=requestAnimationFrame(()=>{frame=null;track()})}
window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
range.addEventListener('input',()=>{setAuto(false);explode(Number(range.value)/100)});
document.querySelector('#auto').onclick=()=>setAuto(!byScroll);
document.querySelector('#plus').onclick=()=>viewer?.zoom(1);
document.querySelector('#minus').onclick=()=>viewer?.zoom(-1);
document.querySelector('#reset').onclick=()=>{viewer?.reset();if(current)viewer?.select(current)};
const expand=document.querySelector('#expand'), stage=document.querySelector('.stage'), narrative=document.querySelector('.narrative');
function expanded(on){
 stage.classList.toggle('is-expanded',on);document.body.classList.toggle('viewer-expanded',on);
 expand.textContent=on?'Свернуть':'Развернуть';expand.setAttribute('aria-pressed',String(on));
 document.querySelectorAll('header,.hero,.section,footer,.narrative,.skip').forEach(e=>e.inert=on); 
 if(on){setAuto(false);expand.focus()}else{expand.focus()}
}
expand.onclick=()=>expanded(!stage.classList.contains('is-expanded'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('is-expanded')){e.preventDefault();expanded(false)}});
document.querySelector('#xray').onclick=e=>{xray=!xray;e.currentTarget.setAttribute('aria-pressed',String(xray));viewer?.setMode(xray?'xray':'solid')};
document.querySelector('#active-read').addEventListener('click',()=>{if(stage.classList.contains('is-expanded'))expanded(false);setAuto(false)});
document.querySelectorAll('a[data-part]').forEach(a=>a.onclick=()=>{setAuto(false);explode(.73);showPart(a.dataset.part,true)});
showPart('shell');schedule();
try{const {createViewer}=await import('./render.js');
 viewer=createViewer(document.querySelector('#view'),{onSelect:(id)=>{setAuto(false); showPart(id,true)}});
 if(!viewer)throw Error('Viewer did not initialize');
 status.hidden=true;
 if(viewer.canvas){viewer.canvas.tabIndex=0;viewer.canvas.setAttribute('aria-description','Стрелки для поворота, плюс и минус для масштаба, Home для сброса.');viewer.canvas.addEventListener('keydown',e=>{const d=.2;
 const actions={ArrowLeft:()=>viewer.rotate?.(-d,0),ArrowRight:()=>viewer.rotate?.(d,0),ArrowUp:()=>viewer.rotate?.(0,-d),ArrowDown:()=>viewer.rotate?.(0,d),'+':()=>viewer.zoom(1),'-':()=>viewer.zoom(-1),Home:()=>viewer.reset()};if(actions[e.key]){e.preventDefault();actions[e.key]()}});}
 viewer.setMode(xray?'xray':'solid');viewer.setExplosion(Number(range.value)/100);if(current)viewer.select(current);
 }catch(e){status.textContent='3D недоступно в этом браузере. Ниже есть описания узлов и ссылки на фотографии и КТ.';for(const id of ['xray','plus','minus','reset','explode'])document.querySelector('#'+id).disabled=true;}
