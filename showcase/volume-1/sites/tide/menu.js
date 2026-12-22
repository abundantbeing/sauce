{
  const room = document.getElementById('menu')
  const opener = document.getElementById('open-menu')
  const links = [...room.querySelectorAll('nav a')]

  const lightCurrent = () => {
    const here = links.findLast(link => document.querySelector(link.hash).getBoundingClientRect().top < innerHeight * .45)
    for (const link of links) {
      if (link === here) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    }
  }

  const enter = () => {
    lightCurrent()
    room.showModal()
    opener.setAttribute('aria-expanded', 'true')
    links[0].focus({preventScroll: true})
  }

  const leave = async (landing = opener) => {
    if (!room.open || room.dataset.state === 'closing') return
    room.dataset.state = 'closing'
    opener.setAttribute('aria-expanded', 'false')
    await Promise.allSettled((room.getAnimations?.({subtree: true}) ?? []).map(move => move.finished))
    room.close()
    landing.focus({preventScroll: true})
  }

  const visit = link => {
    const section = document.querySelector(link.hash)
    location.hash = link.hash
    section.scrollIntoView({behavior: 'instant', block: 'start'})
    section.tabIndex = -1
    return leave(section)
  }

  opener.addEventListener('click', enter)
  room.addEventListener('close', () => {
    delete room.dataset.state
    opener.setAttribute('aria-expanded', 'false')
  })
  room.addEventListener('cancel', event => {
    event.preventDefault()
    leave()
  })
  room.addEventListener('click', event => {
    if (event.target.closest('[data-close]')) return leave()
    if (event.target.closest('[data-save-card]')) {
      const saver = document.getElementById('quick')
      return leave(saver).then(() => saver.click())
    }
    const link = event.target.closest('a[href^="#"]')
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    visit(link)
  })
  room.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return
    const stops = [...room.querySelectorAll('a[href],button')]
    const step = event.shiftKey ? -1 : 1
    event.preventDefault()
    stops[(stops.indexOf(document.activeElement) + step + stops.length) % stops.length].focus()
  })
  matchMedia('(min-width:800px)').addEventListener('change', event => {
    if (event.matches && room.open) room.close()
  })
}
