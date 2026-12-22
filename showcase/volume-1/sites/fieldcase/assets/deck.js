(() => {
  const partIndex = {
    body:{name:'Camera body',code:'01',w:144,h:104,r:14,color:'#b7c9a5',profile:'camera'},
    lens:{name:'Zoom lens',code:'02',w:106,h:106,r:51,color:'#edbea2',profile:'lens'},
    recorder:{name:'Field recorder',code:'03',w:112,h:68,r:12,color:'#cddba8',profile:'recorder'},
    battery:{name:'Spare battery',code:'04',w:61,h:46,r:9,color:'#ddb579',profile:'battery'},
    media:{name:'Media wallet',code:'05',w:75,h:52,r:9,color:'#cad5b4',profile:'media'}
  }
  const starter = {
    camera:[['body',22,27,0],['lens',218,25,0],['recorder',37,177,0],['battery',176,195,0],['media',278,181,0]],
    sound:[['recorder',27,28,0],['battery',172,32,1],['media',260,161,0]],
    empty:[]
  }
  const span={w:420,h:280,gap:8,trim:12}
  const moveBy={up:[0,-1],down:[0,1],right:[1,0],left:[-1,0]}
  const sel=(s)=>document.querySelector(s)
  const svg=sel('#tray')
  const space=sel('#items')
  const presets=sel('#preset')
  const status=sel('#status')
  const rotateButton=sel('#rotate')
  const download=sel('#export')
  const gates=[...document.querySelectorAll('.move-button'),rotateButton]
  const ns='http://www.w3.org/2000/svg'
  const ids=Object.keys(partIndex)
  const key='fieldcase.f01.layout.v1'
  const initial=(profile)=>starter[profile].map(([id,x,y,turn])=>({id,x,y,turn}))
  const boxSize=(p)=>{
    const g=partIndex[p.id]
    return p.turn ? [g.h,g.w] : [g.w,g.h]
  }
  const inside=(p,peers)=>{
    const [w,h]=boxSize(p)
    if(p.x<span.trim||p.y<span.trim||p.x+w>span.w-span.trim||p.y+h>span.h-span.trim)return 'Keep 12 mm of foam at the walls.'
    const block=peers.find(other=>{
      if(other.id===p.id)return false
      const [ow,oh]=boxSize(other)
      return p.x+w+span.gap>other.x&&other.x+ow+span.gap>p.x&&p.y+h+span.gap>other.y&&other.y+oh+span.gap>p.y
    })
    return block ? 'Leave 8 mm around the '+partIndex[block.id].name.toLowerCase()+'.' : ''
  }
  const nodes=ids.map(id=>{
    const row=document.createElement('div')
    row.className='part'
    const main=document.createElement('button')
    main.className='select-part';main.type='button';main.dataset.id=id
    const swatch=document.createElement('i')
    swatch.className='swatch'
    swatch.style.backgroundColor=partIndex[id].color
    swatch.toggleAttribute('data-round',partIndex[id].profile==='lens')
    main.append(swatch,partIndex[id].name)
    const w=document.createElement('span')
    w.className='inline-size';w.textContent=partIndex[id].w+' × '+partIndex[id].h
    main.append(w)
    const toggle=document.createElement('button')
    toggle.className='toggle-part';toggle.type='button';toggle.dataset.id=id
    row.append(main,toggle);space.append(row)
    return {id,main,toggle}
  })
  let pieces=initial('camera'),profile='camera',active='body',drag=null
  try{
    const old=JSON.parse(localStorage.getItem(key))
    if(Array.isArray(old?.pieces)&&old.pieces.length<=ids.length&&old.pieces.every(p=>ids.includes(p.id)&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&(p.turn===0||p.turn===1))&&new Set(old.pieces.map(p=>p.id)).size===old.pieces.length&&old.pieces.every(p=>!inside(p,old.pieces))){
      pieces=old.pieces
      profile=Object.hasOwn(starter,old.profile)?old.profile:'custom'
      active=pieces.some(p=>p.id===old.active)?old.active:pieces[0]?.id
    }
  }catch{}
  const persist=()=>{
    try{localStorage.setItem(key,JSON.stringify({pieces,profile,active}))}catch{}
  }
  const selected=()=>pieces.find(p=>p.id===active)
  const state=(message,error=false)=>{
    status.textContent=message
    status.toggleAttribute('data-invalid',error)
  }
  function line(parent,color,weight,points){
    return add(parent,'path',{d:points,stroke:color,'stroke-width':weight,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'})
  }
  function add(host,name,attributes,label){
    const tag=document.createElementNS(ns,name)
    for(const [k,v] of Object.entries(attributes))tag.setAttribute(k,v)
    if(label)tag.textContent=label
    host.append(tag)
    return tag
  }
  const smallestType=13
  const typeSize=(preferred)=>Math.max(preferred,smallestType*svg.viewBox.baseVal.width/(svg.clientWidth||svg.viewBox.baseVal.width))
  const color={line:'#6d7f63',plate:'#2a3829',board:'#202c22',mat:'#1a261b',dashes:'#869577',text:'#ced6b8',ink:'#182116',selected:'#e2eaac',error:'#ff9870'}
  const symbols={
    battery:'M3 -11L-7 2H0L-3 11L7 -2H0Z',
    media:'M-8 -11H4L9 -6V11H-8ZM-3 -11V-5M2 -11V-6'
  }
  function plateLayer(){
    svg.replaceChildren()
    const defs=add(svg,'defs',{})
    const pattern=add(defs,'pattern',{id:'rule-grid',x:0,y:0,width:20,height:20,patternUnits:'userSpaceOnUse'})
    line(pattern,'#374836',.6,'M20 0H0V20')
    add(svg,'rect',{x:0,y:0,width:420,height:280,rx:11,fill:color.mat,stroke:color.line,'stroke-width':1.2})
    add(svg,'rect',{x:12,y:12,width:396,height:256,rx:4,fill:'url(#rule-grid)',stroke:color.dashes,'stroke-width':1,'stroke-dasharray':'4 4'})
    line(svg,color.line,.7,'M0 -7V-14H420V-7M423 0H432V280H423')
    const note=typeSize(9)
    const onLine={'text-anchor':'middle',fill:color.text,'font-size':note,'paint-order':'stroke',stroke:color.board,'stroke-width':note*.8}
    add(svg,'text',{x:210,y:note*.35-14,...onLine},'420 mm')
    add(svg,'text',{x:432,y:140,transform:'rotate(90 432 140) translate(0 '+note*.35+')',...onLine},'280 mm')
    add(svg,'text',{x:12,y:291+note*.35,fill:color.text,'font-size':note,'font-weight':640},'0,0 at top left')
    line(svg,color.text,.8,'M360 291H410M360 288V294M410 288V294')
    add(svg,'text',{x:352,y:291+note*.35,'text-anchor':'end',fill:color.text,'font-size':note},'50 mm')
    if(!pieces.length)add(svg,'text',{x:210,y:144,'text-anchor':'middle',fill:color.text,'font-size':typeSize(14)},'Add a piece from Equipment.')
  }
  function drawPart(host,p,mode={}){
    const g=partIndex[p.id], [w,h]=boxSize(p)
    const name=g.profile==='recorder'&&w<85?'Audio':g.profile[0].toUpperCase()+g.profile.slice(1)
    const labelSize=typeSize(11)
    const named=name.length*labelSize*.6<=w-12
    const fill=mode.invalid?color.error : mode.mark ? color.selected : g.color
    const node=add(host,'g',{transform:'translate('+p.x+' '+p.y+')','data-part':p.id})
    add(node,'rect',{x:0,y:0,width:w,height:h,rx:g.r,fill,stroke:mode.mark?'#fff5ce':color.line,'stroke-width':mode.mark?1.8:1})
    add(node,'rect',{x:4,y:4,width:w-8,height:h-8,rx:g.r-4,fill:'none',stroke:'#182116','stroke-opacity':'.48','stroke-width':'.8'})
    if(g.profile==='lens'){
      for(const inset of [9,15,20])add(node,'circle',{cx:w/2,cy:h/2,r:w/2-inset,stroke:color.ink,'stroke-width':.85,'stroke-opacity':.6,fill:'none'})
    }else if(g.profile==='camera'){
      add(node,'circle',{cx:w/2,cy:h/2,r:Math.min(w,h)*.31,stroke:color.ink,'stroke-width':.85,'stroke-opacity':.64,fill:'none'})
      add(node,'circle',{cx:w/2,cy:h/2,r:Math.min(w,h)*.36,stroke:color.ink,'stroke-width':.85,'stroke-opacity':.64,fill:'none'})
      line(node,color.ink,.75,p.turn?'M13 21H21V25H29V21H37':'M12 14H23V10H32V14H39')
    }else if(named){
      const little=Math.round(w*.27), base=(w-little)/2
      line(node,color.ink,.8,'M'+base+' 10h'+little)
    }
    if(named)add(node,'text',{x:w/2,y:h/2+labelSize*.35,'text-anchor':'middle',fill:color.ink,'font-size':labelSize,'font-weight':760,'paint-order':'stroke',stroke:fill,'stroke-width':4},name)
    else if(symbols[g.profile])add(node,'path',{d:symbols[g.profile],transform:'translate('+w/2+' '+h/2+')',fill:'none',stroke:color.ink,'stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round'})
    return node
  }
  function board(){
    plateLayer()
    const order=[...pieces.filter(p=>p.id!==active),...pieces.filter(p=>p.id===active)]
    for(const p of order){
      const onDrag=drag?.preview?.id===p.id
      drawPart(svg,onDrag?drag.preview:p,{mark:p.id===active,invalid:onDrag&&!!drag.error})
    }
  }
  function update(){
    board()
    const on=selected()
    for(const {id,main,toggle} of nodes){
      const exists=pieces.some(p=>p.id===id)
      main.disabled=!exists
      main.setAttribute('aria-pressed',String(active===id&&exists))
      toggle.textContent=exists?'Remove':'Add'
      toggle.setAttribute('aria-label',(exists?'Remove ':'Add ')+partIndex[id].name.toLowerCase())
    }
    for(const b of gates)b.disabled=!on
    sel('#take-count').textContent=pieces.length+' of '+ids.length+' fitted'
    sel('#active-part').textContent=on?partIndex[on.id].name:'Select equipment'
    sel('#part-size').textContent=on?boxSize(on).join(' × ')+' mm':''
    download.disabled=!pieces.length
    presets.value=profile
  }
  const change=()=>{
    profile='custom';persist();update()
  }
  function choose(id){
    if(!pieces.some(p=>p.id===id))return
    active=id
    persist();update()
    const p=selected()
    state(partIndex[id].name+' selected at '+p.x+', '+p.y+' mm.')
  }
  function tryPlace(candidate){
    const fail=inside(candidate,pieces)
    if(fail)return state(fail,true)
    pieces=pieces.map(p=>p.id===candidate.id?candidate:p)
    change()
    state(partIndex[candidate.id].name+' at '+candidate.x+', '+candidate.y+' mm · '+boxSize(candidate).join(' × ')+' mm.')
  }
  function sought(id){
    for(const turn of [0,1]){
      const [w,h]=boxSize({id,turn})
      for(let y=span.trim;y<=span.h-span.trim-h;y+=5){
        for(let x=span.trim;x<=span.w-span.trim-w;x+=5){
          const p={id,x,y,turn}
          if(!inside(p,pieces))return p
        }
      }
    }
  }
  for(const {id,main,toggle} of nodes){
    main.addEventListener('click',()=>choose(id))
    toggle.addEventListener('click',()=>{
      if(pieces.some(p=>p.id===id)){
        pieces=pieces.filter(p=>p.id!==id)
        if(active===id)active=pieces[0]?.id
        change();state(partIndex[id].name+' removed.')
      }else{
        const p=sought(id)
        if(!p)return state('No spare position for the '+partIndex[id].name.toLowerCase()+'. Move something first.',true)
        pieces.push(p);active=id;change();state(partIndex[id].name+' added.')
      }
    })
  }
  function move(direction,step){
    const p=selected(),delta=moveBy[direction]
    if(p&&delta)tryPlace({...p,x:p.x+delta[0]*step,y:p.y+delta[1]*step})
  }
  for(const button of gates){
    if(button.dataset.dir)button.addEventListener('click',()=>move(button.dataset.dir,5))
  }
  svg.setAttribute('tabindex','0')
  svg.addEventListener('keydown',event=>{
    if(!event.key.startsWith('Arrow'))return
    event.preventDefault()
    move(event.key.slice(5).toLowerCase(),event.shiftKey?10:5)
  })
  rotateButton.addEventListener('click',()=>{
    const p=selected()
    if(p)tryPlace({...p,turn:1-p.turn})
  })
  presets.addEventListener('change',()=>{
    if(!Object.hasOwn(starter,presets.value))return
    profile=presets.value
    pieces=initial(profile);active=pieces[0]?.id
    persist();update();state(profile==='empty'?'Empty case. Add equipment to begin.':'Loaded '+presets.selectedOptions[0].textContent+'.')
  })
  const pos=(event)=>new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse())
  svg.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag)return
    const id=event.target.closest('[data-part]')?.dataset.part
    if(!id)return
    const p=pieces.find(q=>q.id===id), at=pos(event)
    drag={pointer:event.pointerId,id,origin:p,at,preview:p,error:''}
    active=id
    svg.setPointerCapture(event.pointerId)
    update()
  })
  svg.addEventListener('pointermove',event=>{
    if(!drag||drag.pointer!==event.pointerId)return
    const at=pos(event)
    const p={...drag.origin,x:Math.round(drag.origin.x+at.x-drag.at.x),y:Math.round(drag.origin.y+at.y-drag.at.y)}
    drag.preview=p;drag.error=inside(p,pieces);board()
  })
  function endDrag(event,cancelled){
    if(!drag||drag.pointer!==event.pointerId)return
    const p=drag.preview
    if(svg.hasPointerCapture(event.pointerId))svg.releasePointerCapture(event.pointerId)
    drag=null
    if(cancelled){update();return}
    if(inside(p,pieces)){update();state(inside(p,pieces),true);return}
    tryPlace(p)
  }
  svg.addEventListener('pointerup',event=>endDrag(event,false))
  svg.addEventListener('pointercancel',event=>endDrag(event,true))
  function exportPNG(){
    const canvas=document.createElement('canvas')
    canvas.width=2000;canvas.height=1480
    const ctx=canvas.getContext('2d')
    const outline=(x,y,w,h,r,fill,stroke=null)=>{
      ctx.beginPath();ctx.roundRect(x,y,w,h,r)
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}
    }
    const words=(str,x,y,size,weight=580,color='#222c20',align='left')=>{
      ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui, sans-serif';ctx.textAlign=align;ctx.fillText(str,x,y)
    }
    ctx.fillStyle='#f3eedb';ctx.fillRect(0,0,2000,1480)
    ctx.fillStyle='#f88351';ctx.fillRect(84,84,38,12)
    words('FIELDCASE · F/01',141,103,34,740)
    words('FOAM FIT RECORD',1916,103,26,650,'#425240','right')
    words('420 × 280 mm interior · 12 mm wall inset · 8 mm minimum gap',84,161,28)
    const sx=95,sy=256,scale=3
    ctx.lineWidth=3
    outline(sx,sy,420*scale,280*scale,27,'#ebead6','#374938')
    ctx.setLineDash([12,10])
    outline(sx+12*scale,sy+12*scale,396*scale,256*scale,13,null,'#748570')
    ctx.setLineDash([])
    words('420 mm',sx+630,233,28,680,'#243023','center')
    ctx.save();ctx.translate(sx+1287,sy+420);ctx.rotate(Math.PI/2);words('280 mm',0,0,28,680,'#243023','center');ctx.restore()
    for(const p of pieces){
      const g=partIndex[p.id],[w,h]=boxSize(p)
      const x=sx+p.x*scale,y=sy+p.y*scale
      outline(x,y,w*scale,h*scale,g.r*scale,g.color,'#263827')
      if(g.profile==='lens'){
        for(const inset of [8,16]){
          ctx.beginPath();ctx.arc(x+w*1.5,y+h*1.5,(w/2-inset)*scale,0,Math.PI*2);ctx.stroke()
        }
      }
      words(g.code+' '+g.profile.toUpperCase(),x+(w*1.5),y+h*1.5-2,w<60?20:25,740,'#18251a','center')
      words(w+' × '+h+' mm',x+(w*1.5),y+h*1.5+31,w<60?18:22,560,'#233325','center')
    }
    words('FROM TOP LEFT',1436,270,24,730)
    pieces.forEach((p,i)=>{
      const g=partIndex[p.id]
      const lineY=347+i*109
      outline(1438,lineY-43,33,33,3,g.color,'#263827')
      words(g.code+'  '+g.name,1489,lineY-15,28,710)
      words('X '+p.x+' / Y '+p.y+' mm  ·  '+(p.turn?90:0)+'°',1489,lineY+21,24,515)
    })
    ctx.lineWidth=4
    ctx.strokeStyle='#263827'
    ctx.beginPath();ctx.moveTo(sx,1148);ctx.lineTo(sx+150,1148);ctx.moveTo(sx,1141);ctx.lineTo(sx,1155);ctx.moveTo(sx+150,1141);ctx.lineTo(sx+150,1155);ctx.stroke()
    words('50 mm',sx+75,1191,24,700,'#263827','center')
    ctx.fillStyle='#d9dac4';ctx.fillRect(84,1247,1832,2)
    words('Footprints only. Confirm depth and finger clearance against the physical gear.',84,1329,28,560)
    words('Measure the scale bar on your print before transferring the plan.',84,1373,26,590,'#475444')
    canvas.toBlob(blob=>{
      if(!blob){state('Could not export this drawing. Try again.',true);return}
      const url=URL.createObjectURL(blob)
      const save=Object.assign(document.createElement('a'),{href:url,download:'fieldcase-f01-foam-layout.png'})
      document.body.append(save);save.click();save.remove()
      setTimeout(()=>URL.revokeObjectURL(url),5000)
      state('Saved PNG with '+pieces.length+(pieces.length===1?' piece.':' fitted pieces.'))
    },'image/png')
  }
  download.addEventListener('click',exportPNG)
  const thumb=sel('.rail i')
  function scrollMark(){
    const space=document.documentElement.scrollHeight-innerHeight
    const t=space>0 ? Math.max(0,Math.min(1,scrollY/space)) : 0
    thumb.style.transform='translateY('+t*Math.max(0,innerHeight-62)+'px)'
  }
  addEventListener('scroll',scrollMark,{passive:true})
  addEventListener('resize',scrollMark,{passive:true})
  new ResizeObserver(scrollMark).observe(document.body)
  document.documentElement.dataset.enabled=''
  new ResizeObserver(board).observe(svg)
  update()
  state(pieces.length?'Layout ready. Select a piece to move it.':'Empty case. Add equipment to begin.')
})()
