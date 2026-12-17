(() => {
  const $ = sel => document.querySelector(sel)
  const all = sel => Array.from(document.querySelectorAll(sel))
  const artwork = {
    fetch: {name:'Fetch, a whippet with a flying disc',inkA:0,inkB:1,dots:7,balance:0,shift:2},
    bloom: {name:'In bloom, a cluster of poppies',inkA:2,inkB:3,dots:9,balance:-5,shift:2},
    eddy: {name:'Eddy, a koi in motion',inkA:4,inkB:6,dots:8,balance:7,shift:5}
  }
  const main=$('#result')
  const plates=all('[data-plate]')
  const samples=all('[data-key]')
  const inputs=all('.adjust input')
  const info=$('#notice')
  const sizes='1 proof + 2 plates · PNG'
  const picker=$('#colors')
  const preview=Pigment.stock()
  const preferStatic=matchMedia('(prefers-reduced-motion: reduce)')
  const controls=['#pickA','#pickB','#download','#upload','#reset','#compare','#divider','[data-plate]','[data-key]','.adjust input']
  let state,values,dots,bits,selected='inkA',view=0,request=0,changed=false,inFlight=false
  function move(element,from,duration) {
    if(preferStatic.matches || !element.animate) return
    element.getAnimations().forEach(a=>a.cancel())
    element.animate([{transform:from},{transform:'translate(0,0)'}],{duration,easing:'cubic-bezier(.15,.83,.3,1)'})
  }
  function lock(active) {
    inFlight=active
    for(const element of all(controls.join(','))) {
      element.disabled=active || (!bits && !element.matches('#upload,#reset,[data-key]'))
    }
  }
  let comparing=false
  let coverage=[]
  const divider=$('#divider')
  const split=$('#split')
  const overlay=Pigment.stock()
  const proof=Pigment.stock()
  function measure() {
    let countA=0,countB=0,both=0
    for(let i=0;i<bits.length;i++) {
      const flags=bits[i]
      countA+=flags&1
      countB+=flags>>1
      both+=Number(flags===3)
    }
    coverage=[0,countA,countB,both].map(n=>(100*n/bits.length).toFixed(1)+'%')
  }
  function swatch(dest,ink,colors) {
    const ctx=dest.getContext('2d')
    const pic=ctx.createImageData(dest.width,dest.height)
    const row=new Uint32Array(pic.data.buffer)
    const marks=ink===1?dots.first:dots.second
    const steps=[255,255,255,255,217,179,128,88,46,16]
    for(let y=0;y<dest.height;y++) {
      for(let x=0;x<dest.width;x++) {
        const step=steps[Math.floor(x*steps.length/dest.width)]
        row[y*dest.width+x]=step>marks[y*Pigment.width+x]?colors[ink]:colors[0]
      }
    }
    ctx.putImageData(pic,0,0)
  }
  function slide() {
    const x=Math.round(divider.valueAsNumber*Pigment.width/100)
    const w=Pigment.width-x
    const h=Pigment.height
    const ctx=main.getContext('2d')
    if(x) ctx.drawImage(proof,0,0,x,h,0,0,x,h)
    if(w) ctx.drawImage(overlay,x,0,w,h,x,0,w,h)
    split.style.setProperty('--seam',divider.value+'%')
    divider.setAttribute('aria-valuetext',divider.value+'% proof, '+(100-divider.valueAsNumber)+'% plate '+(view===1?'A':'B'))
  }
  divider.oninput=slide
  function describe() {
    for(const input of inputs){
      input.value=state[input.id]
      const present=input.valueAsNumber
      const value=present>0 && input.id==='balance' ? '+'+present : String(present)
      input.nextElementSibling.textContent=value
      input.setAttribute('aria-valuetext',input.id==='balance'?(present===0?'Equal':Math.abs(present)+' toward ink '+(present>0?'B':'A')):present+' pixels')
    }
    for (const [i,slot] of ['inkA','inkB'].entries()) {
      const pair=plates[i+1]
      const chip=$(i?'#pickB':'#pickA')
      const name=Pigment.names[state[slot]]
      const letter=i?'B':'A'
      chip.querySelector('b').textContent=name
      chip.querySelector('small').textContent='Plate '+letter+' · '+coverage[i+1]
      chip.setAttribute('aria-label','Ink '+letter+': '+name+'. '+coverage[i+1]+' coverage. Choose ink')
      pair.setAttribute('aria-label','View plate '+letter+', '+name)
    }
    for(const i of [0,1,2]) plates[i].setAttribute('aria-pressed',String(i===view))
    for(const button of samples) button.setAttribute('aria-pressed',String(button.dataset.key===state.key))
    const plate='Plate '+(view===1?'A':'B')
    const label=comparing?'Proof compared with '+plate:view?plate:'Combined proof, '+coverage[3]+' overprint'
    main.setAttribute('aria-label',label+': '+state.name)
    $('#title').textContent=state.name.split(',')[0]
    $('#leftLegend').textContent=comparing?'Proof':view?plate:'Both inks'
    $('#rightLegend').textContent=comparing?plate:view?Pigment.names[state[view===1?'inkA':'inkB']]:coverage[3]+' overprint'
    $('#compare').setAttribute('aria-pressed',String(comparing))
    split.hidden=!comparing
  }
  function render(recreate=true,repaint=true) {
    if (recreate) {
      bits=Pigment.masks(values,dots,state.balance,state.shift)
      measure()
    }
    const inks=Pigment.palette(state.inkA,state.inkB)
    const primary=comparing?0:view
    const current=Pigment.print(comparing?proof:main,bits,inks,primary)
    if(comparing) {
      Pigment.print(overlay,bits,inks,view)
      slide()
    }
    if (repaint) {
      for(const i of [0,1,2]) {
        const source=i===primary?current:comparing && i===view?overlay:Pigment.print(preview,bits,inks,i)
        const dest=plates[i].querySelector('canvas'), ctx=dest.getContext('2d')
        ctx.imageSmoothingQuality='high'
        ctx.drawImage(source,0,0,dest.width,dest.height)
      }
      swatch($('#pickA canvas'),1,inks)
      swatch($('#pickB canvas'),2,inks)
    }
    describe()
    info.textContent=sizes
  }
  function toStudio() {
    $('.stage').focus({preventScroll:true})
    $('#studio').scrollIntoView()
  }
  async function load(key,src,focus=false) {
    if (inFlight) return
    lock(true)
    info.textContent='Preparing print…'
    try {
      const photo=new Image()
      photo.src=src || await Pigment.load(key)
      await photo.decode()
      if (photo.naturalWidth*photo.naturalHeight>50000000) throw new Error('Image too large')
      const next=src?{...state,key:'custom',name:'Your image'}:{...artwork[key],key}
      const content=Pigment.separate(photo,key)
      dots=Pigment.screen(next.dots)
      values=content
      state=next
      comparing=false
      divider.value=50
      view=0
      render()
      $('.standin').hidden=true
      main.hidden=false
      document.documentElement.dataset.ready='yes'
      if(focus || src) move($('.sheet'),'translateY(-6px)',220)
      if (focus) toStudio()
    } catch {
      info.textContent=src?'Couldn’t open that file. Try another image.':'Couldn’t load the print. Try again.'
    } finally {
      if(src) URL.revokeObjectURL(src)
      lock(false)
    }
  }
  function openInk(slot) {
    selected=slot
    const a=slot==='inkA'
    $('#pickTitle').textContent=a?'Ink A':'Ink B'
    $('#choices').replaceChildren()
    for(const [index,name] of Pigment.names.entries()) {
      const button=document.createElement('button')
      button.type='button'
      button.setAttribute('aria-pressed',String(index===state[slot]))
      button.disabled=index===state[a?'inkB':'inkA']
      const tile=document.createElement('i')
      tile.style.setProperty('--swatch',Pigment.colors[index])
      button.append(tile,name)
      button.onclick=()=>{
        picker.close()
        if(state[selected]===index) return
        state[selected]=index
        if(!comparing) view=0
        render(false)
      }
      $('#choices').append(button)
    }
    picker.showModal()
    $('#choices button[aria-pressed=true]').focus()
  }
  picker.addEventListener('click',event=>{
    if(event.target!==picker) return
    const rect=picker.getBoundingClientRect()
    if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) picker.close()
  })
  $('#pickA').onclick=()=>openInk('inkA')
  $('#pickB').onclick=()=>openInk('inkB')
  $('#upload').onclick=()=>$('#file').click()
  $('#file').onchange=event=>{
    const f=event.target.files?.[0]
    event.target.value=''
    if(!f) return
    if(!['image/png','image/jpeg','image/webp'].includes(f.type) || f.size>20000000) {
      info.textContent='Use a JPEG, PNG or WebP under 20 MB.'
      return
    }
    load('custom',URL.createObjectURL(f))
  }
  $('#reset').onclick=()=>load('fetch')
  for(const button of samples) button.onclick=()=>load(button.dataset.key,null,true)
  function inspect(choice,splitView) {
    comparing=splitView
    view=choice
    render(false,false)
    const bed=$('.bed')
    if(bed.getBoundingClientRect().top<6) bed.scrollIntoView({block:'start'})
  }
  for(const plate of plates) plate.onclick=()=>{
    const choice=Number(plate.dataset.plate)
    const target=view===choice && !comparing?0:choice
    inspect(target,comparing && target!==0)
  }
  $('#compare').onclick=()=>{
    inspect(comparing?0:view||1,!comparing)
    if(comparing) divider.focus({preventScroll:true})
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && comparing && !inFlight && !picker.open && menu.hidden) {
      inspect(0,false)
      $('#compare').focus({preventScroll:true})
    }
  })
  function update() {
    if(!request) return
    request=0
    if(changed) dots=Pigment.screen(state.dots)
    changed=false
    render()
  }
  for(const input of inputs) input.oninput=()=>{
    state[input.id]=input.valueAsNumber
    changed ||= input.id==='dots'
    if(!request) request=requestAnimationFrame(update)
  }
  $('#download').onclick=async()=>{
    if(inFlight || !bits) return
    if(request){cancelAnimationFrame(request);update()}
    lock(true)
    info.textContent='Packing the two plates…'
    try {
      const blob=await PressKit.build({...state,bits})
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download='pigment-'+state.key+'.zip'
      document.body.append(a)
      a.click()
      a.remove()
      setTimeout(()=>URL.revokeObjectURL(a.href),60000)
      info.textContent='ZIP ready · 1 proof + 2 plates'
    } catch {
      info.textContent='Export failed. Try again.'
    } finally {
      lock(false)
      $('#download').focus({preventScroll:true})
    }
  }
  const toggle=$('#toggle')
  const menu=$('#phoneNav')
  function openMenu(on) {
    menu.hidden=!on
    toggle.textContent=on?'Close':'Menu'
    toggle.setAttribute('aria-expanded',String(on))
  }
  toggle.onclick=()=>openMenu(menu.hidden)
  menu.onclick=()=>openMenu(false)
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !menu.hidden){openMenu(false);toggle.focus()}
  })
  document.addEventListener('click',e=>{if(!menu.hidden && !e.target.closest('#toggle,#phoneNav'))openMenu(false)})
  document.addEventListener('focusin',e=>{if(!menu.hidden && !e.target.closest('#toggle,#phoneNav'))openMenu(false)})
  matchMedia('(max-width:790px)').addEventListener('change',()=>openMenu(false))
  if('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(item=>item.isIntersecting)) return
      samples.forEach((s,i)=>move(s,'translateY('+(16+i*7)+'px)',270+55*i))
      observer.disconnect()
    },{threshold:.08})
    observer.observe($('#examples'))
  }
  load('fetch')
})()

;(() => {
  const rail=document.querySelector('.rail')
  const mark=rail.firstElementChild
  const root=document.documentElement
  let hide
  function range() {
    return Math.max(0,root.scrollHeight-window.innerHeight)
  }
  function update() {
    rail.hidden=range()===0
    const ratio=range()?Math.max(0,Math.min(1,window.scrollY/range())):0
    mark.style.transform='translateY('+ratio*(rail.offsetHeight-mark.offsetHeight)+'px)'
  }
  function seek(event) {
    const rect=rail.getBoundingClientRect()
    const f=(event.clientY-rect.top-mark.offsetHeight/2)/(rect.height-mark.offsetHeight)
    window.scrollTo({top:Math.max(0,Math.min(1,f))*range(),behavior:'instant'})
  }
  rail.onpointerdown=event=>{
    rail.setPointerCapture(event.pointerId)
    seek(event)
  }
  rail.onpointermove=event=>{
    if(rail.hasPointerCapture(event.pointerId)) seek(event)
  }
  window.addEventListener('scroll',()=>{
    update()
    rail.classList.add('active')
    clearTimeout(hide)
    hide=setTimeout(()=>rail.classList.remove('active'),850)
  },{passive:true})
  window.addEventListener('resize',update)
  new ResizeObserver(update).observe(document.body)
  root.classList.add('has-rail')
  update()
})()
