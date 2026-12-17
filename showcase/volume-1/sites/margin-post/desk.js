const el = selector => document.querySelector(selector)
const all = selector => Array.from(document.querySelectorAll(selector))
const views = {
  port:["Port Light","Across the water","A lighthouse and two swifts over a rocky coast"],
  pass:["High Pass","Over the pass","A cable car above an alpine pass"],
  train:["Night Train","On my way","A moonlit train crossing a high viaduct"]
}

const cache = {}
const state = {view:"port",fold:"side",ink:"navy",sheet:"a4"}
const front = el("#front")
const back = el("#back")
const sample = el("#sample")
const caption = el("#caption")
const sign = el("#sign")
const note = el("#note")
const save = el("#save")
const instructions = note.textContent
const sideGuide = el("#fold-line").textContent
const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const wing = new Path2D(el("#wing path").getAttribute("d"))
let edition
let custom = false
let frame = 0
async function acquire(view) {
  if(!plates[view]) {
    const link=document.createElement("script")
    link.src="art/"+view+".js"
    await new Promise((resolve,reject)=>{
      link.onload=resolve
      link.onerror=reject
      document.head.append(link)
    })
    link.remove()
  }
  const art=new Image()
  art.src=plates[view]
  await art.decode()
  return art
}
function load(view) {
  if(!cache[view]) cache[view]=acquire(view)
  return cache[view]
}
function plate(canvas,ink) {
  const ctx=canvas.getContext("2d")
  ctx.fillStyle="#ffffff"
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle=ink
  ctx.textAlign="center"
  ctx.textBaseline="middle"
  return ctx
}
function line(ctx,text,y,size,weight,tracking) {
  ctx.font=weight+" "+size+"px 'Barlow Semi Condensed', sans-serif"
  ctx.letterSpacing=tracking+"px"
  const w=ctx.measureText(text).width
  if(w>1000) {
    const f=1000/w
    ctx.font=weight+" "+(size*f)+"px 'Barlow Semi Condensed', sans-serif"
    ctx.letterSpacing=tracking*f+"px"
  }
  ctx.fillText(text,600,y,1000)
}
function drawFront(canvas,image,ink,text) {
  const ctx=plate(canvas,ink)
  const label=text.trim().toUpperCase()
  ctx.drawImage(image,84,label ? 76 : 131,1032,1238)
  ctx.globalCompositeOperation="screen"
  ctx.fillRect(0,0,1200,1500)
  ctx.globalCompositeOperation="source-over"
  if(label) line(ctx,label,1407,64,700,10)
}
function redraw() {
  const ink=getComputedStyle(el('[data-ink="'+state.ink+'"]')).getPropertyValue("--swatch").trim()
  if(edition) drawFront(front,edition,ink,caption.value)
  const ctx=plate(back,ink)
  ctx.save()
  ctx.translate(474,sign.value.trim() ? 634 : 695)
  ctx.scale(3.35,3.35)
  ctx.fill(wing,"evenodd")
  ctx.restore()
  if(sign.value.trim()) line(ctx,sign.value.trim(),830,49,700,1.3)
  front.setAttribute("aria-label",views[state.view][0]+" cover: "+(caption.value.trim()||"no caption"))
  back.setAttribute("aria-label","Back: winged letter"+(sign.value.trim() ? " and "+sign.value.trim() : ""))
  note.textContent=instructions
}
function activate(key,val) {
  all("[data-"+key+"]").forEach(button=>button.setAttribute("aria-pressed",button.dataset[key]===val ? "true":"false"))
}
async function selectView(view) {
  const current=++frame
  const [name,title,alt]=views[view]
  state.view=view
  save.disabled=true
  el("#view").value=view
  activate("view",view)
  if(!custom) caption.value=title
  edition=null
  try {
    const [image]=await Promise.all([load(view),document.fonts.load('700 24px "Barlow Semi Condensed"')])
    if(frame!==current) return
    edition=image
    el("#editions").dataset.sky=view
    el(".product").setAttribute("aria-label","Make the "+name+" card")
    sample.setAttribute("aria-label",alt)
    drawFront(sample,image,"#081f3a",title)
    redraw()
    save.disabled=false
    if(!reduced.matches && current>1) {
      el(".folded").animate([{transform:"translateY(18px) rotate(11deg) skewX(-4deg)"},{transform:"rotate(6deg) skewX(-4deg)"}],{duration:440,easing:"cubic-bezier(.22,1,.36,1)"})
    }
    document.documentElement.dataset.ready="yes"
  } catch {
    note.textContent="The illustration could not load. Reopen this page with its art folder."
  }
}
function setMode(key,val) {
  state[key]=val
  activate(key,val)
  if(key==="ink") el("#ink-name").textContent=el('[data-ink="'+val+'"]').getAttribute("aria-label").replace(" ink","")
  if(key==="fold") {
    el(".spread").classList.toggle("top",val==="top")
    el("#fold-line").textContent=val==="side" ? sideGuide : "Mark the crease between the arrows before trimming to the corner marks. Fold the upside-down panel behind the cover."
  }
  redraw()
}
all("[data-view]").forEach(b=>b.onclick=()=>selectView(b.dataset.view))
for(const key of ["ink","sheet","fold"]) all("[data-"+key+"]").forEach(b=>b.onclick=()=>setMode(key,b.dataset[key]))
el("#view").onchange=event=>selectView(event.target.value)
caption.oninput=()=>{custom=true;redraw()}
sign.oninput=redraw
save.onclick=()=>{
  if(!edition) return
  try {
    const blob=printSheet(front,back,state.fold,state.sheet)
    const link=document.createElement("a")
    link.href=URL.createObjectURL(blob)
    link.download="Margin-Post-"+state.view+"-"+state.ink+"-"+state.fold+"-"+state.sheet+".pdf"
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
    note.textContent="PDF ready. Print "+(state.sheet==="a4"?"A4":"US Letter")+" "+(state.fold==="top"?"portrait":"landscape")+" at 100%, single-sided."
  } catch {
    note.textContent="The PDF could not be saved. Try another browser with downloads enabled."
  }
}
const travel=el(".rail div")
let railTimeout
function position() {
  const distance=document.documentElement.scrollHeight-innerHeight
  const p=distance>0 ? Math.max(0, Math.min(1,scrollY/distance)) : 0
  travel.style.transform="translateY("+(innerHeight-60)*p+"px)"
  travel.parentElement.classList.add("moving")
  clearTimeout(railTimeout)
  railTimeout=setTimeout(()=>travel.parentElement.classList.remove("moving"),950)
}
addEventListener("scroll",position,{passive:true})
addEventListener("resize",position)
selectView("port")
