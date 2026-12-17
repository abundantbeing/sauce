const el = id => document.getElementById(id)
const drafts = [...document.querySelectorAll('input[name=draft]')]
const yarnButtons = [...document.querySelectorAll('.thread')]
const picker = [
  ['Poppy','#ed1828'],['Saffron','#ffb627'],['Blackberry','#3e1239'],['Chalk','#fff3d4'],
  ['Lupine','#7471ed'],['Cobalt','#2144bc'],['Mint','#8dc7a4'],['Pine','#0e5943'],
  ['Marigold','#fa6e17'],['Rose','#f8a1b3'],['Flax','#d1ab6f'],['Graphite','#2c2832']
]
const defaults = picker.slice(0,3).map(ink => ink[1])
const roles = ['Ground','Pinstripe','Field']
let colours = [...defaults]
let choice = 0
const pitch = 24
const count = 48
const size = pitch * count
const tile = document.createElement('canvas')
tile.width = tile.height = size
const tileContext = tile.getContext('2d',{alpha:false})
const textile = tileContext.createImageData(size,size)
const packed = new Uint32Array(textile.data.buffer)
const texture = new Map()
const stage = el('swatch')
const lens = el('loupe')
const sample = el('sample')
const detail = el('detail')
const optical = {x:.63,y:.48}
const pi = Math.PI
const clamp = (n,min,max) => Math.min(Math.max(min,n),max)
const current = () => drafts.find(option => option.checked).value
const warp = (kind,x,y) => {
  if(kind === 'Plain') return ((x+y)&1) === 0
  if(kind === 'Basket') return (((x>>1)+(y>>1))&1) === 0
  return ((x+y)&3)<2
}

function seeded(n) {
  let a = n | 0
  return () => {
    a = Math.imul(1664525,a) + 1013904223 | 0
    return (a>>>0) / 4294967296
  }
}

function silk(kind) {
  if(texture.has(kind)) return texture.get(kind)
  const side = pitch * 4
  const indices = new Uint8Array(side * side)
  const levels = new Uint8Array(side * side)
  const random = seeded(913)
  for(let y=0;y<side;y++) {
    for(let x=0;x<side;x++) {
      const col = (x/pitch)|0
      const row = (y/pitch)|0
      const a = (x+.5)/pitch-col-.5
      const b = (y+.5)/pitch-row-.5
      const vertical = warp(kind,col,row)
      const u = vertical?a:b
      const v = vertical?b:a
      const shift = vertical ? col * 1.83 + row*pi*2 : row*.71 + col*pi*2
      const depth = u + .021 * Math.sin(2*pi*v+shift) + .008*(random()-.5)
      const lip = Math.abs(depth)*2
      const height = Math.sqrt(Math.max(0,1-lip*lip))
      const continuation = warp(kind,col+(vertical?0:(v<0?-1:1)),row+(vertical?(v<0?-1:1):0)) === vertical
      const ends = continuation ? 1 : 1 - .39 * Math.pow(2*Math.abs(v),2.6)
      const twist = (v*.96 + Math.asin(clamp(depth*2,-1,1))*.43)*pi*2 + shift
      const plies = .85 + .15*Math.cos(3*twist) + .036*Math.cos(6*twist)
      const strand = .99 + .105*Math.cos(11*twist+Math.sin(shift)+.3*Math.sin(v*7)) + .065*Math.sin(17*twist)
      const key = .36 + height*.90 - depth*.48
      const fiber = random()*.24-.1 + (random()>.979?.27:0)
      const i = y*side+x
      indices[i] = vertical
      levels[i] = Math.round(clamp(149*(key*ends*plies*strand+fiber),17,255))
    }
  }
  const mask = {indices,levels}
  texture.set(kind,mask)
  return mask
}

function coloursFor(hex) {
  const num = parseInt(hex.slice(1),16)
  const values = new Uint32Array(256)
  for(let s=0;s<256;s++) {
    const k = s/144
    const light = Math.max(0,s-151)*.49
    const r = Math.min(255,(num>>16)*k+light)|0
    const g = Math.min(255,((num>>8)&255)*k+light)|0
    const b = Math.min(255,(num&255)*k+light)|0
    values[s] = r | (g<<8) | (b<<16) | (255<<24)
  }
  return values
}

function sett(ground,stripe) {
  const field = count-ground-2*stripe-4
  return [Array(ground).fill(0),Array(stripe).fill(1),[0,0],Array(field).fill(2),[0,0],Array(stripe).fill(1)].flat()
}

function fibreSample(canvas,table) {
  const ctx=canvas.getContext('2d')
  const pic=ctx.createImageData(pitch*6,pitch*5)
  const data=new Uint32Array(pic.data.buffer)
  const {levels}=silk('Basket')
  const side=pitch*4
  for(let y=0;y<pic.height;y++) for(let x=0;x<pic.width;x++) data[y*pic.width+x]=table[levels[(y%side)*side+x%side]]
  ctx.putImageData(pic,0,-4)
}

function weave() {
  const ground=Number(el('ground').value)
  const stripe=Number(el('stripe').value)
  const pattern=sett(ground,stripe)
  const tables=colours.map(coloursFor)
  const random=seeded(18147)
  const jitter=Array.from({length:96},()=>Math.floor((random()-.5)*18))
  const kind=current()
  const {indices,levels}=silk(kind)
  const side=4*pitch
  for(let y=0,i=0;y<size;y++) {
    const row=(y/pitch)|0
    const base=(y%side)*side
    const fill=tables[pattern[row]]
    for(let x=0;x<size;x++,i++) {
      const q=base+x%side
      const col=(x/pitch)|0
      const upright=indices[q]
      const table=upright?tables[pattern[col]]:fill
      const level=levels[q]+jitter[upright?col:count+row]+((random()-.5)*15|0)
      packed[i]=table[clamp(level,0,255)]
    }
  }
  tileContext.putImageData(textile,0,0)
  tileContext.save()
  tileContext.lineWidth=.85
  for(let n=0;n<12800;n++) {
    const x=random()*size
    const y=random()*size
    const horizontal=!warp(kind,Math.floor(x/pitch),Math.floor(y/pitch))
    const dx=(random()-.5)*(horizontal?55:16)
    const dy=(random()-.5)*(horizontal?16:55)
    tileContext.strokeStyle=random()>.36?'rgba(255,244,211,.19)':'rgba(18,6,9,.23)'
    const bend=(random()-.5)*17
    for(const ox of x<32?[0,size]:x>size-32?[0,-size]:[0]) {
      for(const oy of y<32?[0,size]:y>size-32?[0,-size]:[0]) {
        tileContext.beginPath()
        tileContext.moveTo(x+ox,y+oy)
        tileContext.quadraticCurveTo(x+ox+dx*.5+bend,y+oy+dy*.5-bend,x+ox+dx,y+oy+dy)
        tileContext.stroke()
      }
    }
  }
  tileContext.restore()
  el('ground-count').value=ground
  el('stripe-count').value=stripe
  el('ground').setAttribute('aria-valuetext',ground+' threads')
  el('stripe').setAttribute('aria-valuetext',stripe+' threads')
  const names=colours.map(hex=>picker.find(p=>p[1]===hex)?.[0] || hex)
  yarnButtons.forEach((button,index)=>{
    fibreSample(button.querySelector('canvas'),tables[index])
    button.setAttribute('aria-label','Change '+roles[index].toLowerCase()+' yarn: '+names[index])
    button.title=roles[index]+': '+names[index]
  })
  sample.setAttribute('aria-label', names.join(', ')+' check in '+current()+' weave, '+ground+' ground threads and '+stripe+' per pinstripe')
  el('status').textContent=''
  paint()
}

function optics(width,height) {
  const r=lens.offsetWidth/2
  const x = clamp(width*optical.x, r+5,width-r-5)
  const y = clamp(height*optical.y, r+5,height-r-5)
  lens.style.left=x+'px'
  lens.style.top=y+'px'
  return {x,y,r}
}

function cloth(ctx,w,h,scale) {
  ctx.translate(w*.47,h*.51)
  ctx.rotate(-.43)
  ctx.scale(scale,scale)
  ctx.translate(-size*.433,-size*.87)
  ctx.fillStyle=ctx.createPattern(tile,'repeat')
  ctx.fillRect(-size*5,-size*5,size*10,size*10)
}

function paintLoupe() {
  const w=stage.clientWidth
  const h=stage.clientHeight
  const {x,y,r}=optics(w,h)
  const ctx=detail.getContext('2d')
  const aim=detail.width/2
  const unit=aim/r
  ctx.setTransform(unit,0,0,unit,aim,aim)
  ctx.save()
  ctx.beginPath()
  ctx.arc(0,0,r*.94,0,2*pi)
  ctx.clip()
  ctx.scale(3.65,3.65)
  ctx.translate(-x,-y)
  cloth(ctx,w,h,Math.max(3.85,Math.min(w,h)/105)/pitch)
  ctx.restore()
  const rim=ctx.createLinearGradient(-r*.64,-r*.78,r*.67,r*.8)
  for(const [p,c] of [[0,'#fffada'],[.11,'#aa7f4a'],[.24,'#f8e7c1'],[.47,'#d7ad76'],[.67,'#fff4d8'],[.93,'#bd8f5a'],[1,'#faf1de']]) rim.addColorStop(p,c)
  for(const [radius,thickness,colour] of [[.984,.035,'#69401d'],[.967,.062,rim],[.93,.017,'#573413'],[.946,.005,'#fff9e6']]) {
    ctx.strokeStyle=colour
    ctx.lineWidth=r*thickness
    ctx.beginPath()
    ctx.arc(0,0,r*radius,0,2*pi)
    ctx.stroke()
  }
  const glass=ctx.createRadialGradient(0,0,r*.5,0,0,r*.925)
  glass.addColorStop(0,'rgba(30,4,0,0)')
  glass.addColorStop(.82,'rgba(50,12,4,.02)')
  glass.addColorStop(1,'rgba(30,4,0,.53)')
  ctx.beginPath()
  ctx.arc(0,0,r*.924,0,2*pi)
  ctx.fillStyle=glass
  ctx.fill()
  ctx.save()
  ctx.scale(r,r)
  ctx.beginPath()
  ctx.moveTo(-.67,-.56)
  ctx.bezierCurveTo(-.19,-1.08,.54,-.84,.77,-.32)
  ctx.quadraticCurveTo(.59,-.57,.14,-.59)
  ctx.quadraticCurveTo(-.29,-.61,-.67,-.56)
  ctx.fillStyle='rgba(255,250,234,.16)'
  ctx.fill()
  ctx.restore()
}

function paint() {
  const w=stage.clientWidth
  const h=stage.clientHeight
  if(!w||!h) return
  const ratio=Math.min(2,2048/Math.max(w,h))
  sample.width=Math.round(w*ratio)
  sample.height=Math.round(h*ratio)
  const ctx=sample.getContext('2d',{alpha:false})
  ctx.setTransform(sample.width/w,0,0,sample.height/h,0,0)
  cloth(ctx,w,h,Math.max(3.85,Math.min(w,h)/105)/pitch)
  detail.width=detail.height=Math.min(1024,Math.round(lens.offsetWidth*2))
  paintLoupe()
}

let dragging=null
function locate(e) {
  const box=stage.getBoundingClientRect()
  const x=(e.clientX-box.left)/box.width
  const y=(e.clientY-box.top)/box.height
  const u=lens.offsetWidth/2+5
  optical.x=clamp(x,u/box.width,1-u/box.width)
  optical.y=clamp(y,u/box.height,1-u/box.height)
  paintLoupe()
}
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0) return
  dragging=e.pointerId
  stage.setPointerCapture(e.pointerId)
  locate(e)
})
stage.addEventListener('pointermove',e=>{if(e.pointerId===dragging)locate(e)})
stage.addEventListener('lostpointercapture',()=>{dragging=null})
lens.addEventListener('keydown',e=>{
  const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
  if(!delta)return
  e.preventDefault()
  const box=stage.getBoundingClientRect()
  const center=optics(box.width,box.height)
  locate({clientX:box.left+center.x+delta[0]*22,clientY:box.top+center.y+delta[1]*22})
})
lens.addEventListener('click',e=>{
  if(e.detail===0) {
    optical.x=.5
    optical.y=.5
    paintLoupe()
  }
})
const palette=el('palette')
const guide=el('guide')
el('guide-open').addEventListener('click',()=>guide.showModal())
for(const dialog of [palette,guide]) dialog.addEventListener('click',e=>{
  const box=dialog.getBoundingClientRect()
  if(e.target===dialog && (e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)) dialog.close()
})
function recolour(hex) {
  colours[choice]=hex
  palette.close()
  weave()
}
for(const [name,hex] of picker) {
  const ink=document.createElement('button')
  ink.style.backgroundColor=hex
  ink.setAttribute('aria-label',name)
  ink.dataset.hex=hex
  ink.title=name
  ink.addEventListener('click',()=>recolour(hex))
  el('inks').append(ink)
}
el('custom').addEventListener('change',e=>recolour(e.target.value))
yarnButtons.forEach((button,index)=>{
  button.querySelector('.drop').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#pipette"></use></svg>'
  button.addEventListener('click',()=>{
    choice=index
    el('palette-title').textContent=roles[index]+' yarn'
    el('custom').value=colours[index]
    for(const ink of el('inks').children)ink.setAttribute('aria-pressed',String(ink.dataset.hex===colours[index]))
    palette.showModal()
  })
})
drafts.forEach(button=>{
  const diagram=button.nextElementSibling.querySelector('svg')
  const rows=[]
  for(let y=0;y<4;y++)for(let x=0;x<8;x++)if(warp(button.value,x,y))rows.push('<rect x="'+(x*10)+'" y="'+(y*10)+'" width="10" height="10" fill="currentColor"/>')
  diagram.innerHTML=rows.join('')+'<rect x=".6" y=".6" width="78.8" height="38.8" fill="none" stroke="currentColor" stroke-width="1.2"/>'
  button.addEventListener('change',weave)
})
let nextFrame=0
for(const input of [el('ground'),el('stripe')]) input.addEventListener('input',()=>{
  el(input.id+'-count').value=input.value
  cancelAnimationFrame(nextFrame)
  nextFrame=requestAnimationFrame(weave)
})
el('reset').addEventListener('click',()=>{
  colours=[...defaults]
  el('ground').value=22
  el('stripe').value=3
  el('twill').checked=true
  optical.x=.63
  optical.y=.48
  weave()
  el('status').textContent='Original check restored.'
})
el('save').addEventListener('click',()=>{
  cancelAnimationFrame(nextFrame)
  weave()
  const name='Threadform-'+current()+'-48x48.png'
  tile.toBlob(blob=>{
    if(!blob){el('status').textContent='Could not create a tile. Try again.';return}
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob)
    link.download=name
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    el('status').textContent='PNG ready · 1,152 × 1,152 px'
  },'image/png')
})
const rail=document.querySelector('[data-page-scrollbar]')
function progress() {
  const page=document.documentElement
  const travel=page.scrollHeight-page.clientHeight
  page.toggleAttribute('data-short',travel>1)
  if(travel>1) rail.style.setProperty('--read',clamp(page.scrollTop/travel,0,1))
}
window.addEventListener('scroll',progress,{passive:true})
window.addEventListener('resize',progress)
new ResizeObserver(progress).observe(document.body)
new ResizeObserver(paint).observe(stage)
progress()
weave()
document.documentElement.dataset.ready='yes'
