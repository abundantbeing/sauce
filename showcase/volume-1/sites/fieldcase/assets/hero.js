const stage = document.querySelector('.cut-stage')
const slider = stage.querySelector('.cut-slider')

function positionCut() {
  const packed = Number(slider.value)
  stage.style.setProperty('--cut', packed + '%')
  slider.setAttribute('aria-valuetext', packed === 100 ? 'Packed case only' : packed === 0 ? 'Cut drawing only' : packed + '% packed view visible')
}

slider.addEventListener('input', positionCut)
slider.hidden = false
positionCut()
