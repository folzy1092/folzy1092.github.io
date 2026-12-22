/* AirPods Pro 3 / R | an original, approximate anatomical reconstruction for an educational viewer.
 * Dimensions and landmarks: Apple technical specifications, 52audio's AP3 teardown,
 * and Lumafield's AP3 industrial CT. Fine surface geometry and display separations are illustrative.
 * All assets are local; no fetch to any third-party origin, telemetry, font or texture service.
 */
import * as T from './vendor/three.module.min.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';
import {hollow,patches} from './shell-data.js';
import {createSoftwareRenderer} from './software-renderer.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), vec=a=>V(...a), N=V(-.91,-.22,.48).normalize(), O=V(.2,5.6,-.1), axis=V(.10,-1.,.12).normalize(), ST=V(4.75,4,-.7), SL=20.35;
const posA=(a,b=0,c=0)=>O.clone().addScaledVector(N,a).addScaledVector(nY,b).addScaledVector(nX,c);
const nY=V(0,0,1).cross(N).normalize(), nX=nY.clone().cross(N).normalize(), qN=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(nX,nY,N));
const sx=axis.clone().cross(V(0,0,1)).normalize(), sz=sx.clone().cross(axis).normalize(), qS=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(sx,axis,sz));
const sp=(l,x=0,z=0)=>ST.clone().addScaledVector(axis,l).addScaledVector(sx,x).addScaledVector(sz,z);
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)), ease=t=>t*t*(3-2*t), TAU=Math.PI*2;
function typed(s,type){let raw=atob(s), b=new Uint8Array(raw.length); for(let i=0;i<raw.length;i++) b[i]=raw.charCodeAt(i); return new type(b.buffer);}
function shellGeo(data){const g=new T.BufferGeometry(),p=typed(data.p,Int16Array),n=typed(data.n,Int8Array);g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p,x=>x*.001),3));g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(n,x=>x/127),3));g.setIndex(new T.BufferAttribute(typed(data.i,Uint16Array),1)); return g;}
function param(n,m,fn){let pos=[],uv=[],ix=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const u=i/n,v=j/m,p=fn(u,v);pos.push(p.x,p.y,p.z);uv.push(u,v);if(i<n&&j<m){const a=j*(n+1)+i,b=a+1,d=a+n+1,c=d+1;ix.push(a,b,d,b,c,d);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;}
// All profiles use a local Z acoustic axis. Profile points explicitly define the inner and outer walls.
function lathe(pts,sx=1,sy=1,segments=96){let g=new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(Math.max(.0001,r),h)),segments);g.rotateX(Math.PI/2);g.scale(sx,sy,1);return g;}
function dome(rx,ry,rz){let g=new T.SphereGeometry(1,32,20);g.scale(rx,ry,rz);return g;}
function extrude(path,z,bev=.1){const s=new T.Shape();s.moveTo(...path[0]);path.slice(1).forEach(p=>s.lineTo(...p));s.closePath(); const g=new T.ExtrudeGeometry(s,{depth:z,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:2,steps:1});g.translate(0,0,-z/2);return g;}
function box(x,y,z,b=.05){b=Math.max(0,Math.min(b,x*.3,y*.3,z*.35));return extrude([[-x/2+b,-y/2+b],[x/2-b,-y/2+b],[x/2-b,y/2-b],[-x/2+b,y/2-b]],Math.max(.01,z-2*b),b);}
function tube(points,r=.06,n=24){return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>Array.isArray(p)?vec(p):p)),n,r,6,false);}
function disk(r,h,n=64){return lathe([[0,-h/2],[r-.025,-h/2],[r,-h/2+.025],[r,h/2-.025],[r-.025,h/2],[0,h/2]],1,1,n);}
function ring(ri,ro,h){return lathe([[ri,-h/2],[ro-.025,-h/2],[ro,-h/2+.025],[ro,h/2-.025],[ro-.025,h/2],[ri,h/2],[ri,-h/2]]);}
function ribbon(points,width,thick=.14){const curve=new T.CatmullRomCurve3(points.map(vec));const sides=[];const normal=V(0,0,1); let prev=null;
 for(let i=0;i<=36;i++){const t=i/36,pt=curve.getPoint(t),dir=curve.getTangent(t),across=dir.clone().cross(normal);if(across.length()<.05) across.copy(prev||V(1,0,0));across.normalize();if(prev&&across.dot(prev)<0) across.negate();prev=across.clone();const face=across.clone().cross(dir).normalize();sides.push([pt,across,face]);}
 const cross=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]];return param(4,36,(u,v)=>{const [a,b]=cross[Math.round(4*u)],[p,ac,fc]=sides[Math.round(36*v)];return p.clone().addScaledVector(ac,a*width/2).addScaledVector(fc,b*thick/2);});}
function tex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const out=new T.CanvasTexture(c);out.colorSpace=T.SRGBColorSpace;out.anisotropy=4;return out;}
function pattern(){const t=tex(256,256,(c,w,h)=>{c.fillStyle='#242729';c.fillRect(0,0,w,h);for(let r=-1;r<17;r++)for(let k=-1;k<17;k++){let x=k*16+(r%2)*8,y=r*16;c.fillStyle='#666a6a';c.beginPath();c.ellipse(x,y+1.6,5.4,6.0,-.3,0,TAU);c.fill();c.fillStyle='#101213';c.beginPath();c.ellipse(x,y,5.0,5.4,-.3,0,TAU);c.fill();}});t.wrapS=t.wrapT=T.RepeatWrapping;return t;}
function canvasLabel(lines,opts={}){return tex(512,256,(c,w,h)=>{c.fillStyle=opts.color||'#c6c6bd';c.fillRect(0,0,w,h);c.fillStyle=opts.ink||'#555750';c.textAlign='center';c.textBaseline='middle';lines.forEach((s,i)=>{c.font=`${i?'500':'600'} ${i?35:56}px monospace`;c.fillText(s,w/2,(i+.62)*h/(lines.length+.05));});});}
function patchPoint(p,x,y,h=0){const u=(x/p.rx/2.14+.5)*12,v=(y/p.ry/2.14+.5)*20, i=clamp(Math.floor(u),0,11),j=clamp(Math.floor(v),0,19), a=clamp(u-i),b=clamp(v-j),arr=p.heights;
 const dz=(arr[j][i]*(1-a)+arr[j][i+1]*a)*(1-b)+(arr[j+1][i]*(1-a)+arr[j+1][i+1]*a)*b;
 return vec(p.p).addScaledVector(vec(p.u),x).addScaledVector(vec(p.v),y).addScaledVector(vec(p.n),dz+h);}
function patchGeom(p,outer,inner,h1,h2,rad=4){const g=param(80,rad,(u,v)=>{const a=TAU*u,k=inner+(outer-inner)*v,ps=2/p.pow,x=p.rx*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**ps*k,y=p.ry*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**ps*k;return patchPoint(p,x,y,h2*(1-v)+h1*v);});
 const uv=g.getAttribute('uv'); for(let i=0;i<uv.count;i++){const a=TAU*uv.getX(i),k=inner+(outer-inner)*uv.getY(i),ps=2/p.pow;uv.setXY(i,.5+.51*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**ps*k,.5+.51*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**ps*k*p.ry/p.rx);};return g;}
function makeMat(color,roughness,metalness=0,more={}){return new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...more});}
function palette(){const grille=pattern(),stamp=canvasLabel(['VRT 1155','3.81 V    58 mAh','221 mWh']);return {
 shell: new T.MeshPhysicalMaterial({color:0xe9ebea,roughness:.21,metalness:.015,clearcoat:1,clearcoatRoughness:.13,side:T.DoubleSide}),
 tip:makeMat(0xd8dcd9,.46,.017),tipin:makeMat(0xb7bcb8,.72), white:makeMat(0xd5d9d4,.41),edge:makeMat(0x87908d,.38,.38),rim:makeMat(0xc0c8c8,.26,.88),
 mesh:makeMat(0xffffff,.53,.3,{map:grille}),meshD:makeMat(0x424b4d,.5,.36), graphite:makeMat(0x171d1e,.38,.13),inner:makeMat(0x363839,.50),glass:new T.MeshPhysicalMaterial({color:0x11151c,roughness:.12,metalness:.35,clearcoat:1,side:T.DoubleSide}),
 gold:makeMat(0xd9b86b,.3,.73),cu:makeMat(0xb96634,.36,.65),flex:makeMat(0x9b622f,.45,.36),traces:makeMat(0xffbf62,.37,.69),pcb:makeMat(0x22433e,.6,.18),chip:makeMat(0x252928,.44,.17),ceramic:makeMat(0xb89775,.55,.18),
 metal:makeMat(0x9da5a2,.38,.87),steel:makeMat(0xcfd4d2,.25,.89),blackm:makeMat(0x343b3e,.39,.66),coil:makeMat(0xc06c3a,.38,.63),film:makeMat(0x646e6a,.34,.49),ink:makeMat(0x8e9793,.55),teal:makeMat(0x315e5c,.24,.55), batteryLabel:makeMat(0xffffff,.47,.47,{map:stamp}),
 xray:new T.MeshPhysicalMaterial({color:0x81b3bc,roughness:.34,metalness:.06,transparent:true,opacity:.115,side:T.FrontSide,depthWrite:false}),
 };}
function buildModel(){const root=new T.Group(),m=palette(),pieces=[],hot={};
 function piece(id,anchor,delta,rot=[0,0,0],phase=.0,cls='',q=new T.Quaternion()){
  const o=new T.Group();o.position.copy(anchor);o.quaternion.copy(q);root.add(o);const data={id,o,anchor:anchor.clone(),delta:vec(delta),rot:vec(rot),q:q.clone(),phase,cls};pieces.push(data);return data;}
 function put(p,geo,mat,position=V(),rotation=null){const mesh=new T.Mesh(geo,mat);mesh.position.copy(position);if(rotation){if(rotation.isQuaternion)mesh.quaternion.copy(rotation);else mesh.rotation.set(...rotation);}p.o.add(mesh);mesh.userData.part=p.id;mesh.userData.class=p.cls;return mesh;}
 function world(p,geo,mat,at=V(),rot=null){return put(p,geo,mat,at.clone().sub(p.anchor),rot);}
 function axial(id,a,delta,rot=[0,0,0],phase=0,cls=''){return piece(id,posA(a),delta,rot,phase,cls,qN);}
 // Housing is a single blended, swept stem/bowl volume, cut into two actual hollow parts.
 const fore=piece('shell',V(-4,5,0),[-21.2,6.1,-3],[0,-.19,-.04],.0,'housing'),aft=piece('shell',V(4,3,0),[25,-3,-5],[0,.12,.02],.0,'housing');
 world(fore,shellGeo(hollow.fore),m.shell);world(aft,shellGeo(hollow.aft),m.shell);
 // The coin cell sits over the rear cover/foam spacer photographed by 52audio. This original
 // irregular inset carrier is deliberately drawn as a seat, not another speaker or battery.
 const carrier=param(80,10,(u,v)=>{const a=TAU*u,cs=Math.cos(a),sn=Math.sin(a),rad=(2.18+v*3.47)*(1+.047*Math.sin(3*a+.6));return V(rad*cs,rad*sn*.98,.29*v*v-.22*v+.12*Math.sin(a)*v);});
 world(aft,carrier,m.inner,posA(-5.71),qN);const innerCarrier=param(64,6,(u,v)=>V(2.19*v*Math.cos(u*TAU),2.18*v*Math.sin(u*TAU),-.33+.20*v*v));world(aft,innerCarrier,m.graphite,posA(-5.71),qN);
 for(let k=0;k<4;k++){const a=.67+k*1.52,ps=[];for(let i=0;i<15;i++){const t=a+i/14*.96,r=5.45+.19*Math.sin(3*t+.6);ps.push([r*Math.cos(t),r*Math.sin(t)*.98,.12]);}world(aft,tube(ps,.17,16),m.graphite,posA(-5.71),qN);}
 for(let k=0;k<3;k++){const an=.46+k*2.00,ps=[];for(let i=0;i<=7;i++){const t=i/7,r=2.2+2.55*t,a=an+.14*t;ps.push([r*Math.cos(a),r*Math.sin(a),.02+.1*t*t]);}world(aft,tube(ps,.082,8),m.blackm,posA(-5.71),qN);}
 
 // Socket and keyed retaining ring move with front housing; the mesh is not painted onto the tip.
 world(fore,lathe([[2.87,-1.30],[3.65,-1.3],[3.93,-.9],[3.89,-.62],[3.5,-.4],[3.51,-.14],[3.7,.0],[3.64,.18],[2.87,.18],[2.87,-1.30]],.93,1.08),m.white,posA(9.98),qN);
 world(fore,lathe([[0,-.08],[2.80,-.08],[2.87,-.02],[2.87,.02],[0,.04]],.89,1.09),m.meshD,posA(9.72),qN);
 for(let row=-12;row<=12;row++)for(let col=-10;col<=10;col++){const x=col*.226+(row%2)*.113,y=row*.242;if((x/2.48)**2+(y/3.03)**2>.91)continue;const hole=posA(9.80,y,x);world(fore,disk(.073,.035,8),m.graphite,hole,qN);}
 // Front silicone skirt is hollow: exterior rolled lip, thin return, flared collar, and internal protective screen.
 const tip=axial('tip',8.55,[-37.8,11.8,-1.7],[.02,.37,-.05],0,'tip');
 const tipPoints=[[3.69,-.61],[4.2,-.72],[5.16,-.51],[5.79,.22],[6.02,1.05],[6.16,2.1],[6.19,3.0],[6.10,3.8],[5.83,4.76],[5.34,5.64],[4.65,6.25],[3.76,6.67],[3.25,6.66],[2.83,6.45],[2.59,6.03],[2.74,5.54],[3.22,5.46],[3.65,5.62],[4.33,5.24],[4.91,4.54],[5.30,3.64],[5.46,2.61],[5.46,1.88],[5.1,.64],[4.65,.21],[4.06,.04],[3.78,.13],[3.69,-.61]];
 put(tip,lathe(tipPoints,.94,1.05),m.tip);put(tip,lathe([[2.70,-.34],[3.72,-.34],[3.78,-.18],[3.71,.69],[3.38,1.42],[3.20,3.31],[3.13,5.45],[2.75,5.88],[2.62,5.54],[2.66,3.65],[2.70,-.34]],.94,1.05),m.tipin);
 const tmesh=param(64,12,(u,v)=>{const a=TAU*u,r=v*2.7;return V(.94*r*Math.cos(a),1.05*r*Math.sin(a),4.72-.11*(1-v*v));});const tuv=tmesh.attributes.uv;for(let i=0;i<tuv.count;i++){const p=tmesh.attributes.position;tuv.setXY(i,.5+p.getX(i)/6,.5+p.getY(i)/6);}put(tip,tmesh,m.mesh);
 for(const a of [-.85,.85]) {let slit=put(tip,box(.22,.85,.25,.03),m.graphite,V(a*3.86,0,-.14));slit.rotation.z=a*.3;}
 // Curved conformal caps; real recessed wells are sculpted through the housing underneath.
 for(const pat of patches){const name=pat.name,n=vec(pat.n),a=vec(pat.p),id=name==='grille'?'grille':(name==='vent'?'shell':'mics'),base= name==='grille'?piece(id,a,[35,-1,3],[.03,-.52,.04],.12): (name==='vent'?(a.clone().sub(O).dot(N)+.9>0?fore:aft): (a.clone().sub(O).dot(N)+.9>0?fore:aft));
   world(base,patchGeom(pat,1.03,.865,-.025,-.13),name==='grille'||name==='vent'?m.blackm:m.graphite);
   world(base,patchGeom(pat,.89,.0001,-.12,-.16),name==='grille'||name==='vent'?m.mesh:m.glass);
   if(name==='grille'){hot.grille={piece:base,world:a.clone().addScaledVector(n,.18)};
    // True crossing steel wires, not just a dotted texture. Two families pass over and under
    // one another. Each strand follows the shell curvature, clipped at the bezel boundary.
    const pitch=.196,th=.032,al=.53,dx=Math.cos(al),dy=Math.sin(al),cut=.855;
    for(let b=0;b<2;b++){const fx=b?-dy:dx,fy=b?dx:dy,px=-fy,py=fx;
      for(let j=-22;j<=22;j++){let wire=[];for(let k=-76;k<=76;k++){const q=k*pitch/3.3,x=j*pitch*px+q*fx,y=j*pitch*py+q*fy;
        if((Math.abs(x/pat.rx)**pat.pow+Math.abs(y/pat.ry)**pat.pow)**(1/pat.pow)>cut)continue;
        const relief=.020*Math.cos(Math.PI*(q/pitch+j))*(b?-1:1);wire.push(patchPoint(pat,x,y,-.069+relief));}
        if(wire.length>2){const g=tube(wire,th,Math.min(wire.length,80));world(base,g,b?m.meshD:m.blackm);}}
    }
    world(base,patchGeom(pat,.89,.83,-.12,-.41),m.graphite);world(base,patchGeom(pat,.85,.0001,-.40,-.39),m.blackm);}
   if(name==='ppg'){for(let i=-1;i<=1;i++){let p=patchPoint(pat,0,i*.7,-.097);const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),n);world(base,dome(.25,.33,.06),i===0?m.glass:m.teal,p,q);}}
 }
 // Front suspension/diaphragm with toroidal surround, pressed ribs and a shallow dust dome. The
 // copper winding is on the back of the *moving* diaphragm, not on the front grille.
 const membrane=axial('driver',4.90,[-8.9,3.00,2.3],[0,.43,.04],.18);
 put(membrane,lathe([[0,.74],[.7,.70],[1.6,.59],[2.14,.42],[2.62,.17],[3.10,.09],[3.62,.13],[4.05,.17],[4.53,.28],[4.76,.39],[4.9,.37],[5.1,.23],[5.22,.12],[5.43,.12],[5.53,.14],[5.65,0],[5.42,-.09],[0,-.12]]),m.film);
 put(membrane,ring(5.31,5.78,.15),m.blackm,V(0,0,-.02));put(membrane,ring(2.51,2.62,.72),m.coil,V(0,0,-.45));
 for(let j=0;j<7;j++)put(membrane,ring(2.60,2.68,.041),m.cu,V(0,0,-.78+j*.095));
 for(let j=0;j<26;j++){const a=TAU*j/26;let points=[];for(let l=0;l<=5;l++){const k=l/5,r=2.85+k*1.83,an=a+.13*k;points.push([r*Math.cos(an),r*Math.sin(an),.12+.2*k*k]);}put(membrane,tube(points,.033,6),m.blackm);}
 const motor=axial('driver',2.55,[-.6,.55,-.1],[0,.43,.025],.20);
 put(motor,lathe([[3.35,-1.12],[4.56,-1.12],[5.18,-.82],[5.68,-.38],[5.90,-.10],[5.95,.3],[5.73,.46],[4.83,.41],[4.68,.18],[4.50,-.22],[3.35,-.67],[3.35,-1.12]]),m.blackm);
 put(motor,ring(3.12,4.0,1.15),m.graphite,V(0,0,-.33));put(motor,ring(2.72,3.16,1.07),m.steel,V(0,0,-.36));put(motor,disk(2.40,.75),m.metal,V(0,0,-.43));put(motor,disk(2.12,.08),m.rim,V(0,0,-.025));
 for(let j=0;j<9;j++){const a=TAU*j/9,bracket=put(motor,box(1.54,.56,.27,.12),m.rim,V(4.34*Math.cos(a),4.34*Math.sin(a),-.21));bracket.rotation.z=a;}
 put(motor,ring(5.56,5.86,.13),m.rim,V(0,0,.38));
 for(let i=0;i<2;i++){let t=put(motor,box(.9,.55,.19),m.gold,V(4.5,-2.0+i*.76,.37));t.rotation.z=-.42;}
 // Bass-port support with an actual curved perimeter channel and injection ribs.
 const baffle=axial('driver',.64,[5.8,-.4,-2.0],[0,.43,.015],.26);
 put(baffle,lathe([[3.40,-.30],[5.75,-.38],[6.05,-.10],[6.11,.22],[5.74,.44],[5.34,.41],[5.11,.04],[3.47,.05],[3.40,-.30]]),m.inner);
 let pts=[];for(let j=0;j<=25;j++){let a=-1.52+j/25*3.75;pts.push([5.64*Math.cos(a),5.64*Math.sin(a),.30]);}put(baffle,tube(pts,.27,35),m.graphite);
 for(let j=0;j<8;j++){const a=TAU*j/8,x=4.46*Math.cos(a),y=4.46*Math.sin(a);let rib=put(baffle,box(1.15,.22,.23,.05),m.blackm,V(x,y,.10));rib.rotation.z=a;}
 // 10.8 mm coin cell (Lumafield), labelled values from the actual 52audio sample. External can only.
 const battery=axial('battery',-3.07,[13.0,-1.35,-2.65],[0,.39,.015],.23);
 put(battery,lathe([[0,-2.36],[4.83,-2.36],[5.12,-2.29],[5.32,-2.14],[5.39,-1.90],[5.40,1.59],[5.38,1.85],[5.30,2.02],[5.13,2.16],[4.95,2.27],[0,2.27]]),m.steel);
 put(battery,ring(4.9,5.38,.13),m.blackm,V(0,0,1.80));put(battery,ring(4.80,5.11,.16),m.metal,V(0,0,2.18));put(battery,disk(4.83,.07),m.rim,V(0,0,2.28));
 const lab=param(64,7,(u,v)=>V(4.54*v*Math.cos(u*TAU),4.54*v*Math.sin(TAU*u),2.332));let lp=lab.attributes.position;for(let i=0;i<lp.count;i++)lab.attributes.uv.setXY(i,.5+lp.getX(i)/10.5,.5+lp.getY(i)/10.5);put(battery,lab,m.batteryLabel);
 let strap=[[-4.7,1.2,2.30],[-5.46,1.15,1.85],[-5.62,.9,.20],[-5.74,-.08,-1.2],[-5.80,-1.20,-1.8]];put(battery,ribbon(strap,1.15,.12),m.flex);put(battery,box(.87,1.05,.19),m.gold,V(-5.77,-1.03,-1.68));
 put(battery,disk(3.92,.1),m.blackm,V(0,0,-2.38));
 // Long rigid-flex trunk, excised as one display group. Its copper branches are not a routing diagram.
 const fp=piece('flex',sp(10),[11.6,-11.2,6.3],[.08,-.24,-.11],.19,'',qS);
 const contour=[[-.99,-9.6],[.5,-9.64],[1.68,-8.7],[1.91,-7.2],[1.70,-5.7],[1.84,-4.5],[1.55,-3.15],[1.72,-1.7],[1.58,-.2],[1.7,1.3],[1.45,3.8],[1.2,4.35],[1.36,5.51],[1.05,6.75],[.69,7.63],[-.81,7.55],[-1.42,6.55],[-1.46,5.3],[-1.28,4.44],[-1.73,3.02],[-1.49,1.38],[-1.88,-.08],[-1.72,-2.07],[-1.90,-3.55],[-1.64,-5.77],[-1.94,-7.10],[-1.79,-8.71]];
 put(fp,extrude(contour,.37,.11),m.pcb);const tray=contour.map(([x,y])=>[x*1.14,y*1.02]);put(fp,extrude(tray,.53,.12),m.graphite,V(0,0,-.43));
 for(let k=0;k<8;k++){const y=-8.47+k*2.00;put(fp,box(.43,.64,.27),m.blackm,V(-1.72,y,-.15));}
 // Small discrete packages along the stem. No fictitious processor pinout / printed chip numbers.
 for(const [x,y,w,h,ang] of [[-.23,-7.12,2.13,2.20,.025],[.35,-4.50,1.71,1.85,-.045],[-.34,-2.12,1.78,1.55,.02],[.13,.14,2.0,2.12,-.04],[-.30,2.48,1.37,1.45,.01],[.13,4.61,1.54,1.57,.05],[-.17,6.44,1.39,.8,.02]]){
   const pkg=put(fp,box(w,h,.45,.12),m.chip,V(x,y,.44));pkg.rotation.z=ang;
   const sub=put(fp,box(w+.15,h+.12,.08,.025),m.gold,V(x,y,.22));sub.rotation.z=ang;
   put(fp,disk(.077,.025,12),m.ink,V(x-w*.33,y+h*.32,.673));
   for(let j=0;j<3;j++){put(fp,box(w*.30,.024,.015,.007),m.ink,V(x-w*.08,y-.18+j*.09,.673));}
 }
 for(let i=0;i<35;i++){
   const side=i%2?1:-1, row=(i/2)|0,y=-8.42+row*.88,x=side*(1.15+.13*Math.cos(i*1.9));
   if(Math.abs(x)<.1)continue;const w=.245,h=.37;
   put(fp,box(w,h,.23,.04),i%4?m.ceramic:m.inner,V(x,y,.30));
   for(const k of [-1,1])put(fp,box(w+.022,.068,.25,.016),m.metal,V(x,y+k*.146,.31));
 }
 for(let j=0;j<5;j++){const x=-1.52+j*.104;put(fp,tube([[x,-8.1,-.74],[x,-6,-.74],[x+.48,-3.8,-.74],[x+.37,-.3,-.74],[x+.6,2.2,-.74],[x+.46,4.1,-.74],[x+.78,6.35,-.74]],.029,33),m.traces);}
 // Antenna / touch electrode structures on the side of the stem carrier.
 let antenna=put(fp,box(.95,7.94,.13,.06),m.flex,V(1.76,-.8,-.25));antenna.rotation.y=1.18;
 for(let j=0;j<3;j++){put(fp,tube([[1.97,-4.62,-.48+j*.095],[2.12,-4.28,-.48+j*.095],[2.13,2.66,-.48+j*.095],[1.97,2.96,-.48+j*.095]],.033,16),m.gold);}
 const branch=[[.5,-9.18,0],[1.17,-10.65,.3],[2.25,-11.53,.84],[3.65,-11.86,1.28],[5.06,-11.34,1.57],[5.53,-10.36,1.79]];
 put(fp,ribbon(branch,1.31,.15),m.flex);for(let i=0;i<5;i++)put(fp,tube(branch.map(([x,y,z])=>[x+i*.105-.22,y,z+.09]),.026,28),m.traces);
 put(fp,box(1.56,1.12,.25,.05),m.blackm,V(5.45,-10.22,1.79));for(let i=0;i<7;i++)put(fp,box(.12,.79,.07,.015),m.gold,V(4.83+i*.195,-10.22,1.95));
 const tb=[[0,7.43,0],[.15,8.15,.22],[.72,8.55,.52],[1.05,9.12,.26],[.84,9.64,-.08]];put(fp,ribbon(tb,.88,.12),m.flex);
 // Top outward pickup behind wind mesh, inward pickup by nozzle, call pickup above tail. Metallic
 // MEMS cans, sound ports and their short flex tails are independently explorable assembly members.
 const mic=(name,at,delta,ori,sc=1)=>{const pp=piece('mics',at,delta,[.05,-.27,.09],.23,'',ori);const us=sc;
  put(pp,box(2.31*us,1.68*us,.22,.07),m.flex,V(0,0,-.17));put(pp,box(1.97*us,1.48*us,.62,.13),m.gold,V(0,0,.24));
  put(pp,disk(.25*us,.033,24),m.graphite,V(-.43*us,.18*us,.557));put(pp,ring(.21*us,.27*us,.036),m.rim,V(-.43*us,.18*us,.559));
  for(let i=0;i<4;i++)put(pp,box(.17,.26,.09,.02),m.metal,V(-.68+i*.46,-.74*us,-.03));
  put(pp,ribbon([[.1,.56*us,-.17],[.17,1.26*us,-.16],[.57,1.68*us,.05],[1.14,1.95*us,.16]],.71*us,.11),m.flex);
  return pp;};
 const qp=(norm)=>new T.Quaternion().setFromUnitVectors(V(0,0,1),norm.clone().normalize());
 let ext=patches[0];const mm=mic('outer',vec(ext.p).addScaledVector(vec(ext.n),-1.11),[28.5,-.4,4.1],qp(vec(ext.n)),.98);
 const mi=mic('inner',posA(7.23,-1.7,-1.5),[-14.8,-5.15,4.35],qp(N),.88);
 const mt=mic('voice',sp(18.9),[11.0,-11.7,6.4],qp(V(.25,-.52,.81)),.89);
 // PPG optical package faces the small skin-contact window; sensor package and window remain different surfaces.
 const op=patches[3],sen=piece('mics',vec(op.p).addScaledVector(vec(op.n),-.92),[-8.75,-7.18,4.4],[.10,.08,.05],.22,'',qp(vec(op.n)));
 put(sen,box(2.98,2.13,.22),m.flex);put(sen,box(2.62,1.87,.64,.12),m.chip,V(0,0,.37));
 for(const x of [-.65,.61]){put(sen,box(.66,1.17,.076,.035),m.glass,V(x,0,.716));put(sen,box(.30,.58,.05,.024),m.teal,V(x,-.1,.746));}
 // Bottom plug is a two-piece charging contact, separated by an insulated opening to a microphone.
 const cap=piece('contact',sp(SL-.48),[12.7,-13.1,6.7],[.04,-.15,-.06],.24,'',qS);
 const capg=lathe([[0,-.08],[2.11,-.08],[2.46,.0],[2.61,.14],[2.72,.38],[2.69,.55],[2.49,.72],[2.12,.77],[0,.77]],1,.98);capg.rotateX(-Math.PI/2);put(cap,capg,m.steel);
 put(cap,box(1.24,.20,4.78,.07),m.white,V(0,.68,0));let slot=put(cap,dome(.52,.09,1.23),m.graphite,V(0,.81,.02));
 for(let i=0;i<11;i++)put(cap,box(.60,.024,.041,.009),m.metal,V(0,.88,-.88+i*.174));
 // Small printed R on the polished stem (not fake serials). Transparent ink texture.
 const rtex=tex(128,128,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#74807c';c.font='500 79px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('R',64,66);});const rmat=new T.MeshBasicMaterial({map:rtex,transparent:true,opacity:.82,depthWrite:false,side:T.DoubleSide,alphaTest:.02});
 const ap=sp(16,0,3.26);world(aft,new T.PlaneGeometry(1.68,1.68),rmat,ap,qp(sz));
 // Slightly recessed, elongated force-control facet on the far side of the stem.
 const force=world(aft,dome(.41,3.67,1.22),m.white,sp(10.02,-2.76,-.05),qS);
 // Consolidate static draw calls by physical group and material: individual traces/vents
 // stay real 3D geometry with crisp silhouettes without hundreds of tiny mobile draw calls.
 for(const p of pieces) batch(p.o);
 const h=(name,p,world=p.anchor)=>{hot[name]={piece:p,world:world.clone()};};h('shell',aft,V(3.9,8.4,5.5));h('tip',tip,posA(14.55));h('driver',membrane,posA(5.52));h('battery',battery,posA(-.69));h('flex',fp,sp(8.7,0,.77));h('mics',mm,mm.anchor);h('contact',cap,sp(SL+.23));
 return {root,m,pieces,hot};
}
function batch(parent){const lists=new Map();for(const obj of [...parent.children]){if(!obj.isMesh)continue;obj.updateMatrix();const buffers=lists.get(obj.material)||[];let g=obj.geometry;g.applyMatrix4(obj.matrix);buffers.push(g);lists.set(obj.material,buffers);parent.remove(obj);}
 for(const [mat,gs] of lists){let n=0,ni=0;for(const g of gs){n+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}
 const pos=new Float32Array(3*n),nor=new Float32Array(3*n),uv=new Float32Array(2*n),ix=new (n>65534?Uint32Array:Uint16Array)(ni);let k=0,ki=0;
 for(const g of gs){const a=g.attributes;if(!a.normal)g.computeVertexNormals();pos.set(a.position.array,k*3);nor.set(a.normal.array,k*3);if(a.uv)uv.set(a.uv.array,k*2);const idx=g.index;for(let j=0;j<(idx?idx.count:a.position.count);j++)ix[ki++]=k+(idx?idx.getX(j):j);k+=a.position.count;g.dispose();}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();const mesh=new T.Mesh(g,mat);mesh.userData.base=mat;parent.add(mesh);
 }}
const ids=['shell','grille','tip','driver','battery','flex','mics','contact'];
export function createViewer(container,{onSelect,onViewChange,onError}={}){
 if(!container)throw Error('Missing viewer container');const canvas=document.createElement('canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Вращаемая трехмерная реконструкция правого AirPods Pro 3');canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab;outline:none';
 let gl=null;try{gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});}catch{}
 const software=!gl, renderer=software?createSoftwareRenderer(canvas):new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});canvas.dataset.renderer=software?'software':'webgl';renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;renderer.setClearColor(0,0);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-28,28,21,-21,.2,550);const defaultDir=V(.035,.18,1).normalize();camera.position.copy(defaultDir).multiplyScalar(118);const controls=new OrbitControls(camera,canvas);controls.enablePan=false;controls.enableDamping=false;controls.rotateSpeed=.75;controls.zoomSpeed=.84;controls.minZoom=.65;controls.maxZoom=6.0;controls.maxPolarAngle=Math.PI-.035;controls.minPolarAngle=.035;controls.mouseButtons.RIGHT=null;controls.touches.TWO=T.TOUCH.DOLLY_ROTATE;controls.update();
 let pm=null;if(!software){const studio=new RoomEnvironment(renderer),gen=new T.PMREMGenerator(renderer);pm=gen.fromScene(studio,.035);scene.environment=pm.texture;gen.dispose();studio.dispose();}
 const sky=new T.HemisphereLight(0xfff9f2,0x303a39,.38);scene.add(sky);const light=(hex,i,x,y,z)=>{let l=new T.DirectionalLight(hex,i);l.position.set(x,y,z);scene.add(l);};light(0xfff9ec,1.76,-30,45,38);light(0xe4f6ff,1.05,22,18,-28);light(0xf8f8f2,.19,32,1,16);
 const model=buildModel(); for (const mat of Object.values(model.m)) if(mat.isMeshStandardMaterial) mat.envMapIntensity=.72;scene.add(model.root);const rays=new T.Raycaster(),ndc=new T.Vector2(),center=new T.Vector3(),worldbox=new T.Box3(),bp=new T.Vector3(),mn=new T.Vector3(),mx=new T.Vector3();
 let lastSoftwareFrame=-Infinity,selected=null,explosion=0,mode='solid',w=1,h=1,raf=0,disposed=false,focusId=null,pinch=false,pointer=null,taps=new Set(),inViewport=true,ready=false;
 const origins={},caches=new Map(),parts=[];for(const p of model.pieces){p.o.userData.part=p.id;for(const g of p.o.children){g.userData.part=p.id;g.geometry.computeBoundingBox();const b=g.geometry.boundingBox;const v=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])v.push(V(x,y,z));g.userData.corners=v;parts.push(g);}}
 function anchors(id){const k=model.hot[id];if(!k)return null;return k.world.clone().sub(k.piece.anchor).applyQuaternion(k.piece.q.clone().invert()).applyMatrix4(k.piece.o.matrixWorld);}
 function paint(){for(const p of model.pieces){const isolated=focusId&&(explosion>.2||!['shell','tip','grille','contact'].includes(focusId));p.o.visible=!isolated||p===model.hot[focusId]?.piece||(focusId==='driver'&&p.id==='driver');for(const g of p.o.children){const orig=g.userData.base,ghost=mode==='xray'&&(p.cls==='housing'||p.cls==='tip')&&!(p.id===selected&&orig===model.m.shell);let mat=orig;
    if(ghost)mat=model.m.xray;else if(selected===p.id&&orig.isMeshStandardMaterial){if(!caches.has(orig)){const c=orig.clone();c.emissive=new T.Color(0x34766c);c.emissiveIntensity=.20;caches.set(orig,c);}mat=caches.get(orig);}g.material=mat;g.renderOrder=ghost?1:0;}}}
 function pose(){const e=ease(explosion);model.root.rotation.z=-e*clamp((1.55-w/h)/.96)*1.13;for(const p of model.pieces){let t=clamp((e-.14*p.phase)/(1-.14*p.phase));t=ease(t);p.o.position.copy(p.anchor).addScaledVector(p.delta,t);p.o.quaternion.copy(p.q);const rotation=new T.Quaternion().setFromEuler(new T.Euler(t*p.rot.x,t*p.rot.y,t*p.rot.z,'XYZ'));p.o.quaternion.premultiply(rotation);}scene.updateMatrixWorld(true);}
 function layout(updateCenter=false){scene.updateMatrixWorld(true);if(updateCenter){worldbox.makeEmpty();for(const mesh of parts)for(const v of mesh.userData.corners)worldbox.expandByPoint(bp.copy(v).applyMatrix4(mesh.matrixWorld));worldbox.getCenter(center);const from=focusId?anchors(focusId):center;if(from){camera.position.add(bp.copy(from).sub(controls.target));controls.target.copy(from);}camera.lookAt(controls.target);}
 camera.updateMatrixWorld(true);mn.set(Infinity,Infinity,Infinity);mx.set(-Infinity,-Infinity,-Infinity);for(const me of parts)if(me.parent.visible)for(const v of me.userData.corners){bp.copy(v).applyMatrix4(me.matrixWorld).applyMatrix4(camera.matrixWorldInverse);mn.min(bp);mx.max(bp);}
 // Bounds in camera space adapt to landscape/portrait as the assembly spreads. Preserve the user's explicit zoom.
 let span=focusId?(focusId==='flex'?23:focusId==='grille'?13:focusId==='contact'?10:focusId==='mics'?7:focusId==='shell'?36:focusId==='driver'?Math.max(17,2*Math.max(-mn.x,mx.x)*1.12/(w/h),2*Math.max(-mn.y,mx.y)*1.12):18):Math.max(31,2*Math.max(-mn.y,mx.y)*1.10,2*Math.max(-mn.x,mx.x)*1.10/(w/h));
 camera.top=span/2;camera.bottom=-span/2;camera.left=-span/2*w/h;camera.right=-camera.left;camera.updateProjectionMatrix();}
 function frame(now){raf=0;if(disposed||!inViewport||!ready||renderer.getContext().isContextLost())return;if(software&&now-lastSoftwareFrame<58){draw();return}if(software)lastSoftwareFrame=now;layout();renderer.render(scene,camera);if(onViewChange)onViewChange();}
 function draw(){if(!raf&&!disposed&&inViewport)raf=requestAnimationFrame(frame);}
 function resize(){const cw=Math.max(1,container.clientWidth),ch=Math.max(1,container.clientHeight);w=cw;h=ch;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.85));renderer.setSize(cw,ch,false);pose();layout(true);draw();}
 const directions={grille:vec(patches[0].n).add(V(0,.09,.16)).normalize(),tip:N.clone().add(V(0,.28,.5)).normalize(),driver:N.clone().add(V(.06,.26,.63)).normalize(),battery:N.clone().add(V(.02,.30,.71)).normalize(),contact:axis.clone().add(V(0,.04,.68)).normalize(),mics:vec(patches[0].n).add(V(0,.24,.46)).normalize(),flex:V(-.14,.12,1).normalize(),shell:defaultDir};
 function focus(id=null){if(id&&!ids.includes(id))return;focusId=id;paint();camera.zoom=1.0;const look=id?anchors(id):center;if(look){controls.target.copy(look);camera.position.copy(look).addScaledVector(directions[id]||defaultDir,118);camera.lookAt(look);controls.update();}layout(true);draw();}
 function select(id=null){selected=ids.includes(id)?id:null;paint();draw();}
 function setExplosion(val=0){if(!Number.isFinite(+val))return;explosion=clamp(+val);paint();pose();layout(true);draw();}
 function zoom(delta){if(Number.isFinite(delta)&&delta!==0){camera.zoom=clamp(camera.zoom*Math.pow(1.24,clamp(delta,-4,4)),controls.minZoom,controls.maxZoom);camera.updateProjectionMatrix();draw();}}
 function rotate(dx=0,dy=0){const s=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));s.theta+=dx;s.phi=clamp(s.phi+dy,.08,Math.PI-.08);camera.position.copy(controls.target).add(V().setFromSpherical(s));camera.lookAt(controls.target);controls.update();draw();}
 function reset(){focusId=null;paint();camera.zoom=1;camera.position.copy(center).addScaledVector(defaultDir,118);controls.target.copy(center);camera.lookAt(center);controls.update();layout(true);draw();}
 function down(e){taps.add(e.pointerId);if(taps.size>1)pinch=true;if(taps.size===1){pointer={x:e.clientX,y:e.clientY,id:e.pointerId};pinch=false;}canvas.style.cursor='grabbing';}
 function up(e){taps.delete(e.pointerId);if(taps.size===0)canvas.style.cursor='grab';if(!pointer||e.pointerId!==pointer.id||pinch||e.type==='pointercancel'){if(!taps.size)pointer=null;return;}const r=canvas.getBoundingClientRect();const dist=Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y);pointer=null;if(dist>6||!onSelect)return;
 ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);rays.setFromCamera(ndc,camera);const intersections=rays.intersectObjects(parts.filter(p=>p.parent.visible),false);const pick=intersections.find(i=>!(mode==='xray'&&i.object.material===model.m.xray))||intersections[0];if(pick){select(pick.object.userData.part);onSelect(pick.object.userData.part);}}
 function project(id){const po=anchors(id);if(!po)return null;const pr=po.project(camera);return {x:(pr.x*.5+.5)*w,y:(.5-pr.y*.5)*h,visible:pr.z>=-1&&pr.z<=1&&Math.abs(pr.x)<=1&&Math.abs(pr.y)<=1};}
 const onlost=e=>{e.preventDefault();if(onError)onError('contextlost');};const onrestore=()=>{resize();draw();};canvas.addEventListener('webglcontextlost',onlost);canvas.addEventListener('webglcontextrestored',onrestore);canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);controls.addEventListener('change',draw);
 container.append(canvas);const ro=new ResizeObserver(resize);ro.observe(container);const io=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{inViewport=!!entries[0]?.isIntersecting;if(inViewport)draw();});if(io)io.observe(canvas);
 ready=true;pose();resize();layout(true);renderer.render(scene,camera);draw();
 return {setExplosion,select,zoom,rotate,project,focus,reset,canvas,setMode(v){mode=v==='xray'?'xray':'solid';paint();draw();},getState(){return {explosion,mode,selected,focus:focusId,zoom:camera.zoom,azimuth:controls.getAzimuthalAngle(),polar:controls.getPolarAngle(),triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls};},dispose(){disposed=true;cancelAnimationFrame(raf);controls.dispose();ro.disconnect();io?.disconnect();canvas.removeEventListener('webglcontextlost',onlost);canvas.removeEventListener('webglcontextrestored',onrestore);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);for(const mesh of parts)mesh.geometry.dispose();const ms=new Set([...Object.values(model.m),...parts.map(i=>i.userData.base),...caches.values()]);for(const mt of ms){mt.map?.dispose();mt.dispose();}pm?.dispose();scene.clear();renderer.dispose();canvas.remove();}};
}
