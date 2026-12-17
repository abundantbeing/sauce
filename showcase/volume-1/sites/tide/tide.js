const byId = id => document.getElementById(id)
const lenses = [...document.querySelectorAll('input[name="lens"]')]
const choices = [...document.querySelectorAll('.choice')]
const names = {20: 'Spot', 40: 'Medium', 60: 'Flood'}
const hero = byId('optics')
const distance = byId('height')
const suspension = byId('suspension')
const beams = [...document.querySelectorAll('[data-spread]')]
const scene = document.querySelector('.scene')
const result = byId('status')
const quick = byId('quick')
const progress = document.querySelector('[data-page-scrollbar]')
const diameter = (angle, m) => 2000 * m * Math.tan(angle * Math.PI / 360)
const mm = (angle, m) => Math.round(diameter(angle,m)) + ' mm'
const ink = '#f5f3ed'
const light = '#ffae76'
const muted = '#b1bbc3'
const field = '#0b1117'
let current = Number(lenses.find(lens => lens.checked).value)
let link = ''
let serial = 0

function showLight(spread, m) {
  let lower = 0
  beams.forEach((beam, i) => {
    const upper = Number(beam.dataset.spread)
    const opacity = i ? Math.min(1, Math.max(0, (spread-lower)/(upper-lower))) : 1
    beam.style.opacity = String(opacity)
    lower = upper
  })
  const rise = 10 * Math.log(m)
  scene.style.setProperty('--rim', (45 - rise)+'%')
  scene.style.setProperty('--beam', Math.min(90, 14 + spread * .052)+'%')
}

function render(angle) {
  current = angle
  serial++
  if (link) {
    URL.revokeObjectURL(link)
    link = ''
  }
  result.replaceChildren()
  quick.textContent = 'Save card'
  const m = Number(distance.value) / 10
  const spread = diameter(angle,m)
  const height = m.toFixed(1) + ' m'
  const from = 374 - m * 120
  const left = 320 - spread * .06
  const right = 320 + spread * .06
  hero.dataset.optic = String(angle)
  byId('readout').value = 'Ø ' + mm(angle, m)
  byId('readout').setAttribute('aria-label', 'Estimated pool: ' + mm(angle, m) + ' at ' + height)
  showLight(Math.round(spread), m)
  suspension.value = distance.value
  suspension.setAttribute('aria-valuetext',height)
  byId('suspended').value = height
  suspension.style.setProperty('--level', (m-.6)*100/1.8+'%')
  lenses.forEach(lens => lens.checked = angle === Number(lens.value))
  choices.forEach(button => {
    const number = Number(button.dataset.angle)
    button.setAttribute('aria-pressed',String(number === angle))
    byId('d'+number).textContent = mm(number,m)
  })
  distance.style.setProperty('--level', (m-.6)*100/1.8+'%')
  distance.setAttribute('aria-valuetext',height)
  byId('measure').value = height
  byId('rise').textContent = height
  byId('reach').textContent = 'Ø ' + mm(angle, m)
  byId('rise').style.top = (374+from)*50/436 + '%'
  byId('elevation').setAttribute('transform','translate(320,'+from+')')
  byId('cone').setAttribute('d','M320 '+from+'L'+left+' 374H'+right+'Z')
  byId('drop').setAttribute('d','M146 '+from+'H88V374H146')
  byId('width').setAttribute('x1',left)
  byId('width').setAttribute('x2',right)
  byId('rule').setAttribute('d','M'+left+' 380V391M'+left+' 386H'+right+'M'+right+' 380V391')
}

function card(angle, m) {
  const page = document.createElement('canvas')
  page.width = 1600
  page.height = 2000
  const c = page.getContext('2d')
  const write = (value,x,y,size,color=ink,align='left') => {
    c.font = size + 'px Jost, sans-serif'
    c.textAlign = align
    c.fillStyle = color
    c.fillText(value,x,y)
  }
  const stroke = (x1,y1,x2,y2,color=muted,width=2) => {
    c.beginPath()
    c.strokeStyle = color
    c.lineWidth = width
    c.moveTo(x1,y1)
    c.lineTo(x2,y2)
    c.stroke()
  }
  c.fillStyle = field
  c.fillRect(0,0,page.width,page.height)
  write('Tide',100,141,81)
  write('Lighting study',1500,138,46,muted,'right')
  stroke(100,190,1500,190)
  write('Cove 38',90,368,166)
  write(names[angle]+' '+angle+'°',1500,356,78,light,'right')
  write('Spun steel  /  Satin brass  /  Ø 380 × 138 mm',100,456,43,muted)
  const drop = m * 276
  const radius = diameter(angle,m)*.138
  const lens = 1280-drop
  for (let x=110;x<1500;x+=60) stroke(x,500,x,1280,'#1b252e')
  for (let y=500;y<=1280;y+=60) stroke(110,y,1490,y,'#1b252e')
  const tint = c.createLinearGradient(0,lens,0,1280)
  tint.addColorStop(0,'rgba(255,174,118,.05)')
  tint.addColorStop(1,'rgba(255,174,118,.50)')
  c.fillStyle = tint
  c.beginPath()
  c.moveTo(800,lens)
  c.lineTo(800-radius,1280)
  c.lineTo(800+radius,1280)
  c.fill()
  stroke(800,lens,800-radius,1280,light,4)
  stroke(800,lens,800+radius,1280,light,4)
  stroke(800,500,800,lens-38,ink,3)
  c.beginPath()
  c.moveTo(789,lens-38)
  c.lineTo(811,lens-38)
  c.lineTo(811,lens-19)
  c.lineTo(852.44,lens)
  c.lineTo(747.56,lens)
  c.lineTo(789,lens-19)
  c.closePath()
  c.fillStyle = ink
  c.fill()
  stroke(100,1280,1500,1280)
  stroke(800-radius,1280,800+radius,1280,light,9)
  stroke(252,lens,252,1280)
  stroke(232,lens,272,lens)
  write(m.toFixed(1)+' m',224,(1280+lens)/2+11,44,ink,'right')
  write('Ø '+mm(angle,m),800,1366,55,light,'center')
  write('Optic',100,1494,40,muted)
  write('Light diameter at '+m.toFixed(1)+' m',1500,1494,40,muted,'right')
  ;[20,40,60].forEach((a,i) => {
    const row = 1530 + i*100
    const tone = a===angle ? light : ink
    stroke(100,row,1500,row,'#434a51')
    write(names[a]+'   '+a+'°',100,row+68,48,tone)
    write(mm(a,m),1500,row+68,48,tone,'right')
  })
  stroke(100,1830,1500,1830,'#434a51')
  write('Concept fixture. Geometric coverage only, not a photometric report.',100,1918,37,muted)
  return page
}

async function save() {
  const ticket = ++serial
  const angle = current
  const m = Number(distance.value)/10
  result.textContent = 'Preparing PNG…'
  try {
    await document.fonts.ready
    const blob = await new Promise(resolve => card(angle,m).toBlob(resolve,'image/png'))
    if (ticket !== serial) return
    if (!blob) throw new Error('Empty image')
    if (link) URL.revokeObjectURL(link)
    link = URL.createObjectURL(blob)
    const download = document.createElement('a')
    download.href = link
    download.download = 'Tide-Cove38-'+angle+'deg-'+Math.round(m*1000)+'mm.png'
    download.textContent = 'Download again'
    result.replaceChildren('PNG ready. ',download)
    download.click()
    quick.textContent = 'PNG ready'
  } catch {
    quick.textContent = 'Save failed'
    result.textContent = 'Could not save an image. Print this study instead.'
  }
}

lenses.forEach(input => input.addEventListener('change',() => render(Number(input.value))))
choices.forEach(button => {
  button.disabled = false
  button.addEventListener('click',() => render(Number(button.dataset.angle)))
})
distance.addEventListener('input',() => render(current))
suspension.addEventListener('input',() => {
  distance.value = suspension.value
  render(current)
})
function position() {
  const page = document.documentElement
  const room = page.scrollHeight - page.clientHeight
  const fraction = room > 0 ? Math.max(0, Math.min(1,scrollY/room)) : 0
  progress.style.setProperty('--progress',fraction)
}
addEventListener('scroll',position,{passive:true})
addEventListener('resize',position)
addEventListener('pageshow',position)
if ('ResizeObserver' in window) new ResizeObserver(position).observe(document.body)
quick.addEventListener('click',save)
byId('save').addEventListener('click',save)
const drawing = document.querySelector('.drawing')
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(items => {
    if (!items.some(item => item.isIntersecting)) return
    drawing.classList.add('trace')
    observer.disconnect()
  }, {threshold:.4})
  observer.observe(drawing)
}
render(current)
document.documentElement.dataset.ready = 'yes'
