function printSheet(front,back,fold,sheet) {
  const scale = 72 / 25.4
  const side = fold === "side"
  const stock = sheet === "a4" ? [210,297] : [215.9,279.4]
  const [width,height] = side ? stock.reverse() : stock
  const x = (width - (side ? 200 : 100)) / 2
  const y = (height - (side ? 125 : 250)) / 2
  const right = width - x
  const top = height - y
  const num = n => Number(n.toFixed(5))
  const mm = n => num(n * scale)
  const commands = ["q",scale+" 0 0 "+scale+" 0 0 cm"]
  const plate = (name,w,h,left,bottom) => commands.push("q "+[w,0,0,h,num(left),num(bottom)].join(" ")+" cm /"+name+" Do Q")
  plate("Front",100,125,side ? x+100 : x,y)
  if (side) plate("Back",100,125,x,y)
  else plate("Back",-100,-125,right,top)
  commands.push("0 G 0.18 w")
  const line = (x1,y1,x2,y2) => commands.push(num(x1)+" "+num(y1)+" m "+num(x2)+" "+num(y2)+" l S")
  for (const [a,u] of [[x,-1],[right,1]]) {
    for (const [b,v] of [[y,-1],[top,1]]) {
      line(a+u,b,a+5*u,b)
      line(a,b+v,a,b+5*v)
    }
  }
  for(const s of [-1,1]) {
    const direction = side ? [width/2,s===1 ? top : y] : [s===1 ? right : x,height/2]
    const point = (n,v=0) => side ? [direction[0]+v,direction[1]+n*s] : [direction[0]+n*s,direction[1]+v]
    line(...point(1),...point(5))
    line(...point(1),...point(3,1))
    line(...point(1),...point(3,-1))
  }
  commands.push("Q")
  const data = commands.join("\n")+"\n"
  const pieces = []
  const starts = [0]
  let length = 0
  function write(value) {
    const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value
    pieces.push(bytes)
    length += bytes.length
  }
  function object(id,body,stream) {
    starts[id] = length
    write(id+" 0 obj\n<< "+body+(stream ? " /Length "+stream.length : "")+" >>\n")
    if(stream) {
      write("stream\n")
      write(stream)
      write("\nendstream\n")
    }
    write("endobj\n")
  }
  function artwork(id,canvas) {
    const base64 = canvas.toDataURL("image/jpeg",.986).split(",")[1]
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i)
    object(id,"/Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /Width "+canvas.width+" /Height "+canvas.height+" /BitsPerComponent 8 /Filter /DCTDecode",bytes)
  }
  write("%PDF-1.4\n%âãÏÓ\n")
  object(1,"/Type /Catalog /Pages 2 0 R")
  object(2,"/Type /Pages /Kids [3 0 R] /Count 1")
  object(3,"/Type /Page /Parent 2 0 R /MediaBox [0 0 "+mm(width)+" "+mm(height)+"] /Resources << /XObject << /Front 5 0 R /Back 6 0 R >> >> /Contents 4 0 R")
  object(4,"",data)
  artwork(5,front)
  artwork(6,back)
  const table = length
  write("xref\n0 7\n0000000000 65535 f \n")
  for(const start of starts.slice(1)) write(String(start).padStart(10,"0")+" 00000 n \n")
  write("trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n"+table+"\n%%EOF\n")
  return new Blob(pieces,{type:"application/pdf"})
}
