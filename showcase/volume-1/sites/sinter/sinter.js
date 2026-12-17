const $ = query => document.querySelector(query)
const $$ = query => [...document.querySelectorAll(query)]
const measure = () => 400 + state.joint*3
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const signature = new Path2D('M96 0H44C16 0 0 10 0 28c0 20 17 25 41 25H0v47h52c28 0 44-10 44-29 0-19-17-24-41-24h41Z M102 0h47v100h-47zM155 100V0l57 43V0h44v100l-57-43v43zM262 0h99v40h-27v60h-45V40h-27zM367 0h85v32h-42v6h35v24h-35v6h42v32h-85Z M458 0h55c25 0 39 13 39 33 0 18-11 30-30 33l33 34h-97Z')
const undo = []
let wallFrame, keyFrame, messageTimer
let isReady = false
let revision = 0
const still = choice => ({...choice,cells:[...choice.cells]})
const turnIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11a9 9 0 1 0-3 8M21 4v7h-7"/></svg>'
function message(text) {
  $('#status').textContent=text
  clearTimeout(messageTimer)
  messageTimer=setTimeout(()=>$('#status').textContent='',2400)
}
function face(name,canvas) {
  const g=canvas.getContext('2d')
  g.fillStyle='#ffe6df'
  g.fillRect(0,0,170,170)
  g.fillStyle='#720c11'
  motifs[name].forEach((t,index)=>{
    const x=(index%2)*87+(t===1||t===2?83:0)
    const y=(index>>1)*87+(t>=2?83:0)
    g.beginPath()
    g.moveTo(x,y)
    g.arc(x,y,77,t*Math.PI/2,(t+1)*Math.PI/2)
    g.fill()
  })
}
function registerCells() {
  const holder=$('#cells')
  state.cells.forEach((value,i)=>{
    const b=document.createElement('button')
    b.type='button'
    b.innerHTML=turnIcon
    b.addEventListener('click',()=>{
      undo.push({cells:[...state.cells],pattern:state.pattern})
      if(undo.length>128)undo.shift()
      state.cells[i]=(state.cells[i]+1)%4
      state.pattern=Object.keys(motifs).find(p=>repeat(p).every((v,k)=>v===state.cells[k]))||'Custom'
      repaint()
    })
    holder.appendChild(b)
  })
  $('#undo').addEventListener('click',()=>{
    if(!undo.length)return
    Object.assign(state,undo.pop())
    repaint()
  })
}
function switchField(id) {
  const controls=$$('#'+id+' button')
  controls.forEach((b,i)=>{
    const value=b.getAttribute('aria-label')
    if(id==='grout')b.style.backgroundColor='rgb('+grout[value].join(',')+')'
    if(id==='glaze')render(b.firstElementChild,'sample',{...state,glaze:value},i+1)
    if(id==='pattern')face(value,b.firstElementChild)
    b.addEventListener('click',()=>{
      if(state[id]===value)return
      state[id]=value
      if(id==='pattern'){
        undo.length=0
        state.cells=repeat(value)
      }
      repaint()
    })
  })
}
function labels() {
  for(const id of ['glaze','grout','pattern']){
    $('#'+id+'-name').textContent=state[id]
    for(const b of $$('#'+id+' button'))b.setAttribute('aria-pressed',String(b.getAttribute('aria-label')===state[id]))
  }
  $$('#cells button').forEach((b,i)=>{
    const row=(i>>2)+1,col=(i&3)+1
    b.setAttribute('aria-label','Row '+row+', column '+col+', glaze at '+names[state.cells[i]]+'. Turn clockwise')
  })
  $('#undo').disabled=!undo.length
  $('#measure').value=state.joint+' mm'
  $('#width').setAttribute('aria-valuetext',state.joint+' millimetres')
  $('#size').textContent=measure()+' × '+measure()+' mm'
  $('#wall').setAttribute('aria-label','Arc 100 in '+state.glaze+', '+state.pattern+' pattern with '+state.grout+' grout and '+state.joint+' mm joints.')
}
async function paintWall() {
  const wall=$('#wall')
  if(!wall.clientWidth)return
  const factor=Math.min(1.46,Math.sqrt(1760000/(wall.clientWidth*wall.clientHeight)),Math.max(1.25,devicePixelRatio))
  const width=Math.round(factor*wall.clientWidth),height=Math.round(factor*wall.clientHeight)
  if(wall.width!==width||wall.height!==height){
    wall.width=width
    wall.height=height
  }
  if(!await paint(wall,'wall',still(state),revision))return
  wall.classList.add('ready')
  if(!reduced.matches&&revision)wall.animate([{filter:'brightness(1.18) saturate(.72)'},{filter:'none'}],{duration:460,easing:'cubic-bezier(.33,1,.68,1)'})
}
async function paintKey() {
  const key=$('#key')
  const s=Math.min(980,Math.round(key.clientWidth*1.6))
  if(key.width!==s)key.width=key.height=s
  await paint(key,'board',still(state),revision)
}
function repaint() {
  if(!isReady)return
  labels()
  revision++
  clearTimeout(wallFrame)
  clearTimeout(keyFrame)
  const wallNear=$('#wall').getBoundingClientRect().bottom>0
  wallFrame=setTimeout(paintWall,wallNear?8:165)
  keyFrame=setTimeout(paintKey,wallNear?88:4)
}
function rule(g,y) {
  g.fillStyle='#720c11'
  g.fillRect(96,y,1608,3)
}
async function save() {
  if(!isReady)return
  const chosen=still(state)
  const dim=measure()
  const canvas=document.createElement('canvas'),result=document.createElement('canvas')
  canvas.width=canvas.height=1608
  result.width=1800
  result.height=2200
  const g=result.getContext('2d',{alpha:false})
  const buttons=$$('[data-save]')
  buttons.forEach(b=>b.disabled=true)
  try {
    await document.fonts.ready
    await new Promise(done=>setTimeout(done,28))
    render(canvas,'board',chosen)
    g.fillStyle='#ffd8d4'
    g.fillRect(0,0,1800,2200)
    g.fillStyle='#720c11'
    g.save()
    g.translate(96,66)
    g.scale(.82,.82)
    g.fill(signature)
    g.restore()
    g.font='700 44px Manrope, sans-serif'
    g.textAlign='right'
    g.fillText('Arc 100   /   '+chosen.pattern,1704,140)
    rule(g,190)
    g.drawImage(canvas,96,238)
    rule(g,1894)
    g.font='700 44px Manrope, sans-serif'
    g.textAlign='left'
    g.fillText(chosen.glaze+' glaze',96,1980)
    g.textAlign='right'
    g.fillText(chosen.grout+' grout   /   '+chosen.joint+' mm',1704,1980)
    g.font='400 37px Manrope, sans-serif'
    g.textAlign='left'
    g.fillText('16 tiles   /   100 × 100 mm',96,2054)
    g.textAlign='right'
    g.fillText('Board   /   '+dim+' × '+dim+' mm',1704,2054)
    g.textAlign='left'
    g.font='400 30px Manrope, sans-serif'
    g.fillText('Screen sample only. Colours vary with light.',96,2130)
    const blob=await new Promise(done=>result.toBlob(done,'image/png'))
    if(!blob)throw new Error('Empty image')
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob)
    link.download=['Sinter',chosen.pattern,chosen.glaze,chosen.grout,chosen.joint+'mm'].join('-')+'.png'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    message('Sample board ready. PNG · 1800 × 2200 px')
  }catch{
    message('The PNG could not be made. Try saving again.')
  }finally{buttons.forEach(b=>b.disabled=false)}
}
async function start() {
  await tex.decode()
  material()
  registerCells()
  for(const id of ['glaze','pattern','grout'])switchField(id)
  $('#width').addEventListener('input',event=>{
    state.joint=Number(event.currentTarget.value)
    repaint()
  })
  for(const b of $$('[data-save]')){
    b.disabled=false
    b.addEventListener('click',save)
  }
  isReady=true
  labels()
  await paintWall()
  $('.elevation img').setAttribute('aria-hidden','true')
  await paintKey()
  document.documentElement.dataset.ready='yes'
  let timer
  window.addEventListener('resize',()=>{
    clearTimeout(timer)
    timer=setTimeout(()=>{paintWall();paintKey()},160)
  })
  for(const a of $$('[data-use]'))a.addEventListener('click',()=>{
    state.glaze=a.dataset.use
    repaint()
  })
  const strip=$$('.strip canvas')
  function note(index) {
    if(!strip[index])return
    const glaze=Object.keys(glazes)[index]
    render(strip[index],'note',{...state,glaze},index+1)
    requestAnimationFrame(()=>note(index+1))
  }
  note(0)
}
start().catch(()=>{
  message('This browser could not draw the tile samples.')
})
function progress() {
  const page=document.documentElement
  const depth=limit((scrollY+page.clientHeight)/page.scrollHeight)
  $('[data-page-scrollbar]').style.setProperty('--depth',depth)
}
progress()
window.addEventListener('scroll',progress,{passive:true})
window.addEventListener('resize',progress)
