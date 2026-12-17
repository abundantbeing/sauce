const Pigment = (() => {
  const width = 1536
  const height = 1024
  const size = width * height
  const names = ['Vermilion', 'Indigo', 'Rose', 'Pine', 'Marigold', 'Ocean', 'Plum', 'Carbon']
  const colors = ['#ff421e', '#2120a0', '#ed0974', '#007554', '#ffad00', '#009ab9', '#792196', '#17152a']
  const papers = '#fffaf0'
  const originals = new Map()
  const arrivals = new Map()
  const source = (key, parts) => {
    const value = 'data:image/webp;base64,' + parts.map(read => read()).join('')
    originals.set(key, value)
    arrivals.get(key)?.(value)
    arrivals.delete(key)
  }
  function load(key) {
    if (originals.has(key)) return Promise.resolve(originals.get(key))
    return new Promise((resolve, reject) => {
      arrivals.set(key, resolve)
      const script = document.createElement('script')
      script.src = 'assets/originals/' + key + '.js'
      script.onerror = () => {
        arrivals.delete(key)
        reject(new Error('Source unavailable'))
      }
      document.head.append(script)
    })
  }
  const channels = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16))
  const rgba = ([r,g,b]) => r | (g<<8) | (b<<16) | (255<<24)
  function palette(a,b) {
    const first = channels(colors[a])
    const second = channels(colors[b])
    const both = first.map((c,i) => Math.round(.82*c*second[i]/255 + .09*(c+second[i])))
    return [channels(papers),first,second,both].map(rgba)
  }
  function stock() {
    const out = document.createElement('canvas')
    out.width = width
    out.height = height
    return out
  }
  function separate(image,key) {
    const sheet = stock()
    const ctx = sheet.getContext('2d',{willReadFrequently:true})
    ctx.fillStyle = '#fff'
    ctx.fillRect(0,0,width,height)
    const ratio = .96 * Math.min(width/image.width,height/image.height)
    const iw = image.width*ratio
    const ih = image.height*ratio
    ctx.drawImage(image,(width-iw)/2,(height-ih)/2,iw,ih)
    if (key === 'fetch') {
      const streaks = [
        [51,82,741,204,21,0],[83,104,371,159,9,0],[35,143,411,194,5,1],
        [412,70,905,159,9,1],[145,225,739,287,8,1],[57,252,268,277,9,0],
        [49,926,885,676,17,0],[143,932,496,842,9,0],[110,871,470,760,8,1],
        [470,966,1284,742,18,1],[813,914,1491,776,24,0],[918,916,1502,797,5,0],
        [1189,934,1478,876,10,1],[461,734,700,682,7,0]
      ]
      for (const [x,y,x2,y2,fat,ink] of streaks) {
        ctx.fillStyle = ink?'#252089':'#f31909'
        ctx.beginPath()
        ctx.moveTo(x,y)
        ctx.lineTo(x2,y2)
        ctx.lineTo(x+2,y+fat)
        ctx.closePath()
        ctx.fill()
      }
    }
    const data = ctx.getImageData(0,0,width,height).data
    const a = new Uint8Array(size)
    const b = new Uint8Array(size)
    for (let i=0;i<size;i++) {
      const r=data[i*4]/255, g=data[i*4+1]/255, blue=data[i*4+2]/255
      const strength = Math.max(0,1.02 - 1.05*(.26*r+.46*g+.28*blue))
      const warm = Math.max(-1,Math.min(1,(r - blue)*1.25))
      a[i] = Math.round(Math.max(0,Math.min(1,1.53*strength - 1.12*strength*strength + .73*warm - .01))*255)
      b[i] = Math.round(Math.max(0,Math.min(1,1.68*strength - .49 - .81*warm))*255)
    }
    return {a,b}
  }
  function screen(spacing) {
    const first = new Uint8Array(size)
    const second = new Uint8Array(size)
    const wave=Float32Array.from({length:4096},(_,i)=>Math.cos(i*2*Math.PI/4096))
    const dx=Math.round(4096*Math.cos(Math.PI/12)/spacing)
    const dy=Math.round(4096*Math.sin(Math.PI/12)/spacing)
    let seed=127
    for (let y=0,index=0;y<height;y++) {
      let x1=y*dy, x2=y*dx
      let x3=-y*dy,x4=y*dx
      for(let x=0;x<width;x++,index++,x1+=dx,x2-=dy,x3+=dx,x4+=dy) {
        seed = (Math.imul(seed,1664525) + 1013904223)|0
        const n = (seed>>24)*.22
        first[index]=Math.min(254,Math.max(1,127.5+62*(wave[x1&4095]+wave[x2&4095])+n))
        second[index]=Math.min(254,Math.max(1,127.5+62*(wave[x3&4095]+wave[x4&4095])-n))
      }
    }
    return {first,second}
  }
  function masks(values, dots, balance, offset) {
    const {a,b}=values
    const {first,second}=dots
    const flags=new Uint8Array(size)
    const coeffA=1-balance/120
    const coeffB=1+balance/120
    for (let i=0;i<size;i++) {
      const ai = i-offset
      const hitA = ai >= 0 && i%width >= offset && a[ai]*coeffA>first[ai]
      flags[i]=Number(hitA) | ((b[i]*coeffB > second[i])<<1)
    }
    return flags
  }
  function print(canvas,bits,inks,plate=0,mono=false) {
    const ctx=canvas.getContext('2d')
    const pic=ctx.createImageData(width,height)
    const pixels=new Uint32Array(pic.data.buffer)
    const on=mono?0xff000000:inks[plate]
    const off=mono?0xffffffff:inks[0]
    if (plate) {
      for(let i=0;i<size;i++) pixels[i]=(bits[i]&plate)?on:off
    } else {
      for(let i=0;i<size;i++) pixels[i]=inks[bits[i]]
    }
    ctx.putImageData(pic,0,0)
    return canvas
  }
  return {width,height,names,colors,source,load,palette,stock,separate,screen,masks,print}
})()
