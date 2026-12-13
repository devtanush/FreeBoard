import {el,draw} from './render.js'
import {groups} from './geometry.js'
import {icon} from './icons.js'
export function toolbar({docRef,prefs:s,choose,edit,navigate,slide,go,setPaper,docs,history,appearanceChanged,hasSelection,busy}){
 const pop=el('popup')
 const root=document.documentElement
 const themePref=document.cookie.split('; ').find(c=>c.startsWith('freeboardAppearance='))?.split('=')[1]
 root.dataset.theme=(['light','dark'].includes(themePref)?themePref:null)||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')
 function make(parent,tag,cls='',text=''){
  const a=document.createElement(tag);a.className=cls;a.textContent=text;parent.append(a);return a
 }
 function button(parent,label,fn,key='',title=label){
  const b=make(parent,'button','',label)
  b.title=title;b.setAttribute('aria-label',title)
  b.insertAdjacentHTML('afterbegin',icon(key))
  b.onclick=()=>{if(!busy())fn(b)}
  return b
 }
 function hide(){const open=!pop.hidden;pop.hidden=true;return open}
 function show(b,high=false){
  pop.replaceChildren();pop.hidden=false;pop.classList.toggle('high',high)
  pop.style.left=Math.max(6,Math.min(innerWidth-pop.offsetWidth-8,b.getBoundingClientRect().left-110))+'px'
 }
 const title=t=>make(pop,'h3','',t),row=()=>make(pop,'div','row')
 function range(label,k,min,max,step,fn=()=>{}){
  const t=title(label+' · '+s[k]),r=make(pop,'input')
  r.type='range';r.title=label;r.min=min;r.max=max;r.step=step;r.value=s[k]
  r.oninput=()=>{s[k]=+r.value;t.textContent=label+' · '+s[k];fn()}
 }
 function check(label,k){
  const a=make(pop,'label','row',label),r=make(a,'input');r.type='checkbox';r.checked=s[k];r.title=label;r.onchange=()=>s[k]=r.checked
 }
 function pen(b){
  show(b);title('Ink & outlines')
  const palette=row()
  for(const color of ['#182334','#ffffff','#ee3545','#ff8825','#ffc21b','#1aa675','#00b5cc','#1769ed','#8055de','#ed508d','#765642']){
   const c=button(palette,'',()=>{s.automaticInk=false;s.color=color;update();pen(b)},'',color)
   make(c,'span','swatch'+(color===s.color?' selected':'')).style.background=color
  }
  button(palette,'Auto',()=>{s.automaticInk=true;appearanceChanged();pen(b)}).classList.toggle('active',s.automaticInk)
  const custom=make(palette,'input');custom.type='color';custom.value=s.color;custom.title='Custom ink'
  custom.oninput=()=>{s.automaticInk=false;s.color=custom.value;update();preview()}
  const sizes=row()
  for(const width of [1,2,4,6,10,16]){
   const c=button(sizes,'',()=>{s.width=width;pen(b)},'',width+' px')
   c.classList.toggle('active',width===s.width)
   c.style.backgroundColor=s.color==='#ffffff'?'#59677d':''
   const dot=make(c,'span');dot.style.cssText='border-radius:50%;background:'+s.color+';width:'+width+'px;height:'+width+'px'
  }
  const bar=make(pop,'div')
  function preview(){bar.style.cssText='margin:12px auto;border-radius:16px;background:'+s.color+';height:'+s.width+'px;box-shadow:0 0 0 1px #aabbcc'}
  preview();range('Width (px)','width',.5,30,.5,preview)
  check('Use tablet pressure','pressure');range('Pressure curve','curve',.25,2,.05)
 }
 function shapes(b){
  show(b);range('Regular polygon sides','sides',3,24,1)
  for(const [name,list] of Object.entries(groups)){
   title(name);const grid=make(pop,'div','grid')
   for(const kind of list.split('|')){
    const btn=button(grid,kind,()=>{s.shape=kind;choose('shapes')
     if(kind==='Free polygon'){show(b);title('Tap vertices, then tap the first point or press Enter.');button(pop,'Start',hide)}
    })
    const a=make(btn,'canvas');btn.prepend(a);a.width=108;a.height=76
    const c=a.getContext('2d');c.scale(2,2)
    draw(c,{kind,width:1.3,color:getComputedStyle(root).getPropertyValue('--text').trim(),sides:s.sides,points:kind==='Free polygon'?[[6,8],[40,4],[48,31],[27,20],[5,31]]:[[10,4],[44,34]]})
   }
  }
 }
 const tool=el('tools'),view=el('view'),pages=el('pages')
 for(const [k,t,hint] of [['select','Select','V · Drag to move or drag the blue handle to resize'],['lasso','Lasso','L · Loop around marks to select them together'],['hand','Pan','H · Pan'],['pen','Pen','P · Tap again for ink settings'],['erase','Eraser','E · Tap again for size and object mode'],['shapes','Shapes','Choose a geometry tool']]){
  const a=button(tool,t,b=>{
   const same=s.tool===k;const was=hide();choose(k)
   if(same&&was)return
   if(k==='pen'&&same)pen(b)
   if(k==='erase'&&same){show(b);range('Radius (px)','radius',3,90,1);check('Also erase geometry','objects')}
   if(k==='shapes')shapes(b)
  },k,hint);a.id=k
 }
 make(tool,'i')
 button(tool,'Paper',b=>{
  show(b);title('Page background');const grid=make(pop,'div','grid')
  ;['Auto','White','Ruled','Grid','Night','Night ruled','Night grid'].forEach((n,index)=>{
   const i=index-1
   const a=button(grid,n,()=>setPaper(i))
   const sw=make(a,'div')
   a.classList.toggle('active',docRef().pages[docRef().index].background===i)
   sw.style.cssText='width:62px;height:42px;border-radius:6px;background-color:'+(i>=3?'#182332':'white')
   const lineColor=i>=3?'#40516a':'#6681a4'
   const line='linear-gradient('+lineColor+' 1px,transparent 1px)'
   if(i===-1)sw.style.background='linear-gradient(135deg,white 50%,#182332 50%)'
   if(i>0&&i%3)sw.style.backgroundImage=line+(i%3===2?',linear-gradient(90deg,'+lineColor+' 1px,transparent 1px)':'')
   sw.style.backgroundSize='10px 10px'
  })
 },'paper')
 for(const [k,label] of [['undo','Undo'],['redo','Redo'],['clear','Clear']])button(tool,label,()=>edit(k),k,label+({undo:' · Ctrl Z',redo:' · Ctrl Shift Z',clear:' this page'})[k]).id=k
 const removeSelection=button(tool,'Delete',()=>edit('delete'),'remove','Delete selected marks (Delete)')
 removeSelection.hidden=true
 for(const [key,action,tip] of [['minus',.8,'Zoom out'],['reset','reset','Reset to 100%'],['add',1.25,'Zoom in'],['fit','fit','Fit content']]){
  const a=button(view,'',()=>navigate(action),key,tip)
  if(key==='reset')a.id='zoom'
 }
 button(view,'',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen(),'full','Toggle fullscreen')
 const theme=button(view,'',()=>{
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
  document.cookie='freeboardAppearance='+root.dataset.theme+'; path=/; max-age=31536000; SameSite=Strict'
  hide()
  appearanceChanged()
 },'moon','Switch appearance')
 const navigation=el('navigation')
 button(navigation,'Start',()=>navigate('top'),'top','Go to the top of this slide')
 button(navigation,'Latest',()=>navigate('last'),'last','Go to the latest mark')
 const prev=button(pages,'Back',()=>go(docRef().index-1),'prev')
 const list=button(pages,'',b=>{
  show(b);const d=docRef()
  title('Slides')
  const r=row()
  button(r,'Move left',()=>slide('left')).disabled=d.index===0
  button(r,'Move right',()=>slide('right')).disabled=d.index===d.pages.length-1
  button(r,'Delete',()=>slide('delete')).disabled=d.pages.length===1
  const grid=make(pop,'div','grid')
  d.pages.forEach((p,i)=>{button(grid,(p.pdf?'PDF ':'Slide ')+(i+1),()=>go(i)).classList.toggle('active',i===d.index)})
 },'list','Slide list and order')
 const next=button(pages,'Next',()=>go(docRef().index+1),'next')
 button(pages,'New',()=>slide('add'),'add','Insert slide')
 const menu=el('menu');menu.innerHTML=icon('menu')
 menu.onclick=()=>{
  if(busy()||hide())return
  show(menu,true);title('FreeBoard')
  const stack=make(pop,'div','stack')
  for(const [name,key,fn] of [['New lesson','Ctrl N',docs.newDoc],['Open lesson','Ctrl O',docs.open],['Save','Ctrl S',()=>docs.save(false)],['Save as','Ctrl Shift S',()=>docs.save(true)],['Import PDF','',docs.pdf],['Print slide / Save PDF','',docs.print]]){
   make(button(stack,name,()=>{hide();fn()}),'small','',key)
  }
  title('Shortcuts');make(pop,'div','','P  Pen   ·   E  Eraser   ·   V  Select   ·   L  Lasso   ·   H  Pan')
  make(pop,'p','','Delete removes the selection. Escape returns to the pen. Ctrl + wheel zooms around the pointer.')
 }
 function update(){
  const d=docRef(),i=d.index
  for(const k of ['pen','select','lasso','hand','shapes','erase'])el(k).classList.toggle('active',k===s.tool)
  el('pen').style.setProperty('--ink',s.color)
  el('live').dataset.tool=s.tool
  removeSelection.hidden=!hasSelection()
  const dark=root.dataset.theme==='dark'
  const hint=dark?'Switch to light appearance':'Switch to dark appearance'
  if(theme.title!==hint){
   theme.innerHTML=icon(dark?'sun':'moon')
   theme.title=hint;theme.setAttribute('aria-label',hint)
  }
  const zoom=el('zoom'),percentage=Math.round(d.pages[i].view.z*1000)/10+'%'
  if(zoom.textContent!==percentage)zoom.textContent=percentage
  el('undo').disabled=!history().past.length;el('redo').disabled=!history().future.length
  prev.disabled=i===0;next.disabled=i>=d.pages.length-1
  const count=(i+1)+' / '+d.pages.length
  if(list.textContent!==count)list.innerHTML=icon('list')+count
 }
 return {update,hide}
}
