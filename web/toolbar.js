import {el,draw,drawThumbnail,fadeBoardAppearance} from './render.js'
import {defaultSpacing,minSpacing,maxSpacing} from './model.js'
import {groups} from './geometry.js'
import {icon} from './icons.js'
import {setupWorkspace} from './workspace.js'
export function toolbar({docRef,prefs:s,choose,edit,navigate,slide,go,setPaper,setSpacing,docs,history,appearanceChanged,hasSelection,busy}){
 const pop=el('popup')
 const root=document.documentElement
 const themePref=document.cookie.split('; ').find(c=>c.startsWith('freeboardAppearance='))?.split('=')[1]
 root.dataset.theme=(['light','dark'].includes(themePref)?themePref:null)||'dark'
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
 let previews,closeTimer,reverseSlideClose=false,popupAnchor
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
 function isSlidePickerOpen(){
  return !pop.hidden&&pop.classList.contains('slide-picker')&&!pop.inert
 }
 function hideImmediately(){
  clearTimeout(closeTimer)
  reverseSlideClose=false
  previews?.disconnect();previews=null
  pop.hidden=true
  popupAnchor=null
  pop.inert=false
  pop.classList.remove('slide-picker-away')
  list.setAttribute('aria-expanded','false')
 }
 function hide(allowReverse=false){
  if(pop.inert){reverseSlideClose=false;return false}
  if(pop.hidden)return false
  if(isSlidePickerOpen()&&!reducedMotion.matches){
   if(pop.contains(document.activeElement))list.focus({preventScroll:true})
   list.setAttribute('aria-expanded','false')
   pop.inert=true
   reverseSlideClose=allowReverse
   pop.classList.add('slide-picker-away')
   closeTimer=setTimeout(hideImmediately,190)
  }else hideImmediately()
  return true
 }
 function show(b,high=false,isSlidePicker=false){
  hideImmediately()
  pop.replaceChildren();pop.classList.toggle('high',high)
  pop.classList.toggle('slide-picker',isSlidePicker)
  pop.classList.toggle('slide-picker-away',isSlidePicker&&!reducedMotion.matches)
  pop.hidden=false
  popupAnchor=b
  const anchor=b.getBoundingClientRect()
  const left=anchor.left+anchor.width/2-pop.offsetWidth/2
  const panelLeft=Math.round(Math.max(8,Math.min(innerWidth-pop.offsetWidth-8,left)))
  pop.style.left=panelLeft+'px'
  if(isSlidePicker)pop.style.setProperty('--drawer-origin',Math.round(anchor.left+anchor.width/2-panelLeft)+'px')
  const clearance=Math.ceil(innerHeight-anchor.top+12)
  pop.style.bottom=high?'auto':clearance+'px'
  pop.style.maxHeight=(high?innerHeight-90:Math.max(92,innerHeight-clearance-68))+'px'
 }
 const title=t=>make(pop,'h3','',t),row=()=>make(pop,'div','row')
 function range(label,k,min,max,step,fn=()=>{}){
  const t=title(label+' · '+s[k]),r=make(pop,'input')
  r.type='range';r.title=label;r.setAttribute('aria-label',label)
  r.min=min;r.max=max;r.step=step;r.value=s[k]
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
   c.style.backgroundColor=s.color==='#ffffff'?'#575757':''
   const dot=make(c,'span');dot.style.cssText='border-radius:50%;background:'+s.color+';width:'+width+'px;height:'+width+'px'
  }
  const bar=make(pop,'div')
  function preview(){bar.style.cssText='margin:12px auto;border-radius:16px;background:'+s.color+';height:'+s.width+'px;box-shadow:0 0 0 1px var(--swatch-edge)'}
  preview();range('Width (px)','width',.5,30,.5,preview)
  range('Handwriting smoothing','smoothing',0,100,5)
  check('Gently straighten long lines','straighten')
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
 for(const [k,t,hint] of [['select','Select','V · Move objects. Drag the right handle to wrap text.'],['lasso','Lasso','L · Loop around marks to select them together'],['hand','Pan','H · Pan'],['text','Text','T · Add or edit a text box'],['pen','Pen','P · Tap again for ink settings'],['marker','Marker','M · Highlighter'],['erase','Eraser','E · Tap again for size and object mode'],['shapes','Shapes','Choose a geometry tool']]){
  const a=button(tool,t,b=>{
   const same=s.tool===k;const was=hide();choose(k)
   if(same&&was)return
   if((k==='pen'||k==='marker')&&same)pen(b)
   if(k==='erase'&&same){show(b);range('Radius (px)','radius',3,90,1);check('Also erase geometry','objects')}
   if(k==='shapes')shapes(b)
  },k,hint);a.id=k
 }
 make(tool,'i')
 function paperOptions(b,high=false){
  if(!pop.hidden&&popupAnchor===b){hide();return}
  show(b,high);title('Page background');const grid=make(pop,'div','grid')
  const doc=docRef(),page=doc.pages[doc.index]
  const tiles=[]
  ;['Auto','White','Ruled','Grid','Night','Night ruled','Night grid'].forEach((n,index)=>{
   const i=index-1
   const a=button(grid,n,()=>{setPaper(i);updatePaperOptions()})
   tiles.push(a)
   const sw=make(a,'div')
   sw.style.cssText='width:62px;height:42px;border-radius:6px;background-color:'+(i>=3?'#252525':'white')
   const lineColor=i>=3?'#555555':'#6681a4'
   const line='linear-gradient('+lineColor+' 1px,transparent 1px)'
   if(i===-1)sw.style.background='linear-gradient(135deg,white 50%,#252525 50%)'
   if(i>0&&i%3)sw.style.backgroundImage=line+(i%3===2?',linear-gradient(90deg,'+lineColor+' 1px,transparent 1px)':'')
   sw.style.backgroundSize='10px 10px'
  })
  const spacing=make(pop,'div','paper-spacing')
  const label=make(spacing,'label','spacing-label','Line spacing')
  const value=make(label,'output')
  const slider=make(label,'input')
  slider.type='range';slider.min=minSpacing;slider.max=maxSpacing
  slider.setAttribute('aria-label','Line spacing')
  let previous=page.spacing??defaultSpacing
  slider.value=previous
  const showValue=()=>value.value=slider.value+' px'
  slider.oninput=()=>{showValue();setSpacing(slider.valueAsNumber)}
  slider.onchange=()=>{
   setSpacing(slider.valueAsNumber,previous)
   previous=slider.valueAsNumber
  }
  function updatePaperOptions(){
   tiles.forEach((tile,index)=>{
    const active=index-1===page.background
    tile.classList.toggle('active',active)
    tile.setAttribute('aria-pressed',active)
   })
   spacing.hidden=page.background<0||page.background%3===0
  }
  showValue();updatePaperOptions()
 }
 button(tool,'Paper',b=>paperOptions(b),'paper')
 for(const [k,label] of [['undo','Undo'],['redo','Redo'],['clear','Clear']])button(tool,label,()=>edit(k),k,label+({undo:' · Ctrl Z',redo:' · Ctrl Shift Z',clear:' this page'})[k]).id=k
 const wells=make(tool,'div','quick-colors')
 for(const [name,color] of [['White','#ffffff'],['Red','#ff453a'],['Yellow','#ffd60a'],['Green','#30d158'],['Blue','#0a84ff']]){
  const well=button(wells,'',()=>{s.automaticInk=false;s.color=color;update()},'',name+' ink')
  well.style.setProperty('--swatch',color)
 }
 button(tool,'',b=>{show(b);range('Stroke width','width',.5,30,.5)},'width','Stroke width')
 const removeSelection=button(tool,'Delete',()=>edit('delete'),'remove','Delete selected marks (Delete)')
 removeSelection.hidden=true
 const zoomGroup=make(view,'div','zoom-group')
 for(const [key,action,tip] of [['minus',.8,'Zoom out'],['reset','reset','Reset to 100%'],['add',1.25,'Zoom in'],['fit','fit','Fit content']]){
  const a=button(key==='fit'?view:zoomGroup,'',()=>navigate(action),key,tip)
  if(key==='reset')a.id='zoom'
 }
 button(view,'',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen(),'full','Toggle fullscreen')
 const theme=button(view,'',()=>{
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)fadeBoardAppearance()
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
  if(isSlidePickerOpen()){hide(true);return}
  if(!pop.hidden&&pop.inert&&reverseSlideClose){
   // Reverse a close from its current position, keeping previews and scroll position.
   clearTimeout(closeTimer)
   pop.inert=false
   pop.classList.remove('slide-picker-away')
   list.setAttribute('aria-expanded','true')
   return
  }
  show(b,false,true)
  list.setAttribute('aria-expanded','true')
  title('Slides')
  const actions=make(pop,'div','slide-actions')
  const moveGroup=make(actions,'div','slide-action-group')
  const deleteGroup=make(actions,'div','slide-action-group')
  const moveLeft=button(moveGroup,'Move left',()=>apply('left'),'prev')
  const moveRight=button(moveGroup,'Move right',()=>apply('right'),'next')
  const remove=button(deleteGroup,'Delete',()=>apply('delete'),'clear','Delete current slide')
  const removeAll=button(deleteGroup,'Delete all',()=>apply('delete-all'),'clear','Delete all slides')
  remove.classList.add('slide-danger');removeAll.classList.add('slide-danger')
  const grid=make(pop,'div','slide-grid')
  const tiles=new Map(),pictures=new WeakMap(),moving=new WeakMap()
  previews=new IntersectionObserver(entries=>{
   for(const {isIntersecting,target} of entries){
    if(!isIntersecting||!target.isConnected||pop.hidden)continue
    previews?.unobserve(target)
    drawThumbnail(target,pictures.get(target))
   }
  },{root:pop,rootMargin:'100px'})
  function refreshTiles(){
   const {pages,index}=docRef()
   moveLeft.disabled=index===0
   moveRight.disabled=index===pages.length-1
   remove.disabled=pages.length===1
   const remaining=new Set(pages)
   for(const [page,entry] of tiles){
    if(!remaining.has(page)){
     previews?.unobserve(entry.canvas)
     entry.tile.remove();tiles.delete(page)
    }
   }
   pages.forEach((page,i)=>{
    let entry=tiles.get(page)
    if(!entry){
     const tile=button(grid,'',()=>go(docRef().pages.indexOf(page)))
     tile.className='slide-tile'
     const canvas=make(tile,'canvas')
     canvas.width=360;canvas.height=216
     canvas.setAttribute('aria-hidden','true')
     pictures.set(canvas,page)
     const number=make(tile,'span','slide-number')
     entry={tile,canvas,number};tiles.set(page,entry)
     if(Math.abs(i-index)<4)drawThumbnail(canvas,page)
     else previews.observe(canvas)
    }
    entry.tile.title=(page.pdf?'PDF slide ':'Slide ')+(i+1)
    entry.tile.setAttribute('aria-label',entry.tile.title)
    entry.number.textContent=i+1
    if(i===index)entry.tile.setAttribute('aria-current','page')
    else entry.tile.removeAttribute('aria-current')
    const present=grid.children[i]
    if(present!==entry.tile)grid.insertBefore(entry.tile,present??null)
   })
  }
  function apply(action){
   const reorder=action==='left'||action==='right'
   const boxes=new Map()
   if(reorder&&!reducedMotion.matches){
    for(const {tile} of tiles.values())boxes.set(tile,tile.getBoundingClientRect())
   }
   if(!slide(action))return
   refreshTiles()
   for(const [tile,before] of boxes){
    moving.get(tile)?.cancel()
    const after=tile.getBoundingClientRect()
    const dx=before.left-after.left,dy=before.top-after.top
    if(Math.abs(dx)+Math.abs(dy)<1)continue
    moving.set(tile,tile.animate(
     [{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],
     {duration:235,easing:'cubic-bezier(.2,.77,.28,1)'}
    ))
   }
  }
  refreshTiles()
  const active=grid.querySelector('[aria-current]')
  if(active){
   const tile=active.getBoundingClientRect(),drawer=pop.getBoundingClientRect()
   if(tile.bottom>drawer.bottom-12)pop.scrollTop+=tile.bottom-drawer.bottom+12
  }
  // Measure the starting state so even the first open animates from the button.
  getComputedStyle(pop).opacity
  pop.classList.remove('slide-picker-away')
 },'list','Slide list and order')
 list.setAttribute('aria-controls',pop.id)
 list.setAttribute('aria-expanded','false')
 const next=button(pages,'Next',()=>go(docRef().index+1),'next')
 el('new-page').onclick=()=>{if(!busy())slide('add')}
 const menu=button(view,'',()=>{},'more','Lesson menu');menu.id='menu'
 function openMenu(anchor){
  if(busy())return
  if(!pop.hidden&&popupAnchor===anchor){hide();return}
  show(anchor,true)
  const heading=make(pop,'div','menu-title')
  const brand=make(heading,'img')
  brand.src='freeboard-icon.png';brand.alt=''
  make(heading,'h3','','FreeBoard')
  const stack=make(pop,'div','stack')
  const actions=[
   ['New lesson','Ctrl + N',docs.newDoc],
   ['Open lesson','Ctrl + O',docs.open],
   ['Save','Ctrl + S',()=>docs.save(false)],
   ['Save as','Ctrl + Shift + S',()=>docs.save(true)],
   ['Insert image','Ctrl + V to paste',docs.image],
   ['Import PDF','',docs.pdf],
   ['Print slide / Save PDF','',docs.print]
  ]
  for(const [name,,fn] of actions)button(stack,name,()=>{hide();fn()})
  const shortcuts=make(pop,'details','shortcut-panel')
  make(shortcuts,'summary','','Keyboard shortcuts')
  const keys=make(shortcuts,'dl','shortcut-list')
  const entries=[
   ...actions.filter(([,key])=>key),
   ['Undo','Ctrl + Z'],['Redo','Ctrl + Shift + Z'],
   ['Pen','P'],['Text','T'],['Eraser','E'],['Select','V'],['Lasso','L'],['Pan','H'],
   ['Delete selection','Delete'],['Return to pen','Esc'],['Zoom','Ctrl + scroll']
  ]
  for(const [name,shortcut] of entries){
   make(keys,'dt','',name)
   const binding=make(keys,'dd')
   make(binding,'kbd','',shortcut)
  }
 }
 menu.onclick=()=>openMenu(menu)
 const workspace=setupWorkspace({docRef,busy,go,slide,button,navigate,openMenu,view,docs,paperOptions})
 function update(){
  const d=docRef(),i=d.index
  workspace.update()
  for(const k of ['pen','marker','select','lasso','hand','text','shapes','erase'])el(k).classList.toggle('active',k===s.tool)
  const cursor=el('live'),penButton=el('pen')
  if(penButton.style.getPropertyValue('--ink')!==s.color)penButton.style.setProperty('--ink',s.color)
  if(cursor.dataset.tool!==s.tool)cursor.dataset.tool=s.tool
  removeSelection.hidden=!hasSelection()
  const dark=root.dataset.theme==='dark'
  const hint=dark?'Switch to light appearance':'Switch to dark appearance'
  if(theme.title!==hint){
   theme.innerHTML=icon(dark?'sun':'moon')
   theme.title=hint;theme.setAttribute('aria-label',hint)
  }
  const zoom=el('zoom'),percentage=Math.round(d.pages[i].view.z*100)+'%'
  if(zoom.textContent!==percentage)zoom.textContent=percentage
  el('undo').disabled=!history().past.length;el('redo').disabled=!history().future.length
  prev.disabled=i===0;next.disabled=i>=d.pages.length-1
  const count=(i+1)+' of '+d.pages.length
  if(list.textContent!==count)list.innerHTML=icon('list')+count
 }
 return {update,hide,closeSlidePicker:()=>isSlidePickerOpen()&&hide()}
}
