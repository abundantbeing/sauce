"use strict"
;(()=>{
const $=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const drawer=$('#drawer'),menu=$('#menu'),head=$('header')
const easing='cubic-bezier(.25,1,.5,1)'
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function run(el,props,duration=580,delay=0,ease=easing){
  if(!still()&&el.animate)return el.animate(props,{duration,easing:ease,delay,fill:'backwards'})
}
function arrival(nodes){
  nodes.forEach((el,i)=>run(el,[{opacity:.42,translate:'0 18px'},{opacity:1,translate:'0 0'}],600,i*70))
}
function milestone(el,cb,threshold=.33,rootMargin='0px'){
  if(!('IntersectionObserver' in window)){cb();return}
  const watcher=new IntersectionObserver(rows=>{
    if(rows.some(r=>r.isIntersecting&&r.intersectionRatio>=threshold-.001)){
      watcher.disconnect()
      cb()
    }
  },{rootMargin,threshold})
  watcher.observe(el)
}
function navigation(){
  menu.onclick=()=>{
    drawer.showModal()
    menu.setAttribute('aria-expanded','true')
    arrival(all('#drawer nav a'))
  }
  $('#dismiss').onclick=()=>drawer.close()
  drawer.addEventListener('click',ev=>{
    if(ev.target.closest('a')||ev.clientY>drawer.getBoundingClientRect().bottom)drawer.close()
  })
  drawer.onclose=()=>menu.setAttribute('aria-expanded','false')
  matchMedia('(min-width:821px)').addEventListener('change',ev=>{if(ev.matches&&drawer.open)drawer.close()})
  const pages=all('main section,footer'),links=all('header nav a,#drawer nav a')
  let last,current,queued=false
  function state(){
    queued=false
    const down=scrollY>4
    if(down!==last){head.classList.toggle('scrolled',down);last=down}
    const section=pages.findLast(el=>el.getBoundingClientRect().top<=innerHeight*.38)
    if(section!==current){
      current=section
      for(const a of links){
        if(section?.id&&a.hash==='#'+section.id)a.setAttribute('aria-current','location')
        else a.removeAttribute('aria-current')
      }
    }
  }
  let update=()=>{if(!queued){queued=true;requestAnimationFrame(state)}}
  addEventListener('scroll',update,{passive:true})
  addEventListener('resize',update)
  state()
  if(typeof initRail==='function')initRail({skin:'sella',phone:'line',follow:'none',marker:'<svg viewBox="-445 -860 890 1050"><path transform="scale(1 -1)" fill="none" stroke="currentColor" stroke-width="76" stroke-linecap="round" d="'+$('#curve').getAttribute('d')+'"/></svg>'})
}
function fold(){
  const layers=$('#dynamic'),slider=$('#bend'),toggle=$('#foldToggle')
  const tangents=[-1.795492876042684,-1.8057967500114123,-1.7934068567836265,-1.7667228039241336,-1.7276411630399504,-1.6746564110060287,-1.6043928667199265,-1.5111806427831598,-1.3865353359696324,-1.2214458636426342,-1.0126156578198413,-0.7762053082257407,-0.5472030770922425,-0.3545711723137027,-0.20511913042463964,-0.09166399838304469,0.0016950541568157436,0.13970844643970048,0.30237919603328395,0.4694934222594654,0.6270501124810169,0.7651504966458661,0.8804899830110253,0.9746056236423772,1.0509051349399983,1.112906277979583,1.1637120342265421,1.2056700108434724,1.2406295669554286,1.2699873109561197,1.294814773734364,1.3159710075574933,1.3340428621826372,1.3493046879634916,1.3625336268387833,1.3737145280455876,1.3832141244216771,1.391356468544101,1.3979984948455562,1.4034693416299036,1.4080393881583724,1.4111433783576728,1.4136699210483417,1.4152298587167482,1.415592475198185,1.4155758434186028,1.4145774026478777,1.4125935826401428,1.4101889614143854,1.4065929903600456,1.4022893869640871,1.3971477223864024,1.391116600681451,1.3841672145548982,1.3762422250137503,1.367290756687137,1.3572264068014654,1.3457551475230982,1.3333192300423475,1.3191268022862113,1.303532576697634,1.2860596914436675,1.2666719558996409,1.2450805579629796,1.2210000498754634,1.1941184954186799,1.1640724466945913,1.1302223770007676,1.0925224655070325,1.0499218010174305,1.0021957927781802,0.9485655186550854,0.888511935989053,0.8217349574933549,0.7480674651716903,0.667916162707455,0.5821001712897755,0.4924427089172512,0.4009029829215767,0.30997577750826183,0.22187388138784683,0.13860669676496437,0.06128459992274273,0.00241714740389496,-0.011123416332527952,-0.02088025684681145,-0.030773119025947534,-0.04083423869484008,-0.050863117479640736,-0.06092977736910649,-0.07100614099519292,-0.0810356893130155,-0.09105842127859082,-0.10089586713576885,-0.11054289197633717,-0.12009764348986773,-0.1292698978021299,-0.13816587671951497,-0.14674292272838893,-0.15467346672413818,-0.1621873224726856,-0.16910070368843266,-0.17532129329116164,-0.18078090072140263,-0.18539701877764378,-0.1891542374935112,-0.19176251669700695,-0.19337393123146038,-0.1938714277991155,-0.19323110401029775,-0.19124518830129505,-0.18810068666538993,-0.18339304053732625,-0.17746658422764663,-0.17024987268458291,-0.1614847773037248,-0.15164071138576385,-0.14032351496045214,-0.1278219880506969,-0.11423374510827883,-0.09957199217414237,-0.08392770424601154,-0.06754618740237502,-0.05032843509085433,-0.03267579667842266,-0.014480063498159716,0.00810317724444009,0.043311399926038316,0.08110496847825738,0.12104210508235083,0.16304439739606374,0.20725814192918543,0.25348145503141295,0.3017724362321604,0.3519184467271978,0.40383373917054255,0.4571672440463663,0.5116969359981096,0.567061003276257,0.6229156381865558,0.6788959264353145,0.7345910423171438,0.7896634045837365,0.8438480810068323,0.8968377551821112,0.9484127739191671,0.9984327542930057,1.0468312644878632,1.0935086228353739,1.1384419332145752,1.1817630398088763,1.2233556889869608,1.2634450357466476,1.302026299605462,1.339239020692114,1.3751967293764984,1.4099117374619092,1.4436830257551316,1.4764147046927985,1.5083331449067958,1.539515508019429,1.5700412468377518,1.6000501826197226,1.6296096003039515,1.658869056458177,1.6879096438612962,1.7167407929281335,1.7455089314976235,1.774323798798807,1.8032871275794653,1.832511774909429,1.8620770558139519,1.8920318422815712,1.9225376277283672,1.9537055574058,1.985623559860073,2.0184343520870454,2.052217990487522,2.0872235026304966,2.1234910097912585,2.161152776478626,2.200370499745498,2.2412757936740006,2.284026112510212,2.328741544736346,2.375491569191272,2.424403820827678,2.47547261210347,2.528690586671303,2.58402147078985,2.6413071884740247,2.7002463631604985,2.7606847406423936,2.8220360445785744,2.8839552711304117,2.9459344999605666,3.0074405859443387,3.067929200963428,3.1251838704591894,3.1415925816528123,3.141592581654137,3.141592509718481,3.1415925816528123,3.141592581654137,3.1415925816528123,3.141592581654137,3.1415925097158315,3.141592581654137,3.141592581654137,3.1415925816528123,3.141592581654137,3.1415925097158315,3.141592581654137,3.1415925816528123,3.141592581654137,3.141592509718481,3.1415925816528123,3.141592581654137,3.1415925816528123,3.141592581654137,3.1415925097158315,3.141592581654137,3.141592581654137,3.1415925816528123,3.141592581654137,3.1415925097158315,3.141592581654137,3.141592581654137,3.1415925816528123,3.141592509718481,3.1415925816528123,3.141592581654137,3.1415925816528123,3.141592581654137,3.141592509718481,3.1415925816528123,3.141592581654137,3.1415925816528123,3.141592581654137,3.1415925097158315,3.141592581654137,3.141592581654137,3.1415925816528123,3.141592509718481,3.1415925816528123,3.141592581654137,3.141592581654137,3.1415925816528123,3.141592509718481,3.1415925816528123,3.141592581654137,3.1415925816528123,3.141592581654137,3.141592509718481,3.1415925816528123,3.141592581654137,3.1415925816528123,3.141592509718481,3.1415925816528123,3.141592581654137]
  function line(color,width){
    const path=document.createElementNS('http://www.w3.org/2000/svg','path')
    path.setAttribute('stroke',color)
    path.setAttribute('stroke-width',width)
    path.setAttribute('fill','none')
    path.setAttribute('stroke-linecap','round')
    path.setAttribute('stroke-linejoin','round')
    layers.append(path)
    return path
  }
  const ruled=Array.from({length:18},(_,i)=>line('rgba(186,211,255,'+(.34-i*.014)+')',1.45))
  const far=line('#c7dafb',3),edge=line('#fffaf2',11)
  let current=100,frame=0,dest=100,touched=false
  function draw(v){
    current=Math.min(100,Math.max(0,v))
    const b=current/100
    let x=0,y=0,left=0,right=0,top=0,bottom=0
    const points=[[0,0]]
    tangents.forEach(angle=>{
      const a=angle*b
      x+=Math.cos(a);y+=Math.sin(a)
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
      points.push([x,y])
    })
    const s=Math.min(680/(right-left),496/(bottom-top||1))
    const d='M'+points.map(([x,y])=>[(360+s*(x-(left+right)/2)).toFixed(2),(369+s*(y-(top+bottom)/2)).toFixed(2)].join(' ')).join('L')
    edge.setAttribute('d',d)
    const dx=141+24*b,dy=-81-23*b
    const add=(p,k)=>{
      p.setAttribute('d',d)
      p.setAttribute('transform','translate('+dx*k+' '+dy*k+')')
    }
    ruled.forEach((p,i)=>add(p,(i+1)/19))
    add(far,1)
    const rounded=Math.round(current)
    slider.value=rounded
    slider.style.setProperty('--amount',rounded+'%')
    slider.setAttribute('aria-valuetext',rounded===100?'Fully folded':rounded===0?'Flat sheet':rounded+'% folded')
  }
  function label(){
    toggle.firstElementChild.textContent=dest>=50?'Unfold the chair':'Fold the chair'
  }
  function tween(to,duration,preview=false){
    cancelAnimationFrame(frame)
    const start=current,begin=performance.now()
    dest=to
    label()
    function step(t){
      const p=still()?1:Math.max(0,Math.min(1,(t-begin)/duration))
      draw(preview?100-21*Math.sin(p*Math.PI)**2:start+(to-start)*(.5-.5*Math.cos(p*Math.PI)))
      if(p<1)frame=requestAnimationFrame(step)
    }
    frame=requestAnimationFrame(step)
  }
  draw(100)
  $('#still').remove()
  slider.parentNode.hidden=false
  toggle.hidden=false
  toggle.onclick=()=>{touched=true;tween(dest>=50?0:100,1150)}
  slider.addEventListener('pointerdown',()=>{touched=true;cancelAnimationFrame(frame);dest=current;label()})
  slider.oninput=()=>{touched=true;cancelAnimationFrame(frame);dest=+slider.value;draw(dest);label()}
  milestone($('#ribbon'),()=>{if(!touched&&!still())tween(100,1700,true)},.92)
}
function prints(){
  const picture=$('#print'),caption=$('#caption')
  const story={
    afternoon:[picture.alt,caption.textContent,picture.srcset],
    lip:['A bright reflection traces the tight rolled lip at the back of the blue shell.','The top rolls away from your shoulders. That little return gives the thin shell a deeper edge and catches a pencil line of light.','img/lip-480.webp 480w, img/lip-800.webp 800w, img/lip.webp 1086w'],
    sella:[$('#roomPlate').alt,'Beside the hearth, the seat dips below the rim of the table. The long flat foot slips under it, leaving the front of the chair open.','img/sella-800.webp 800w, img/sella-1280.webp 1280w, img/sella.webp 1672w']
  }
  const buttons=all('.contact button')
  let selection=0
  buttons.forEach(button=>button.onclick=async()=>{
    if(button.getAttribute('aria-pressed')==='true'&&!selection)return
    const turn=++selection
    const name=button.dataset.view
    const next=new Image()
    const [alt,copy,set]=story[name]
    next.sizes=picture.sizes
    next.srcset=set
    next.src='img/'+name+'.webp'
    try{await next.decode()}catch{if(selection===turn)caption.textContent='Photograph unavailable. Choose another view.';return}
    if(selection!==turn)return
    selection=0
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    picture.width=name==='lip'?1086:name==='sella'?1672:1448;picture.height=name==='lip'?1448:name==='sella'?941:1086;picture.alt=alt;picture.srcset=set;picture.src=next.src;caption.textContent=copy
    run(picture,[{opacity:.33,transform:'scale(1.045)'},{opacity:1,transform:'scale(1)'}],460)
  })
  $('.contact').hidden=false
}
async function studio(){
  for(const name of ['sculpture','turn']){
    await new Promise((ok,fail)=>{
      const script=document.createElement('script')
      script.onload=ok;script.onerror=fail
      script.src=name+'.js'
      document.body.append(script)
    })
  }
  await window.form.ready
  delete $('.studio').dataset.waiting
}
function start(){
  $('.studio').dataset.waiting=''
  navigation()
  fold()
  prints()
  milestone($('.turntable'),()=>studio().catch(()=>{delete $('.studio').dataset.waiting;$('#saved').textContent='Showing the still view. Reload to try finishes.'}),0,'85% 0px')
  if(!still()){
    for(const block of all('.copy,.studioTitle,.spec')){
      milestone(block,()=>arrival(Array.from(block.children).filter(el=>!el.hidden)),.2)
    }
    milestone($('#last'),()=>run($('#last'),[{strokeDasharray:1,strokeDashoffset:1},{strokeDasharray:1,strokeDashoffset:0}],980),.68)
    milestone($('#print'),()=>run($('#print'),[{transform:'scale(1.06)',opacity:.55},{transform:'scale(1)',opacity:1}],880),.2)
  }
  Promise.race([Promise.allSettled([document.fonts.ready,$('#roomPlate').decode()]),new Promise(ok=>setTimeout(ok,2500))]).then(()=>{
    document.body.dataset.ready='true'
    if(scrollY<2&&!still()){
      run($('#roomPlate'),[{transform:'scale(1.025)'},{transform:'scale(1)'}],1500)
      arrival(all('.openingText > *'))
    }
  })
}
start()
})()
