(() => {
  const views = document.querySelector('.views')
  const gallery = document.querySelector('.folio')
  const buttons = views.querySelectorAll('button')
  for (const button of buttons) {
    button.addEventListener('click', () => {
      gallery.dataset.view = button.value
      for (const item of buttons) item.setAttribute('aria-pressed', item === button)
    })
  }
  views.hidden = false

  const rail = document.querySelector('.sbar')
  const tag = rail.querySelector('.sbar-tag')
  let idle
  let max = 0

  function updateRail() {
    max = Math.max(0, document.documentElement.scrollHeight - innerHeight)
    rail.hidden = !max
    const ratio = max ? Math.min(1, Math.max(0, scrollY / max)) : 0
    rail.style.setProperty('--progress', ratio * 100 + '%')
    tag.textContent = (scrollY < gallery.offsetTop ? 'Cover' : 'Volume 1') + ' · ' + Math.round(ratio * 100) + '%'
  }

  function scrollToPoint(event) {
    if (rail.hasPointerCapture(event.pointerId)) scrollTo(0, max * event.clientY / innerHeight)
  }

  rail.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return
    rail.setPointerCapture(event.pointerId)
    rail.classList.add('held')
    scrollToPoint(event)
  })
  rail.addEventListener('pointermove', scrollToPoint)
  rail.addEventListener('lostpointercapture', () => rail.classList.remove('held'))
  window.addEventListener('scroll', () => {
    updateRail()
    rail.classList.add('scrolling')
    clearTimeout(idle)
    idle = setTimeout(() => rail.classList.remove('scrolling'), 700)
  }, {passive: true})
  window.addEventListener('resize', updateRail)
  if ('ResizeObserver' in window) new ResizeObserver(updateRail).observe(document.body)
  document.documentElement.classList.add('has-rail')
  updateRail()

  const cover = document.querySelector('.cover')
  const canvas = cover.querySelector('canvas')
  const ctx = canvas.getContext('2d', {alpha: false})
  if (!ctx) return

  const motion = document.querySelector('.motion')
  const caption = motion.querySelector('span')
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  const palette = ['#401d0b','#67270b','#9c340d','#bf4818','#e0611d','#fd862a','#f7a43a','#ffb74c','#ffd481','#fff0b8']
  const alphabet = '.:;-=+×x*%#@'
  const atlas = document.createElement('canvas')
  const ink = atlas.getContext('2d')
  const bayer = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
  const clamp = n => Math.max(0, Math.min(1, n))
  const ease = n => n * n * (3 - 2 * n)
  const {sin, cos, abs, round, floor} = Math
  const cells = []
  let step = 0
  let paused = preference.matches
  let visible = true
  let elapsed = 0
  let next = 0
  let last = 0
  let nextPaint = 0
  let wakeSide = -1
  let aspect = 1
  let pointerX = .5
  let pointerY = .5
  let pressure = 0
  const wakes = [0,1].map(side => ({
    side, x: 0, y: 0, tailX: 0, tailY: 0, strength: 0, gain: 0
  }))

  function clearWakes() {
    wakeSide = -1
    pressure = 0
    for (const wake of wakes) wake.strength = wake.gain = 0
  }

  function floatWakes(dt) {
    const follow = 1 - Math.exp(-dt / .085)
    const trail = 1 - Math.exp(-dt / .21)
    const attack = 1 - Math.exp(-dt / .13)
    const release = 1 - Math.exp(-dt / .235)
    for (const wake of wakes) {
      const target = wake.side === wakeSide ? pressure : 0
      if (target > 0) {
        if (wake.strength === 0) {
          wake.x = wake.tailX = pointerX
          wake.y = wake.tailY = pointerY
        } else {
          wake.x += (pointerX - wake.x) * follow
          wake.y += (pointerY - wake.y) * follow
        }
      }
      wake.tailX += (wake.x - wake.tailX) * trail
      wake.tailY += (wake.y - wake.tailY) * trail
      wake.strength += (target - wake.strength) * (target > wake.strength ? attack : release)
      if (!target && wake.strength < .008) wake.strength = 0
      wake.gain = ease(wake.strength)
    }
  }

  function setType() {
    atlas.width = step * alphabet.length
    atlas.height = step * palette.length
    ink.textAlign = 'center'
    ink.textBaseline = 'middle'
    ink.font = '500 ' + round(step * 1.13) + 'px monospace'
    palette.forEach((color, y) => {
      ink.fillStyle = color
      for (let x = 0; x < alphabet.length; x++) {
        ink.fillText(alphabet[x], (x + .5) * step, (y + .52) * step)
      }
    })
  }

  function exclusions(bounds, pad) {
    const range = document.createRange()
    return Array.from(cover.querySelectorAll('h1 span,p'), node => {
      range.selectNodeContents(node)
      const box = range.getBoundingClientRect()
      return {
        x: (box.left + box.right) / 2 - bounds.left,
        y: (box.top + box.bottom) / 2 - bounds.top,
        halfWidth: box.width / 2 + pad,
        halfHeight: box.height / 2 + pad
      }
    })
  }

  function layout() {
    const bounds = cover.getBoundingClientRect()
    const {width, height} = bounds
    if (width < 1 || height < 1) return
    aspect = width / height
    const ratio = Math.min(2, devicePixelRatio || 1)
    const size = Math.max(8, Math.min(15, width / 131), Math.sqrt(width * height / 6800))
    const cols = Math.ceil(width / size)
    const rows = Math.ceil(height / size)
    const space = exclusions(bounds, size * 1.2)
    const ramp = Math.min(width * .096, height * .32)
    canvas.width = round(width * ratio)
    canvas.height = round(height * ratio)
    step = round(size * ratio)
    setType()
    cells.length = 0
    for (let j = 0; j < rows; j++) {
      const cy = height / 2 + (j - (rows - 1) / 2) * size
      for (let i = 0; i < cols; i++) {
        const cx = width / 2 + (i - (cols - 1) / 2) * size
        let distance = ramp
        for (const area of space) {
          const dx = Math.max(0, abs(cx - area.x) - area.halfWidth)
          const dy = Math.max(0, abs(cy - area.y) - area.halfHeight)
          distance = Math.min(distance, Math.hypot(dx, dy))
        }
        if (distance < 1) continue
        const u = cx / width
        const v = cy / height
        const side = u < .5 ? 0 : 1
        const x = side ? 1 - u : u
        const y = side ? 1 - v : v
        const seed = abs(sin(29.39 * i + 81.72 * j) * 211.7) % 1
        cells.push({
          left: round(cx * ratio - step / 2),
          top: round(cy * ratio - step / 2),
          u, v, x, y, side, seed,
          bank: ease(clamp((.5 - x) * 9)),
          dither: bayer[(i % 4) + (j % 4) * 4] / 16,
          fade: ease(distance / ramp) * (.04 + .96 * ease(clamp(8 * Math.min(y, 1 - y)))) * (.58 + .42 * ease(clamp(1.42 - 3.2 * x)))
        })
      }
    }
    draw()
    cover.classList.add('drawn')
  }

  function draw() {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const t = elapsed * .95
    const radius = Math.max(.31, Math.min(.57, aspect * .26))
    const across = aspect / radius
    const along = 1 / (radius * .82)
    for (const cell of cells) {
      const {x, y, side, fade, seed, dither} = cell
      const phase = t + side * 1.1
      const wake = wakes[side]
      let push = 0
      let shine = 0
      if (wake.gain > 0) {
        const dx = (wake.x - cell.u) * across
        const dy = (wake.y - cell.v) * along
        const front = 1 - Math.min(1, dx * dx + dy * dy)
        const bx = (wake.tailX - cell.u) * across * .76
        const by = (wake.tailY - cell.v) * along * .76
        const back = 1 - Math.min(1, bx * bx + by * by)
        if (front || back) {
          const rim = 4 * (1 - front) * front * front
          const share = wake.gain * cell.bank
          push = (front * front * .67 + back * back * .28 - rim * .26) * share
          shine = share * (.13 * front * front + .075 * rim)
        }
      }
      const s = y * 7.8 + .67 * sin(phase * .82) + x * 3.2
      const curl = x - .118 - .085 * sin(s) - .025 * sin(9.2 * y + phase * .92)
      const depth = 1.7 + .75 * cos(s) + .27 * sin(phase + 10 * x)
      const a = 38 * curl / depth - push
      const b = y * 18 + 2.7 * sin(14 * x - phase * .79) + phase
      const crest = 1 / (1 + 4 * (a + .13 * sin(b)) ** 2)
      const glint = (.5 + .5 * cos(a * 3.2 + b * .28 - phase)) ** 3
      const mist = (.5 + .5 * sin(b)) ** 3
      const heat = (.11 + crest * .86 + (glint * .6 + mist * .27) / (1 + .52 * a * a) + shine) * fade
      const level = heat + (dither - .5) * .145 + (seed - .5) * .125
      if (level < .09) continue
      const value = Math.min(palette.length - 1, floor(level * 8))
      const glyph = floor(clamp(level * .75 + seed * .35 + .055 * cos(phase + x * 21 - y * 13)) * (alphabet.length - 1))
      ctx.drawImage(atlas, glyph * step, value * step, step, step, cell.left, cell.top, step, step)
    }
  }

  function tick(now) {
    const interval = 1000 / 30
    if (!nextPaint || now >= nextPaint - 1) {
      const dt = last ? Math.min((now - last) / 1000, .1) : 0
      elapsed += dt
      floatWakes(dt)
      draw()
      last = now
      if (nextPaint && now - nextPaint < interval) nextPaint += interval
      else nextPaint = now + interval
    }
    next = requestAnimationFrame(tick)
  }

  function sync() {
    cancelAnimationFrame(next)
    next = 0
    nextPaint = 0
    last = 0
    motion.classList.toggle('still', paused)
    caption.textContent = paused ? 'Play motion' : 'Pause motion'
    if (!visible || document.hidden) clearWakes()
    else if (paused) releaseWake()
    if (visible && !paused && !document.hidden) next = requestAnimationFrame(tick)
  }

  function releaseWake() {
    pressure = 0
    wakeSide = -1
  }

  function guideWake(event) {
    if (paused || !visible || !event.isPrimary || event.pointerType !== 'mouse') return
    const bounds = cover.getBoundingClientRect()
    pointerX = clamp((event.clientX - bounds.left) / bounds.width)
    pointerY = clamp((event.clientY - bounds.top) / bounds.height)
    const edge = Math.min(pointerX, 1 - pointerX)
    wakeSide = pointerX < .5 ? 0 : 1
    pressure = 1 - ease(clamp((edge - .265) / .145))
  }

  layout()
  motion.hidden = false
  motion.addEventListener('click', () => {
    paused = !paused
    sync()
  })
  preference.addEventListener('change', () => {
    paused = preference.matches
    sync()
  })
  cover.addEventListener('pointerenter', guideWake, {passive: true})
  cover.addEventListener('pointermove', guideWake, {passive: true})
  cover.addEventListener('pointerleave', releaseWake, {passive: true})
  cover.addEventListener('pointercancel', releaseWake, {passive: true})
  window.addEventListener('blur', releaseWake)
  window.addEventListener('scroll', releaseWake, {passive: true})
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('resize', layout)
  document.fonts.ready.then(layout)
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(cover)
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    }).observe(cover)
  }
  sync()
})()
