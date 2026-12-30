import * as THREE from "three";

// 《小镇女孩》独立漫游页。沿路 s 增大，世界坐标 z 减小。
// 原点固定在行者脚下。8 个街段首尾相接，只移动到视野外的整段。
const T=THREE, $=id=>document.getElementById(id), canvas=$("c");
const {sin,cos,PI,abs,max,min,sqrt}=Math, tau=PI*2, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const col=(c,k=1)=>new T.Color(c).multiplyScalar(k), mix=(a,b,t)=>col(a).lerp(col(b),t);
const rad=(a,r,y=0)=>V(r*cos(a),y,r*sin(a)), clamp=(x,a,b)=>max(a,min(b,x));
let seed=198903; // 刷新后仍能看到相同的树、花与碎石
function rand(){ return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296 }
const range=(a,b)=>a+(b-a)*rand(), one=a=>a[Math.floor(rand()*a.length)];
const scene=new T.Scene(), camera=new T.PerspectiveCamera(39,1,.07,130);
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const haze=0xffeed4;
scene.background=col(haze);
scene.fog=new T.Fog(haze,7,32);
const sun=new T.DirectionalLight(0xffe1b1,2.35);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.4,far:49});
sun.shadow.mapSize.set(1536,1536);
sun.shadow.bias=-.00028;
sun.shadow.normalBias=.021;
sun.position.set(-9,16,-7);
sun.target.position.set(0,0,-3);
scene.add(sun,sun.target,new T.HemisphereLight(0xfff7ec,0xc7c1df,1.76));
const clock=new T.Clock(), tick={value:0};
function group(parent,x=0,y=0,z=0){
  const o=new T.Group(); parent.add(o); o.position.set(x,y,z); return o;
}
function mesh(parent,g,m,cast=true,receive=true){
  const o=new T.Mesh(g,m); o.castShadow=cast;o.receiveShadow=receive;parent.add(o);return o;
}

// 笔迹用物体坐标采样，随地形一起移动。叶片在顶点着色器里随风轻摆。
const grain=`
float seed2(vec2 p){vec3 a=fract(p.xyx*vec3(.1103,.1031,.1173));a+=dot(a,a.yzx+31.32);return fract((a.x+a.y)*a.z);}
float wash(vec2 p){
  vec2 b=floor(p),f=smoothstep(.19,.81,fract(p));
  return mix(mix(seed2(b),seed2(b+vec2(1,0)),f.x),mix(seed2(b+vec2(0,1)),seed2(b+1.),f.x),f.y);
}`;
function paint(kind){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const foliage=kind==='leaf'||kind==='fading';
 m.shadowSide=T.DoubleSide;
 m.customProgramCacheKey=()=>kind;
 m.onBeforeCompile=shader=>{
  shader.uniforms.tick=tick;
  const p='uniform float tick; varying vec3 ink; varying float originZ;\n';
  shader.vertexShader=p+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   ink=position;
   originZ=modelMatrix[3].z;
   ${foliage?'transformed.x+=max(0.,position.y-1.)*.013*sin(tick*1.65+position.x*1.34+position.z*.8);':''}
  `);
  shader.fragmentShader=p+grain+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    ${kind==='fading'?'diffuseColor.a=1.-smoothstep(.55,1.94,originZ);':''}
    vec2 uvB=vec2(ink.x+ink.z*.4,ink.z*.73+ink.y+ink.x*.2);
    float washA=wash(uvB*vec2(4.2,8.4)+wash(uvB*13.)*.7);
    float washB=wash(uvB*vec2(20.,42.));
    outgoingLight*=1.+(washA-.5)*.24+(washB-.5)*.19+(seed2(floor(gl_FragCoord.xy))-.5)*.042;
    ${kind==='water'?`
      vec2 uvW=vec2(ink.x*2.8+sin(ink.z*4.+tick*1.7)*.16,ink.z*13.-tick*3.1);
      float a=wash(uvW),b=wash(uvW*vec2(.52,.36)+vec2(-tick*.19,tick*.53));
      outgoingLight+=vec3(.048,.18,.17)*b+vec3(.86,1.,.89)*smoothstep(1.45,1.73,a+b);
    `:''}
    ${foliage?'outgoingLight+=diffuseColor.rgb*vec3(.19,.135,.075);':''}
    #include <opaque_fragment>
  `);
 };
 return m;
}
const mat=paint('base'), water=paint('water'), leaves=paint('leaf');
// 树木经过镜头时先写入深度，再给可见表面淡出，避免树枝穿过人物和颗粒噪声。
const fade=paint('fading'),mask=paint('leaf');
Object.assign(mask,{colorWrite:false,transparent:true,forceSinglePass:true});
Object.assign(fade,{depthWrite:false,transparent:true,forceSinglePass:true});
const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const blob=[0,1,2].map(n=>new T.IcosahedronGeometry(1,n)), cube=new T.BoxGeometry();
const rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
// 一段里同类物件共享一个绘制批次，局部保留硬边和明暗笔触。
class Brush {
 constructor(){this.p=[];this.c=[]}
 tri(a,b,c,x,y=x,z=x){
   this.p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
   for(let g of [x,y,z]){if(!g.isColor)g=col(g);this.c.push(g.r,g.g,g.b)}
 }
 quad(a,b,c,d,x,y=x,z=x,w=x){this.tri(a,b,c,x,y,z);this.tri(a,c,d,x,z,w)}
 shape(g,p,d,c,q=null,j=0){
   const f=g.attributes.position,vs=[];
   for(let i=0;i<f.count;i++){
     const v=V().fromBufferAttribute(f,i);
     if(j)v.multiplyScalar(1+j*sin(14*v.x+5*v.z)*cos(20*v.y-6*v.x));
     v.multiply(d);if(q)v.applyQuaternion(q);vs.push(v.add(p));
   }
   const id=i=>g.index?g.index.getX(i):i;
   for(let k=0;k<(g.index?g.index.count:f.count);k+=3){
     const a=vs[id(k)],b=vs[id(k+1)],d=vs[id(k+2)];
     this.tri(a,b,d,typeof c==='function'?c(a,b,d):c);
   }
 }
 box(x,y,z,w,h,d,c,q){this.shape(cube,V(x,y,z),V(w,h,d),c,q)}
 ball(x,y,z,w,h,d,c,n=0,j=.04,q){this.shape(blob[n],V(x,y,z),V(w,h,d),c,q,j)}
 stick(a,b,r,s,c,n=5){
   const v=b.clone().sub(a),h=v.length(),q=new T.Quaternion().setFromUnitVectors(V(0,1),v.normalize());
   const g=new T.CylinderGeometry(s,r,h,n,1,false);
   this.shape(g,a.clone().lerp(b,.5),V(1,1,1),c,q); g.dispose();
 }
 dab(p,w,a,t,c){
   const e=rad(a,w*cos(t),w*sin(t)),u=rad(a+1.57,w*range(.31,.77));
   this.quad(p.clone().sub(e),p.clone().add(u),p.clone().add(e),p.clone().sub(u),col(c,.72),c,col(c,1.24),c);
 }
 geometry(){
   const g=new T.BufferGeometry();
   g.setAttribute("position",new T.Float32BufferAttribute(this.p,3));
   g.setAttribute("color",new T.Float32BufferAttribute(this.c,3));
   g.computeVertexNormals(); return g;
 }
 draw(parent,m=mat,cast=true,receive=true){return mesh(parent,this.geometry(),m,cast,receive)}
}

// 远山和云不参与滚动，避免跟着近景一起倒退。
const sky=new T.Mesh(new T.SphereGeometry(90,36,22),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;void main(){
  float h=smoothstep(.015,.36,normalize(dir).y);
  gl_FragColor=vec4(mix(vec3(1.,.852,.66),vec3(.26,.67,.84),h),1.);
  #include <colorspace_fragment>
 }`
}));
sky.renderOrder=-5;scene.add(sky);
const vista=new Brush();
for(let i=0;i<3;i++){
 const z=-61+11*i, tone=[0xe1dfcf,0xe0dcca,0xf6e8d2][i];
 let a=V(-80,-3,z);
 for(let x=-79;x<80;x++){
   const b=V(x,9-i*2.8+2.1*sin(.21*x+i*2.4)+.75*sin(.58*x-.9*i)+range(-.42,.42),z);
   vista.quad(a,b,V(x,1.45,z),V(x-1,1.45,z),tone,tone,haze,haze);a=b;
 }
}
for(let j=0;j<14;j++){
 const x=range(-62,62),y=range(11,23);
 for(let i=0;i<5;i++)vista.ball(x+i*2,y+rand(),-70,range(2.6,6.2),range(.8,2.7),2,0xfff8e5,1);
}
vista.draw(scene,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}),false,false);

// 近景枫树和高杉共用树型。远景只保留树冠剪影。
const autumn=[
 [0xc14b38,0xfb7c37,0xffbe41], [0xb87525,0xffb738,0xffdf64],
 [0x427c69,0x88ad62,0xc2c955], [0x9c3441,0xdd5643,0xff9f4c]
];
function maple(palette){
 const b=new Brush(),stem=[V(0,-.09,0),V(.09,.92,.08),V(-.13,1.73,0),V(.12,2.55,0),V(.26,3.6,-.18)];
 for(let j=0;j<4;j++)b.stick(stem[j],stem[j+1],.16-.031*j,.13-.031*j,0x744038,7);
 for(let i=0;i<5;i++)b.stick(V(.04,.46,0),rad(tau*i/5,.45,.02),.087,.034,0x82513a);
 for(let i=0;i<14;i++){
   const a=i*2.4,h=2.24+i*.128,p=rad(a,(13-i)*.081+.12,h),r=range(.6,.88);
   const base=stem[i<8?2:3],mid=base.clone().lerp(p,.56).add(V(.09,-.14,0));
   b.stick(base,mid,.063,.038,0x824330,4);b.stick(mid,p,.038,.015,0x92502e,4);
   const c=mix(palette[0],palette[1],min(i/7,1)).lerp(col(palette[2]),max(0,(i-6)/7)*.85);
   b.ball(p.x,p.y,p.z,r,r*.83,r*.91,()=>col(c,range(.84,1.12)),0,.15);
   for(let j=0;j<37;j++){
     const t=range(-1,1),phi=range(0,tau),v=p.clone().add(rad(phi,r*sqrt(1-t*t)*range(.7,1.15),t*r*.72));
     b.dab(v,range(.085,.24),phi+range(-1,1),range(-.9,.9),mix(c,t>0?palette[2]:palette[0],rand()*.68).multiplyScalar(range(.79,1.26)));
   }
 }
 return b.geometry();
}
function fir(far){
 const b=new Brush();b.stick(V(0,-.1,0),V(0,4.4,0),.155,.024,0x704432);
 for(let j=0;j<7;j++){
   const y=.86+j*.49,r=1.1-j*.13,c=mix(0x164f4d,0x99bc6c,(j/7)**1.6);
   for(let i=0;i<9;i++){
     let a=i*tau/9+j*.8,P=rad(a,r*range(.88,1.14),y+range(-.26,.02));
     const tip=V(.05,y+1.16,0);
     b.tri(tip,P,rad(a+tau/9,r,y-.11),col(c,1.35),col(c,.8),c);
     if(!far)for(let k=0;k<5;k++){
       const t=range(.35,1),p=tip.clone().lerp(P,t);
       const q=rad(a+1.57,.21*t);
       b.quad(p.clone().add(rad(a,-.23,.34)),p.clone().add(q),p.clone().add(rad(a,.31,-.13)),p.clone().sub(q),c,col(c,1.45),col(c,1.3),c);
     }
   }
 }
 return b.geometry();
}
const trees=[...autumn.map(maple),fir(false),fir(true)];
const road=s=>1.06*sin(s*tau/32+.34)+.54*sin(s*tau/16-.65);
const bank=s=>-1.96-.28*sin(s*tau/16+.42)-.07*cos(s*tau/4);
const width=s=>2.87+.49*sin(s*tau/16-.13)+.15*sin(s*tau/8);
const path=s=>1.03+.078*sin(s*tau/4)+.032*cos(s*tau/2);
const left=s=>bank(s)-width(s);
const meadow=(s,d)=>.019*sin(s*1.57)*cos(d*2)+.027+max(0,d-4.9,-d-6)*(.22+.13*sin(s*tau/16+.2*d));
function tree(g,s,d,k,scale){
 const o=mesh(g,trees[k],leaves,k!==5,k!==5);o.userData.tree=true;
 const shell=mesh(o,o.geometry,mask,false,k!==5);
 shell.visible=false;shell.renderOrder=1;o.renderOrder=2;
 o.position.set(road(s)+d,min(meadow(s,d)-.07,max(-.07,(abs(d)-7)*.098)),-s);
 o.rotation.y=rand()*tau; o.scale.setScalar(scale);
}
function ribbon(s){
 const x=road(s),a=left(s),b=bank(s),w=path(s),f=Math.floor((s%64)*4+.1);
 const row=[
 [-25,3,0x5c9279],[-9,meadow(s,-9),0x79a558],[a-.45,.04,0xaab957],[a,.026,0x929948],
 [a+.14,-.26,0x676545],[b-.14,-.26,0x655739],[b,.04,0x95ac48],[(b-w)*.5,.056,0xb3bd52],
 [-w-.08,.02,0xc8b556],[-w,0,0xd8ab67],[-w*.68,0,0xf1c686],[.12,.006,0xffdd9e],
 [w*.75,.004,0xeec389],[w,.015,0xd7a555],[w+.13,.028,0xbab64e],[w+.8,.035,0xa0b74a],
 [4.5,.02,0x91b250],[7,meadow(s,7),0x84a34a],[12,meadow(s,12),0x669358],[29,4,0x618d76]
 ];
 const land=row.map(([d,y,c],i)=>[V(x+d,y,-s),col(c,1+.06*sin(f*.79+i)+.055*cos(f*.54-i))]);
 const stream=[[a,-.175,0x23767a],[a+width(s)*.26,-.175,0x42bbb2],[b-.48,-.175,0x56cebd],[b,-.175,0x207775]].map(([d,y,c])=>[V(x+d,y,-s),col(c)]);
 return {land,stream};
}
function join(b,row,next){
 for(let j=0;j<row.length-1;j++){
   const v=[row[j],row[j+1],next[j+1],next[j]];
   b.quad(...v.map(a=>a[0]),...v.map(a=>a[1]));
 }
}
function flower(b,p){
 const h=range(.14,.39),q=p.clone().add(V(range(-.095,.095),h,.03));
 b.tri(p,p.clone().add(V(.022,0,0)),q,0x638039);
 const c=one([0xfffcda,0xfffcda,0xffce2d,0xff7530,0xe37e98,0xedd9ef]),r=range(.038,.073);
 for(let i=0;i<5;i++){
   const a=i*1.257;
   b.dab(q.clone().add(rad(a,r*.54,r*.21)),r*.67,a,.38+sin(a)*.6,c);
 }
 b.tri(q.clone().add(rad(0,r*.42,.02)),q.clone().add(rad(2,r*.42,.02)),q.clone().add(rad(4,r*.42,.02)),0xff9b18);
}
function groundDetails(s0,gr,decor){
 for(let i=0;i<920;i++){
   const s=s0+rand()*8,w=path(s);
   const d=i%3===0?range(bank(s)+.07,-w+.065):i%3===1?range(w-.074,w+2.78):left(s)-rand()*2.5;
   const x=road(s)+d,h=range(.059,.28),p=V(x,.01,-s);
   if(i%5===1)flower(gr,p);
   const c=one([0x94aa45,0x7f963b,0xb6c452,0xb9c856,0xacc454]);
   for(let k=0;k<3;k++){
     const q=p.clone().add(rad(k*2.4,.056));
     gr.tri(q,q.clone().add(V(.047,0,.038)),q.clone().add(rad(k*2.4,h*.56,h*range(.6,1.4))),col(c,.72),c,mix(c,0xffdf60,.29));
   }
 }
 for(let i=0;i<235;i++){
   const s=s0+rand()*8,d=(i%2?-1:1)*path(s)*(1-rand()**2),w=range(.025,.11);
   const c=one([0xda995f,0xffeda6,0xd9964c,0xf4c271,0xe5b06d,0xe57b2c,0xd34a26]);
   gr.dab(V(road(s)+d,.022,-s),w,rand()*tau,0,c);
 }
 for(let i=0;i<66;i++){
   const s=s0+rand()*8,d=(i%2?bank(s):left(s))+range(-.18,.16),w=range(.058,.36);
   const c=one([0x788676,0x697967,0x92825e,0x938d73,0xa6aa82]);
   decor.ball(road(s)+d,-.093,-s,w,w*.71,w*1.46,c,0,.19);
 }
 for(let i=0;i<27;i++){
   const s=s0+rand()*8,d=i%2?range(2.32,6):left(s)-range(.47,3);
   const w=range(.35,.88),x=road(s)+d,y=meadow(s,d);
   const c=one([0x59873b,0x779c39,0xb5b92d,0xd37531,0x5f923a]);
   decor.ball(x,y,-s,w,w*.62,w*.9,c,0,.14);
   for(let j=0;j<34;j++)gr.dab(V(x,y,-s).add(rad(j*2.4,w*range(.18,1),w*range(.17,.62))),.119,j*2.4,range(-.4,.8),col(c,range(.9,1.5)));
 }
}

// 南瓜小屋沿用原场景地标。房门、木瓦、窗棂和信箱均由几何体绘制。
function cottage(g,s){
 const home=group(g,road(s)+3.51,.035,-s);home.rotation.y=-.73;
 const b=new Brush(),shine=new Brush(),wood=0x804331,trim=0xffdaa1;
 b.box(0,1,0,2.55,2,2.22,0xffdbab);
 b.box(0,.17,0,2.69,.31,2.31,0xb5714c);
 for(const z of [1.115,-1.115]){
   b.tri(V(-1.28,1.98,z),V(1.28,1.98,z),V(0,3.25,z),trim);
   for(const i of [-1,1]){
     b.box(i*1.24,1,z,.12,2,.14,wood);
     b.stick(V(i*1.54,1.78,z*1.26),V(0,3.34,z*1.26),.105,.105,wood,6);
   }
   b.box(0,1.93,z,2.62,.105,.16,wood);
 }
 for(const i of [-1,1]){
   b.box(i*.76,2.53,0,2.26,.17,2.84,0xa43a29,rot(0,0,-i*PI/4));
   for(let j=0;j<8;j++)for(let k=0;k<10;k++){
     const x=.08+j*.196;
     b.box(i*x,3.41-x,-1.32+k*.292,.34,.089,.284,one([0xdc5631,0xd8673b,0xec7942,0xc94b2c]),rot(0,0,-i*.68));
   }
   b.box(i*1.296,1.07,.12,.09,.91,.92,wood);
   shine.box(i*1.35,1.07,.12,.06,.78,.79,0xffc059);
   b.box(i*1.4,1.07,.12,.06,.82,.065,wood);b.box(i*1.4,1.07,.12,.07,.064,.89,wood);
   b.box(i*1.38,.55,.12,.25,.12,1.06,wood);
 }
 b.box(.88,2.79,-.38,.44,1.75,.43,0xb96343);b.box(.88,3.65,-.38,.56,.18,.55,wood);
 for(let k=0;k<9;k++){
   const a=tau*k/9;
   b.ball(.22*cos(a),3.52,.58+.22*sin(a),.21,.35,.21,k%2?0xf37719:0xff9023,1);
 }
 b.stick(V(0,3.76,.58),V(.08,4,.54),.07,.04,0x476635);
 b.ball(.21,3.86,.54,.19,.044,.13,0x708633,1);
 b.box(-.48,.67,1.15,.84,1.38,.11,wood);
 b.ball(-.48,1.33,1.15,.42,.44,.056,wood,2);
 b.box(-.48,.67,1.22,.65,1.29,.076,0x28675e);
 b.ball(-.48,1.31,1.22,.33,.35,.044,0x337367,2);
 b.ball(-.25,.75,1.29,.052,.052,.052,0xffbe35,1);
 shine.ball(-.48,1.28,1.28,.172,.172,.02,0xffe093,1);
 b.box(-.48,.1,1.44,1.17,.19,.5,0xba9169);
 b.box(.55,1.08,1.155,.93,.94,.12,wood);shine.box(.55,1.08,1.24,.79,.8,.07,0xffce59);
 b.box(.55,1.08,1.3,.085,.86,.1,wood);b.box(.55,1.08,1.31,.82,.072,.11,wood);
 b.box(.55,.57,1.32,1.06,.2,.32,0xba4c31);
 for(let i=0;i<17;i++)b.ball(.55+range(-.46,.46),.72+rand()*.12,1.4,.098,.108,.11,one([0xffbb34,0xfff5d0,0xaabc3d,0xef593b]));
 b.box(.55,1.65,1.34,1.16,.11,.57,0x3e806c,rot(.28));
 b.ball(0,2.44,1.15,.3,.3,.066,wood,2);shine.ball(0,2.44,1.21,.218,.218,.039,0xffda7c,2);
 b.draw(home);shine.draw(home,glow,false,false);
}
function mailbox(b,s){
 const x=road(s)+1.69,z=-s;
 b.box(x,.56,z,.135,1.13,.135,0x88513b);
 b.box(x,1.04,z,.5,.31,.54,0xc94227);
 b.stick(V(x,1.19,z+.27),V(x,1.19,z-.27),.246,.246,0xd34c2e,12);
 b.box(x,1.15,z+.282,.33,.067,.027,0x673830);
 b.box(x-.28,1.29,z,.045,.56,.045,0x854c2e);
 b.box(x-.39,1.54,z,.24,.15,.053,0xf77722);
 b.box(x,.85,z,.56,.065,.63,0x894f36);
 b.box(x,1.02,z+.301,.245,.123,.024,0xffefd2);
}
function fence(b,s){
 let last;
 for(let i=0;i<6;i++){
   const x=road(s+i*.85)+1.91,z=-s-i*.85,p=V(x,.47,z);
   b.stick(V(x,.012,z),V(x,.71,z),.062,.058,0x995936,6);
   b.ball(x,.73,z,.094,.067,.086,0xe8a461);
   if(last)for(const h of [.21,.55])b.stick(V(x,h,z),V(last.x,h,last.z),.045,.046,0xbb7545,6);
   last=p;
 }
}
function bridge(b,s){
 const x=road(s)+left(s)-.36,l=width(s)+.84;
 for(let i=0;i<18;i++)b.box(x+l*(i+.5)/18,.1+.14*sin(PI*(i+.5)/18),-s,l/18-.01,.097,1.29,one([0xb57040,0xcc8552,0xae673e]));
 for(const i of [-1,1]){
   let last;
   for(let j=0;j<5;j++){
     const p=V(x+l*j/4,.67+.14*sin(PI*j/4),-s+i*.6);
     b.stick(V(p.x,0,p.z),p,.065,.054,0x834837);
     if(last)b.stick(last,p,.048,.048,0xb36e3b);
     last=p;
   }
 }
}
const chunks=[];
for(let n=0;n<8;n++){
 const g=group(scene),s=n*8,land=new Brush(),stream=new Brush(),details=new Brush(),plants=new Brush();
 let row=ribbon(s);
 for(let i=1;i<=32;i++){
   const next=ribbon(s+i*.25);
   join(land,row.land,next.land);join(stream,row.stream,next.stream);row=next;
 }
 groundDetails(s,plants,details);
 const hasHouse=n===0||n===4;
 if(hasHouse){cottage(g,s+5.25);mailbox(details,s+2.41)}
 if(n%2===1)fence(details,s+1.31);
 if(n===1||n===5||n===7)bridge(details,s+4.42);
 for(let i=0;i<4;i++){
   const u=s+i*1.98+range(0,.51);
   if(i!==2||n%2===0)tree(g,u,left(u)-range(.52,2.25),one([4,4,2,1,3]),range(.91,1.63));
   if(!hasHouse||i===0)tree(g,u,i===2?3.39:range(4.2,6.6),one([4,4,0,1,2]),range(1.06,1.46));
 }
 for(let i=0;i<11;i++){
   const u=s+rand()*8;
   tree(g,u,(i%2?1:-1)*range(7.8,14),5,range(.96,2.1));
 }
 if(n%2===0)tree(g,s+(n===0?3.37:2.2),-1.65,n===0?0:1,1.03);
 else if(n===3||n===7)tree(g,s+5.14,-1.51,3,.94);
 land.draw(g,mat,false);stream.draw(g,water,false);details.draw(g);plants.draw(g,mat,false);
 chunks.push(g);
}

// 草帽、双辫、信封背包。脚和胳膊各有自己的转轴，步频由行进距离驱动。
const girl=group(scene),torso=group(girl),limbs=[];
function makeGirl(){
 const b=new Brush(),teal=0x215e60,boot=0x713c28,hair=0x4a2827,skin=0xffc391,straw=0xf7bc56,red=0xcf432a;
 b.stick(V(0,.42,0),V(0,.98,0),.355,.195,teal,20);
 b.stick(V(0,.43,0),V(0,.47,0),.36,.351,0x86bb9b,20);
 b.ball(0,.89,0,.256,.231,.224,0xffe2b5,2);
 b.ball(0,1.235,-.085,.346,.362,.34,skin,2,0);
 b.ball(0,1.272,.061,.386,.403,.334,hair,2,0);
 for(const i of [-1,1]){
   b.ball(i*.16,1.24,-.392,.024,.038,.022,hair,1);
   b.ball(i*.298,1.18,-.087,.084,.076,.08,skin,1);
   b.ball(i*.305,1.25,.01,.104,.204,.16,hair,1);
   for(let j=0;j<5;j++)b.ball(i*(.31+.026*sin(j*2)),1.078-j*.077,.114+j*.034,.086-j*.006,.091,.081,hair,1);
   b.ball(i*.314,.79,.255,.08,.044,.063,red,1);
   b.stick(V(.14*i,.91,.173),V(.197*i,.65,.246),.041,.037,boot,8);
   const leg=group(torso,i*.125,.49,0),l=new Brush(),arm=group(torso,.249*i,.918,0),a=new Brush();
   l.stick(V(),V(0,-.36,0),.065,.06,0xffe8c1,8);
   l.stick(V(0,-.264,0),V(0,-.412,0),.083,.087,boot,9);
   l.ball(0,-.403,-.045,.092,.077,.144,boot,1);
   a.stick(V(),V(.055*i,-.26,0),.084,.063,0xffe6c4,9);
   a.ball(.069*i,-.295,0,.062,.082,.067,skin,1);
   a.draw(arm);l.draw(leg);limbs.push({arm,leg,i});
 }
 b.box(0,.743,.31,.414,.36,.174,0x964628);
 b.box(0,.789,.406,.386,.145,.055,0xcb6630);
 b.box(0,.648,.409,.254,.13,.037,0xffdfad);
 for(const i of [-1,1])b.stick(V(i*.126,.712,.432),V(0,.636,.432),.008,.008,0x9d572c);
 b.ball(0,.647,.438,.029,.029,.013,red,1);
 b.stick(V(0,1.478,0),V(0,1.523,0),.575,.574,straw,36);
 b.ball(0,1.528,0,.403,.275,.404,straw,2,.003);
 b.stick(V(0,1.517,0),V(0,1.621,0),.416,.39,red,32);
 for(const i of [-1,1]){
   b.ball(.077+i*.104,1.572,.409,.148,.065,.06,red,1,.02,rot(0,0,i*.35));
   b.box(.085+i*.072,1.469,.489,.069,.25,.03,red,rot(-.75,0,.41*i));
 }
 b.ball(.078,1.562,.445,.056,.057,.057,0xed6743,1);
 b.draw(torso);
}
makeGirl();
const contact=mesh(girl,new T.PlaneGeometry(1.05,.73),new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.19,.081,.048,.37*(1.-smoothstep(.0,.49,length(v))));}'
}),false,false);
contact.rotation.x=-PI*.5;contact.position.y=.03;

// 轻风里的枫叶
const particle=new Brush();
particle.quad(V(-.8,0,0),V(0,0,.64),V(.95,.1,0),V(.16,0,-.58),0xffb128,0xff7637,0xffc744,0xe76222);
particle.tri(V(-.7,0,-.54),V(.8,0,0),V(-.7,0,.58),0xe36422,0xffae35,0xf97a30);
const flight=new T.InstancedMesh(particle.geometry(),glow,83),tmp=new T.Object3D();
const fall=Array.from({length:flight.count},()=>[range(-7,7),rand()*6,range(-15,4),range(.035,.099)]);
flight.frustumCulled=false;scene.add(flight);
function scatter(time,s){
 fall.forEach(([x,y,z,r],i)=>{
   tmp.position.set(x+sin(time*.69+i)*.73,(y+time*(5.6-.12*sin(i)))%6,(z+s+32)%16-12);
   tmp.rotation.set(time+i,2*time+.6*i,sin(time*1.73+i));
   tmp.scale.setScalar(r);tmp.updateMatrix();flight.setMatrixAt(i,tmp.matrix);
 });
 flight.instanceMatrix.needsUpdate=true;
}
let distance=0,scrolling=true,yaw=.065,pitch=.36,zoom=1,drag=null;
function resize(){
 const w=innerWidth,h=innerHeight;
 renderer.setPixelRatio(min(devicePixelRatio,1.7,Math.sqrt(2850000/(w*h))));
 renderer.setSize(w,h,false);camera.aspect=w/h;
 camera.fov=39+max(0,1.23-camera.aspect)*20;camera.updateProjectionMatrix();
}
resize();window.addEventListener("resize",resize);
function pause(){
 scrolling=!scrolling;
 $("pause").querySelector("span").textContent=scrolling?"暂停":"继续";
 $("pause").querySelector("path").setAttribute("d",scrolling?"M6 4v10M12 4v10":"M5 3l9 6-9 6z");
 $("pause").title=scrolling?"暂停行走":"继续行走";
}
$("pause").addEventListener("click",pause);
$("clear").onclick=()=>document.body.classList.add('hide');
canvas.addEventListener("pointerdown",e=>{
 drag={x:e.clientX,y:e.clientY,yaw,pitch};canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove",e=>{
 if(!drag)return;
 yaw=clamp(drag.yaw-(e.clientX-drag.x)*.003,-.32,.37);
 pitch=clamp(drag.pitch+(e.clientY-drag.y)*.002,.14,.66);
});
canvas.addEventListener("pointerup",e=>{
 if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)document.body.classList.remove('hide');
 drag=null;
});
canvas.addEventListener("pointercancel",()=>drag=null);
canvas.addEventListener("wheel",e=>{e.preventDefault();zoom=clamp(zoom+e.deltaY*.0006,.79,1.17)},{passive:false});
window.addEventListener("keydown",e=>{
 if(e.code==="Space"&&!e.repeat){e.preventDefault();pause()}
 if(e.code==="Escape")document.body.classList.remove('hide');
});
const LINES=["路还很长，但风已经来了。","他们总是行色匆匆地奔走，游离——","却偶尔会停下来，听一听风的怀抱。","风把一封信，送到了枫溪。"];
let lineIndex=0;
$("bubble-next").onclick=()=>{
 lineIndex=(lineIndex+1)%LINES.length;
 $("bubble-text").textContent=LINES[lineIndex];
 if(lineIndex===LINES.length-1){
   $("bubble").classList.add("hidden");$("cine-sub").textContent=LINES[lineIndex];
   setTimeout(()=>{$("bubble").classList.remove("hidden");$("cine-sub").textContent=""},2200);
 }
};
const stride=64/46; // 一圈恰好走完 46 个完整步态周期
function pose(s,time){
 const x=road(s);
 for(let j=0;j<8;j++){
   const z=s-8*j;
   const chunk=chunks[j];
   chunk.position.z=s-64*Math.floor((z+42)/64);
   const start=chunk.position.z-8*j;
   chunk.visible=start>=-27&&start<=19;
   for(const o of chunk.children)if(o.userData.tree){
     const depth=chunk.position.z+o.position.z;
     o.visible=depth<1.94&&depth>=-27;
     const occluding=depth>.55;
     o.material=occluding?fade:leaves;o.children[0].visible=occluding;
   }
 }
 girl.position.x=x;
 girl.rotation.y=-Math.atan((road(s+.26)-road(s-.26))/.52);
 const phase=s*tau/stride;
 torso.position.y=-.017+.021*cos(phase*2);
 torso.rotation.z=.044*sin(phase);
 for(const {arm,leg,i} of limbs){
   leg.rotation.x=i*.55*sin(phase);
   leg.position.y=.49+.065*max(0,i*cos(phase));
   leg.scale.y=(.482+torso.position.y)/(.474*cos(leg.rotation.x));
   arm.rotation.x=-i*.46*sin(phase);
 }
 const dist=(8.05+max(0,1-camera.aspect)*.4)*zoom;
 const cx=x*.41+road(s-3.2)*.59;
 camera.position.set(cx+dist*sin(yaw),.91+pitch*dist,cos(yaw)*dist);
 camera.lookAt(x*.53+road(s+3)*.47-.07,.91,-1.91);
 sky.position.copy(camera.position);
 scatter(time,s);tick.value=time;
}
function animate(){
 const dt=min(.08,clock.getDelta());
 if(scrolling)distance=(distance+dt*1.38)%64;
 pose(distance,clock.elapsedTime);
 renderer.render(scene,camera);
 requestAnimationFrame(animate);
}
animate();
