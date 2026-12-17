const PressKit = (() => {
  const byteMap=Uint32Array.from({length:256},(_,n) => {
    for(let i=0;i<8;i++) n=(n&1)?(0xedb88320^(n>>>1)):(n>>>1)
    return n>>>0
  })
  function sum(data) {
    let c=0xffffffff
    for(const n of data) c=byteMap[(c^n)&255]^(c>>>8)
    return (c^0xffffffff)>>>0
  }
  function block(length) {
    const bytes=new Uint8Array(length)
    const v=new DataView(bytes.buffer)
    return {bytes,u16:(offset,val)=>v.setUint16(offset,val,true),u32:(offset,val)=>v.setUint32(offset,val,true)}
  }
  function bundle(files) {
    const encoder=new TextEncoder()
    const headers=[],index=[]
    let cursor=0, indexBytes=0
    for(const [name,data] of files) {
      const key=encoder.encode(name)
      const crc=sum(data)
      const local=block(30)
      local.u32(0,0x04034b50)
      local.u16(4,20)
      local.u16(12,33)
      local.u32(14,crc)
      local.u32(18,data.length)
      local.u32(22,data.length)
      local.u16(26,key.length)
      headers.push(local.bytes,key,data)
      const central=block(46)
      central.u32(0,0x02014b50)
      central.u16(4,20)
      central.bytes.set(local.bytes.slice(4),6)
      central.u32(42,cursor)
      index.push(central.bytes,key)
      cursor+=30+key.length+data.length
      indexBytes+=46+key.length
    }
    const end=block(22)
    end.u32(0,0x06054b50)
    end.u16(8,files.length)
    end.u16(10,files.length)
    end.u32(12,indexBytes)
    end.u32(16,cursor)
    return new Blob([...headers,...index,end.bytes],{type:'application/zip'})
  }
  async function build({bits,inkA,inkB,key}) {
    const inks=Pigment.palette(inkA,inkB)
    const sheet=Pigment.stock()
    const files=[]
    const names=['proof','a-'+Pigment.names[inkA].toLowerCase(),'b-'+Pigment.names[inkB].toLowerCase()]
    for(let i=0;i<3;i++) {
      Pigment.print(sheet,bits,inks,i,i!==0)
      const blob=await new Promise(resolve=>sheet.toBlob(resolve,'image/png'))
      if (!blob) throw new Error('Export unavailable')
      files.push([key+'-'+names[i]+'.png',new Uint8Array(await blob.arrayBuffer())])
    }
    sheet.width=1
    return bundle(files)
  }
  return {build}
})()
