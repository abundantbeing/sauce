{
  const wall = $('#menu')
  const opener = $('#open-menu')
  const links = $$('#menu nav a')
  const faces = $$('#menu .tile-face canvas')
  const board = $('.tiles-board')
  const firing = [{glaze:'Fjord',variant:6},{glaze:'Pine',variant:7},{glaze:'Oxide',variant:5},{glaze:'Honey',variant:8}]
  const pause = () => new Promise(resume => setTimeout(resume,0))
  let fired

  const fire = async () => {
    for (const [i,{glaze,variant}] of firing.entries()) {
      const tile = expose(faces[i],'note',{...state,glaze},variant)
      while (!tile.next().done) await pause()
      faces[i].classList.add('fired')
    }
  }

  const fireOnce = () => {
    if (!isReady) return
    fired ??= fire()
  }

  const layBoard = () => {
    const key = $('#key')
    wall.style.setProperty('--mortar','rgb('+grout[state.grout].join(',')+')')
    board.width = board.height = key.width
    board.getContext('2d').drawImage(key,0,0)
  }

  const markCurrent = () => {
    const here = links.findLast(link => $(link.hash).getBoundingClientRect().top<innerHeight*.45)
    for (const link of links) {
      if (link===here) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    }
  }

  const enter = () => {
    markCurrent()
    layBoard()
    fireOnce()
    wall.showModal()
    opener.setAttribute('aria-expanded','true')
    links[0].focus({preventScroll:true})
  }

  const leave = async (landing=opener) => {
    if (!wall.open||wall.dataset.state==='closing') return
    wall.dataset.state = 'closing'
    opener.setAttribute('aria-expanded','false')
    await Promise.allSettled((wall.getAnimations?.({subtree:true})??[]).map(move => move.finished))
    wall.close()
    landing.focus({preventScroll:true})
  }

  const visit = link => {
    const section = $(link.hash)
    location.hash = link.hash
    section.scrollIntoView({behavior:'instant',block:'start'})
    section.tabIndex = -1
    return leave(section)
  }

  opener.addEventListener('click',enter)
  wall.addEventListener('close',() => {
    delete wall.dataset.state
    opener.setAttribute('aria-expanded','false')
  })
  wall.addEventListener('cancel',event => {
    event.preventDefault()
    leave()
  })
  wall.addEventListener('click',event => {
    if (event.target.closest('[data-close]')) return leave()
    if (event.target.closest('[data-save-card]')) return leave().then(() => $('header [data-save]').click())
    const link = event.target.closest('a[href^="#"]')
    if (!link||event.metaKey||event.ctrlKey||event.shiftKey) return
    event.preventDefault()
    visit(link)
  })
  wall.addEventListener('keydown',event => {
    if (event.key!=='Tab') return
    const stops = $$('#menu a[href],#menu button')
    const step = event.shiftKey?-1:1
    event.preventDefault()
    stops[(stops.indexOf(document.activeElement)+step+stops.length)%stops.length].focus()
  })
  const wide = matchMedia('(min-width:800px)')
  wide.addEventListener('change',event => {
    if (event.matches&&wall.open) wall.close()
  })
  if (!wide.matches) addEventListener('load',() => setTimeout(fireOnce,1600))
}
