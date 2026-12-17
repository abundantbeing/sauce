"use strict";

const canvas=select("#rail")
const brush=canvas.getContext("2d")
const rails={
  harbour:{
    line:"M135 594 Q183 616 229 681 C265 751 341 748 430 720 C519 695 703 687 891 663 C1112 639 1311 616 1423 575 C1482 552 1538 518 1538 469 C1538 437 1514 417 1493 405 L1397 345",
    portal:"M208 763 V667 Q217 606 270 613 L311 621 L343 553 L1300 274 L1365 426 L1461 427 L1475 414 L1477 390 Q1481 350 1516 350 Q1556 350 1555 391 L1555 424 L1578 447 L1630 615 L1300 814 L218 823 Z",
    start:45, end:50, near:1.04, far:.82
  },
  hill:{
    line:"M80 443L170 498 C244 545 332 555 480 548 C800 535 1289 506 1453 476 C1515 465 1563 447 1554 411 C1540 375 1510 361 1482 347",
    portal:"M159 528V473 Q162 418 215 418 Q238 418 257 452 L297 373 L1330 280 L1418 359 L1489 379 Q1490 361 1532 360 Q1574 360 1574 403 L1574 463 L1640 482 L1683 700 L118 700 Z",
    start:34, end:35, near:1, far:.89
  }
}
function sampleRail(route){
  const path=document.createElementNS("http://www.w3.org/2000/svg","path")
  path.setAttribute("d",route.line)
  const total=path.getTotalLength(), samples=[]
  let last=path.getPointAtLength(0), arc=0
  for(let i=0;i<=Math.ceil(total)+5;i+=6){
    const p=path.getPointAtLength(i), dx=p.x-last.x, dy=p.y-last.y
    const ratio=route.near+(route.far-route.near)*i/total
    arc+=Math.hypot(dx,dy/.42)/ratio
    samples.push({x:p.x,y:p.y,ratio,arc})
    last=p
  }
  const start=samples[Math.floor(route.start/6)].arc, end=samples[samples.length-Math.floor(route.end/6)].arc
  function at(distance){
    let low=0, high=samples.length-1
    while(low+1<high){
      const mid=(low+high)>>1
      if(samples[mid].arc>distance) high=mid
      else low=mid
    }
    const a=samples[low], b=samples[high]
    const t=(distance-a.arc)/(b.arc-a.arc)
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,s:a.ratio}
  }
  return {at,start,end,mask:new Path2D(route.portal)}
}
const scenery=Object.fromEntries(Object.entries(rails).map(([k,v])=>[k,sampleRail(v)]))
const spriteCache={}
const point=(p,dx,dy)=>({x:p.x+dx,y:p.y+dy})
const tint=(a,b,c,d,stops)=>{
  const grad=brush.createLinearGradient(a.x,a.y,b.x+d,b.y+c)
  stops.forEach((v,i)=>grad.addColorStop(i/(stops.length-1),v))
  return grad
}
function face(fill,...pts){
  brush.beginPath()
  pts.forEach((p,i)=>i?brush.lineTo(p.x,p.y):brush.moveTo(p.x,p.y))
  brush.closePath()
  brush.fillStyle=fill
  brush.fill()
}
function axis(from,to,depth,height){
  brush.transform((to.x-from.x)/depth,(to.y-from.y)/depth,0,height,from.x,from.y)
}
function endCap(a,b,h,lightOn){
  const [,tone,shade,light]=paints[state.paint]
  brush.save()
  axis(a,b,50,h)
  brush.fillStyle="#202528"
  brush.fillRect(1,-19,47,19)
  brush.fillStyle="#f1ca8b"
  brush.beginPath()
  brush.roundRect(0,-64,50,53,5)
  brush.fill()
  brush.fillStyle=tint({x:0,y:-30},{x:48,y:-30},0,0,[shade,tone,tone,shade])
  brush.fillRect(0,-34,50,22)
  brush.fillStyle=light
  brush.fillRect(0,-34,50,1.8)
  brush.fillStyle="#162630"
  for(let i of [4,26]){
    brush.beginPath()
    brush.roundRect(i,-59,20,22,3)
    brush.fill()
    brush.fillStyle="#365868"
    brush.beginPath()
    brush.roundRect(i+2,-57,16,6,1)
    brush.fill()
    brush.fillStyle="#162630"
    brush.beginPath()
    brush.arc(i+8,-21,5,0,Math.PI*2)
    brush.fill()
    brush.fillStyle=lightOn?"#fff1bd":"#db2f13"
    brush.beginPath()
    brush.arc(i+8,-21,3.8,0,Math.PI*2)
    brush.fill()
    brush.fillStyle="#162630"
  }
  brush.fillStyle="#252927"
  brush.fillRect(6,-11,38,5)
  brush.fillRect(19,-8,12,6)
  brush.restore()
}
function car(track,centre,length,sprite,lead){
  if(centre+length*.5<track.start-25||centre-length*.5>track.end+25)return
  const p=track.at(centre-length*.5),q=track.at(centre+length*.5),s=track.at(centre).s
  const yaw=Math.atan2((q.y-p.y)/.42,q.x-p.x)
  const fx=-Math.sin(yaw)*s*24,fy=Math.cos(yaw)*s*10.1
  const sign=fy>=0?1:-1
  const a=point(p,fx*sign,fy*sign), b=point(q,fx*sign,fy*sign), c=point(q,-fx*sign,-fy*sign), d=point(p,-fx*sign,-fy*sign)
  const r=[a,b,c,d].map(v=>point(v,0,-s*63))
  brush.save()
  brush.shadowColor="#573921ad"
  brush.shadowBlur=6
  brush.shadowOffsetY=3
  face("#35261acc",a,b,c,d)
  brush.restore()
  brush.save()
  axis(a,b,550,s*.396)
  brush.drawImage(sprite,-20,-185,590,205)
  brush.restore()
  if(fx>0)endCap(d,a,s,lead)
  else endCap(c,b,s,false)
  const [u,v,w,z]=r
  face(tint(z,u,0,0,["#5b635b","#a9aca6","#f3dfb2","#a4aaa2","#585a54"]),u,v,w,z)
  const local=(t,f)=>point({x:u.x+(v.x-u.x)*t,y:u.y+(v.y-u.y)*t},(z.x-u.x)*f,(z.y-u.y)*f)
  for(const t of [.12,.42,.71]){
    const x=t+.145
    face("#535953",local(t,.28),local(t,.75),local(x,.75),local(x,.28))
    face("#939993",point(local(t,.32),0,-3),point(local(t,.72),0,-3),point(local(x,.72),0,-3),point(local(x,.32),0,-3))
    for(let i=0;i<5;i++){
      const n=t+.01+i*.027
      face("#69716d",point(local(n,.36),0,-3),point(local(n,.68),0,-3),point(local(n+.01,.68),0,-3),point(local(n+.01,.36),0,-3))
    }
  }
  const dim=Math.max(0,1-Math.min(centre-track.start,track.end-centre)/85)
  if(dim>0){
    brush.save()
    brush.globalCompositeOperation="source-atop"
    brush.fillStyle="rgba(13,20,24,"+Math.min(.73,dim*.47)+")"
    brush.fillRect(Math.min(a.x,b.x)-5,Math.min(u.y,v.y)-23,Math.abs(a.x-b.x)+10,Math.abs(a.y-b.y)+112)
    brush.restore()
  }
}
function renderTrain(){
  const track=scenery[state.route], key=state.paint
  let sprite=spriteCache[key]
  if(!sprite){
    sprite=new Image()
    spriteCache[key]=sprite
    sprite.onload=renderTrain
    sprite.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(railcar(key,"running",false))
  }
  if(!sprite.complete||!sprite.naturalWidth)return
  const length=203, gap=9
  const centre=track.end+length*.5-state.progress*(track.end-track.start+2*length+gap)
  brush.clearRect(0,0,canvas.width,canvas.height)
  brush.save()
  brush.clip(track.mask)
  if(centre<track.start+length+.5*gap){
    car(track,centre,length,sprite,true)
    car(track,centre+length+gap,length,sprite,false)
  }else{
    car(track,centre+length+gap,length,sprite,false)
    car(track,centre,length,sprite,true)
  }
  brush.restore()
}
const views=new Set()
let loop=0, last=0
function redraw(){
  if(views.has(canvas)) renderTrain()
  if(views.has(select("#plan"))) moveDot()
}
function tick(clock){
  if(last)state.progress=(state.progress+Math.min((clock-last)/1000,.065)/lap())%1
  last=clock
  redraw()
  loop=requestAnimationFrame(tick)
}
function travel(){
  cancelAnimationFrame(loop)
  last=0
  redraw()
  if(state.running&&views.size&&!document.hidden)loop=requestAnimationFrame(tick)
}
const visibility=new IntersectionObserver(entries=>{
  entries.forEach(v=>v.isIntersecting?views.add(v.target):views.delete(v.target))
  travel()
})
visibility.observe(canvas)
visibility.observe(select("#plan"))
document.addEventListener("visibilitychange",travel)
document.addEventListener("travel",travel)
document.addEventListener("design",renderTrain)
renderTrain()

