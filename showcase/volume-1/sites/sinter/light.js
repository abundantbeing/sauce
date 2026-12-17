const glazes = {
  Oxide: [143, 13, 11],
  Fjord: [29, 66, 131],
  Pine: [23, 91, 77],
  Honey: [196, 106, 20]
}
const grout = {Chalk:[238,219,192], Sand:[178,145,116], Coal:[66,57,51]}
const motifs = {Bloom:[2,3,1,0], Wave:[0,2,2,0], Arch:[2,3,2,3], Orbit:[1,2,0,3]}
const names = ['top left','top right','bottom right','bottom left']
const repeat = key => Array.from({length:16}, (_,i) => motifs[key][(i&1) + ((i>>1)&2)])
const state = {glaze:'Oxide', pattern:'Bloom', joint:3, grout:'Chalk', cells:repeat('Bloom')}
const limit = x => Math.min(1,Math.max(0,x))
const ease = x => (x=limit(x),x*x*(3-2*x))
const tex = new Image()
tex.src = materialSource
let clay
function material() {
  const c=document.createElement('canvas')
  c.width=tex.width
  c.height=tex.height
  const p=c.getContext('2d',{willReadFrequently:true})
  p.drawImage(tex,0,0)
  clay=p.getImageData(0,0,c.width,c.height).data
}
function pane(X,Y) {
  const x = X*6.4, y=Y*4.25
  const u = Math.min(x,5-x,y,3-y)
  const t = Math.min(.5-Math.abs(x-Math.floor(x)-.5),.5-Math.abs(y-Math.floor(y)-.5))
  return (.025+.975*ease((t-.082)*13))*ease(13*u)
}
function* expose(canvas, mode, choice=state, variant=0) {
  const W=canvas.width, H=canvas.height, wall=mode==='wall', board=mode==='board'
  const color=glazes[choice.glaze], mortar=grout[choice.grout]
  const ctx=canvas.getContext('2d',{alpha:false})
  const img=ctx.createImageData(W,H), a=img.data
  const step=1+choice.joint*.01, gap=1-1/step
  const spans=(4-gap), spec=wall?1:.58
  const focal=Math.max(2.78,Math.min(4.1,2.04*W/H+1.05))
  const zoom=focal*H/W*.82
  let k=0, started=performance.now()
  for(let i=0;i<H;i++) {
    if((i&15)===0&&performance.now()-started>12){
      yield
      started=performance.now()
    }
    const Y=(i+.5)/H
    for(let j=0;j<W;j++,k+=4) {
      const X=(j+.5)/W
      const inv=1/(1-X*.534)
      const u=wall ? .035 + focal*X*inv/step : board ? X*spans+gap*.5 : X
      const v=wall ? 1 + .255 + ((Y-.50)*zoom)*inv/step : board ? Y*spans+gap*.5 : Y
      const tx=Math.floor(u),ty=Math.floor(v)
      const sid=(tx&3)+((ty&3)<<2)
      const turn=mode==='note'?variant%4:choice.cells[sid]
      const x=wall||board?(u-tx-.5)*step+.5:X,y=wall||board?(v-ty-.5)*step+.5:Y
      const rot=wall||board?(17*tx+13*ty+3*tx*ty+288)%9:variant
      const xp=Math.min(415,Math.max(0,(x*416)|0)), yp=Math.min(415,Math.max(0,(y*416)|0))
      const q=4*(xp+(rot%3)*416+1248*(yp+((rot/3)|0)*416))
      let dx=(clay[q]-128)*.00345,dy=(clay[q+1]-128)*.00345
      const texLight=clay[q+2]/226
      const r=Math.min(x,1-x),b=Math.min(y,1-y),d=Math.min(r,b)
      const bevel=d<.017?Math.max(0,1-d*62):0
      if(bevel>0&&d>0) {
        dx+=r<b?bevel*(x<.5?1:-1):0
        dy+=b<r?bevel*(y<.5?1:-1):0
      }
      const sx=(X+.47*Y), sy=Y-.46*X
      const sunlight = wall ? (.575+.43*ease((sx-.28)*32)-.34*ease((sx-1.10)*35)-.24*ease((sy-.52)*16)-.26*ease((.034-Math.abs(sx-1.24))*60)-.18*ease((.047-Math.abs(sy+.29))*40)) : 1
      const air=wall?.94+.070*X:.97
      const amber=wall?.89+.14*sunlight:1
      const radius=.92
      const px=turn===1||turn===2?1-x:x
      const py=turn>=2?1-y:y
      const ix=px*px+py*py
      const mask=mode!=='sample'?ease((radius*radius-ix+.005+dx*.004+dy*.004)*86):1
      const base=texLight*sunlight*air
      const rough=1-.28*limit(1-d*160)
      const normal=(1+.09*dx+.15*dy)*rough
      const opaque=base*normal*(1-.09*ease(1-Math.abs(ix-radius*radius)*50))
      const wx=(X-.078+dx*.032+(.002*(rot-3))) * (wall?2.76:1.95)
      const wy=(Y-.11+.09*X+dy*.041+(.002*(rot-3))) * (wall?1.49:1)
      const highlight=mode==='note'?pane(wx-.19*variant,wy-.09*variant):pane(wx,wy)
      const sheen=ease((dx+dy-.39)*2.2)
      const streak=ease((.125-Math.abs(X+Y*.23-.87+dx*.11))*8)*.21
      const reflected = spec * (highlight*(.56+.25*dy)+.7*sheen+streak+(.021+.018*dy+.015*dx))
      const edge=limit((d+.0008)*Math.min(470,W/(wall?focal*2:board?4:1)))
      const jointLight=(.90+.10*base)*sunlight*(.60+.25*limit((-d)*85)+.17*(((i*233)^(j*177))%47)/46)
      let R=(color[0]*mask+238*(1-mask))*opaque
      let G=(color[1]*mask+207*(1-mask))*opaque*amber
      let B=(color[2]*mask+171*(1-mask))*opaque*amber
      const fresnel=limit(reflected*.94), sky=limit(highlight*spec)
      R=R+(276-R)*fresnel-22*sky
      G=G+(276-G)*fresnel-12*sky
      B=B+(266-B)*fresnel+10*sky
      const mist=wall?.16*ease((X-.62)*2.4):0
      a[k]=((1-edge)*mortar[0]*jointLight+edge*R)*(1-mist)+mist*208
      a[k+1]=((1-edge)*mortar[1]*jointLight+edge*G)*(1-mist)+mist*161
      a[k+2]=((1-edge)*mortar[2]*jointLight+edge*B)*(1-mist)+mist*133
      a[k+3]=255
    }
  }
  ctx.putImageData(img,0,0)
}
function render(...options) {
  const part=expose(...options)
  while(!part.next().done)continue
}
const renders=new WeakMap()
async function paint(canvas,mode,choice,version) {
  const part=expose(canvas,mode,choice)
  renders.set(canvas,part)
  while(!part.next().done){
    if(globalThis.scheduler?.yield)await globalThis.scheduler.yield()
    else await new Promise(resolve=>setTimeout(resolve,0))
    if(version!==revision||renders.get(canvas)!==part)return false
  }
  canvas.dataset.revision=version
  return true
}
