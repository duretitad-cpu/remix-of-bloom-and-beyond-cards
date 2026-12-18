// Procedural source supplied in the six flower HTML attachments, shared by their builders.
// Kept as JavaScript to preserve the original geometry helpers; the host contract is declared alongside it.
import * as THREE from 'three';
import { bloomProgress, BLOOM_FOOTPRINT, dampingAlpha } from '@/lib/ar-rules';
export function createFlowerBloom(flower, { upright = false } = {}) {

const T=THREE,root=new T.Group();
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function normals(c){const w=c.width,h=c.height,src=c.getContext('2d').getImageData(0,0,w,h).data,o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d'),im=g.createImageData(w,h),H=(x,y)=>src[(((y+h)%h)*w+(x+w)%w)*4+1]/255;
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const nx=(H(x-1,y)-H(x+1,y))*3,ny=(H(x,y+1)-H(x,y-1))*3,l=Math.hypot(nx,ny,1),i=(y*w+x)*4;im.data.set([128+127*nx/l,128+127*ny/l,128+127/l,255],i)}g.putImageData(im,0,0);return new T.CanvasTexture(o)}
function tex(base,tip,vein,speck,n=26){const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');
const l=g.createLinearGradient(0,512,0,0);base.forEach((k,i)=>l.addColorStop(i*.22,k));l.addColorStop(1,tip);g.fillStyle=l;g.fillRect(0,0,256,512);
g.strokeStyle=vein;for(let i=0;i<n;i++){const x=(i+.5)/n*256;g.globalAlpha=.1+rnd()*.3;g.lineWidth=.6+rnd()*1.6;g.beginPath();g.moveTo(128+(x-128)*.25,512);g.bezierCurveTo(x+rnd()*8-4,380,x+rnd()*8-4,160,128+(x-128)*.35,0);g.stroke()}
for(let i=0;i<5000;i++){g.globalAlpha=rnd()*.13;g.fillStyle=rnd()<.5?speck:'#ffffff';g.fillRect(rnd()*256,rnd()*512,2,2+rnd()*3)}
for(let i=0;i<260;i++){g.globalAlpha=.05+rnd()*.07;g.fillStyle=rnd()<.5?speck:'#fff8e8';g.beginPath();g.ellipse(rnd()*256,rnd()*512,3+rnd()*9,8+rnd()*26,0,0,7);g.fill()}
g.strokeStyle=vein;g.lineWidth=.7;for(let i=0;i<140;i++){const x=rnd()*256,y=rnd()*512;g.globalAlpha=.22;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(x<128?-6:6),y-14,x+(x<128?-16:16)*rnd(),y-30);g.stroke()}
const t=new T.CanvasTexture(c);t.normal=normals(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function mat(t,o={}){return new T.MeshStandardMaterial(Object.assign({map:t,normalMap:t.normal,normalScale:new T.Vector2(.8,.8),roughness:.55,side:T.DoubleSide,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.03},o))}
const flat=(hex,r=.6)=>new T.MeshStandardMaterial({color:new T.Color(hex),roughness:r,side:T.DoubleSide});
function mesh(g,m,p=root){const x=new T.Mesh(g,m);x.castShadow=x.receiveShadow=true;p.add(x);return x}
function group(x,y,z,p=root){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
/* petal: centreline bends from angle a (off the axis) by k along its length */
function petal(len,w,cup,ruf,point=.8){const U=16,V=36,g=new T.PlaneGeometry(1,1,U,V);
g.shape=(a,k)=>{const P=g.attributes.position;let y=0,z=0;for(let j=0;j<=V;j++){const s=j/V,th=a+k*s*s;
const h=w/2*Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(s*.96+.025,point))),.75);
for(let i=0;i<=U;i++){const u=i/U*2-1,off=-cup*h*u*u+.09*h*Math.exp(-u*u*40)+ruf*h*Math.sin(s*23+u*3)*u*u*u*u-.025*h*Math.cos(u*16);
const id=(V-j)*(U+1)+i;P.setXYZ(id,u*h,y-Math.sin(th)*off,z+Math.cos(th)*off)}
y+=Math.cos(th)*len/V;z+=Math.sin(th)*len/V}P.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()};g.shape(.3,0);return g}
function ring(p,g,m,n,off=0,r=0){for(let i=0;i<n;i++){const h=group(0,0,0,p);h.rotation.y=off+i*6.283/n;h.rotation.y+=(rnd()-.5)*.2;const x=mesh(g,m,h);x.position.z=r;x.rotation.set((rnd()-.5)*.16,0,(rnd()-.5)*.18);x.scale.set(.9+rnd()*.18,1,.9+rnd()*.16)}}
const curve=a=>new T.CatmullRomCurve3(a.map(p=>new T.Vector3(...p)));
const tube=(pts,r,m,p=root)=>mesh(new T.TubeGeometry(curve(pts),r<.06?6:24,r,r<.06?4:9),m,p);
function moving(m,r,p){const x=mesh(new T.BufferGeometry(),m,p);x.set=pts=>{x.geometry.dispose();x.geometry=new T.TubeGeometry(curve(pts),24,r,8)};return x}
const ball=(r,m,p,x,y,z)=>{const b=mesh(new T.SphereGeometry(r,10,8),m,p);b.position.set(x,y,z);return b};
const stemM=mat(tex(['#4d6b2a','#628236'],'#7d9444','#2e4417','#33451b',40),{roughness:.75});
const leafM=mat(tex(['#35531f','#567a2c'],'#7f9a42','#c6d58a','#2c3d14',18),{roughness:.55});
function leaf(len,w,y,az,a,k,cup=.5){const g=petal(len,w,cup,.05,.7);g.shape(a,k);const h=group(0,y,0);h.rotation.y=az;mesh(g,leafM,h)}
function crinum(p,o){const tg=petal(o.len,o.w,o.cup,.12),h=group(0,0,0,p),m=o.m;ring(h,tg,m,3,0,.12);const inner=petal(o.len*.96,o.w*.8,o.cup,.08);ring(h,inner,m,3,1.047);
const fil=[],fm=flat(o.fil),am=flat(o.anther,.9);for(let i=0;i<6;i++){const d=group(0,0,0,h);d.rotation.y=i*1.047+.5;fil.push([moving(fm,o.fr,d),mesh(capsuleLike(o.ar),am,d)])}
return b=>{const e=ease(b),a=lerp(.1,o.a,e),k=lerp(-.22,o.k,e);tg.shape(a,k);inner.shape(a*.92,k*.95);
fil.forEach(([f,an],i)=>{const L=o.sl*lerp(.6,1,e),s=lerp(.04,o.sp,e)*(1+(i%3)*.15);const end=[0,L*o.sy,L*s];f.set([[0,0,0],[0,L*.55,L*s*.35],[0,L*(o.sy+.14*e),L*s*.75],end]);an.position.set(...end)})}}
const capsuleLike=function(r){const g=new T.SphereGeometry(r,10,8);g.scale(2.6,.8,.8);return g};
const builders={
thistle(){const lm=mat(tex(['#1f4436','#3a6450'],'#668c74','#eef4e2','#24381f',10),{roughness:.6}),spm=flat('#d9d59a'),br=mat(tex(['#3f5c24','#7c9436'],'#d8d27a','#2c3d12','#5a3a20',9));
const spine=new T.ConeGeometry(.07,1,5);spine.translate(0,.5,0);
function thorn(p,x,y,z,dir,l){const c=mesh(spine,spm,p);c.position.set(x,y,z);c.scale.set(1,l,1);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...dir).normalize())}
function spiny(len,w,y,az,a,k){const g=petal(len,w,.25,.3,.8);g.shape(a,k);const P=g.attributes.position;for(let i=0;i<P.count;i++){const s=(36-Math.floor(i/17))/36;P.setX(i,P.getX(i)*(.45+.75*Math.abs((s*6)%1-.5)*2))}g.computeVertexNormals();const h=group(0,y,0);h.rotation.y=az;mesh(g,lm,h);
for(let i=0;i<P.count;i+=17)for(const j of[0,16]){const s=(36-i/17)/36;if(Math.abs((s*6)%1-.5)>.4&&s>.05&&s<.95)thorn(h,P.getX(i+j),P.getY(i+j),P.getZ(i+j),[j?1:-1,.3,.2],.9)}}
const fm=new T.MeshStandardMaterial({vertexColors:true,roughness:.45,emissive:0x2a0630});
const fg=['#8a12b0','#b0189c','#c636c8'].map(c=>{const P=[],N=[],C=[],base=new T.Color('#3a0650'),mid=new T.Color(c),tip=new T.Color('#f4b8f0');
for(let k=0;k<3;k++){const g=new T.CylinderGeometry(.022,.032,1,3,5).toNonIndexed();g.translate(0,.5,0);const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){const y=p.getY(i),a=k*2.1,x=p.getX(i)+Math.cos(a)*.16*y*y,z=p.getZ(i)+Math.sin(a)*.16*y*y;P.push(x,y*(1-k*.08),z);N.push(n.getX(i),n.getY(i),n.getZ(i));const col=y<.65?base.clone().lerp(mid,y/.65):mid.clone().lerp(tip,(y-.65)/.35);C.push(col.r,col.g,col.b)}g.dispose()}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return[g,fm]});
const heads=[];function head(x,y,z,sz,rz,rx,delay){tube([[0,y*.35,0],[x*.6,y-5,z*.6],[x,y,z]],.38,stemM);const h=group(x,y,z);h.rotation.set(rx,0,rz);h.scale.setScalar(sz);
const body=mesh(new T.SphereGeometry(2,24,16),br,h);body.scale.y=1.05;body.position.y=1.6;
const bg=new T.ConeGeometry(.24,2.4,5);bg.translate(0,1.2,0);
for(let i=0;i<110;i++){const t=i/110,a=i*2.39996,th=2.7-t*2.1,n=new T.Vector3(Math.sin(th)*Math.cos(a),Math.cos(th),Math.sin(th)*Math.sin(a));const b=mesh(bg,br,h);b.position.set(n.x*1.8,1.6+n.y*1.9,n.z*1.8);const d=n.clone().add(new T.Vector3(0,.55,0)).normalize();b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d);b.scale.setScalar(.6+rnd()*.5);thorn(h,b.position.x+d.x*1.8*b.scale.x,b.position.y+d.y*1.8*b.scale.x,b.position.z+d.z*1.8*b.scale.x,[d.x,d.y,d.z],.8)}
const fl=[];for(let i=0;i<480;i++){const r=Math.sqrt(i/480),a=i*2.39996,p=group(Math.cos(a)*r*1.5,3.2+(1-r*r)*.5,Math.sin(a)*r*1.5,h);p.rotation.y=-a;const q=group(0,0,0,p);const[g,m]=fg[i%3];mesh(g,m,q);fl.push([q,r,.85+rnd()*.35])}
heads.push(b=>fl.forEach(([q,r,l])=>{const e=ease(b*1.5-delay-r*.1);q.rotation.z=-lerp(.04,r*1.25,e)+(l-1)*.25;q.scale.set(1,lerp(.6,3.4,e)*l,1)}))}
tube([[0,0,0],[.3,5,0],[0,9,0]],.6,stemM);head(1,19,0,1.15,-.08,.35,0);head(-6.5,13.5,2,.85,.5,.4,.2);head(5.5,11,-2,.6,-.6,.1,.4);
for(let i=0;i<9;i++)spiny(9-i*.5,3.2,.5+i*1.25,i*2.39996,1,.7);
return[b=>heads.forEach(f=>f(b)),13,13,30]},
bambusetum(){const extra=[];tube([[0,0,0],[.8,7,.3],[-.5,14,0],[0,20,0]],.48,stemM);
const head=group(0,20,0);head.rotation.z=.08;tube([[0,0,0],[0,1.5,0],[0,3,0]],.3,flat('#b9606a'),head);
const c=crinum(group(0,3,0,head),{len:11,w:2.3,cup:.55,a:1.1,k:1.75,m:mat(tex(['#b8606c','#e9bfb8','#f6e6da'],'#efd0c8','#b0526e','#a0606a')),fil:'#a8336e',fr:.075,anther:'#2e1c12',ar:.17,sl:10,sy:.62,sp:.8});
[[-6,19,2,.7],[5.5,18,-3,-.7]].forEach(([x,y,z,rz])=>{tube([[0,20,0],[x*.5,21,z*.5],[x,y+3,z]],.25,stemM);const h=group(x,y+3,z);h.rotation.z=rz;const u=crinum(h,{len:8,w:1.8,cup:.55,a:1.2,k:2,m:mat(tex(['#c98a86','#f3dcd2'],'#f6e4da','#b0526e','#a0606a')),fil:'#a8336e',fr:.06,anther:'#2e1c12',ar:.13,sl:7,sy:.62,sp:.8});extra.push(u)});leaf(19,2.4,0,1,.25,1.5);leaf(17,2.2,0,4,.35,1.7);return[b=>{c(b);extra.forEach(u=>u(b*1.4-.4))},13,21,44]},
abyssinicum(){tube([[0,0,0],[-.5,6,0],[0,12,0]],.55,stemM);const f=[];const tm=mat(tex(['#7a8a3c','#8e2f55','#c45e7e'],'#e8c3c0','#6b1f40','#501530'));
[[1,17,4,.1,.9],[-1,19,-4,-.1,-.9],[0,21,.5,0,0],[4.5,18,.5,-.5,.4],[-4,17,-1.5,.5,-.3]].forEach(([x,y,z,rz,rx])=>{tube([[0,12,0],[x*.25,14.5,z*.3],[x*.8,y-2,z],[x,y,z]],.33,tm);const h=group(x,y,z);h.rotation.set(rx+.45,0,rz);
f.push(crinum(h,{len:6.2,w:2.7,cup:.4,a:1,k:1.3,m:mat(tex(['#c9b85a','#f7f0c8','#fffdf6'],'#fbf7ee','#b9b48c','#c8b060')),fil:'#e8e2b0',fr:.055,anther:'#d99a16',ar:.14,sl:4.4,sy:.85,sp:.32}))});
leaf(14,2.6,0,2,.3,1.4);leaf(13,2.4,0,5.2,.4,1.6);return[b=>f.forEach((u,i)=>u(b*1.6-i*.15)),14.5,15,33]},
foliosa(){tube([[0,0,0],[.3,10,0],[0,30,0]],.8,stemM);for(let i=0;i<10;i++)leaf(17+rnd()*6,1.7,0,i*2.4,.2+rnd()*.3,1.8,.9);
const gs=[['#e8b400','#fff08a'],['#f08a00','#ffcf2e'],['#ee5a05','#ff9a14'],['#c81e06','#f4520c']].map(([a,b])=>{const g=new T.CylinderGeometry(.42,.2,3,7,6,true);g.translate(0,1.5,0);const P=g.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i);P.setZ(i,P.getZ(i)+.07*y*y)}g.computeVertexNormals();return[g,mat(tex([a,a],b,a,'#8a2000',6))]});
const core=mesh(new T.CylinderGeometry(.7,1.8,15,16),flat('#d9600a'));core.position.y=23.5;const fl=[],N=420;
for(let i=0;i<N;i++){const t=i/N,h=group(0,16+t*16.5+rnd()*.3,0);h.rotation.y=i*2.39996;const q=group(0,0,(1-t*t)*1.9+.1,h);const[g,m]=gs[t<.2?0:t<.38?1:t<.68?2:3];mesh(g,m,q);fl.push([q,t,(rnd()-.5)*.2])}
return[b=>fl.forEach(([q,t,j])=>{const e=ease(b*2.2-t*1.3);q.rotation.x=lerp(.25,lerp(2.35,.45,ease((t-.4)*1.8)),e)+j;q.scale.setScalar(lerp(.45,1.05-t*t*.45,e))}),21,19,40]},
epidendrum(){const bark=flat('#8a5a34',.8);tube([[0,0,0],[-.8,6,.2],[.5,12,0],[0,16,0]],.32,bark);
for(let i=0;i<34;i++)leaf(3.2+rnd(),1.3,1+i*.4,i*2.39996,1.25-rnd()*.3,-.7,.8);
const pg=petal(.85,.34,.45,0,.65),pm=mat(tex(['#d98a06','#ffc811'],'#ffe45a','#b86c00','#8a4a00',6)),sm=flat('#f0a010'),cm=flat('#b9560a'),st=[];
const ends=[];for(let i=0;i<9;i++){const a=i*2.39996,r=i?2+2.6*Math.sqrt(i/9):0,e=[Math.cos(a)*r,19.6-r*r*.07,Math.sin(a)*r];ends.push(e);tube([[0,15+rnd(),0],[e[0]*.5,17.2,e[2]*.5],e],.11,bark)}
ends.forEach(e=>{for(let i=0;i<15;i++){const a=i*2.39996,r=1.5*Math.sqrt(i/15),p=[e[0]+Math.cos(a)*r,e[1]+.7-r*r*.25+rnd()*.5,e[2]+Math.sin(a)*r];tube([e,p],.04,leafM);
const h=group(...p);h.rotation.set(Math.sin(a)*r*.3+rnd()*.3-.15,rnd()*6,-Math.cos(a)*r*.3);ring(h,pg,pm,5);ball(.11,cm,h,0,.08,0);
for(let j=0;j<5;j++){const x=Math.cos(j*1.257+.6)*.28,z=Math.sin(j*1.257+.6)*.28;tube([[0,0,0],[x,.55,z]],.015,sm,h);ball(.05,sm,h,x,.55,z)}st.push(h)}});
return[b=>{pg.shape(lerp(.02,1.5,ease(b*1.3)),lerp(-.45,.3,ease(b*1.3)));st.forEach((h,i)=>h.scale.setScalar(lerp(.22,1.4,ease(b*2-i/st.length))))},12,11.5,27]},
bidens(){const f=[],pg=petal(3.5,1.45,.3,.04,.85),pm=mat(tex(['#c86a00','#f5a800','#ffcc08'],'#ffdd33','#a85800','#9a5000',11)),dm=flat('#a85f08',.8),ym=flat('#f2b512'),br=petal(1.8,.6,.6,0);
[[0,17,0,.55,0],[-5,14,1,.4,.55],[5,14.5,-1,.3,-.55],[-2,11,4,1,.2],[2.5,10,-4,-.8,-.25]].forEach(([x,y,z,rx,rz],n)=>{tube([[0,0,0],[x*.15,5,z*.15],[x*.6,y-4,z*.6],[x,y,z]],.2,stemM);
const h=group(x,y,z);h.rotation.set(rx,n,rz);ring(h,pg,pm,8,n,.55);const c=group(0,-.3,0,h);br.shape(1,-.3);ring(c,br,leafM,8,n+.4,.35);
const d=mesh(new T.SphereGeometry(.85,24,12),dm,h);d.scale.y=.45;d.position.y=.15;
for(let i=0;i<110;i++){const a=i*2.39996,r=.82*Math.sqrt(i/110),yy=.15+.4*Math.sqrt(Math.max(0,1-r*r/.75));tube([[Math.cos(a)*r,yy,Math.sin(a)*r],[Math.cos(a)*r*1.06,yy+.2+rnd()*.15,Math.sin(a)*r*1.06]],.035,ym,h);if(i>55)ball(.065,ym,h,Math.cos(a)*r*1.06,yy+.28,Math.sin(a)*r*1.06)}f.push(h)});
for(const y of[3,6,9])for(const s of[0,1])leaf(6,1.5,y,s*3.14+y*.7,.95,.8,.4);
return[b=>{pg.shape(lerp(.03,1.62,ease(b)),lerp(-.4,.55,ease(b)));f.forEach(h=>h.scale.setScalar(lerp(.75,1,ease(b))))},11.5,13,29]}};

const builder = { adey: 'bidens', lily: 'abyssinicum', crinum: 'bambusetum', poker: 'foliosa', thistle: 'thistle', sedum: 'epidendrum' }[flower];
const [animate, center, half, distance] = builders[builder]();
// Match the reference height while keeping every petal inside the printed card footprint.
animate(1);
root.updateMatrixWorld(true);
const bounds = new T.Box3().setFromObject(root);
const dimensions = bounds.getSize(new T.Vector3());
const footprintScale = Math.min(BLOOM_FOOTPRINT / dimensions.x, (BLOOM_FOOTPRINT * 1076 / 1708) / dimensions.z);
const referenceScale = 1.05 / Math.max(1, center + half);
const modelScale = upright ? Math.min(referenceScale, footprintScale) : 1;
root.position.x = -(bounds.min.x + bounds.max.x) / 2;
root.position.z = -(bounds.min.z + bounds.max.z) / 2;
const spin = new T.Group(); spin.add(root);
const tilt = new T.Group(); tilt.add(spin);
const stand = new T.Group(); stand.add(tilt);
const bloomGroup = new T.Group(); bloomGroup.add(stand);
const UPY = new T.Vector3(0, 1, 0), NORMAL = new T.Vector3(0, 0, 1);
if (upright) stand.quaternion.setFromUnitVectors(UPY, NORMAL);

// Soft contact shadow grounds the flower on the card instead of letting it float.
const shadowCanvas = document.createElement('canvas'); shadowCanvas.width = shadowCanvas.height = 128;
const shadowContext = shadowCanvas.getContext('2d');
const gradient = shadowContext.createRadialGradient(64, 64, 0, 64, 64, 64);
gradient.addColorStop(0, 'rgba(20,30,20,.55)'); gradient.addColorStop(1, 'rgba(20,30,20,0)');
shadowContext.fillStyle = gradient; shadowContext.fillRect(0, 0, 128, 128);
const shadow = new T.Mesh(
 new T.PlaneGeometry(upright ? .62 : 11, upright ? .42 : 7),
 new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false, toneMapped: false })
);
if (upright) shadow.position.z = .002;
else { shadow.rotation.x = -Math.PI / 2; shadow.position.y = .002; }
shadow.renderOrder = -1; bloomGroup.add(shadow);

// Reference lighting rides with the flower, preserving depth at every tracked card angle.
bloomGroup.add(new T.HemisphereLight(0xfff6ea, 0x39402a, 0.42 * Math.PI));
const light = (color, intensity, x, y, z) => {
 const item = new T.DirectionalLight(color, intensity * Math.PI);
 item.position.set(x, -z, y); bloomGroup.add(item);
};
light(0xfff0dc, 1.1, 20, 45, 28);
light(0xc8d8ff, .5, -30, 20, 10);
light(0xffe2c0, .7, -8, 30, -30);
light(0xffffff, .5, 0, 10, 40);

animate(0);
let shown = -1, zoom = 1, manualSpin = false;
const camUp = new T.Vector3(), want = new T.Vector3(), targetRotation = new T.Quaternion();
const inverseHolder = new T.Quaternion(), cameraRotation = new T.Quaternion();
let lastCameraFacingAt = null;
return {
 group: bloomGroup, height: dimensions.y, center, half, distance,
 update(elapsed, now, camera) {
  const value = bloomProgress(elapsed); if (value !== shown) { animate(value); shown = value; }
  const grow = Math.min(1, Math.max(0, elapsed) / 1.4), spring = 1.7;
  const pop = 1 + (spring + 1) * Math.pow(grow - 1, 3) + spring * Math.pow(grow - 1, 2);
  stand.scale.setScalar(modelScale * zoom * Math.max(.05, pop));
  if (upright && camera) {
   bloomGroup.updateMatrixWorld(true);
   bloomGroup.getWorldQuaternion(inverseHolder).invert();
   camera.getWorldQuaternion(cameraRotation);
   camUp.set(0, 1, 0).applyQuaternion(cameraRotation).applyQuaternion(inverseHolder);
   camUp.addScaledVector(NORMAL, -camUp.dot(NORMAL));
   want.copy(NORMAL).multiplyScalar(.45).add(camUp);
   if (want.lengthSq() > .000001) {
    want.normalize(); targetRotation.setFromUnitVectors(UPY, want);
    const delta = lastCameraFacingAt === null ? 1 / 60 : Math.min(.1, Math.max(0, now - lastCameraFacingAt));
    stand.quaternion.slerp(targetRotation, dampingAlpha(delta, 8));
    lastCameraFacingAt = now;
   }
  }
  if (upright && !manualSpin) spin.rotation.y = elapsed * .35;
 },
 setSpin(value, pitch = 0) {
  if (Math.abs(value) > .0001 || Math.abs(pitch) > .0001) manualSpin = true;
  tilt.rotation.x = pitch;
  if (manualSpin || !upright) spin.rotation.y = value;
 },
 setZoom(value) { zoom = value; },
 dispose() {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  bloomGroup.traverse(object => { if (!object.isMesh) return; geometries.add(object.geometry); for (const material of (Array.isArray(object.material) ? object.material : [object.material])) { materials.add(material); for (const value of Object.values(material)) if (value?.isTexture) textures.add(value); } });
  for (const item of geometries) item.dispose(); for (const item of textures) item.dispose(); for (const item of materials) item.dispose();
  bloomGroup.removeFromParent();
 }
};
}
