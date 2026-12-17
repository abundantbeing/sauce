"use strict"
const FormaChair=(()=>{
 const {hypot,sin,cos,sqrt,max,min,pow,abs,round,PI,exp}=Math
 const clamp=t=>min(1,max(0,t))
 const ramp=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
 const curve=(a,b,c,d,t)=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3
 const xz=[
 [-323,582,-328,606,-349,665,-290,665,65],
 [-290,665,-182,665,-254,303,-101,303,125],
 [-101,303,24,303,91,337,181,337,96],
 [181,337,387,337,345,6.65,186,6.65,168],
 [186,6.65,106,6.65,-86,6.65,-220,6.65,44]]
 const profile=[]
 xz.forEach(([x,z,a,b,c,d,u,v,n],j)=>{
   for(let i=0;i<n+(j===xz.length-1);i++){
     let t=i/n,f=curve(x,a,c,u,t),g=curve(z,b,d,v,t)
     const last=profile.at(-1),s=last?last.s+hypot(f-last.x,g-last.z):0
     let dx=curve(x,a,c,u,t+.0001)-curve(x,a,c,u,t-.0001),dz=curve(z,b,d,v,t+.0001)-curve(z,b,d,v,t-.0001)
     const length=hypot(dx,dz)
     dx/=length;dz/=length
     profile.push({x:f,z:g,s,dx,dz})
   }
 })
 const end=profile.at(-1).s
 const width=279
 const mesh=[]
 const shell=6.5
 function ring(index,tip=0){
   const {x,z,dx,dz,s}=profile[index],d=min(s,end-s),w=width-35*(1-ramp(0,610,s))-15*ramp(950,1520,s)
   const R=48,r=d>R?0:R-sqrt(R*R-(R-d)**2)
   const outer=w-shell-r
   const radi=shell*cos(tip), push=shell*sin(tip)
   const row=[]
   const lift=21*ramp(20,470,s)*(1-ramp(741,1120,s))
   function add(y,f,h){
     const u=y/width
     const scoop=lift*(u**2+.16*u**4)
     
     const v=h*radi+scoop
     row.push([x-dz*v+dx*push,y,z+dx*v+dz*push,s,y/width,h])
   }
   for(let k=0;k<49;k++)add(outer*(k/24-1),1,1)
   for(let k=1;k<16;k++)add(outer+radi*sin(k*PI/16),0,cos(k*PI/16))
   for(let k=0;k<49;k++)add(outer*(1-k/24),-1,-1)
   for(let k=1;k<16;k++)add(-outer-radi*sin(k*PI/16),0,-cos(k*PI/16))
   mesh.push(row)
 }
 for(let k=8;k>0;k--)ring(0,-k*PI/16)
 profile.forEach((v,i)=>ring(i))
 for(let k=1;k<=8;k++)ring(profile.length-1,k*PI/16)
 const n=mesh[0].length,N=mesh.length
 const vertices=new Float32Array(N*n*9)
 mesh.forEach((row,i)=>row.forEach((v,j)=>{
   const a=mesh[max(0,i-1)][j],b=mesh[min(N-1,i+1)][j],c=row[(j+n-1)%n],d=row[(j+1)%n]
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2]
   let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
   const l=hypot(nx,ny,nz)||1
   const h=v[5],s=v[3]
   const occlusion=1-(.23*ramp(315,530,s)*(1-ramp(610,785,s))*(h*.5+.5)+.37*ramp(880,1360,s)*(1-ramp(1460,1800,s))*(.5-h*.5))*(1-.76*v[4]**4)
   const floor=.48+.52*ramp(0,32,v[2])
   vertices.set([v[0],v[1],v[2],nx/l,ny/l,nz/l,occlusion,floor,s],(i*n+j)*9)
 }))
 const buf=new Float32Array(n*N*6)
 const glint=(x,w)=>{x=abs(x)/w;return x>3?0:1/(1+x*x*x*x*x*x)}
 function project(angle,el,col,W,H,S,stage){
   let a=angle*PI/180, ca=cos(a),sa=sin(a),ce=cos(el),se=sin(el)
   let maxx=-1e9,maxy=-1e9,minx=1e9,miny=1e9
   const dx0=W/2,dy0=H/2
   for(let j=0,k=0;j<vertices.length;j+=9,k+=6){
     const u=vertices[j],v=vertices[j+1],z=vertices[j+2]-331
     const d=u*ca-v*sa,x=u*sa+v*ca,y=se*d-ce*z,dep=ce*d+se*z,p=1/(1-dep/3130)
     const xx=x*p*S,yy=y*p*S
     minx=min(minx,xx);miny=min(miny,yy);maxx=max(maxx,xx);maxy=max(maxy,yy)
     buf[k]=xx;buf[k+1]=yy;buf[k+2]=dep
     const ex=vertices[j+3],ey=vertices[j+4],ez=vertices[j+5]
     const fx=ex*sa+ey*ca,fz=ex*ca-ey*sa
     const viewz=ce*fz+se*ez
     if(viewz+.19<0)continue
     const nx=-x/3130,ny=se-(331+z-331)/3130,nz=ce-d/3130
     const nzr=1/sqrt(nx*nx+ny*ny+nz*nz)
     const facing=(nx*fx+ny*ez+nz*fz)*nzr
     const f=2*facing,rx=f*fx-nx*nzr,ry=f*ez-ny*nzr,rz=f*fz-nz*nzr
     const base=vertices[j+6]*vertices[j+7]
     const lambert=max(0,-.57*fx+.72*ez+.39*fz)
     const shade=(.56+.42*sqrt(lambert)+.11*ez+.065*fz+.11*(1-abs(facing)))*base
     const edge=pow(clamp(1-abs(facing)),4)
     const rim=ramp(-.50,-.92,rz)
     const ground=ramp(-.11,-.65,ry)
     const softbox=.14*glint(rx+.66,.49)*glint(ry-.74,.25)+.082*glint(rx-.6,.38)*glint(ry-.68,.29)
     const stripe=glint(ry-.516+rx*.042,.046)*(.88+.12*glint(rx,.86))*ramp(-.89,-.58,rz)
     const kicker=glint(ry-.74-rx*.11,.028)*(1-ramp(-.12,.42,rz))
     const upright=glint(rx+.902,.024)*glint(ry-.11,.47)*ramp(-.5,-.05,rz)
     const upright2=glint(rx-.92,.04)*glint(ry-.15,.67)*ramp(-.5,-.05,rz)
     const bounce=.135*ground*glint(rx-.18,.93)*vertices[j+7]+.04*rim+.078*glint(ry-.89,.17)*ramp(1100,1500,vertices[j+8])
     const reflected=clamp(base*(.015+.65*edge+.98*stripe+.51*kicker+.36*upright+.32*upright2+softbox+bounce))
     const paint=shade*(1-reflected*.72),light=255*reflected
     buf[k+3]=min(255,col[0]*paint+light)
     buf[k+4]=min(255,col[1]*paint+light)
     buf[k+5]=min(255,col[2]*paint+light)
   }
   stage.x=dx0-(minx+maxx)*.5
   stage.y=dy0-(miny+maxy)*.5
   stage.bounds=[stage.x+minx,stage.y+miny,stage.x+maxx,stage.y+maxy]
   for(let j=0;j<buf.length;j+=6){buf[j]+=stage.x;buf[j+1]+=stage.y}
 }
 function triangles(data,depth,W,H){
   function tri(a,b,c){
     let x=buf[a],y=buf[a+1],z=buf[a+2],x1=buf[b],y1=buf[b+1],x2=buf[c],y2=buf[c+1]
     let ax=x1-x,ay=y1-y,bx=x2-x,by=y2-y
     const d=ax*by-ay*bx
     if(d>=-.00001)return
     let L=max(0,Math.ceil(min(x,x1,x2))),R=min(W-1,Math.floor(max(x,x1,x2))),T=max(0,Math.ceil(min(y,y1,y2))),B=min(H-1,Math.floor(max(y,y1,y2)))
     if(L>R||B<T)return
     let ua=by/d,ub=-bx/d,va=-ay/d,vb=ax/d
     const za=buf[b+2]-z,zb=buf[c+2]-z,pr=buf[a+3],pg=buf[a+4],pb=buf[a+5]
     const ra=buf[b+3]-pr,rb=buf[c+3]-pr,ga=buf[b+4]-pg,gb=buf[c+4]-pg,ba=buf[b+5]-pb,bb=buf[c+5]-pb
     for(let q=T;q<=B;q++){
       let u=ua*(L-x)+ub*(q-y),v=va*(L-x)+vb*(q-y),index=q*W+L
       for(let p=L;p<=R;p++,index++,u+=ua,v+=va){
         if(u<-.00001||v<-.00001||u+v>1.00001)continue
         let zz=z+za*u+zb*v
         if(zz<depth[index])continue
         depth[index]=zz
         let j=index*4
         data[j]=pr+ra*u+rb*v; data[j+1]=pg+ga*u+gb*v;data[j+2]=pb+ba*u+bb*v;data[j+3]=255
       }
     }
   }
   for(let i=0;i<N-1;i++)for(let j=0;j<n;j++){
     let a=(i*n+j)*6,b=a+n*6,c=j===n-1?a-(n-1)*6:a+6,d=c+n*6
     tri(a,b,d);tri(a,d,c)
   }
 }
 const RGB=[[3,35,214],[251,57,15],[9,78,43],[255,204,44]]
 function renderer(){
   let W=0,H=0,depth,data
   return function render(w,h,a,c=RGB[0],el=.156){
     if(W!==w||H!==h){W=w;H=h;depth=new Float32Array(W*H);data=new Uint8ClampedArray(W*H*4)}
     depth.fill(-999);data.fill(0)
     const S=min(W/1020,H/840),stage={S,data,W,H,a,el}
     project(a,el,c,W,H,S,stage)
     triangles(data,depth,W,H)
     return stage
   }
 }
 return {renderer,RGB,ramp}
})()
if(typeof module!=='undefined')module.exports=FormaChair
