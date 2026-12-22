const menu = document.getElementById('menu')
const menuButton = document.getElementById('menu-open')
const menuLinks = [...menu.querySelectorAll('nav a')]

function markPlace() {
  const here = menuLinks
    .map(link => [link, document.querySelector(link.hash).getBoundingClientRect().top])
    .filter(([, top]) => top < innerHeight * .45)
    .sort((a, b) => b[1] - a[1])[0]?.[0]
  for (const link of menuLinks) link === here ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current')
}

function openCase() {
  markPlace()
  menu.showModal()
  menuButton.setAttribute('aria-expanded', 'true')
  menuLinks[0].focus({ preventScroll: true })
}

async function closeCase(landing = menuButton) {
  if (!menu.open || menu.dataset.state === 'closing') return
  menu.dataset.state = 'closing'
  menuButton.setAttribute('aria-expanded', 'false')
  await Promise.allSettled((menu.getAnimations?.({ subtree: true }) ?? []).map(move => move.finished))
  menu.close()
  landing.focus({ preventScroll: true })
}

function goTo(link) {
  const section = document.querySelector(link.hash)
  location.hash = link.hash
  section.scrollIntoView({ behavior: 'instant', block: 'start' })
  section.tabIndex = -1
  closeCase(section)
}

menuButton.addEventListener('click', openCase)
menu.addEventListener('close', () => {
  delete menu.dataset.state
  menuButton.setAttribute('aria-expanded', 'false')
})
menu.addEventListener('cancel', event => {
  event.preventDefault()
  closeCase()
})
menu.addEventListener('click', event => {
  if (event.target.closest('[data-close]')) return closeCase()
  const link = event.target.closest('a[href^="#"]')
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return
  event.preventDefault()
  goTo(link)
})
menu.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return
  const stops = [...menu.querySelectorAll('a[href],button')]
  const next = (stops.indexOf(document.activeElement) + (event.shiftKey ? -1 : 1) + stops.length) % stops.length
  event.preventDefault()
  stops[next].focus()
})
matchMedia('(min-width:741px)').addEventListener('change', event => {
  if (event.matches && menu.open) menu.close()
})
