import {el,draw,drawThumbnail,fadeBoardAppearance} from './render.js'
import {defaultSpacing,minSpacing,maxSpacing} from './model.js'
import {groups} from './geometry.js'
import {icon} from './icons.js'
export function toolbar({docRef,prefs:s,choose,edit,navigate,slide,go,setPaper,setSpacing,docs,history,appearanceChanged,hasSelection,canPaste,busy}){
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
 let previews,closeTimer,reverseSlideClose=false
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
 function isSlidePickerOpen(){
  return !pop.hidden&&pop.classList.contains('slide-picker')&&!pop.inert
 }
 function hideImmediately(){
  clearTimeout(closeTimer)
  reverseSlideClose=false
  previews?.disconnect();previews=null
  pop.hidden=true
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
  pop.replaceChildren();pop.classList.remove('pen-settings');pop.classList.toggle('high',high)
  pop.classList.toggle('slide-picker',isSlidePicker)
  pop.classList.toggle('slide-picker-away',isSlidePicker&&!reducedMotion.matches)
  pop.hidden=false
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
 function check(label,k,parent=pop,onChange=()=>{}){
  const wrap=make(parent,'label','setting-switch')
  make(wrap,'span','',label)
  const input=make(wrap,'input','switch-control')
  input.type='checkbox';input.setAttribute('role','switch');input.checked=s[k]
  input.onchange=()=>{s[k]=input.checked;onChange(input.checked)}
  return input
 }
 let manualInk
 function pen(b){
  show(b);pop.classList.add('pen-settings')
  const colors=make(pop,'div','pen-group')
  const colorHeader=make(colors,'div','pen-heading')
  make(colorHeader,'h3','','Ink color')
  const swatches=[]
  const customLabel=make(colorHeader,'label','pen-custom')
  make(customLabel,'span','','Custom')
  const custom=make(customLabel,'input');custom.type='color';custom.title='Custom ink'
  const palette=make(colors,'div','pen-palette')
  for(const color of ['#182334','#ffffff','#ee3545','#ff8825','#ffc21b','#1aa675','#00b5cc','#1769ed','#8055de','#ed508d','#765642']){
   const swatch=button(palette,'',()=>setColor(color),'',color)
   swatch.style.setProperty('--ink-color',color)
   swatches.push([swatch,color])
  }
  const automatic=check('Auto color','automaticInk',colors,enabled=>{
   if(enabled)appearanceChanged()
   else if(manualInk)s.color=manualInk
   syncColor()
  })
  custom.oninput=()=>setColor(custom.value)
  function setColor(color){
   manualInk=color
   s.automaticInk=false
   s.color=color
   syncColor()
  }
  function syncColor(){
   automatic.checked=s.automaticInk
   custom.value=s.color
   for(const [swatch,color] of swatches)swatch.setAttribute('aria-pressed',String(!s.automaticInk&&color===s.color))
   pop.style.setProperty('--pen-sample',s.color)
   update()
  }

  function penRange(parent,label,key,min,max,step,unit='',onInput=()=>{}){
   const control=make(parent,'label','pen-range')
   const line=make(control,'span','pen-range-label')
   make(line,'span','',label)
   const value=make(line,'output')
   const slider=make(control,'input')
   slider.type='range';slider.setAttribute('aria-label',label);slider.title=label
   slider.min=min;slider.max=max;slider.step=step
   function sync(){slider.value=s[key];value.textContent=s[key]+unit}
   slider.oninput=()=>{s[key]=+slider.value;sync();onInput()}
   sync()
   return sync
  }
  const stroke=make(pop,'div','pen-group')
  const widths=make(stroke,'div','pen-widths')
  const presets=[1,2,4,6,10,16].map(width=>{
   const chip=button(widths,'',()=>{s.width=width;syncWidth();syncPresets()},'',width+' px')
   make(chip,'span').style.setProperty('--dot',Math.max(2,width)+'px')
   return [chip,width]
  })
  function syncPresets(){
   for(const [chip,width] of presets)chip.setAttribute('aria-pressed',String(s.width===width))
  }
  const syncWidth=penRange(stroke,'Width (px)','width',.5,30,.5,' px',syncPresets)
  syncColor();syncPresets()

  const behavior=make(pop,'details','pen-behavior')
  make(behavior,'summary','','Stroke behavior')
  const settings=make(behavior,'div','pen-advanced')
  penRange(settings,'Handwriting smoothing','smoothing',0,100,5,'%')
  check('Straighten long lines','straighten',settings)
  const pressureCurve=make(settings,'div','pen-pressure')
  check('Use tablet pressure','pressure',settings,enabled=>pressureCurve.hidden=!enabled)
  settings.append(pressureCurve)
  penRange(pressureCurve,'Pressure curve','curve',.25,2,.05)
  pressureCurve.hidden=!s.pressure
 }
 function highlighter(b){
  show(b);title('Highlighter')
  const colors=make(pop,'div','pen-palette')
  const choices=[]
  for(const [label,color] of [['Yellow','#ffd54f'],['Green','#56d98e'],['Blue','#63baff'],['Pink','#ff81ae'],['Purple','#bb9aff']]){
   const swatch=button(colors,'',()=>setColor(color),'',label)
   swatch.style.setProperty('--ink-color',color);choices.push([swatch,color])
  }
  const custom=make(colors,'input')
  custom.type='color';custom.title='Custom highlighter color'
  custom.setAttribute('aria-label','Custom highlighter color')
  function setColor(color){
   s.highlightColor=color;custom.value=color
   for(const [swatch,value] of choices)swatch.setAttribute('aria-pressed',String(color===value))
  }
  custom.oninput=()=>setColor(custom.value)
  setColor(s.highlightColor)
  range('Width (px)','highlightWidth',4,100,1)
  range('Opacity (%)','highlightOpacity',10,75,1)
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
 for(const [k,t,hint] of [['select','Select','V · Move objects. Drag the right handle to wrap text.'],['lasso','Lasso','L · Loop around marks to select them together'],['hand','Pan','H · Pan'],['text','Text','T · Add or edit a text box'],['pen','Pen','P · Tap again for ink settings'],['highlighter','Marker','Highlighter (M) · Tap again for settings'],['erase','Eraser','E · Tap again for size and object mode'],['shapes','Shapes','Choose a geometry tool']]){
  const a=button(tool,t,b=>{
   const same=s.tool===k;const was=hide();choose(k)
   if(same&&was)return
   if(k==='pen'&&same)pen(b)
   if(k==='highlighter'&&same)highlighter(b)
   if(k==='erase'&&same){
    show(b);title('Eraser')
    const geometry=make(pop,'div')
    check('Manual eraser','manualErase',pop,enabled=>geometry.hidden=enabled)
    make(pop,'small','eraser-mode-hint','Off erases whole strokes.')
    range('Radius (px)','radius',3,90,1)
    pop.append(geometry)
    check('Also erase geometry','objects',geometry)
    geometry.hidden=s.manualErase
   }
   if(k==='shapes')shapes(b)
  },k,hint);a.id=k
 }
 make(tool,'i')
 button(tool,'Paper',b=>{
  show(b);title('Page background');const grid=make(pop,'div','grid')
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
 },'paper')
 for(const [k,label] of [['undo','Undo'],['redo','Redo'],['clear','Clear']])button(tool,label,()=>edit(k),k,label+({undo:' · Ctrl Z',redo:' · Ctrl Shift Z',clear:' this page'})[k]).id=k
 const pasteSelection=button(tool,'Paste',()=>edit('paste-selected'),'paste','Paste copied FreeBoard marks')
 pasteSelection.disabled=true
 const selectionActions=make(tool,'div','selection-actions')
 selectionActions.setAttribute('role','group')
 selectionActions.setAttribute('aria-label','Selection actions')
 selectionActions.inert=true
 const moveSelection=button(selectionActions,'Move selected',()=>edit('move-selected'),'moveSelection','Move selected together')
 button(selectionActions,'Copy',()=>edit('copy-selected'),'copy','Copy selected marks (Ctrl+C)')
 button(selectionActions,'Delete',()=>edit('delete'),'remove','Delete selected marks (Delete)')
 button(selectionActions,'Keep selected',()=>edit('keep-selected'),'keep','Keep selected and delete the other marks on this slide')
 for(const [key,action,tip] of [['minus',.8,'Zoom out'],['reset','reset','Reset to 100%'],['add',1.25,'Zoom in'],['fit','fit','Fit content']]){
  const a=button(view,'',()=>navigate(action),key,tip)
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
 theme.id='theme-toggle'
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
 button(pages,'New',()=>slide('add'),'add','Insert slide')
 const menu=el('menu');menu.innerHTML=icon('menu')
 menu.onclick=()=>{
  if(busy())return
  if(!pop.hidden&&pop.classList.contains('high')){hide();return}
  show(menu,true)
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
   ['Pen','P'],['Highlighter','M'],['Text','T'],['Eraser','E'],['Select','V'],['Lasso','L'],['Pan','H'],
   ['Copy selection','Ctrl + C'],['Paste','Ctrl + V'],['Delete selection','Delete'],['Return to pen','Esc'],['Zoom','Ctrl + scroll']
  ]
  for(const [name,shortcut] of entries){
   make(keys,'dt','',name)
   const binding=make(keys,'dd')
   make(binding,'kbd','',shortcut)
  }
 }
 function update(){
  const d=docRef(),i=d.index
  for(const k of ['pen','highlighter','select','lasso','hand','text','shapes','erase'])el(k).classList.toggle('active',k===s.tool)
  const cursor=el('live'),penButton=el('pen')
  if(penButton.style.getPropertyValue('--ink')!==s.color)penButton.style.setProperty('--ink',s.color)
  if(cursor.dataset.tool!==s.tool)cursor.dataset.tool=s.tool
  moveSelection.classList.toggle('active',s.tool==='move-selection')
  moveSelection.setAttribute('aria-pressed',String(s.tool==='move-selection'))
  pasteSelection.disabled=!canPaste()
  const selected=hasSelection()
  if(selectionActions.inert===selected){
   if(!selected&&selectionActions.contains(document.activeElement))el(s.tool)?.focus({preventScroll:true})
   selectionActions.inert=!selected
   selectionActions.classList.toggle('is-open',selected)
  }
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
  const count=(i+1)+' / '+d.pages.length
  if(list.textContent!==count)list.innerHTML=icon('list')+count
 }
 return {update,hide,closeSlidePicker:()=>isSlidePickerOpen()&&hide()}
}
