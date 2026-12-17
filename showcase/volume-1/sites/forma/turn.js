"use strict"
const form=(()=>{
 const $=s=>document.querySelector(s)
 const seat=$('#seat'), shade=$('#shade'), title=$('#name')
 const radios=Array.from(document.querySelectorAll('input[type="radio"]'))
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const now=()=>performance.now()
 const ctx=seat.getContext('2d'),sh=shade.getContext('2d')
 const temp=document.createElement('canvas'),tmp=temp.getContext('2d')
 const {renderer,RGB,ramp}=FormaChair,render=renderer()
 let angle=46,index=0,tint=RGB[0],startTint=tint,animateColor=0,flight=null,raf=0,pointer=null
 const norm=a=>((a%360)+360)%360
 function size(){
   const rect=seat.getBoundingClientRect(),D=Math.min(1.5,window.devicePixelRatio,1150/rect.width,950/rect.height)
   const W=Math.round(rect.width*D),H=Math.round(rect.height*D)
   seat.width=W;seat.height=H;shade.width=W;shade.height=Math.round(H*1.2)
   temp.width=Math.round(W*1.12);temp.height=Math.round(H*1.12)
 }
 function drawShadow(p){
   const {x,y,S,W,H,a,el}=p
   const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180),C=Math.cos(el),L=Math.sin(el)
   sh.clearRect(0,0,shade.width,shade.height)
   function point(u,v){
     const d=u*c-v*s,q=S/(1-(C*d-331*L)/3130)
     return [(x+q*(u*s+v*c))*seat.width/W,(y+q*(L*d+331*C))*seat.height/H+(shade.height-seat.height)/2]
   }
   function spread(x0,x1,y0,y1,amount,opacity,offset=0){
     const a=point(x0,y0),b=point(x0,y1),c=point(x1,y1),d=point(x1,y0)
     sh.beginPath();sh.moveTo(a[0]+offset,a[1]);sh.lineTo(b[0]+offset,b[1]);sh.lineTo(c[0]+offset,c[1]);sh.lineTo(d[0]+offset,d[1]);sh.closePath()
     sh.fillStyle='rgba(68,39,12,'+opacity+')'
     sh.filter='blur('+Math.max(.5,amount*S*seat.height/H)+'px)'
     sh.fill()
   }
   spread(-350,300,-337,337,33,.19,-seat.width*.023)
   spread(-250,237,-272,272,18,.28)
   spread(-218,212,-260,260,5,.59)
   spread(-185,184,-246,246,1,.75)
   sh.filter='none'
 }
 function paint(){
   const scene=render(temp.width,temp.height,angle,tint)
   tmp.putImageData(new ImageData(scene.data,scene.W,scene.H),0,0)
   ctx.clearRect(0,0,seat.width,seat.height)
   ctx.imageSmoothingQuality='high';ctx.drawImage(temp,0,0,seat.width,seat.height)
   drawShadow(scene)
   const value=Math.round(norm(angle))%360
   seat.setAttribute('aria-valuenow',value)
   seat.setAttribute('aria-valuetext',title.textContent+', '+value+' degrees')
   return scene.bounds
 }
 function show(i){
   if(i===index&&radios[i].checked)return
   index=i;radios[i].checked=true
   title.textContent=radios[i].ariaLabel
   $('.sample').style.setProperty('--finish',radios[i].nextElementSibling.style.getPropertyValue('--finish'))
   $('#saved').textContent=''
 }
 const mix=(A,B,p)=>A.map((v,k)=>v*(1-p)+B[k]*p)
 function pulse(t){
   raf=0
   if(animateColor){
     const p=ramp(0,240,t-animateColor)
     tint=mix(startTint,RGB[index],p)
     if(p===1)animateColor=0
   }
   if(flight){
     const p=Math.min(1,Math.max(0,(t-flight.start)/flight.span))
     angle=flight.a+flight.by*(1-(1-p)**3)
     if(p>=1)flight=null
   }
   paint()
   if(animateColor||flight)wake()
 }
 function wake(){if(!raf)raf=requestAnimationFrame(pulse)}
 function spin(by,span=760){
   if(reduced.matches){flight=null;angle+=by}
   else flight={a:angle,by,start:now(),span}
   wake()
 }
 function select(i){
   show(i)
   if(reduced.matches){tint=RGB[i];animateColor=0}
   else{startTint=tint;animateColor=now()}
   wake()
 }
 radios.forEach((radio,i)=>radio.addEventListener('change',()=>select(i)))
 $('#turn').onclick=()=>spin(90)
 seat.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   flight=null;seat.setPointerCapture(e.pointerId)
   pointer={id:e.pointerId,x:e.clientX,angle,t:now(),v:0}
 }
 seat.onpointermove=e=>{
   if(pointer?.id!==e.pointerId)return
   const t=now(),x=e.clientX
   const extent=210/seat.clientWidth,by=(x-pointer.x)*extent
   if(t-pointer.t>=3){pointer.v=by/(t-pointer.t);pointer.t=t;pointer.x=x}
   angle=pointer.angle+by
   if(pointer.x===x)pointer.angle=angle
   wake()
 }
 seat.onlostpointercapture=e=>{
   if(pointer?.id!==e.pointerId)return
   if(!reduced.matches&&now()-pointer.t<95&&Math.abs(pointer.v)>.035)spin(Math.max(-120,Math.min(120,pointer.v*140)),560)
   pointer=null
 }
 seat.onkeydown=e=>{
   const rotations={ArrowLeft:-10,ArrowDown:-10,ArrowRight:10,ArrowUp:10,PageUp:90,PageDown:-90,Home:46-norm(angle),End:359-norm(angle)}
   if(Object.hasOwn(rotations,e.key)){e.preventDefault();flight=null;angle+=rotations[e.key];wake()}
 }
 const save=$('#save'),msg=$('#saved')
 function printSheet(){
   const out=document.createElement('canvas'),pen=out.getContext('2d')
   out.width=1600
   out.height=2100
   const color=radios[index].nextElementSibling.style.getPropertyValue('--finish')
   const text=(s,y,x=100,size=40,weight=450)=>{
     pen.font=weight+' '+size+'px "Familjen Grotesk",sans-serif'
     pen.fillText(s,x,y)
   }
   const line=y=>pen.fillRect(100,y,1400,2)
   pen.fillStyle='#F4F1EC'
   pen.fillRect(0,0,out.width,out.height)
   pen.fillStyle='#141110'
   pen.save()
   pen.translate(100,82)
   pen.fill(new Path2D($('#mark').getAttribute('d')))
   pen.restore()
   text('Forma',127,163,58,600)
   text('Lounge chair',127,1226,44)
   line(179)
   text('Sella',389,92,196)
   text(title.textContent+' lacquer',481,100)
   pen.fillStyle=color
   pen.fillRect(1190,260,310,229)
   const stamp=render(1440,1080,angle,RGB[index])
   const chair=document.createElement('canvas')
   chair.width=1440;chair.height=1080
   chair.getContext('2d').putImageData(new ImageData(stamp.data,1440,1080),0,0)
   pen.drawImage(chair,80,487)
   pen.fillStyle='#141110'
   line(1568)
   pen.save()
   pen.translate(1300,1944)
   pen.scale(.46,-.46)
   pen.strokeStyle=color
   pen.lineCap='round'
   pen.lineWidth=18
   pen.stroke(new Path2D($('#curve').getAttribute('d')))
   pen.restore()
   const dims=document.querySelectorAll('dl div')
   dims.forEach((v,i)=>{
      const x=100+480*(i%2),y=1660+175*Math.floor(i/2)
      text(v.querySelector('dt').textContent,y,x,35)
      text(v.querySelector('dd').textContent,y+74,x,68)
   })
   line(1976)
   text('Design study  /  Approximate dimensions, rounded to the nearest millimetre',2042,100,32)
   text(Math.round(norm(angle))%360+'°',2042,1420,32)
   const file='Sella-'+title.textContent+'.png'
   out.toBlob(blob=>{
     if(!blob){msg.textContent='Sheet unavailable. Try saving again.';return}
     const a=document.createElement('a')
     a.download=file
     a.href=URL.createObjectURL(blob)
     document.body.append(a)
     a.click()
     a.remove()
     setTimeout(()=>URL.revokeObjectURL(a.href),60000)
     msg.textContent='Sheet ready: '+file
   })
 }
 const ready=document.fonts.ready.then(()=>{
   seat.hidden=false
   size()
   paint()
   $('#fallback').hidden=true
   $('fieldset').hidden=false
   $('#turn').hidden=false
   save.hidden=false
   save.addEventListener('click',printSheet)
   const watch=new ResizeObserver(()=>{size();paint()})
   watch.observe(seat)
   const greet=new IntersectionObserver(rows=>{
     if(rows.some(r=>r.isIntersecting)){
       greet.disconnect()
       if(!pointer&&!flight&&!reduced.matches&&angle===46){angle=61;spin(-15,1100)}
     }
   },{threshold:.66})
   greet.observe(seat)
 })
 return {ready}
})()
window.form=form
