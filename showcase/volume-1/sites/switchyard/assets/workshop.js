"use strict";

const select = q => document.querySelector(q)
const each = (q, fn) => document.querySelectorAll(q).forEach(fn)
const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const paints = {
  red: ["Vermilion", "#e43e18", "#8d1d0b", "#ff8e4a"],
  green: ["Pine", "#197552", "#093c39", "#66b981"],
  blue: ["Cobalt", "#154faa", "#072d6a", "#499bfa"],
  gold: ["Sunflower", "#ffb922", "#a5560d", "#ffda7a"]
}
const routes = {
  harbour: {
    title: "Harbour",
    path: "M172 403 C113 403 84 368 84 303 C84 244 126 222 183 211 C251 198 220 70 353 70 L607 70 C702 70 733 137 733 236 C733 347 693 403 590 403 Z",
    duration: 12.5
  },
  hill: {
    title: "Hillside",
    path: "M174 357 C107 357 55 320 55 245 C55 133 124 72 231 72 C315 72 327 147 420 146 C515 145 510 63 601 63 C704 63 747 141 747 249 C747 314 698 357 634 357 Z",
    duration: 14.5
  }
}
const state = {route:"harbour", paint:"red", width:128, pace:1, running:!reduced.matches, progress:.48, metres:0}
const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join("")
const railcar = (colour, id, onRails=true) => {
  const [,tone,shade,light] = paints[colour]
  const grad = (tag,colors,horiz=false) => `<linearGradient id="${id}${tag}" ${horiz?'':'x2="0" y2="1"'}>${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
  const g = key => "url(#"+id+key+")"
  const wheel = x => `<g transform="translate(${x} 165)"><circle r="20" fill="#192127" stroke="#424547" stroke-width="2"/><circle r="14" fill="#363831" stroke="#817e6f" stroke-width="1.5"/><circle r="7" fill="#1e2526"/><circle r="4" fill="#a2a094"/></g>`
  const window = (x,w) => `<g transform="translate(${x} 57)"><rect x="-2" y="-2" width="${w+4}" height="43" rx="8" fill="#bf954e"/><rect width="${w}" height="39" rx="6" fill="${g('glass')}" stroke="#3b372d" stroke-width="3"/><path d="M4 13H${w-4}" stroke="#b09b70" stroke-width="2"/><path d="M4 32V5Q5 3 8 3H${w-4}L${w-18} 11Z" fill="#b9dae5" opacity=".22"/></g>`
  return `<svg viewBox="0 0 590 205" width="590" height="205" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>${grad("roof",["#2a373b","#7c8b87","#f3eddc","#c5c6b7","#727d7b","#333b39"])}${grad("shell",["#876843","#f6d590","#fff1c8","#efd29d","#cec09b","#916439"],true)}${grad("body",[shade,tone,tone,tone,tone,shade],true)}${grad("glass",["#0c1a21","#31414a","#274350","#4d6162"])}${grad("lamp",["#fffef7","#fbd67d"])}${grad("steel",["#b9ae98","#465155","#363e39"])}</defs>
    ${onRails?`<path d="M1 193H589" stroke="#bf9d71" stroke-width="14" stroke-dasharray="17 6"/><rect x="1" y="185" width="588" height="7" fill="${g('steel')}"/><path d="M0 183H590" stroke="#655746" stroke-width="3"/>`:""}
    <g fill="#273231"><path d="M93 41V22q0-5 5-5h32q7 0 7 6v3h18v13Z"/><rect x="224" y="19" width="103" height="15" rx="5"/><rect x="376" y="19" width="83" height="16" rx="5"/><rect x="483" y="23" width="25" height="12" rx="3"/></g>
    <path d="M94 21h41m90 2h100m53 0h79" stroke="#929386" stroke-width="3"/>
    <path d="M24 148H564M135 152v18h300v-17" stroke="#19282a" stroke-width="13" fill="#333633"/>
    <path d="M4 137h17v24H4zm562 0h17v24h-17Z" fill="${g("steel")}"/>
    ${[93,156,433,496].map(wheel).join("")}
    ${[85,425].map(x=>`<g transform="translate(${x} 155)"><rect width="80" height="13" fill="${g("steel")}" rx="4"/><rect x="25" width="30" height="15" rx="4" fill="#766d5e"/>${repeat(5,i=>`<path d="M${29+i*5} 1v13" stroke="#323634" stroke-width="3"/>`)}</g>`).join("")}
    <rect x="18" y="32" width="554" height="120" rx="19" fill="${g("shell")}" stroke="#6b4e2d" stroke-width="2"/>
    <path d="M18 105H572V140Q572 155 552 155H37Q18 155 18 141Z" fill="${g("body")}"/>
    <path d="M18 106H572" stroke="${light}" stroke-width="3"/>
    <path d="M19 141H571" stroke="${shade}" stroke-width="5"/>
    <path d="M19 145H571" stroke="#cda96c" stroke-width="1.5"/>
    <path d="M19 53Q22 26 71 26H525Q563 26 572 53Z" fill="${g("roof")}" stroke="#505a52" stroke-width="1.5"/>
    <path d="M32 40Q44 32 76 32H525Q539 32 550 39" stroke="#fcf1d8" stroke-width="2" fill="none"/>
    <path d="M21 53H570" stroke="#e9b766" stroke-width="1.7"/>
    ${[85,443].map(x=>`<rect x="${x}" y="53" width="61" height="100" rx="4" fill="none" stroke="#795333" stroke-width="2"/><path d="M${x+8} 111v16" stroke="#fce8a9" stroke-width="3"/><rect x="${x+2}" y="150" width="58" height="4" fill="#282d2c"/>`).join("")}
    ${window(28,44)}${window(96,39)}${repeat(5,i=>window(157+i*56,48))}${window(454,39)}${window(517,45)}
    <path d="M78 52v96m433-96v96" stroke="#95704b" stroke-width="1.5"/>
    ${[29,561].map(x=>`<circle cx="${x}" cy="120" r="9" fill="#253138"/><circle cx="${x-1}" cy="119" r="6" fill="${g('lamp')}" stroke="#b99253" stroke-width="2"/>`).join("")}
    <path d="M272 117h35l5 4h-43zm-5 7h47l3 4h-54zm-7 7h59l3 3h-65Z" fill="#ffe2a6"/>
    ${[50,94,153,430,492,533].map(x=>`<circle cx="${x}" cy="136" r="1.5" fill="#ffb890"/>`).join("")}
  </svg>`
}
function mapArt(id, move=false) {
  const sea = state.route === "harbour"
  const d = routes[state.route].path
  const [,tone,shade] = paints[state.paint]
  const spruces = (x,y,n) => `<g transform="translate(${x} ${y})">${repeat(n,k=>{
    const seed=x+y*k+67, r = Math.abs(Math.sin(seed*56))
    const dx = (k%5)*22+6*Math.cos(seed*2.7), dy = Math.floor(k/5)*23+12*Math.sin(seed*4.5)
    return `<g transform="translate(${dx} ${dy}) scale(${.62+r*.4})"><path d="m0 4 25 12L3 25-8 21Z" fill="#618452"/><path d="M0 -21 -16 8 -9 7 -19 20 17 20 8 7 14 8Z" fill="${k%3===0?"#2d7253":"#114e48"}"/><path d="M0-21 -15 8 -9 7 -18 20 0 20Z" fill="#419458"/></g>`
  })}</g>`
  const chalet=(x,y,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-25 -14H29L44 0V30H-10Z" fill="#688a51"/><rect x="-30" y="-20" width="60" height="44" fill="#ffe6aa"/><path d="M-34 -23H34V9H-34Z" fill="#ea6737"/><path d="M-34 -7H34V9H-34Z" fill="#b3391b"/><path d="M-7 9H7V24H-7ZM-24 12h7v8h-7ZM17 12h7v8h-7Z" fill="#245752"/><path d="M12-28h8v17h-8Z" fill="#ffde9a"/></g>`
  const texture=`<pattern id="${id}-grass" width="33" height="27" patternUnits="userSpaceOnUse"><path d="M3 9h6m14 13h5" stroke="#6b9b4f" stroke-width="2.6" opacity=".45"/></pattern>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500" role="img" aria-label="${routes[state.route].title} track, top view"><defs><clipPath id="${id}-edge"><rect width="800" height="500" rx="26"/></clipPath>${texture}</defs>
    <g clip-path="url(#${id}-edge)">
      <rect width="800" height="500" fill="#b8d080"/><rect width="800" height="500" fill="url(#${id}-grass)"/>
      ${sea?`<path d="M0 105Q112 102 172 120T311 56L305 0H0Z" fill="#7aa362"/><path d="M0 248 Q54 232 120 261 T338 296L365 346H452L530 316 631 361 591 420 500 453Q373 424 303 490L258 501H0Z" fill="#eff0b3" stroke="#ebe9b5" stroke-width="12"/><path d="M0 254Q62 239 122 267T337 305L359 350H453L531 322 620 362 588 410 498 443Q362 419 292 495L240 505H0Z" fill="#48b6c8"/><path d="M0 272Q53 256 115 289T316 321L339 366H435L501 350 576 357 539 411Q363 395 260 500H0Z" fill="#269baa"/><path d="M115 351h52m12-29h29m10 53h38m40-30h21m-95 87h30m163-57h44" stroke="#b8edf1" stroke-width="5" stroke-linecap="round"/><path d="M341 295 H502 V351H341Z" fill="#dbba88"/><path d="M346 352H496" stroke="#90613c" stroke-width="7"/>${chalet(370,291)}${chalet(450,277)}${chalet(553,235,-12)}${spruces(225,27,9)}${spruces(617,185,10)}${spruces(336,135,13)}${spruces(174,100,5)}${spruces(620,450,10)}
      <g transform="translate(102 397)"><circle r="55" fill="#b3a68a"/><circle r="43" fill="#91aa60"/><circle r="32" fill="#ffe8be"/><circle r="24" fill="#da4721"/><circle r="12" fill="#fff3cd"/><circle r="7" fill="#b72c15"/></g>
      <g transform="translate(238 342) rotate(-23)"><path d="M-23 4H24L15 14H-15Z" fill="#db4a1b"/><path d="M0-32V0H-19Zm4 5L19 0H4Z" fill="#fff5c8"/></g>`:`<path d="M280 0Q474 46 411 194T513 500H770Q520 299 536 191T517 0Z" fill="#7ba05b"/><path d="M386-15Q510 70 433 214T573 524" stroke="#dbeabc" stroke-width="76" fill="none"/><path d="M386-15Q510 70 433 214T573 524" stroke="#3eb6cf" stroke-width="54" fill="none"/><path d="M386-15Q512 71 434 217T575 524" stroke="#b8f5fb" stroke-width="6" stroke-dasharray="29 42" fill="none"/>
      ${spruces(160,166,12)}${spruces(307,195,9)}${spruces(560,130,10)}${spruces(80,418,12)}${spruces(525,244,10)}${spruces(675,391,10)}${chalet(250,281,5)}${chalet(329,281,-6)}${chalet(648,242,14)}
      <path d="M154 34Q267-40 340 30L463-13 623 3 630 19 545 42 469 26 287 51Z" fill="#68817c"/>
      <path d="M324 357H584" stroke="#816650" stroke-width="62"/><path d="M324 357H584" stroke="#eed5a3" stroke-width="58" stroke-dasharray="25 9"/>`}
      <path d="${d}" fill="none" stroke="#b48b69" stroke-width="32"/>
      <path d="${d}" fill="none" stroke="#f3d9ac" stroke-width="25"/>
      <path d="${d}" fill="none" stroke="#765646" stroke-width="24" stroke-dasharray="5 6"/>
      <path d="${d}" fill="none" stroke="#26363b" stroke-width="16"/>
      <path id="${move?'track-ui':'centreline'}" d="${d}" fill="none" stroke="#f0cec1" stroke-width="8"/>
      ${move?`<g id="dot"><circle r="26" fill="#fff9eb" stroke="#081c36" stroke-width="4"/><circle r="16" fill="${tone}"/></g>`:`<g transform="translate(440 ${sea?403:357})"><rect x="-47" y="-16" width="96" height="33" rx="8" fill="${tone}" stroke="${shade}" stroke-width="3"/><rect x="-36" y="-12" width="74" height="24" rx="5" fill="#f3e3bb"/><rect x="-25" y="-8" width="34" height="16" fill="#8a979a"/></g>`}
    </g><rect x="2" y="2" width="796" height="496" rx="26" fill="none" stroke="#544832" stroke-width="4"/>
  </svg>`
}
const formatLength=()=>state.metres.toFixed(2)+" m"
const widthText=()=>state.width+" × "+state.width*5/8+" cm"
const lap=()=>routes[state.route].duration*state.width/128/state.pace
function makeSheet(){
  const route=routes[state.route].title
  const colour=paints[state.paint][0]
  const w=state.width
  const map=mapArt("paper")
  const train=railcar(state.paint,"print",false)
  const bar=8000/w
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 850" width="${w*1.25}mm" height="${w*850/800}mm" data-route="${state.route}" data-paint="${state.paint}" data-width="${w}" data-length="${state.metres.toFixed(5)}" role="img" aria-label="Switchyard ${route} track plan">
<title>Switchyard · ${route} · ${colour}</title>
<rect width="1000" height="850" fill="#fff9eb"/>
<g fill="#081c36" font-family="Arial, Helvetica, sans-serif">
<text x="54" y="64" font-size="46" font-weight="800" letter-spacing="-2">Switchyard</text>
<text x="946" y="64" text-anchor="end" font-size="33" font-weight="700">${route} / ${colour}</text>
<path d="M54 84H946" stroke="#081c36" stroke-width="3"/>
<g transform="translate(100 110)">${map}</g>
<path d="M100 619v24m0-12h800m0-12v24M88 110H61m14 0v500m13 0H61" stroke="#081c36" stroke-width="2" fill="none"/>
<rect fill="#fff9eb" x="431" y="613" width="138" height="36"/>
<text x="500" y="640" text-anchor="middle" font-size="26" font-weight="700">${w} cm</text>
<g transform="translate(76 360) rotate(-90)"><rect x="-69" y="-19" width="138" height="38" fill="#fff9eb"/><text y="8" text-anchor="middle" font-size="26" font-weight="700">${w*5/8} cm</text></g>
<g transform="translate(55 659) scale(.645)">${train}</g>
<text x="466" y="701" font-weight="700" font-size="27">${widthText()} board</text>
<text x="466" y="740" font-size="25">Centreline ${formatLength()}</text>
<text x="466" y="779" font-size="25">Scale 1:10</text>
<path d="M774 740v-15m0 7h${bar}m0-7v15" fill="none" stroke="#081c36" stroke-width="4"/>
<text x="774" y="775" font-size="22">10 cm</text>
<path d="M54 798H946" stroke="#081c36" stroke-width="2"/><text x="54" y="829" font-size="21">Print at 100%. Concept layout only. Check your model’s radius and clearances.</text></g></svg>`
}
let track, distance, fileURL
function updatePace(){
  select("#lap").textContent=lap().toFixed(1)+" s"
  select("#multiplier").textContent=state.pace+"×"
  select("#pace").setAttribute("aria-valuetext",state.pace+" times normal speed")
  select("#pace").style.setProperty("--progress",(state.pace-.5)/1.5*100+"%")
}
function moveDot(){
  const t=(state.progress+.92)%1
  const phase=t<.8?.57+.52*t/.8:1.09+.48*(t-.8)/.2
  const p=track.getPointAtLength((phase%1)*distance)
  select("#dot").setAttribute("transform","translate("+p.x+" "+p.y+")")
}
function syncPlayback(){
  each(".play",btn=>{
    const name=state.running?"Pause train":"Start train"
    btn.setAttribute("aria-label",name)
    btn.title=name
    btn.querySelector("use").setAttribute("href",state.running?"#pause":"#run")
  })
}
const scenes={harbour:select("#harbour-art"),hill:select("#hill-art")}
const fetchScene=route=>{scenes[route].loading="eager"}
function showScene(){
  const route=state.route
  const next=scenes[route]
  const reveal=()=>{
    if(state.route===route)for(const scene of Object.values(scenes))scene.hidden=scene!==next
  }
  fetchScene(route)
  if(next.complete&&next.naturalWidth)reveal()
  else next.decode().then(reveal,reveal)
}
function update(){
  const name=routes[state.route].title
  const paint=paints[state.paint][0]
  each("button[data-route]",btn=>btn.setAttribute("aria-pressed",btn.dataset.route===state.route))
  each("button[data-paint]",btn=>btn.setAttribute("aria-pressed",btn.dataset.paint===state.paint))
  each("button[data-size]",btn=>btn.setAttribute("aria-pressed",Number(btn.dataset.size)===state.width))
  select("#paint-name").textContent=paint
  select("#size-name").textContent=widthText()
  select("#take-size").textContent=widthText()
  select("#route-name").textContent=name
  select("#take-colour").textContent="in "+paint
  select("#engine-view").innerHTML=railcar(state.paint,"work")
  select("#engine-view").setAttribute("aria-label",paint+" railcar side elevation")
  showScene()
  select("#plan").innerHTML=mapArt("diagram",true)
  track=select("#track-ui")
  distance=track.getTotalLength()
  state.metres=distance*state.width/80000
  select("#length").textContent=formatLength()
  moveDot()
  updatePace()
  syncPlayback()
  select("#sheet").innerHTML=makeSheet()
  if(fileURL)URL.revokeObjectURL(fileURL)
  fileURL=URL.createObjectURL(new Blob([makeSheet()],{type:"image/svg+xml;charset=utf-8"}))
  each("#sheet-save,#download",el=>{
    el.href=fileURL
    el.download=["switchyard",state.route,state.width,state.paint].join("-")+".svg"
  })
  select("#download-note").textContent=""
  select("#announce").textContent=name+", "+paint+", "+widthText()+". Track: "+formatLength()
  document.dispatchEvent(new Event("design"))
}
each("button[data-route]",btn=>btn.addEventListener("click",()=>{
  if(state.route!==btn.dataset.route)state.progress=.48
  state.route=btn.dataset.route
  update()
}))
each("button[data-route]",btn=>{
  for(const intent of ["pointerenter","pointerdown","focus"])btn.addEventListener(intent,()=>fetchScene(btn.dataset.route),{passive:true})
})
each("button[data-paint]",btn=>btn.addEventListener("click",()=>{state.paint=btn.dataset.paint;update()}))
each("button[data-size]",btn=>btn.addEventListener("click",()=>{state.width=Number(btn.dataset.size);update()}))
select("#pace").addEventListener("input",e=>{state.pace=Number(e.target.value);updatePace()})
each(".play",btn=>btn.addEventListener("click",()=>{
  state.running=!state.running
  syncPlayback()
  document.dispatchEvent(new Event("travel"))
}))
reduced.addEventListener("change",e=>{if(e.matches){state.running=false;syncPlayback();document.dispatchEvent(new Event("travel"))}})
const menuButton=select(".nav-trigger")
function menu(show){
  menuButton.setAttribute("aria-expanded",show)
  menuButton.setAttribute("aria-label",show?"Close menu":"Open menu")
  select("#menu").classList.toggle("open",show)
}
menuButton.onclick=()=>menu(menuButton.getAttribute("aria-expanded")!=="true")
document.addEventListener("click",e=>{if(!menuButton.contains(e.target))menu(false)})
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menuButton.getAttribute("aria-expanded")==="true"){menu(false);menuButton.focus()}})
select("header").addEventListener("focusout",e=>{if(!select("header").contains(e.relatedTarget))menu(false)})
const detail=select("#detail")
select("#inspect").onclick=()=>detail.showModal()
select(".close").onclick=()=>detail.close()
select("#back").onclick=e=>{e.preventDefault();detail.close()}
detail.addEventListener("click",e=>{if(e.target===detail){const r=detail.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)detail.close()}})
each("#sheet-save,#download",a=>a.addEventListener("click",()=>{select("#download-note").textContent="SVG prepared. Open it at 100% to print."}))
update()

const scrollRail=select("[data-page-scrollbar]")
function scrollRead(){
  const length=document.documentElement.scrollHeight-window.innerHeight
  scrollRail.style.setProperty("--read",Math.min(1,Math.max(0,scrollY/(length||1))))
}
scrollRail.classList.add("active")
window.addEventListener("scroll",scrollRead,{passive:true})
window.addEventListener("resize",scrollRead)
scrollRead()
