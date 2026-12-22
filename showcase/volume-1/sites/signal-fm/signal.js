const tracks=[
  {name:'Slipstream',artist:'Miro Vale',stock:[226,251,53]},
  {name:'Index',artist:'Laika Noon',stock:[255,118,92]},
  {name:'Soft Focus',artist:'Minor Park',stock:[164,210,255]},
  {name:'In Orbit',artist:'Ida Low',stock:[255,195,44]}
]
const $=s=>document.querySelector(s)
const ink='#080907', tau=Math.PI*2
const cos=Math.cos,sin=Math.sin
const clamp=x=>Math.min(1,Math.max(0,x))
const mix=(a,b,t)=>a+(b-a)*t
const ease=x=>x*x*(3-2*x)
const clock=t=>'0:'+String(Math.floor(t)).padStart(2,'0')
function signalForm(i,u,t,amp){
  const n=u-.5
  const p=tau*u
  const swell=sin(tau*.5*t+p)
  const pulse=amp*13
  if(i===0){
    const shift=.31*sin(2.28*t)+.18*swell
    const a=113+28*cos(p*2)+18*sin(p*3-3.1*t)+pulse
    return [
      -(268+28*sin(t*2+p*2))*cos(1.5*p+shift)+22*swell,
      n*640+26*sin(1.5*p-1.6*t),
      a,49+14*cos(2*t+3*p)+.56*pulse,2.24+.48*sin(p*1.35+1.54*t)+.13*swell
    ]
  }
  if(i===1){
    const z=p-t*.64
    const r=195+46*cos(6*p-1.6*t)+15*swell
    return [
      r*cos(z),r*sin(z),
      135+20*cos(6*p+.84*t)+pulse,61+30*sin(6*p+t),z+.55+.48*sin(6*p-1.6*t)
    ]
  }
  if(i===2){
    const z=.5*p+.68*t
    const x=245*sin(p*2)
    const y=248*sin(p*3+.4*sin(1.6*t))
    const rot=.48*cos(t*1.21)
    return [
      x*cos(rot)-y*sin(rot),y*cos(rot)+x*sin(rot),
      121+14*swell+pulse,62+18*cos(1.84*t+p),z+.81*cos(p*2)
    ]
  }
  const theta=2.15*t+p*2
  const distance=22*sin(p*.5)
  const r=36+375*u+3*sin(theta-5.8*t)+pulse*.48
  return [distance*cos(theta),distance*sin(theta),r,r*(.967+.027*sin(theta)),theta/2]
}
const $$=s=>Array.from(document.querySelectorAll(s))
const audio=$('#audio'), dialog=$('#contents'), seek=$('#seek')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const tone=i=>'rgb('+tracks[i].stock.join(',')+')'
const ordinal=i=>String(i+1).padStart(2,'0')
const artNames=['coil','rosette','knot','spiral']
const cuts=$$('[data-cut]'),notes=$$('.archive details'),rows=$$('[data-song]')
const natural=[0,1,2,3]
const sides=['A1','A2','B1','B2']
let order=natural.slice()
try{
 const saved=JSON.parse(localStorage.getItem('signal:order'))
 if(Array.isArray(saved)&&saved.slice().sort().join('')==='0123'&&saved.length===4&&saved.every(Number.isInteger))order=saved
}catch{}
let selected=order[0],sleeve=selected,started=false,ticking=0,visible=true,archiveVisible=false,lastTime=-1,lastWave=-1,leadIn=0
let seed=381
function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function tear(){
 const path=[]
 for(let side=0;side<4;side++){
  const depth=[.65,1.3,1.35,.5][side]
  for(let i=0;i<164;i++){
   const a=i/164*100,b=depth*(.1+.36*rnd()+.54*Math.abs(Math.sin(a*.21)*Math.sin(a*.46)))
   const point=[[a,b],[100-b,a],[100-a,100-b],[b,100-a]][side]
   path.push(point.map(v=>v.toFixed(2)+'%').join(' '))
  }
 }
 $('.sheet').style.setProperty('--torn','polygon('+path.join(',')+')')
 const bars=Array.from({length:44},(_,i)=>'<rect x="'+(i*6)+'" y="0" width="'+(1+Math.floor(rnd()*5))+'" height="60"/>').join('')
 $('.barcode').style.backgroundImage='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="264" height="60" viewBox="0 0 264 60">'+bars+'</svg>')+'")'
 $('.barcode').style.backgroundSize='100% 100%'
}
function vinyl(){
 const ctx=$('#vinyl').getContext('2d',{willReadFrequently:true})
 ctx.translate(600,600)
 ctx.beginPath();ctx.arc(0,0,599,0,tau);ctx.fillStyle='#040404';ctx.fill()
 const shine=ctx.createConicGradient(-.64,0,0)
 const stops=[[0,19],[.04,45],[.061,94],[.087,43],[.124,34],[.17,12],[.21,6],[.26,14],[.29,27],[.32,38],[.35,20],[.41,7],[.46,7],[.5,19]]
 for(let side=0;side<2;side++)for(const [p,c] of stops)shine.addColorStop(p+.5*side,'rgb('+[c,c,c+2]+')')
 ctx.beginPath();ctx.arc(0,0,594,0,tau);ctx.fillStyle=shine;ctx.fill()
 for(let n=0;n<152;n++){
  const r=221+n*2.39
  ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.lineWidth=1.5
  ctx.strokeStyle='rgba(0,0,0,'+(.35+.56*rnd())+')';ctx.stroke()
  ctx.beginPath();ctx.arc(0,0,r+1.1,0,tau);ctx.lineWidth=.6
  ctx.strokeStyle='rgba(240,239,222,'+(.03+.16*rnd())+')';ctx.stroke()
 }
 for(let r of [207,216,334,336,419,421,510,512,588,596]){
  ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.strokeStyle='rgba(228,225,199,.3)';ctx.lineWidth=1;ctx.stroke()
 }
 const mobile=document.createElement('div')
 mobile.setAttribute('aria-hidden','true');mobile.className='mobile-vinyl'
 const c=mobile.appendChild(document.createElement('canvas'))
 c.width=c.height=1200;c.getContext('2d',{willReadFrequently:true}).drawImage(ctx.canvas,0,0)
 mobile.append($('.label').cloneNode(true))
 mobile.querySelector('b').removeAttribute('id')
 $('.sheet').append(mobile)
}
function motif(ctx,i,t,x,y,size,fill){
 const poses=[]
 let span=0
 for(let j=0;j<79;j++){
  const u=j/78,a=signals[i],k=t*32+1024-u*7,m=Math.floor(k)%1024
  const p=signalForm(i,u,t,mix(a[m],a[(m+1)%1024],k%1)/255)
  const [px,py,rx,ry,r]=p
  span=Math.max(span,Math.abs(px)+Math.hypot(rx*cos(r),ry*sin(r)),Math.abs(py)+Math.hypot(ry*cos(r),rx*sin(r)))
  poses.push(p)
 }
 const scale=size*.48/Math.max(406,span)
 ctx.save();ctx.translate(x+size/2,y+size/2);ctx.scale(scale,scale)
 ctx.strokeStyle=ink;ctx.lineWidth=i===3?1.5:2.4
 for(let j=78;j>=0;j--){
  ctx.beginPath();ctx.ellipse(...poses[j],0,tau);ctx.fillStyle=j%2?ink:fill;ctx.fill();ctx.stroke()
 }
 ctx.restore()
}
const paper=new Image()
paper.src='paper.webp'
function texture(ctx){
 if(location.protocol==="file:"||!paper.complete||!paper.naturalWidth)return
 ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.72;ctx.drawImage(paper,0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore()
}
function jacket(ctx,i,time){
 const w=ctx.canvas.width
 ctx.save();ctx.scale(w/1000,w/1000)
 ctx.fillStyle=tone(i);ctx.fillRect(0,0,1000,1000);ctx.fillStyle=ink
 ctx.font='800 44px DM';ctx.fillText('Signal FM',42,72)
 ctx.font='700 36px monospace';ctx.textAlign='right';ctx.fillText('16 BAR CLUB / '+sides[i],960,72)
 ctx.fillRect(42,94,918,4)
 motif(ctx,i,time,128,100,744,tone(i))
 ctx.fillStyle=ink;ctx.textAlign='left';ctx.font='400 128px Anton';ctx.fillText(tracks[i].name.toUpperCase(),36,948,610)
 ctx.font='800 48px DM';ctx.textAlign='right';ctx.fillText(tracks[i].artist,958,948,296)
 ctx.restore()
}
function edition(){
 let code=0
 const pool=natural.slice()
 order.forEach((v,i)=>{const j=pool.indexOf(v);code+=j*[6,2,1,1][i];pool.splice(j,1)})
 return code+1
}
function printMix(){
 const ctx=$('#cover').getContext('2d',{willReadFrequently:true})
 ctx.fillStyle=ink;ctx.fillRect(0,0,1600,1600)
 ctx.fillStyle='#f2efe3';ctx.font='400 104px Anton';ctx.fillText('16 BAR CLUB',46,130)
 ctx.font='800 64px DM';ctx.textAlign='right';ctx.fillText('Signal FM',1550,126);ctx.textAlign='left'
 order.forEach((i,j)=>{
  const x=38+j%2*768,y=180+Math.floor(j/2)*654
  ctx.fillStyle=tone(i);ctx.fillRect(x,y,756,642)
  motif(ctx,i,.8,x+108,y+4,540,tone(i))
  ctx.fillStyle=ink;ctx.font='400 65px Anton';ctx.fillText(ordinal(j)+'   '+tracks[i].name.toUpperCase(),x+24,y+610,442)
  ctx.font='800 40px DM';ctx.textAlign='right';ctx.fillText(tracks[i].artist,x+724,y+610,238);ctx.textAlign='left'
 })
 ctx.fillStyle='#f2efe3';ctx.font='700 36px monospace'
 ctx.fillText('RUNNING ORDER '+edition()+' OF 24',42,1548)
 ctx.textAlign='right';ctx.fillText('120 BPM    02:08',1558,1548);ctx.textAlign='left'
 texture(ctx)
 $('#cover').ariaLabel='Running order '+edition()+' of 24: '+order.map(i=>tracks[i].name).join(', ')
 $('#edition').textContent='Running order '+edition()+' of 24'
}
function renderOrder(moving=false){
 const positions=rows.map(r=>r.getBoundingClientRect().top)
 const active=document.activeElement
 for(let j=0;j<4;j++){
  const r=rows[order[j]]
  r.querySelector('.up').disabled=j===0
  r.querySelector('.down').disabled=j===3
  $('#order').append(r)
 }
 if(moving&&active&&active.closest('#order'))(active.disabled?active.parentElement.querySelector('button:not(:disabled)'):active).focus({preventScroll:true})
 if(moving&&!reduce.matches)rows.forEach((r,i)=>{
   const delta=positions[i]-r.getBoundingClientRect().top
   if(delta)r.animate([{transform:'translateY('+delta+'px)'},{transform:'none'}],{easing:'cubic-bezier(.16,1,.3,1)',duration:320})
 })
 if(moving){
  $('#change').textContent='Running order: '+order.map(i=>tracks[i].name).join(', ')
  try{localStorage.setItem('signal:order',JSON.stringify(order))}catch{}
  if(!started)select(order[0],false)
 }
 printMix()
 if(moving&&!reduce.matches)$('#cover').animate([{transform:'rotate(-4deg)'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'})
}
function move(id,dir){
 const slot=order.indexOf(id)
 if(slot+dir<0||slot+dir>3)return
 order.splice(slot,1);order.splice(slot+dir,0,id);renderOrder(true)
}
function preview(i){
 sleeve=i
 $('.single').style.setProperty('--tone',tone(i))
 $('#single').ariaLabel='Sleeve for '+tracks[i].name+' by '+tracks[i].artist
 const ctx=$('#single').getContext('2d',{willReadFrequently:true})
 jacket(ctx,i,.8)
}
const wave=$('#wave').getContext('2d',{willReadFrequently:true})
let levels=[]
function waveform(){
 levels=Array.from({length:128},(_,k)=>{
  const segment=signals[selected].slice(k*8,k*8+8)
  return Math.sqrt(segment.reduce((v,n)=>v+n*n,0)/8)
 })
 const low=Math.min(...levels),high=Math.max(...levels)
 levels=levels.map(v=>12+78*Math.pow((v-low)/(high-low),1.9))
 lastWave=-1
}
function showTime(){
 const t=audio.currentTime||0
 if(Math.round(t*14)===lastWave)return
 lastWave=Math.round(t*14)
 seek.value=String(t)
 seek.setAttribute('aria-valuetext',clock(t)+' of 0:32')
 $('#elapsed').textContent=clock(t)
 wave.clearRect(0,0,1024,92)
 wave.fillStyle=ink
 levels.forEach((v,k)=>{wave.globalAlpha=k/128<=t/32?1:.43;wave.fillRect(8*k,(92-v)*.5,5,v)})
 wave.globalAlpha=1
}
function frame(now){
 ticking=0
 if(document.hidden)return
 const playing=!audio.paused
 const p=leadIn?clamp((now-leadIn)/2500):1
 const t=reduce.matches?.8:playing||started?audio.currentTime:.8*ease(p)
 if(visible&&lastTime!==t){
  const ctx=$('#signal').getContext('2d',{willReadFrequently:true})
  ctx.clearRect(0,0,1024,1024)
  motif(ctx,selected,t,0,0,1024,tone(selected))
  $$('.label').forEach(el=>el.style.transform='rotate('+(reduce.matches?0:t*180)+'deg)')
  lastTime=t
 }
 if(archiveVisible&&playing&&sleeve===selected&&!reduce.matches)jacket($('#single').getContext('2d',{willReadFrequently:true}),selected,t)
 if(started)showTime()
 if((playing&&!reduce.matches&&(visible||archiveVisible&&sleeve===selected))||(!started&&visible&&p<1&&!reduce.matches))schedule()
}
function schedule(){if(!ticking&&!document.hidden)ticking=requestAnimationFrame(frame)}
function state(){
 const playing=!audio.paused
 $('.package').classList.toggle('active',playing)
 for(const id of ['#play-set','#menu-play','#play','#listen']){
  const b=$(id)
  const live=playing&&id!=='#listen'
  b.classList.toggle('running',live)
  if(id==='#play')b.ariaLabel=live?'Pause':'Play'
  else if(id!=='#listen')b.querySelector('span').textContent=live?'Pause set':started&&!audio.ended?'Resume set':'Play the set'
 }
 for(let i=0;i<4;i++){
  const active=i===selected
  cuts[i].parentNode.classList.toggle('active',active)
  cuts[i].classList.toggle('running',playing&&active)
  cuts[i].ariaLabel=(playing&&active?'Pause ':'Play ')+tracks[i].name
 }
 schedule()
}
async function start(){
 $('#error').hidden=true
 try{
  await audio.play()
  started=true
  $('#dock').hidden=false
  document.body.classList.add('engaged')
  state()
 }catch(e){if(e.name!=='AbortError')$('#error').hidden=false}
}
function select(i,play=true){
 selected=i
 const src='music/'+i+'.mp3'
 if(audio.getAttribute('src')!==src)audio.src=src
 else if(play)audio.currentTime=0
 const track=tracks[i]
 for(const id of ['#track-name','#title'])$(id).textContent=track.name
 for(const id of ['#artist','#who'])$(id).textContent=track.artist
 $$('.label b').forEach(b=>b.textContent=sides[i])
 $('#catalog').textContent=sides[i]
 $('#signal').ariaLabel='A '+artNames[i]+' printed in black ink bending to the music'
 for(const el of [$('.package'),$('.cue'),$('#dock')])el.style.setProperty('--tone',tone(i))
 notes.forEach((n,j)=>n.open=i===j)
 preview(i)
 lastTime=-1;waveform();showTime()
 state()
 if(play)start()
}
function toggle(){
 if(!audio.paused)audio.pause()
 else if(audio.ended)select(order[0])
 else start()
}
function skip(step){select(order[(order.indexOf(selected)+step+4)%4],started)}
function watch(){
 const io=new IntersectionObserver(entries=>{
   for(const e of entries){
    if(e.target.id==='club')visible=e.isIntersecting
    if(e.target.classList.contains('single'))archiveVisible=e.isIntersecting
    if(e.isIntersecting&&e.target.matches('[data-moment]')&&!e.target.dataset.played){
     e.target.dataset.played='1'
     if(reduce.matches)continue
     const offset=e.target.matches('.brand')?{clipPath:['inset(0 100% 0 0)','inset(0)']}:e.target.matches('.print')?{transform:['rotate(0) scale(.93)','rotate(3deg) scale(1)']}:{transform:['rotate(-8deg) translateY(18px)','rotate(-5deg)']}
     e.target.animate(offset,{duration:e.target.matches('.brand')?750:520,easing:'cubic-bezier(.16,1,.3,1)'})
    }
   }
   schedule()
 },{threshold:.12})
 for(let el of $$('#club,[data-moment]'))io.observe(el)
 document.addEventListener('visibilitychange',schedule)
 reduce.addEventListener('change',()=>{lastTime=-1;schedule()})
}
function openMenu(){
 const sections=$$('[data-rail-label]')
 const current=sections.filter(s=>s.getBoundingClientRect().top<innerHeight*.42).pop()
 for(const a of $$('dialog nav a')){
  if(a.hash==='#'+current?.id)a.setAttribute('aria-current','location')
  else a.removeAttribute('aria-current')
 }
 dialog.showModal()
 $('#menu').setAttribute('aria-expanded','true')
}
tear()
vinyl()
watch()
renderOrder()
select(selected,false)
if(!reduce.matches){
 leadIn=performance.now()
 const flight=[
  [$('.sheet'),{translate:['0 20px','0 0']},0,700],
  [$('.disc'),{translate:['-24% 0','0 0']},140,1200]
 ].filter(([el])=>el.getClientRects().length).map(([el,keys,delay,duration])=>el.animate(keys,{delay,duration,fill:'backwards',easing:'cubic-bezier(.16,1,.3,1)'}))
 const finish=()=>{leadIn=0;flight.forEach(a=>a.finish());schedule()}
 document.addEventListener('pointerdown',finish,{once:true})
}
document.fonts.ready.then(()=>{preview(sleeve);printMix()})
paper.onload=printMix
for(const id of ['#play-set','#play'])$(id).onclick=toggle
for(const id of ['#next','#cue-next'])$(id).onclick=()=>skip(1)
for(const id of ['#prev','#cue-prev'])$(id).onclick=()=>skip(-1)
$('#menu').onclick=openMenu
$('#close').onclick=()=>dialog.close()
dialog.onclose=()=>$('#menu').setAttribute('aria-expanded','false')
dialog.onclick=e=>{if(e.target===dialog||e.target.closest('a'))dialog.close()}
$('#menu-play').onclick=()=>{dialog.close();toggle()}
$('#mute').onclick=()=>{
 audio.muted=!audio.muted
 $('#mute').setAttribute('aria-pressed',String(audio.muted))
 $('#mute').ariaLabel=audio.muted?'Unmute':'Mute'
}
audio.onplay=state
audio.onpause=state
audio.ontimeupdate=showTime
audio.onended=()=>{
 const j=order.indexOf(selected)
 if(j<3)select(order[j+1])
 else state()
}
seek.oninput=()=>{audio.currentTime=Number(seek.value);showTime();schedule()}
cuts.forEach((el,i)=>el.onclick=()=>i===selected&&!audio.ended?toggle():select(i))
notes.forEach((el,i)=>el.ontoggle=()=>{
 if(!el.open)return
 notes.forEach((other,j)=>{if(j!==i)other.open=false})
 preview(i)
})
rows.forEach((el,i)=>{
 el.querySelector('.up').onclick=()=>move(i,-1)
 el.querySelector('.down').onclick=()=>move(i,1)
})
$('#reset').onclick=()=>{order=natural.slice();renderOrder(true)}
$('#listen').onclick=()=>select(order[0])
$('#again').onclick=()=>{select(order[0]);$('#club').scrollIntoView()}
$('#save').onclick=()=>{
 printMix()
 const d=document.createElement('a')
 d.href=$('#cover').toDataURL('image/png')
 d.download='Signal-FM-16-Bar-Club-'+edition()+'.png';d.click()
}
initRail({skin:'flyer-wall',header:false})
