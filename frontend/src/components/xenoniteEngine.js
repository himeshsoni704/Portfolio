// Xenonite Rocky engine — ported from the approved standalone
// Rocky-FINAL.html (FIXED6 + lighting): software-rendered rigged
// Rocky inside a geodesic xenonite lattice, crack/hand-press on
// hover, two-wave right-hand greeting. Adapted for the portfolio:
// transparent canvas, model fetched from /models/rocky-rigged.glb
// (byte-identical to the standalone's embedded GLB), scroll
// choreography hero -> right corner, frost reveal on hover.
import { Vector3 as V, Matrix4 as M, Quaternion as Q, Ray as Ir, IcosahedronGeometry as Ka } from 'three';

export async function initXenonite(canvas, onFrame) {
 const res = await fetch('/models/rocky-rigged.glb');
 const buf = await res.arrayBuffer();
// OLD-FIXED5: FIXED4 visuals, wave motion ported from Rocky-6f5ff152 (forearm hinge, body turn, two-beat greeting).
const vec=(x=0,y=0,z=0)=>new V(x,y,z),
 {min,max,exp,sqrt,hypot,abs,sin,cos,floor,round,PI}=Math,
 clamp=x=>min(1,max(0,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),
 ctx=canvas.getContext('2d',{alpha:true}),
 layer=document.createElement('canvas'),paint=layer.getContext('2d'),D=5.35,
 still=matchMedia('(prefers-reduced-motion:reduce)').matches;
// Single consistent world-space directional light (upper-left-front key) shared by
// Rocky, xenonite struts, panels, joints, and tilted crack micro-facets.
const LIGHT=vec(-0.62,0.78,0.38).normalize();
const RIM_DIR=vec(0.78,0.42,-0.46).normalize();
let W,H,S,CX,CY,R,mobile,B,pix,depth,texture,turn=0,phase=0,force=0,forceVel=0,aim=null,limb=-1,burst=0;
const unpack=new Uint8Array(buf),len=new DataView(unpack.buffer).getUint32(12,true),
 glb=JSON.parse(new TextDecoder().decode(unpack.subarray(20,20+len)));
function chunk(i){let a=glb.bufferViews[i],start=28+len+a.byteOffset;return unpack.subarray(start,start+a.byteLength)}
function attr(i){let a=glb.accessors[i],b=chunk(a.bufferView),T=({5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];return new T(b.buffer,b.byteOffset+(a.byteOffset||0),b.byteLength/T.BYTES_PER_ELEMENT)}
const pos=attr(0),normal=attr(1),uv=attr(2),joint=attr(3),weight=attr(4),indices=attr(5),ib=attr(6),
 count=pos.length/3,screen=new Float32Array((count+1200)*4),clip=glb.animations.find(a=>a.name==='gait'),
 bones=glb.skins[0].joints.map((n,i)=>({rest:new M().fromArray(ib,i*16),node:n,tip:vec(),gain:0,trs:new M()}));
for(const ch of clip.channels){let b=bones.find(b=>b.node===ch.target.node);b[ch.target.path]=attr(clip.samplers[ch.sampler].output)}
const keys=attr(clip.samplers[0].input);
let introStart=null,waveStop=Infinity,waveAmt=0,waveTurn=0,waveOsc=0,waveBodyTilt=0;
function evalWaveAt(t){
 // Lift, wave twice and settle. Ease the angular speed at both ends of the greeting.
 const fade=1-smooth((t-waveStop)/.32);
 waveTurn=fade*smooth((t-.24)/.48)*smooth((2.80-t)/.50);
 waveAmt=fade*smooth((t-.39)/.46)*smooth((2.65-t)/.50);
 const u=clamp((t-.85)/1.35),r=.10;
 const ramped=u<r?u*u/(2*r):u>1-r?1-r-(1-u)**2/(2*r):u-r/2;
 waveOsc=sin(2*PI*ramped/(1-r)); // exactly two waves (left+right)
 waveBodyTilt=waveAmt*(.30-.22*waveOsc);
}
// Distal contact patches in each bone's rest space, measured on Rocky's actual mesh.
for(let k=1;k<=5;k++){
 const b=bones[k],list=[];
 for(let i=0;i<count;i++)if(joint[4*i]===k&&weight[4*i]>.96)list.push(vec().fromArray(pos,i*3).applyMatrix4(b.rest));
 list.sort((a,b)=>b.lengthSq()-a.lengthSq());
 for(let i=0;i<24;i++)b.tip.addScaledVector(list[i],1/24)
}
// The imported rig has one bone per limb. Add a forearm hinge at the
// narrow joint on the front right limb, with a soft blend across the crease.
const shoulder=vec(.05,.135,.43),elbow=vec(.06,-.32,.50);
const forearm=new Float32Array(count);
for(let i=0;i<count;i++){
 const local=vec().fromArray(pos,i*3).applyMatrix4(bones[1].rest);
 forearm[i]=smooth((elbow.y+.11-local.y)/.22);
}
function pivotRotation(matrix,pivot,q){
 const anchor=pivot.clone().applyMatrix4(matrix);
 matrix.premultiply(new M().makeRotationFromQuaternion(q));
 matrix.setPosition(vec().setFromMatrixPosition(matrix).sub(pivot.clone().applyMatrix4(matrix)).add(anchor));
}
let forearmMatrix=null,waveContact=null;
const mesh=new Ka(1,1).attributes.position,vertices=[],ids=new Map(),faces=[],edges=new Map();
for(let i=0;i<mesh.count;i+=3){
 let tri=[];
 for(let j=i;j<i+3;j++){
 let p=vec().fromBufferAttribute(mesh,j).applyQuaternion(new Q().setFromAxisAngle(vec(0,1,0),.23)).applyQuaternion(new Q().setFromAxisAngle(vec(0,0,1),-.14));
 let key=p.toArray().map(n=>round(n*1e5)).join();
 if(!ids.has(key)){ids.set(key,vertices.length);vertices.push(p)}tri.push(ids.get(key))}
 let face={tri,id:faces.length,links:[]};faces.push(face);
 for(let j=0;j<3;j++){
 let a=tri[j],b=tri[(j+1)%3],key=min(a,b)*100+max(a,b);
 if(!edges.has(key))edges.set(key,{a,b,faces:[]});
 let edge=edges.get(key);edge.faces.push(face);face.links.push(edge)
 }}
for(let face of faces)face.neighbours=face.links.map(e=>e.faces.find(f=>f!==face));
// FINAL3 spring-mass lattice: joints are masses, struts are tension springs,
// neighbour-Laplacian term resists bending, weak shape spring restores the
// geodesic. Silhouette/back joints are pinned (stable outer frame); only
// interior front joints are free, so the outline stays faceted and fixed.
const disp=vertices.map(()=>vec()),vel=vertices.map(()=>vec()),nbrs=vertices.map(()=>[]);
for(let e of edges.values()){e.rest=vertices[e.a].distanceTo(vertices[e.b]);nbrs[e.a].push(e.b);nbrs[e.b].push(e.a)}
let drawPoints=[],pinned=new Set(),physVelMax=0,physDispMax=0;
function updateDraw(){drawPoints=points.map((p,i)=>p.clone().add(disp[i]))}
function stepPhysics(dt){
 if(!points.length||dt<=0)return;
 const sub=max(1,Math.ceil(dt*120)),h=dt/sub;
 for(let step=0;step<sub;step++){
  const F=vertices.map(()=>vec());
  for(let e of edges.values()){
   const pa=points[e.a].clone().add(disp[e.a]),pb=points[e.b].clone().add(disp[e.b]);
   const delta=pb.sub(pa),len=max(delta.length(),1e-6),stretch=(len-e.rest)/e.rest;
   const f=delta.multiplyScalar(150*stretch/len); // strut tension/compression
   F[e.a].add(f);F[e.b].sub(f);
  }
  for(let i=0;i<vertices.length;i++){
   if(pinned.has(i))continue;
   const avg=vec();for(let j of nbrs[i])avg.add(disp[j]);avg.multiplyScalar(1/nbrs[i].length);
   F[i].addScaledVector(avg.sub(disp[i]),46);       // bending resistance
   F[i].addScaledVector(disp[i],-50);               // shape restoring
   if(aim&&force>.001){
    const d=points[i].distanceTo(aim.p),g=exp(-.5*(d/.40)**2);
    F[i].addScaledVector(aim.toEye,force*28*g);     // hand pressure, cone base
   }
  }
  const damp=exp(-h*4.0);
  physVelMax=0;physDispMax=0;
  for(let i=0;i<vertices.length;i++){
   if(pinned.has(i)){disp[i].multiplyScalar(exp(-h*18));vel[i].set(0,0,0);continue}
   vel[i].addScaledVector(F[i],h).multiplyScalar(damp);
   disp[i].addScaledVector(vel[i],h);
   const dl=disp[i].length();if(dl>.30)disp[i].multiplyScalar(.30/dl);
   physVelMax=max(physVelMax,vel[i].length());physDispMax=max(physDispMax,disp[i].length());
  }
 }
 updateDraw();
}
let points=[],eye=vec(0,0,D),axis=vec(.16,0,-1).normalize();
function spin(){
 let q=new Q().setFromAxisAngle(axis,turn);
 points=vertices.map(v=>v.clone().applyQuaternion(q));
 for(let f of faces){
  let [a,b,c]=f.tri.map(j=>points[j]);f.a=a;f.b=b;f.c=c;
  f.n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();f.front=f.n.dot(eye.clone().sub(a))>0;
 }
 pinned=new Set();
 for(let i=0;i<vertices.length;i++){
  let front=0,total=0;
  for(let f of faces)if(f.tri.includes(i)){total++;if(f.front)front++}
  if(front<total)pinned.add(i); // silhouette + back frame pinned; interior front free
 }
 updateDraw();
}
function project(p){let s=R*D/(D-p.z);return [CX+p.x*s,CY-p.y*s]}
function pick(x,y){
 const ray=new Ir(eye,vec((x-CX)/R,(CY-y)/R,-D).normalize());
 let best=null,near=Infinity;
 for(let f of faces)if(f.front){
  let p=ray.intersectTriangle(f.a,f.b,f.c,true,vec());if(!p)continue;
  let d=p.distanceToSquared(eye);if(d<near){near=d;best={f,p,x,y,toEye:eye.clone().sub(p).normalize()}}
 }return best
}
let prog=0,reveal=0,waveStart=null,waveDone=false,lastScrollY=scrollY,merge=0,chatPortrait=null;
function resize(){
 mobile=innerWidth<781;S=min(mobile?1:1.25,devicePixelRatio||1,1500/innerWidth);
 W=canvas.width=round(innerWidth*S);H=canvas.height=round(innerHeight*S);
 canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';
 layout(true)
}
function layout(force){
 // Scroll choreography, three beats:
 //  1. Initially TOP-RIGHT, big, behind frost.
 //  2. As the clear screen comes (frost gone by prog~.45) he
 //     moves SIDEWAYS — sliding left and slightly down into
 //     the space the name block vacates as it scrolls up
 //     (Hero.tsx parallaxes the name up over the same range).
 //  3. Then he rolls down to the right corner (above the
 //     chatbot button), shrinking, and waves once per settle.
 //  4. Over the last viewport of the page he rolls the rest
 //     of the way down, shrinks onto the chatbot portrait and
 //     merges into it (canvas fades out in XenoniteRocky as
 //     merge -> 1; scrolling back up reverses the merge).
 const heroH=max(1,innerHeight*.92);
 prog=clamp(scrollY/heroH);
 const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
 const side=ease((prog-.04)/.41);   // sideways while clearing
 const down=ease((prog-.45)/.55);   // then down to corner
 const docH=max(document.documentElement.scrollHeight,document.body?document.body.scrollHeight:0);
 const remaining=max(0,docH-(scrollY+innerHeight));
 merge=ease(1-remaining/(innerHeight*1.1));
 const R0=mobile?min(W*.52,H*.26):min(H*.44,W*.35);
 const R1=(mobile?66:92)*S;
 const Rm=R0*(mobile?.94:.92);
 // beat 1: top-right, clipped by the right edge
 const CX0=W-R0*(mobile?.50:.46), CY0=H*(mobile?.34:.32);
 // beat 2: sideways into centre-right, fully in frame
 const CXm=mobile?W*.60:W*.68, CYm=H*(mobile?.50:.47);
 // beat 3: right corner
 const CX1=W-R1-18*S, CY1=H-R1-(mobile?84:96)*S;
 const cxA=CX0+(CXm-CX0)*side, cyA=CY0+(CYm-CY0)*side, rA=R0+(Rm-R0)*side;
 CX=cxA+(CX1-cxA)*down; CY=cyA+(CY1-cyA)*down; R=rA+(R1-rA)*down;
 if(merge>0){
  // beat 4: onto the chatbot portrait (real DOM target, so the
  // merge lands exactly on the lower Rocky at any viewport)
  if(!chatPortrait||!chatPortrait.isConnected)
   chatPortrait=document.querySelector('[data-rocky-chat-portrait]');
  let tx=W-48*S,ty=H-48*S,tr=28*S;
  if(chatPortrait){
   const b=chatPortrait.getBoundingClientRect();
   if(b.width>0){tx=(b.left+b.width/2)*S;ty=(b.top+b.height/2)*S;tr=(b.width/2)*S}
  }
  CX+=(tx-CX)*merge; CY+=(ty-CY)*merge; R+=(tr-R)*merge;
 }
 const needB=min(mobile?560:760,max(160,Math.ceil(2*R)));
 if(force||abs(needB-(B||0))>48){B=layer.width=layer.height=needB;pix=paint.createImageData(B,B);depth=new Float32Array(B*B)}
 window.__ballPx={x:CX/S,y:CY/S,r:R/S,prog,side:+side.toFixed(3),down:+down.toFixed(3),merge:+merge.toFixed(3)}
}
const size=.629,one=vec(1,1,1);
// Hand pop-out target beyond the spherical frame surface along the view ray.
const HAND_POP=1.42;
function animate(contact,pressure){
 let t=(phase%1)*keys[keys.length-1],i=0;while(i<keys.length-2&&keys[i+1]<t)i++;
 let u=(t-keys[i])/(keys[i+1]-keys[i]);
 let amount=smooth(pressure/.92),dir=contact?contact.p.clone().normalize():vec(),
 // Push the reaching hand clearly outward past the sphere surface toward viewer
 target=contact?contact.p.clone().addScaledVector(contact.toEye,HAND_POP*pressure):vec();
 // Turn the shoulder into view before lifting the hand.
 let bodyYaw=.36-.70*waveTurn;
 // Lean back slightly while the forearm passes forward under the glass.
 const recoil=.78*waveAmt*(1-waveAmt);
 let offset=vec(-.078*waveTurn-.025*waveBodyTilt,-.195+.024*amount-.018*waveAmt+.012*abs(waveBodyTilt),-recoil).addScaledVector(dir,.50*amount),
 root=new M().compose(offset,new Q().setFromAxisAngle(vec(0,1,0),bodyYaw).multiply(new Q().setFromAxisAngle(vec(0,0,1),.07*waveBodyTilt)),vec(size,size,size));
 for(let k=0;k<6;k++){
  let b=bones[k],q=new Q().fromArray(b.rotation,4*i).slerp(new Q().fromArray(b.rotation,4*i+4),u),
  v=vec().fromArray(b.translation,3*i).lerp(vec().fromArray(b.translation,3*i+3),u);
  b.trs.compose(v,q,one).premultiply(k?bones[0].trs:root);
  b.base=vec().setFromMatrixPosition(b.trs);b.end=b.tip.clone().applyMatrix4(b.trs)
 }
 forearmMatrix=null;
 let lower=null;
 if(waveAmt>0){
  const arm=bones[1],liftAxis=vec(-1,0,0);
  pivotRotation(arm.trs,shoulder,new Q().setFromAxisAngle(liftAxis,2.40*waveAmt));
  lower=arm.trs.clone();
  const bend=new Q().setFromAxisAngle(liftAxis,.85*waveAmt);
  const swing=new Q().setFromAxisAngle(vec(0,0,1),waveAmt*(.16-.51*waveOsc));
  pivotRotation(lower,elbow,swing.multiply(bend));
  arm.end=arm.tip.clone().applyMatrix4(lower);
 }
 if(contact&&pressure>.001){
  let best=Infinity,chosen=1;
  for(let k=1;k<=5;k++){
   let b=bones[k],score=b.base.distanceTo(target)+.38*b.end.distanceTo(target)-.28*b.base.z-(k===limb?.13:0);
   if(score<best){best=score;chosen=k}
  }
  // Keep the same hand on a stationary press as the torso turns back.
  if(waveContact&&hypot(contact.x-waveContact.x,contact.y-waveContact.y)>.20*R)waveContact=null;
  if(waveTurn>0&&!waveContact)waveContact={x:contact.x,y:contact.y,hand:chosen};
  limb=waveContact?waveContact.hand:chosen;
 }else{limb=-1;waveContact=null}
 for(let k=0;k<6;k++){
  let b=bones[k];
  if(k===limb){
   let wrist=target.clone();
   let delta=wrist.sub(b.base),a=b.end.clone().sub(b.base),len=delta.length()/a.length();
   const rot=new Q().setFromUnitVectors(a.normalize(),delta.normalize());
   let q=new Q().slerp(rot,amount);
   // A reach can interrupt the greeting. Transform both segments about
   // the same base so the fingertip still follows the contact point.
   const hinged=k===1&&lower;
   const line=hinged?a:b.tip.clone().normalize();
   let stretch=new M(),e=stretch.elements,axis=line.toArray();
   for(let r=0;r<3;r++)for(let j=0;j<3;j++)e[4*r+j]+=(len-1)*amount*axis[r]*axis[j];
   if(hinged){
    const anchor=b.base.clone().negate();
    const reach=new M().makeRotationFromQuaternion(q).multiply(stretch);
    reach.setPosition(anchor.applyMatrix4(reach).add(b.base));
    b.trs.premultiply(reach);
    lower.premultiply(reach);
   }else{
    b.trs.setPosition(0,0,0).premultiply(new M().makeRotationFromQuaternion(q)).multiply(stretch).setPosition(b.base);
   }
   b.end=b.tip.clone().applyMatrix4(hinged?lower:b.trs)
  }
  b.m=b.trs.clone().multiply(b.rest).elements;
 }
 if(lower)forearmMatrix=lower.multiply(bones[1].rest).elements;
 let contactPx=contact?project(contact.p):null,tip=limb>0?project(bones[limb].end):null;
 window.__state={wave:waveAmt,waveLimb:waveAmt>0?1:-1,waveOsc:+(waveOsc*waveAmt).toFixed(3),panes:faces.length,struts:edges.size,limb,pressure,contactPx,tip,errorPx:contactPx&&tip?hypot(contactPx[0]-tip[0],contactPx[1]-tip[1]):null,roll:turn,phase,cells:0,split:[],physics:{maxDisp:+physDispMax.toFixed(4),maxVel:+physVelMax.toFixed(4),pinned:pinned.size,free:vertices.length-pinned.size,forceVel:+forceVel.toFixed(3)}}
}
const texCoords=uv,allIndices=indices,endIndex=indices.length;
function renderModel(){
 pix.data.fill(0);depth.fill(-99);let data=pix.data;
 const tipPos=limb>0?bones[limb].end:null;
 for(let i=0;i<count;i++){
  let j=i*3,k=i*4,x=pos[j],y=pos[j+1],z=pos[j+2],nx=normal[j],ny=normal[j+1],nz=normal[j+2],X=0,Y=0,Z=0,A=0,E=0,F=0;
  for(let l=k;l<k+4;l++){
   let v=weight[l];if(!v)continue;let m=bones[joint[l]].m;
   // Apply the same joint transform to positions and shading normals.
   const blend=forearmMatrix&&joint[l]===1?forearm[i]:0;
   let mat=blend===1?forearmMatrix:m,w=blend===1?v:v*(1-blend);
   for(;;){
    X+=w*(mat[0]*x+mat[4]*y+mat[8]*z+mat[12]);Y+=w*(mat[1]*x+mat[5]*y+mat[9]*z+mat[13]);Z+=w*(mat[2]*x+mat[6]*y+mat[10]*z+mat[14]);
    A+=w*(mat[0]*nx+mat[4]*ny+mat[8]*nz);E+=w*(mat[1]*nx+mat[5]*ny+mat[9]*nz);F+=w*(mat[2]*nx+mat[6]*ny+mat[10]*nz);
    if(!blend||mat===forearmMatrix)break;
    mat=forearmMatrix;w=v*blend;
   }
  }
  let inv=1/sqrt(A*A+E*E+F*F+.00001);A*=inv;E*=inv;F*=inv;
  let sc=B*.5*D/(D-Z);screen[k]=B*.5+X*sc;screen[k+1]=B*.5-Y*sc;screen[k+2]=Z;
  // Consistent cool directional key light matching the xenonite sphere
  let ndlRaw=A*LIGHT.x+E*LIGHT.y+F*LIGHT.z;
  let wrap=max(0,(ndlRaw+.42)/1.42)**1.35;
  let rim=max(0,A*RIM_DIR.x+E*RIM_DIR.y+F*RIM_DIR.z)**1.35;
  let fres=(1-max(0,F))**3;
  let hx=LIGHT.x,hy=LIGHT.y,hz=LIGHT.z+1,hl=1/sqrt(hx*hx+hy*hy+hz*hz);
  let spec=max(0,(A*hx+E*hy+F*hz)*hl)**18;
  let hemi=.5+.5*E;
  let lit=.10+1.48*wrap+.16*hemi+.95*rim*fres+.38*rim+.70*spec+.10*max(0,Z);
  // Keep hand/finger pad brightly readable where it presses into the front membrane cone
  if(tipPos&&joint[k]===limb){
   let d2=(X-tipPos.x)**2+(Y-tipPos.y)**2+(Z-tipPos.z)**2;
   let nearTip=smooth(1-d2/.24)*force;
   lit+=.20*nearTip;
  }
  screen[k+3]=lit;
 }
 for(let i=0;i<endIndex;i+=3){
  let a=allIndices[i]*4,b=allIndices[i+1]*4,c=allIndices[i+2]*4;
  let x=screen[a],y=screen[a+1],x1=screen[b],y1=screen[b+1],x2=screen[c],y2=screen[c+1];
  let ux=x1-x,uy=y1-y,vx=x2-x,vy=y2-y,det=ux*vy-uy*vx;
  if(abs(det)<.003)continue;
  let xa=max(0,Math.ceil(min(x,x1,x2))),xb=min(B-1,floor(max(x,x1,x2))),ya=max(0,Math.ceil(min(y,y1,y2))),yb=min(B-1,floor(max(y,y1,y2)));
  ux/=det;uy/=det;vx/=det;vy/=det;
  for(let py=ya;py<=yb;py++){
   let f=(xa-x)*vy-(py-y)*vx,g=(py-y)*ux-(xa-x)*uy;
   for(let px=xa;px<=xb;px++,f+=vy,g-=uy){
    let l=1-f-g;if(f<-.00001||g<-.00001||l<-.00001)continue;
    let j=py*B+px,z=l*screen[a+2]+f*screen[b+2]+g*screen[c+2];if(z<=depth[j])continue;
    depth[j]=z;
    let U=l*texCoords[a/2]+f*texCoords[b/2]+g*texCoords[c/2],T=l*texCoords[a/2+1]+f*texCoords[b/2+1]+g*texCoords[c/2+1];
    let tex=texture[((floor(T*1024)&1023)*1024+(floor(U*1024)&1023))*4];
    let light=(l*screen[a+3]+f*screen[b+3]+g*screen[c+3])*tex;
    light=255*(max(0,light)/255)**.90;
    let hi=max(0,light-118),lo=max(0,92-light);j*=4;
    // Split-tone stone: cool blue shadows, neutral warm key highlights (not sepia)
    data[j]=min(255,light*.97+7+hi*.34-lo*.12);
    data[j+1]=min(255,light*.93+9+hi*.26-lo*.02);
    data[j+2]=min(255,light*.94+14+hi*.16+lo*.18);
    data[j+3]=255
   }}}
 paint.putImageData(pix,0,0);ctx.drawImage(layer,CX-R,CY-R,2*R,2*R)
}
function renderHandOverlay(){
 // Re-composite only the protruding distal hand region over the glass/membrane cone
 // so the fingers/pad silhouette visibly pops out of the frame with cracks ringing around it.
 if(limb<=0||force<.05||!aim)return;
 const tipPos=bones[limb].end;
 const [tx,ty]=project(tipPos);
 const pr=max(34,R*.32*smooth(force/.5));
 const sx=max(0,floor(((tx-pr)-CX)*B/(2*R)+B/2));
 const sy=max(0,floor(((ty-pr)-CY)*B/(2*R)+B/2));
 const sw=min(B-sx,Math.ceil(2*pr*B/(2*R)));
 const sh=min(B-sy,Math.ceil(2*pr*B/(2*R)));
 if(sw<2||sh<2)return;
 const maskC=document.createElement('canvas');maskC.width=sw;maskC.height=sh;
 const mc=maskC.getContext('2d'),img=mc.createImageData(sw,sh),src=pix.data,md=img.data;
 const zCut=tipPos.z-.90;
 for(let y=0;y<sh;y++){
  for(let x=0;x<sw;x++){
   let bx=sx+x,by=sy+y,bi=by*B+bx,z=depth[bi];
   if(z<zCut)continue;
   let dx=(bx-B/2)*(2*R/B)+CX-tx,dy=(by-B/2)*(2*R/B)+CY-ty,d=hypot(dx,dy);
   let a=smooth(1-(d-pr*.62)/(pr*.38))*smooth((z-zCut)/.30);
   if(a<=.01)continue;
   let si=bi*4,di=(y*sw+x)*4;
   // Preserve crisp sculpted stone relief; subtle cool contrast lift without chalky washout
   let lum=src[si]*.3+src[si+1]*.59+src[si+2]*.11;
   let c=1.18;
   md[di]=min(255,max(0,(src[si]-lum)*1.1+lum*c+4));
   md[di+1]=min(255,max(0,(src[si+1]-lum)*1.1+lum*c+7));
   md[di+2]=min(255,max(0,(src[si+2]-lum)*1.1+lum*c+12));
   md[di+3]=round(255*a*min(1,force*1.25));
  }
 }
 mc.putImageData(img,0,0);
 ctx.drawImage(maskC,CX+(sx-B/2)*(2*R/B),CY+(sy-B/2)*(2*R/B),sw*(2*R/B),sh*(2*R/B));
}

function renderHandCracks(){
 // Lattice cracks OVER hand ends: hand reads inside, pressing glass from within.
 if(limb<=0||force<.05||!aim)return;
 const [tx,ty]=project(bones[limb].end);
 const pr=max(34,R*.32*smooth(force/.5))*.66;
 ctx.save();ctx.beginPath();ctx.ellipse(tx,ty,pr,pr*.86,-.35,0,PI*2);ctx.clip();
 const step=max(9,R*.038),pts=new Map();
 const hash=(a,b)=>{let h=Math.imul(a+91,374761393)^Math.imul(b+57,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296};
 for(let gy=-6;gy<=6;gy++)for(let gx=-6;gx<=6;gx++){
  let x=tx+(gx+(gy&1?.5:0))*step+(hash(gx,gy)-.5)*step*.55;
  let y=ty+gy*step*.82+(hash(gy,gx+9)-.5)*step*.55;
  pts.set(gx+','+gy,[x,y]);
 }
 ctx.lineCap='round';
 for(let [key,[x,y]] of pts){
  let [gx,gy]=key.split(',').map(Number);
  for(let [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
   let q=pts.get((gx+dx)+','+(gy+dy));if(!q)continue;
   let d=hypot((x+q[0])/2-tx,(y+q[1])/2-ty)/pr;if(d>1.05)continue;
   let a=force*(.95-.45*d)*(.55+.45*hash(gx*3+dx,gy*5+dy));
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(q[0],q[1]);
   ctx.strokeStyle='rgba(18,16,14,'+(.55*a)+')';ctx.lineWidth=max(1.4,R*.005);ctx.stroke();
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(q[0],q[1]);
   ctx.strokeStyle='rgba(255,240,205,'+(.98*a)+')';ctx.lineWidth=max(.9,R*.0028);ctx.stroke();
  }
 }
 ctx.restore();
}
function path(screen,close=true){
 ctx.beginPath();ctx.moveTo(...screen[0]);for(let i=1;i<screen.length;i++)ctx.lineTo(...screen[i]);if(close)ctx.closePath()
}
function stroke(color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function fill(color){ctx.fillStyle=color;ctx.fill()}
function background(){
 // Cool steel-blue cinematic backlight: diagonal linear falloff + subtle shafts.
 // No sepia, no radial loop/disc/rim behind the xenonite sphere.
 ctx.clearRect(0,0,W,H); // transparent: site hero/sections show through
 ctx.lineCap=ctx.lineJoin='round';
 if(prog>.65)return; // shafts/floor/stars fade to alpha 0 by prog .625
 ctx.save();ctx.translate(CX,CY);ctx.rotate(-.58);
 const shafts=[[-1.15,.55,.062],[-.62,.34,.088],[-.18,.68,.050],[.34,.28,.096],[.78,.48,.064],[1.25,.30,.044]];
 for(let [off,wid,alpha] of shafts){
  let x0=off*R-wid*R*.5,sg=ctx.createLinearGradient(x0,0,x0+wid*R,0);alpha*=clamp(1-prog*1.6);
  sg.addColorStop(0,'rgba(170,205,235,0)');sg.addColorStop(.5,'rgba(190,220,245,'+alpha+')');sg.addColorStop(1,'rgba(170,205,235,0)');
  ctx.fillStyle=sg;ctx.fillRect(x0,-H,wid*R,2*H);
 }
 ctx.restore();
 let floor=ctx.createLinearGradient(0,H*.72,0,H);
 floor.addColorStop(0,'rgba(110,150,190,0)');floor.addColorStop(.62,'rgba(52,82,112,.16)');floor.addColorStop(1,'rgba(10,22,36,.46)');
 ctx.fillStyle=floor;ctx.fillRect(0,H*.72,W,H*.28);
 for(let i=0;i<110;i++){
  let x=W*(.5+.5*sin(839*i)),y=H*(.5+.5*cos(317*i));ctx.fillStyle='rgba(205,228,250,'+(.24*clamp(1-prog*1.6))+')';ctx.fillRect(x,y,1.3*S,1.3*S)
 }
}
// Fixed seams. Only free vertices of the active film rise along the viewing ray into a cone.
function warp(p,scale=1){
 if(!aim||!force)return p.clone();
 let d=p.distanceTo(aim.foot),sigma=.11+.14*force;
 let core=exp(-.5*(d/sigma)**2),skirt=max(0,1-d/(sigma*3.4))**1.35;
 let profile=.78*core+.46*skirt;
 return p.clone().lerp(aim.foot,.20*profile*smooth(d/.30)).addScaledVector(aim.lift,scale*profile)
}
function strut(edge,front){
 let a=drawPoints[edge.a],b=drawPoints[edge.b];
 let mid=points[edge.a].clone().lerp(points[edge.b],.5),n=mid.clone().normalize();
 // Unified directional lighting from LIGHT vector: bright silver-cyan specular where lit,
 // translucent cool slate away from light, darker in shadow. No gold cage.
 let ndl=clamp(n.dot(LIGHT));
 let rim=max(0,n.dot(RIM_DIR));
 let viewDir=eye.clone().sub(mid).normalize();
 let Hvec=LIGHT.clone().add(viewDir).normalize();
 let spec=max(0,n.dot(Hvec))**14;
 let edgeLit=(1-abs(n.z))**2.1;
 let hot=force&&aim?max(0,1-(mid.distanceTo(aim.p)-.19)/.41)*force:0;
 let I=.18+.72*ndl+.38*rim+.48*edgeLit+.52*spec+.34*hot;
 let p=[project(a),project(b)];
 let r=max(1.4,R*.0138);
 if(!front){
  // Back lattice struts remain clearly visible through transparent front panels
  path(p,false);stroke('rgba(6,12,20,.78)',r*.96);
  path(p,false);stroke('rgba(150,175,200,'+(.10+.24*clamp(I))+')',r*.46);
  path(p,false);stroke('rgba(220,238,250,'+(.05+.16*clamp(I))+')',r*.18);
  return;
 }
 // Continuous translucent-to-reflective structural strut integrated with glass panels
 let sh=p.map(([x,y])=>[x+R*.006,y+R*.009]);
 path(sh,false);stroke('rgba(2,6,12,.42)',r*1.18);
 path(p,false);stroke('rgba(8,16,26,.86)',r*1.14);
 path(p,false);stroke('rgba('+round(48+104*clamp(I))+','+round(62+104*clamp(I))+','+round(78+102*clamp(I))+','+(.66+.30*clamp(I))+')',r*.80);
 path(p,false);stroke('rgba('+round(120+110*clamp(I))+','+round(140+104*clamp(I))+','+round(160+92*clamp(I))+','+(.28+.42*clamp(I))+')',r*.42);
 // Specular ridge highlight offset consistently toward the single LIGHT source
 let dx=p[1][0]-p[0][0],dy=p[1][1]-p[0][1],len=max(hypot(dx,dy),.1);
 let nx=-dy/len,ny=dx/len;
 // Orient offset along projected LIGHT direction (-LIGHT.x left, +LIGHT.y up -> screen y is down)
 if(nx*LIGHT.x-ny*LIGHT.y<0){nx=-nx;ny=-ny}
 let off=r*.28,q=p.map(([x,y])=>[x+nx*off,y+ny*off]);
 path(q,false);stroke('rgba('+round(226+29*clamp(I))+','+round(238+17*clamp(I))+','+round(248+7*clamp(I))+','+min(.98,.30+.66*clamp(I))+')',max(.7,r*.22));
}
function panes(){
 for(let f of faces)if(f.front){
  let p=f.tri.map(j=>project(drawPoints[j]));
  path(p);
  let center=f.a.clone().add(f.b).add(f.c).multiplyScalar(1/3);
  let viewDir=eye.clone().sub(center).normalize();
  let facing=max(0,f.n.dot(viewDir)),rim=(1-facing)**2.4;
  let ndl=max(0,f.n.dot(LIGHT));
  let Hvec=LIGHT.clone().add(viewDir).normalize();
  let spec=max(0,f.n.dot(Hvec))**30;
  let trans=max(0,f.n.dot(RIM_DIR));
  let cxp=(p[0][0]+p[1][0]+p[2][0])/3,cyp=(p[0][1]+p[1][1]+p[2][1])/3;
  // Clear cool xenonite glass: high transparency so Rocky & back lattice read clearly,
  // slight Fresnel reflection & directional specular highlight moving cleanly with ball roll.
  let grad=ctx.createLinearGradient(cxp-R*.24*LIGHT.x,cyp+R*.24*LIGHT.y,cxp+R*.24*LIGHT.x,cyp-R*.24*LIGHT.y);
  grad.addColorStop(0,'rgba(226,244,255,'+(.035+.16*ndl+.62*spec+.38*rim)+')');
  grad.addColorStop(.52,'rgba(150,190,220,'+(.012+.045*ndl+.12*trans+.08*rim)+')');
  grad.addColorStop(1,'rgba(6,18,34,'+(.055+.18*(1-ndl)+.20*rim)+')');
  ctx.fillStyle=grad;ctx.fill();
  // Edge-strip refraction bending along facet edges & rim
  ctx.save();ctx.clip();
  { // edge refraction always on
   for(let i=0;i<3;i++){
    let a=p[i],b=p[(i+1)%3],dx=b[0]-a[0],dy=b[1]-a[1],s=R*(.018+.022*rim)/max(hypot(dx,dy),.1);
    let strip=[a,b];
    ctx.save();path([...strip,[b[0]+s*dy,b[1]-s*dx],[a[0]+s*dy,a[1]-s*dx]]);ctx.clip();
    ctx.globalAlpha=.72;ctx.drawImage(backdrop,round(bbx+.72*s*dy),round(bby-.72*s*dx));ctx.restore();
    // Thin crisp bevel edge reflection
    path(strip,false);stroke('rgba(232,248,255,'+(.20+.44*rim+.38*ndl)+')',max(.8,R*.0030));
   }
  }
  // Subtle directional glass sheen streak
  let streak=ctx.createLinearGradient(cxp-R*.28,cyp+R*.10,cxp+R*.28,cyp-R*.16);
  streak.addColorStop(0,'rgba(220,242,255,0)');
  streak.addColorStop(.48,'rgba(235,250,255,'+(.02+.48*spec+.16*rim)+')');
  streak.addColorStop(1,'rgba(220,242,255,0)');
  ctx.fillStyle=streak;ctx.fillRect(cxp-R*.32,cyp-R*.32,R*.64,R*.64);
  ctx.restore();
 }
}
// Delaunay insertion on one pane in its orthonormal local coordinates.
function triangulate(pts){
 let triangles=[];
 function add(a,b,c){
  let x=pts[a],y=pts[b],z=pts[c],u=y.x-x.x,v=y.y-x.y,s=z.x-x.x,t=z.y-x.y,d=2*(u*t-v*s);
  if(abs(d)<1e-10)return;
  let h=u*u+v*v,k=s*s+t*t,cx=(t*h-v*k)/d,cy=(u*k-s*h)/d;
  triangles.push({ids:[a,b,c],x:cx+x.x,y:cy+x.y,r:cx*cx+cy*cy})
 }
 add(0,1,2);
 for(let i=3;i<pts.length;i++){
  let p=pts[i],boundary=new Map(),keep=[];
  for(let tri of triangles){
   if((p.x-tri.x)**2+(p.y-tri.y)**2>tri.r+1e-10){keep.push(tri);continue}
   for(let j=0;j<3;j++){let a=tri.ids[j],b=tri.ids[(j+1)%3],key=min(a,b)*10000+max(a,b);if(boundary.has(key))boundary.delete(key);else boundary.set(key,[a,b])}
  }
  triangles=keep;for(let [a,b] of boundary.values())add(a,b,i)
 }
 return triangles
}
// Deterministic hash helper for physics-based random facet tilts
function hash3(a,b,c){
 let h=Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,2147483647);
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
}
function splitPane(f,parent){
 let a=f.a,b=f.b,c=f.c,x=b.clone().sub(a).normalize(),y=f.n.clone().cross(x),pts=[],
 sigma=parent?.062+force*.120:.100+force*.140,front=sigma*1.90,
 centroid=a.clone().add(b).add(c).multiplyScalar(1/3),
 paneGauss=exp(-.5*(centroid.distanceTo(aim.p)/.46)**2);
 const cornerDisp=f.tri.map(j=>disp[j]);
 function dispAt(p){
  let u=p.clone().sub(a),v=c.clone().sub(a),w=b.clone().sub(a),
  den=w.dot(w)*v.dot(v)-w.dot(v)**2,
  bb=(v.dot(v)*u.dot(w)-w.dot(v)*u.dot(v))/den,
  cc=(w.dot(w)*u.dot(v)-w.dot(v)*u.dot(w))/den,aa=1-bb-cc;
  return cornerDisp[0].clone().multiplyScalar(aa).addScaledVector(cornerDisp[1],bb).addScaledVector(cornerDisp[2],cc)
 }
 function insert(p,free=false){
  let off=p.clone().sub(a),d=p.distanceTo(parent?aim.foot:aim.p);
  pts.push({x:off.dot(x),y:off.dot(y),p,d,q:(free?warp(p,parent?1:.34):p.clone()).add(dispAt(p))})
 }
 insert(a);insert(b);insert(c);
 let seed=1951+f.id*31,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let intensity=parent?1:.80*paneGauss;
 // Boundary vertices remain pinned to straight rigid struts.
 for(let i=0;i<3;i++)for(let j=1;j<12;j++){
  let p=pts[i].p.clone().lerp(pts[(i+1)%3].p,j/12);
  if(p.distanceTo(aim.p)<1.55*sigma)insert(p)
 }
 let start=pts.length;
 // Keep VERY small fine cracks right over the pressing limb pad, grading larger further out
 if(parent&&pts.every(v=>v.d>.00001))insert(aim.foot,true);
 for(let i=0;i<(parent?2400:1400);i++){
  let u=rnd(),v=rnd(),threshold=rnd();if(u+v>1){u=1-u;v=1-v}
  let p=a.clone().multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(c,v),d=p.distanceTo(parent?aim.foot:aim.p);
  let rel=p.clone().sub(aim.p),ang=Math.atan2(rel.y,rel.x);
  // Irregular stress-fracture lobes (non-uniform pattern)
  let lobes=.64+.32*sin(3*ang+f.id*1.7)+.20*sin(5*ang-f.id*2.1)+.12*cos(11*ang+f.id);
  let prob=intensity*force*exp(-.5*(d/(sigma*lobes))**2);
  let rmin=(parent?.007:.012)+.18*d+.006*(rnd()-.5);
  if(d>front*1.12||threshold>prob*(parent?.96:.82)||pts.some(q=>p.distanceToSquared(q.p)<rmin*rmin))continue;
  insert(p,true)
 }
 for(let t of pts)t.s=project(t.q);
 if(pts.length<=start)return;
 let tris=triangulate(pts),seen=new Set();window.__state.split.push(f.id);window.__state.cells+=tris.length;
 let meshEdges=[];
 for(let tidx=0;tidx<tris.length;tidx++){
  let tri=tris[tidx];
  let group=tri.ids.map(i=>pts[i]),d=group.reduce((s,v)=>s+v.d,0)/3;
  // Fine translucent cracks right over the pressing limb so limb remains clearly readable inside
  let centerSoft=parent?(.26+.74*smooth(d/.090)):1;
  let w=exp(-.5*(d/sigma)**2)*intensity*force*smooth((front-d)/.09)*centerSoft;
  if(w<.015)continue;
  // Physics-based random facet tilt driven by radial stress vector from touch point
  let [u,v,z]=group.map(t=>t.q.clone());
  let triCenter=u.clone().add(v).add(z).multiplyScalar(1/3);
  let baseN=v.sub(u).cross(z.sub(u)).normalize();
  if(baseN.dot(eye.clone().sub(triCenter))<0)baseN.negate();
  let stressDir=triCenter.clone().sub(aim.foot).normalize();
  let h1=hash3(f.id,tidx,17)*2-1,h2=hash3(f.id,tidx,53)*2-1,h3=hash3(f.id,tidx,97);
  // Tilted shard normal: blend outward cone normal with stress-axis kick + random fracture angle
  let tiltMag=(.42+.85*abs(h1))*clamp(w*1.5+.35);
  let shardN=baseN.clone()
   .addScaledVector(stressDir,tiltMag*(h1>=0?1:-0.75))
   .addScaledVector(x,h2*.46*tiltMag)
   .addScaledVector(y,(h3-.5)*.46*tiltMag).normalize();
  let viewDir=eye.clone().sub(triCenter).normalize();
  let Hvec=LIGHT.clone().add(viewDir).normalize();
  let ndl=max(0,shardN.dot(LIGHT));
  let spec=max(0,shardN.dot(Hvec))**14;
  let backT=max(0,shardN.dot(RIM_DIR));
  // Each tiny shard catches light differently: bright reflective, translucent, or dark
  let rCol,gCol,bCol,alpha;
  if(spec>.22){
   // Bright reflective shard catching directional light (crisp silver-cream glint)
   rCol=round(225+30*spec);gCol=round(230+24*spec);bCol=round(236+18*spec);
   alpha=min(.94,w*(.52+.72*spec));
  }else if(ndl>.34){
   // Translucent cool-cream shard letting light pass through
   rCol=round(146+78*ndl);gCol=round(166+62*ndl);bCol=round(184+48*backT);
   alpha=min(.62,w*(.20+.42*ndl+.18*backT));
  }else{
   // Dark tilted shard angled away from light (strong faceted contrast)
   rCol=round(16+34*ndl+18*backT);gCol=round(22+32*ndl+14*backT);bCol=round(34+36*ndl);
   alpha=min(.80,w*(.34+.44*(1-ndl)));
  }
  path(group.map(q=>q.s));fill('rgba('+rCol+','+gCol+','+bCol+','+alpha+')');
  for(let i=0;i<3;i++){
   let j=tri.ids[i],k=tri.ids[(i+1)%3],code=min(j,k)*10000+max(j,k);
   if(seen.has(code))continue;seen.add(code);
   let p=pts[j],q=pts[k],dist=(p.d+q.d)*.5;
   let eSoft=parent?(.36+.64*smooth(dist/.085)):1;
   let strength=force*intensity*exp(-.5*(dist/sigma)**2)*smooth((front-max(p.d,q.d))/.09)*eSoft;
   if(strength<.018)continue;
   meshEdges.push([p.s,q.s,strength,dist,h3])
  }
 }
 // Matte-to-translucent local cream/amber crack edges (no glow blob/bloom)
 for(let [p,q,w,d,t] of meshEdges){
  path([p,q],false);
  // Subtle dark fissure core
  let fine=min(1,max(.45,d/.09));
  stroke('rgba(12,14,18,'+min(.92,.80*w)+')',max(1.3,R*(.0048+.0030*w)*fine));
  // Crisp local matte cream/amber crack wall (no wide bloom halo)
  stroke('rgba('+round(242+13*t)+','+round(224+20*t)+','+round(182+42*t)+','+min(1,1.45*w)+')',max(1.0,R*(.0026+.0028*w)*fine));
 }
}
const backdrop=document.createElement('canvas'),bc=backdrop.getContext('2d');
function render(){
 if(aim&&force>.006){
  aim.foot=aim.p.clone();
  aim.lift=aim.toEye.clone().multiplyScalar(.96*force);
 }
 background();
 for(let e of edges.values())if(!e.faces.some(f=>f.front))strut(e,false);
 renderModel();
 // Copy only the ball's bbox for pane refraction — was a
 // full-viewport canvas copy every rendered frame.
 bbx=max(0,floor(CX-R*1.18));bby=max(0,floor(CY-R*1.18));
 const bbw=min(W-bbx,Math.ceil(R*2.36)),bbh=min(H-bby,Math.ceil(R*2.36));
 if(backdrop.width!==bbw||backdrop.height!==bbh){backdrop.width=bbw;backdrop.height=bbh}
 bc.clearRect(0,0,bbw,bbh);bc.drawImage(canvas,bbx,bby,bbw,bbh,0,0,bbw,bbh);panes();
 if(aim&&force>.006){
  for(let f of faces.filter(f=>f.front&&(f===aim.f||f.a.clone().add(f.b).add(f.c).multiplyScalar(1/3).distanceTo(aim.p)<.68)).sort((x,y)=>(x===aim.f)-(y===aim.f)))splitPane(f,f===aim.f)
 }
 // Hand recomposited OVER crack netting so pad pops out of frame, cracks ring around it
 renderHandOverlay();renderHandCracks();
 for(let e of edges.values())if(e.faces.some(f=>f.front))strut(e,true);
 // Hexagonal xenonite joints lit by the same shared directional LIGHT
 for(let i=0;i<points.length;i++){
  let p=points[i];if(!faces.some(f=>f.front&&f.tri.includes(i)))continue;
  let n=p.clone().normalize(),ndl=max(0,n.dot(LIGHT)),rim=max(0,n.dot(RIM_DIR));
  let [x,y]=project(drawPoints[i]),jr=R*.0155;ctx.beginPath();
  for(let k=0;k<6;k++){let a=k*PI/3+.4,px=x+jr*cos(a),py=y+jr*sin(a);k?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();
  fill('rgb('+round(34+96*ndl+34*rim)+','+round(44+98*ndl+36*rim)+','+round(56+96*ndl+38*rim)+')');
  stroke('rgba(238,250,255,'+(.34+.62*ndl+.30*rim)+')',max(.8,R*.0028));ctx.beginPath();ctx.arc(x-jr*.34,y-jr*.38,max(1,jr*.20),0,PI*2);fill('rgba(245,252,255,'+(.35+.55*ndl)+')')
 }
 // Cinematic grade: diagonal key wash + linear vignette (no circular disc/loop)
 let wash=ctx.createRadialGradient(CX-R*.35,CY-R*.35,R*.1,CX,CY,R*1.04);
 wash.addColorStop(0,'rgba(190,222,248,.08)');wash.addColorStop(.55,'rgba(190,222,248,0)');
 wash.addColorStop(.86,'rgba(2,6,12,.10)');wash.addColorStop(1,'rgba(2,6,12,0)');ctx.fillStyle=wash;
 ctx.save();ctx.beginPath();ctx.arc(CX,CY,R*1.04,0,PI*2);ctx.clip();
 ctx.fillRect(CX-R*1.18,CY-R*1.18,R*2.36,R*2.36);ctx.restore();

}
let pointer=null,last=0,dirty=true,rafId=0,destroyed=false,lastFilterKey='x',bbx=0,bby=0;
function move(e){if(e.pointerType==="touch"&&!e.buttons)return;pointer=[e.clientX,e.clientY];
 // Only re-render when the pointer can actually affect the ball
 // (near it, or cracks still healing). Moving the mouse over
 // project text used to software-rasterise Rocky every frame.
 if(merge<.98&&(force>.002||hypot(pointer[0]-CX/S,pointer[1]-CY/S)<(R/S)*1.45))dirty=true}
function down(e){move(e);burst=.14}
function up(e){if(e.pointerType!=='mouse')leave()}
function leave(){pointer=null;dirty=true;burst=0}
function onResize(){resize();dirty=true}
function onScroll(){dirty=true}
addEventListener('pointermove',move,{passive:true});addEventListener('pointerdown',down,{passive:true});
addEventListener('pointerup',up);addEventListener('pointercancel',leave);
document.documentElement.addEventListener('pointerleave',leave);addEventListener('blur',leave);
addEventListener('resize',onResize);addEventListener('scroll',onScroll,{passive:true});
function tick(now){
 if(!destroyed)rafId=requestAnimationFrame(tick);
 if(!texture)return;
 let dt=min(.10,max(0,(now-last)/1000));
 layout();
 // roll by scroll distance over current radius (ball shrinks en route)
 const dScroll=(scrollY-lastScrollY)*S; lastScrollY=scrollY;
 const rollTarget=turn+dScroll/max(1,R);
 if(introStart===null)introStart=now;
 const prevWave=waveTurn;
 // wave once when settled in corner; re-arm after scrolling back up
 if(prog>.985&&!waveDone&&!still){waveStart=now;waveDone=true;dirty=true}
 if(prog<.5){waveDone=false;waveStart=null;waveStop=Infinity}
 const waveT=waveStart===null?0:(now-waveStart)/1000;
 evalWaveAt(waveStart===null?0:waveT);
 // frost reveal: hover near the ball in hero clears the glass
 let revealTarget=0;
 if(pointer&&prog<.6){const d=hypot(pointer[0]-CX/S,pointer[1]-CY/S);revealTarget=clamp(1.25-d/(R/S*1.15))}
 reveal+=(revealTarget-reveal)*(still?1:1-exp(-dt*5));
 if(abs(revealTarget-reveal)>.01)dirty=true;
 const frost=clamp(1-prog*2.2)*(1-reveal); // clear by mid-scroll
 const filterKey=frost>.02?frost.toFixed(2):'';
 if(filterKey!==lastFilterKey){lastFilterKey=filterKey;
  canvas.style.filter=frost>.02?`blur(${(frost*7).toFixed(1)}px) brightness(${(0.80+(1-frost)*0.20).toFixed(2)}) saturate(${(0.85+(1-frost)*0.15).toFixed(2)})`:'';}
 if(onFrame)onFrame({prog,reveal,cx:CX/S,cy:CY/S,r:R/S,pointer,waveT,waveAmt,merge});
 // Paint one final resting frame even if the browser skipped the end of the wave.
 if(prevWave>0&&waveTurn===0)dirty=true;
 if(!dirty&&waveTurn===0&&abs(dScroll)<.01&&force<.002&&abs(forceVel)<.002&&physVelMax<.003&&burst===0){last=now;return}
 last=now;dirty=false;let old=turn;
 turn+=(rollTarget-turn)*(still?1:1-exp(-dt*10));phase+=abs(turn-old)*.48;
 spin();
 let hit=pointer?pick(pointer[0]*S,pointer[1]*S):null;
 if(hit){
  aim=hit;
  if(waveStop===Infinity&&waveStart!==null)waveStop=(now-waveStart)/1000;
 }
 {
  let to=hit?(burst>0?1.12:1):0,k=hit?30:17,zeta=hit?.55:.50;
  if(still){force=to;forceVel=0}
  else{let sub=max(1,Math.ceil(dt*120)),h=dt/sub;
   for(let i=0;i<sub;i++){forceVel+=(k*(to-force)-2*zeta*sqrt(k)*forceVel)*h;force+=forceVel*h}
   force=min(1.22,max(-.14,force));
  }
  burst=max(0,burst-dt);
  if(force<.002&&!hit&&forceVel<=0){force=0;forceVel=0;aim=null}
  else if(!hit&&aim){let keep=pick(aim.x,aim.y);if(keep)aim=keep}
  stepPhysics(dt);
 }
 animate(aim,force);render();
 Object.assign(window.__state,{prog:+prog.toFixed(3),reveal:+reveal.toFixed(3),waveT:+(waveStart===null?0:(now-waveStart)/1000).toFixed(2),settled:prog>.985,merge:+merge.toFixed(3),merged:merge>=.98});
 window.__ready=true
}
window.__rayTest=(x,y)=>{const hit=pick(x*S,y*S);return hit?{face:hit.f.id,point:hit.p.toArray()}:null};
window.__touch=()=>window.__state;
resize();const texImg=new Image();
texImg.onload=()=>{
 const tmp=document.createElement('canvas');tmp.width=tmp.height=1024;const c2=tmp.getContext('2d');c2.drawImage(texImg,0,0);
 texture=c2.getImageData(0,0,1024,1024).data;URL.revokeObjectURL(texImg.src);rafId=requestAnimationFrame(tick)
};
texImg.src=URL.createObjectURL(new Blob([chunk(glb.images[0].bufferView)],{type:'image/jpeg'}));
return ()=>{destroyed=true;cancelAnimationFrame(rafId);
 removeEventListener('pointermove',move);removeEventListener('pointerdown',down);
 removeEventListener('pointerup',up);removeEventListener('pointercancel',leave);
 document.documentElement.removeEventListener('pointerleave',leave);removeEventListener('blur',leave);
 removeEventListener('resize',onResize);removeEventListener('scroll',onScroll)};
}
