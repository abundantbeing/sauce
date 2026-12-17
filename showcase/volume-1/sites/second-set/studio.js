(() => {
  const pick = selector => document.querySelector(selector)
  const list = selector => [...document.querySelectorAll(selector)]
  const root = document.documentElement
  const menu = pick('#menu')
  const links = pick('#links')
  const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches
  const samples = list('.sample')
  const photos = list('.macros figure')
  const brief = pick('.work')
  const kind = pick('#kind')
  const spots = list('.spots input')
  const pointer = pick('#pointer')
  const map = pick('#map')
  const outline = pick('#outline')
  const status = pick('#status')
  const file = pick('#file-link')
  const note = pick('#note')
  const board = pick('#board')
  const positions = [[111,148],[335,229],[398,148],[335,67],[708,148]]
  const currentFace = () => brief.elements.face.value
  let specimen = 0
  let point = null
  let url
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded',String(open))
    links.classList.toggle('open',open)
    menu.textContent = open ? 'Close' : 'Menu'
    if (open) links.firstElementChild.focus()
  }
  menu.addEventListener('click',() => toggleMenu(!links.classList.contains('open')))
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && links.classList.contains('open')) {
      toggleMenu(false)
      menu.focus()
    }
  })
  document.addEventListener('click',e => {
    if (!menu.contains(e.target) && links.classList.contains('open')) toggleMenu(false)
  })
  document.addEventListener('focusin',e => {
    if (!e.target.closest('header') && links.classList.contains('open')) toggleMenu(false)
  })
  matchMedia('(min-width:760px)').addEventListener('change',() => toggleMenu(false))
  function inspect(i) {
    const before = specimen
    specimen = i
    samples.forEach((b,j) => b.setAttribute('aria-pressed',String(i===j)))
    photos.forEach((photo,j) => {
      photo.hidden = i!==j
      photo.classList.toggle('incoming',before!==i && i===j)
    })
    pick('.sample-note').textContent = photos[i].querySelector('figcaption').textContent.split(': ')[1]
  }
  samples.forEach((b,i) => b.addEventListener('click',() => inspect(i)))
  inspect(0)
  function message(text,invalid=false) {
    status.textContent = text
    status.classList.toggle('invalid',invalid)
  }
  function changed() {
    message('Save a PNG to share with your shop. Nothing is sent.')
    file.hidden = true
    file.removeAttribute('href')
  }
  function updateChoice() {
    const item = samples.findIndex(s=>s.dataset.name===kind.value)
    const chosen = pick('#carried')
    chosen.hidden = item<0
    if (item<0) return
    chosen.querySelector('img').src = photos[item].querySelector('img').src
    chosen.querySelector('b').textContent = kind.value
  }
  kind.addEventListener('change',updateChoice)
  pick('#transfer').addEventListener('click',() => {
    changed()
    kind.value = samples[specimen].dataset.name
    updateChoice()
  })
  brief.addEventListener('input',changed)
  function place(i,coordinates) {
    changed()
    point = coordinates || positions[i]
    spots[i].checked = true
    root.classList.add('marked')
    pointer.setAttribute('visibility','visible')
    pointer.setAttribute('transform','translate('+point.join(' ')+')')
    pick('#where').value = currentFace()+' / '+spots[i].value
    pick('#clear').hidden = false
    const loop = pick('#loop')
    loop.getAnimations().forEach(a => a.cancel())
    if (motion()) loop.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:480,easing:'ease-out'})
  }
  function reset() {
    changed()
    point = null
    spots.forEach(radio => radio.checked = false)
    pointer.setAttribute('visibility','hidden')
    root.classList.remove('marked')
    pick('#where').value = 'No spot marked'
    pick('#clear').hidden = true
  }
  pick('#clear').addEventListener('click',() => { reset(); spots[0].focus() })
  spots.forEach((radio,i) => radio.addEventListener('click',() => place(i)))
  function classify(x,y) {
    if (x<185) return 0
    if (x>638) return 4
    if (Math.abs(y-148)<46) return 2
    return (y>148)===(currentFace()==='Deck') ? 1 : 3
  }
  function surface() {
    const bottom = currentFace()==='Bottom'
    pick('#deck-art').setAttribute('visibility',bottom?'hidden':'visible')
    pick('#bottom-art').setAttribute('visibility',bottom?'visible':'hidden')
    positions[1][1] = bottom ? 67:229
    positions[3][1] = bottom ? 229:67
    if (point) {
      const [x,y] = point
      place(classify(x,296-y),[x,296-y])
    }
  }
  list('#faces input').forEach(radio => radio.addEventListener('change',surface))
  surface()
  map.addEventListener('click',e => {
    const p = new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse())
    if (!outline.isPointInFill(p)) return
    const x = Math.round(p.x), y = Math.round(p.y)
    place(classify(x,y),[x,y])
  })
  function renderSlip() {
    const sheet = document.createElement('canvas')
    sheet.width = 1200
    sheet.height = 1510
    const ctx = sheet.getContext('2d')
    const ink = '#0b2830'
    function text(content,x,y,font,width=1060,color=ink) {
      ctx.font = font
      ctx.fillStyle = color
      ctx.fillText(content,x,y,width)
    }
    function rule(y) {
      ctx.fillStyle = ink
      ctx.fillRect(70,y,1060,3)
    }
    function shape(svg) {
      ctx.save()
      const path = new Path2D(svg.getAttribute('d'))
      if (svg.getAttribute('fill') !== 'none') {
        ctx.fillStyle = svg.getAttribute('fill') || '#eef6f5'
        ctx.fill(path)
      }
      if (svg.hasAttribute('stroke')) {
        ctx.strokeStyle = svg.getAttribute('stroke')
        ctx.lineWidth = Number(svg.getAttribute('stroke-width')) || 2.5
        ctx.stroke(path)
      }
      ctx.restore()
    }
    ctx.fillStyle = '#eef6f5'
    ctx.fillRect(0,0,sheet.width,sheet.height)
    ctx.fillStyle = '#71cdf9'
    ctx.fillRect(0,0,sheet.width,242)
    ctx.drawImage(pick('h1 img'),70,54,640,140)
    text('REPAIR SLIP',804,157,'65px Anton',330)
    rule(242)
    text((board.value.trim()||'Surfboard'),70,342,'700 54px "Public Sans"')
    text(currentFace()+' / '+brief.elements.spot.value,70,410,'500 40px "Public Sans"')
    ctx.save()
    ctx.translate(50,432)
    ctx.scale(1.37,1.37)
    list('#drawing>path,#drawing>g>path').forEach(shape)
    if (currentFace()==='Bottom') {
      ctx.fillStyle = '#eef6f5'
      ctx.strokeStyle = ink
      ctx.lineWidth = 2.5
      const fins = list('#bottom-art path')
      ctx.fill(new Path2D(fins[0].getAttribute('d')))
      fins.forEach(fin => ctx.stroke(new Path2D(fin.getAttribute('d'))))
    } else {
      ctx.beginPath()
      ctx.arc(725,148,13,0,Math.PI*2)
      ctx.fillStyle = '#eef6f5'
      ctx.fill()
      ctx.lineWidth=3
      ctx.strokeStyle=ink
      ctx.stroke()
      shape(pick('#deck-art path'))
      ctx.save()
      ctx.translate(560,112)
      ctx.rotate(Math.PI/2)
      ctx.scale(1.125,1.125)
      ctx.fillStyle = ink
      ctx.fill(new Path2D(pick('#fin path').getAttribute('d')))
      ctx.restore()
    }
    ctx.translate(...point)
    shape(pick('#loop'))
    ctx.fillStyle = '#103fc4'
    ctx.beginPath()
    ctx.arc(0,0,5,0,Math.PI*2)
    ctx.fill()
    ctx.restore()
    rule(850)
    text(kind.value.toUpperCase(),70,964,'78px Anton')
    ctx.font = '500 37px "Public Sans"'
    const content = note.value.trim().replace(/\s+/gu,' ') || 'No extra notes.'
    let lines = [], line = ''
    for (const word of content.split(' ')) {
      if (ctx.measureText(line+' '+word).width>1050 && line) {
        lines.push(line)
        line=''
      }
      if (line) line += ' '
      for (const ch of word) {
        if (ctx.measureText(line+ch).width>1050) {
          lines.push(line)
          line=''
        }
        line += ch
      }
    }
    lines.push(line)
    const stride = Math.min(53,Math.floor(319/lines.length))
    lines.forEach((row,i)=> text(row,70,1040+i*stride,'500 '+Math.min(stride-5,37)+'px "Public Sans"'))
    const footer = Math.min(1372,1092+stride*(lines.length-1))
    rule(footer)
    text('Please send an estimate and a repair timeline.',70,footer+78,'650 37px "Public Sans"')
    const result = document.createElement('canvas')
    result.width = sheet.width
    result.height = footer+138
    result.getContext('2d').drawImage(sheet,0,0)
    return result
  }
  brief.addEventListener('submit',async e => {
    e.preventDefault()
    if (!point) {
      message('Mark a spot on the board first.',true)
      spots[0].focus()
      return
    }
    if (!kind.value) {
      message('Choose a mark or select Not sure.',true)
      kind.focus()
      return
    }
    try {
      await document.fonts.ready
      await pick('h1 img').decode()
      const sheet = renderSlip()
      const blob = await new Promise(resolve => sheet.toBlob(resolve,'image/png'))
      if (!blob) throw new Error('Empty image')
      if (url) URL.revokeObjectURL(url)
      url = URL.createObjectURL(blob)
      const download = document.createElement('a')
      download.download = 'Second-Set-Repair-Slip.png'
      download.href = url
      document.body.append(download)
      download.click()
      download.remove()
      file.href = url
      file.hidden = false
      message('PNG ready. Nothing was sent. Share it with your shop alongside both photos.')
    } catch {
      message('Couldn’t save the PNG. You can print this page instead.',true)
    }
  })
  root.classList.add('ready')
  if (typeof initRail === 'function') initRail({skin:'pinstripe',phone:'line',minThumb:44,follow:'none'})
  const arrive = (node,index,duration=400) => {
    if (motion()) node.animate([{translate:'0 14px'},{translate:'0 0'}],{duration,delay:70*index,easing:'cubic-bezier(.18,.76,.14,1)',fill:'backwards'})
  }
  const curtain = new IntersectionObserver(entries=>{
    for (const item of entries) {
      if (!item.isIntersecting) continue
      if (item.target.tagName === 'FOOTER') {
        if (motion()) pick('.wake img').animate([{clipPath:'polygon(0 100%,100% 88%,100% 100%,0 100%)'},{clipPath:'polygon(0 0,100% -12%,100% 100%,0 100%)'}],{duration:800,easing:'cubic-bezier(.18,.76,.14,1)'})
      } else {
        Array.from(item.target.children).forEach((node,i)=>arrive(node,i))
      }
      curtain.unobserve(item.target)
    }
  },{threshold:.1})
  list('#guide,#brief,#shots,footer').forEach(target=>curtain.observe(target))
  Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1200))]).then(()=>{
    list('.headline>*').forEach((node,i)=>arrive(node,i,[470,390,360][i]))
    root.dataset.ready='yes'
  })
})()
