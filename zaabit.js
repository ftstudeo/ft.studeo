
(()=>{
const ZA_WAVE="zaabit-wave.png";
/* Zaábit in three dimensions. Body built in local head, shoulder and wrist coordinates.
   The face display is drawn on a curved surface behind the wire frames. */
function makeZaModel(stage,T) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  const surface=renderer.domElement, scene=new T.Scene(), camera=new T.PerspectiveCamera(24,1,.1,50);
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const {sin,cos,pow,abs,PI,max,min,exp,sqrt}=Math,tau=PI*2;
  const vec=(...v)=>new T.Vector3(...v);
  function group(parent,x=0,y=0,z=0){
    const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
  }
  function mesh(parent,geo,m,x=0,y=0,z=0,shadow=true){
    const o=new T.Mesh(geo,m);parent.add(o);o.position.set(x,y,z);
    o.castShadow=shadow;o.receiveShadow=shadow;return o
  }
  const geosphere=new T.SphereGeometry(1,32,22);
  function egg(parent,mat,pos,scale){const o=mesh(parent,geosphere,mat,...pos);o.scale.set(...scale);return o}
  function pipe(parent,mat,fn,r=.01,seg=48){
    const pts=Array.from({length:seg+1},(_,i)=>vec(...fn(i/seg)));
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts),seg,r,8,false),mat)
  }
  function cloth(parent,mat,fn,U=54,V=24,flip=false) {
    const vs=[],faces=[],uv=[],colors=[];
    for(let j=0;j<=V;j++){
      for(let i=0;i<=U;i++){
        const s=i/U,t=j/V,[x,y,z,ao=1,a=s,b=t]=fn(s,t);
        vs.push(x,y,z);uv.push(a,b);colors.push(ao,ao,ao);
        let k=i+j*(U+1),l=k+U+1;
        if(i<U&&j<V)faces.push(...(flip?[k,l,k+1,l,l+1,k+1]:[k,k+1,l,l,k+1,l+1]))
      }
    }
    const g=new T.BufferGeometry();
    for(let [attr,ar,c] of [['position',vs,3],['uv',uv,2],['color',colors,3]])g.setAttribute(attr,new T.Float32BufferAttribute(ar,c));
    g.setIndex(faces);g.computeVertexNormals();return mesh(parent,g,mat)
  }
  function cnv(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
  function tex(c){let m=new T.CanvasTexture(c);m.encoding=T.sRGBEncoding;return m}
  // A small HDR-style studio reflected by gold, graphite and glass.
  const env=cnv(512,256),cx=env.getContext('2d');
  const grad=cx.createLinearGradient(0,0,0,256);
  ['#fff6ea','#6f615d','#392d29','#1a1619','#151313','#76563d','#e8b688'].forEach((col,i)=>grad.addColorStop(i/6,col));
  cx.fillStyle=grad;cx.fillRect(0,0,512,256);
  for(const [x,y,w,h,c] of [[38,50,16,85,'#fff8d2'],[226,0,33,105,'#fffff8'],[401,25,64,63,'#c1b09c'],[111,26,56,64,'#ffdeab'],[315,110,5,45,'#edefff'],[245,115,178,4,'#ffbd76']]){
    cx.fillStyle=c;cx.fillRect(x,y,w,h)
  }
  const map=tex(env);map.mapping=T.EquirectangularReflectionMapping;
  const std=(color,roughness=.65,metalness=0,extra={})=>new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness,metalness,...extra});
  const metal=(c,r=.26)=>std(c,r,.86,{envMap:map,envMapIntensity:c===0xe59c43?1.15:.6});
  const gold=metal(0xe59c43,.215), steel=metal(0x272324,.32), dark=std(0x161313,.52,.35),
        shoe=std(0xead9bd,.38,.06),sole=std(0x886955),led=new T.MeshBasicMaterial({color:0xe1ff45});
  const weft=cnv(256),wctx=weft.getContext('2d'),pixels=wctx.createImageData(256,256);
  let seed=38;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    seed=seed*16807%2147483647;
    const idx=(y*256+x)*4,pattern=sin(.785398*y)*cos(1.57*x)+.75*cos(1.57*x+sin(.785398*y));
    const f=231+9*pattern+(seed/2147483647-.5)*20;
    for(let k=0;k<3;k++)pixels.data[idx+k]=f;
    pixels.data[idx+3]=255
  }
  wctx.putImageData(pixels,0,0);
  function fabric(c,rx=3,ry=2,bump=.005){
    const m=tex(weft);m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(rx,ry);m.anisotropy=4;
    return std(c,.86,.01,{map:m,bumpMap:m,bumpScale:bump,vertexColors:true,side:T.DoubleSide})
  }
  const cream=fabric(0xe8c7a1,4,2.2),fold=fabric(0xe3bd91,3,1.4),
        pearl=fabric(0xf1d0ac,2.6,.9),coat=fabric(0x100f12),hem=fabric(0xcdab85,1,2),
        under=fabric(0xd9b793),edge=std(0xe1bf93,.72);
  const satin=std(0x111013,.86,.01);
  // Matte black silk, limiting diffuse specular bounce but retaining edge light.
  for(const fabric of [coat,satin]){
    fabric.onBeforeCompile=(sh)=>{sh.fragmentShader=sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );','gl_FragColor = vec4( outgoingLight*.46, diffuseColor.a );')};
    fabric.customProgramCacheKey=()=>'abaya-ink'
  }
  scene.add(new T.HemisphereLight(0xfff6ef,0xffca9c,.345));
  const light=(p,c,b)=>{let o=new T.DirectionalLight(c,b);o.position.set(...p);scene.add(o);o.target.position.set(0,2.5,0);scene.add(o.target);return o};
  const key=light([-4,8,5],0xffdab0,1.03);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-3.6,right:3.6,top:3.6,bottom:-3.6,near:.1,far:18});
  key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.013;key.shadow.bias=-.00025;
  light([3.8,4.9,4],0xf2ebff,.41);
  const rim=light([-3,6,-3.6],0xffa344,2.6);
  light([3,4,-4],0xffd5a1,1.09);
  const glowLamp=new T.PointLight(0xd6ff42,.05,3.9);scene.add(glowLamp);
  const glow=cnv(128),gc=glow.getContext('2d'),g=gc.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#f2ff97');g.addColorStop(.19,'#ddff4966');g.addColorStop(.56,'#d3ff3316');g.addColorStop(1,'#c9ff2800');gc.fillStyle=g;gc.fillRect(0,0,128,128);
  const glowtex=tex(glow);
  const halo=(parent,x,y,z,l)=>{
    let s=new T.Sprite(new T.SpriteMaterial({map:glowtex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    s.scale.set(l,l,1);s.position.set(x,y,z);parent.add(s);return s
  };
  const root=group(scene),body=group(root),chest=group(body,0,2.53),neck=group(chest,0, .29),head=group(neck,0,.98);
  // Full bell-shaped garment with an open front, a separate underdress and bound edges.
  function robe(u,v,base=false){
    const open=base?0:.23+.166*v+.06*cos(v*5),a=open+(tau-2*open)*u;
    const r=.47+.623*pow(v,1.38)+(base?-.104:0)+(.019+.053*v)*sin(10*a+2*v)+.02*cos(7*a-1.2*v);
    const h=2.58-(base?2.345:2.343)*v+.072*sin(5*a+v)*v**3;
    return [sin(a)*r,h,cos(a)*(.64*r+.095),(.51+.48*sin(v*2.4))*(.93+.08*sin(10*a+2*v))]
  }
  cloth(body,under,(u,v)=>robe(u,v,true),110,32,true);
  cloth(body,coat,robe,120,32,true);
  pipe(body,gold,u=>robe(u,1),.009,108);
  for(let i of [-1,1]){
    const seam=v=>robe(i>0?0:1,v);
    const lapel=(u,v)=>{const [x,y,z]=seam(v);return [x+i*u*(.112-.094*pow(v,.45)),y,z+.018-u*.025,.83]};
    cloth(body,hem,lapel,6,26,i>0);
    pipe(body,gold,v=>lapel(1,v),.009);
    pipe(body,gold,v=>robe(i>0?.102:.898,v),.005);
    const foot=group(root,i*.31,.112,.14);foot.rotation.y=i*.14;
    egg(foot,sole,[0,-.046,0],[.216,.069,.369]);
    egg(foot,shoe,[0,.045,.016],[.211,.134,.365]);
    egg(foot,edge,[0,.147,-.11],[.147,.23,.165]);
    pipe(foot,shoe,t=>[.185*cos(t*PI),.06+.132*sin(t*PI),.115],.026,20);
  }
  // Layered cowl. The folds hang at different angles and drop across one shoulder.
  egg(chest,std(0xceb391),[0,.157,0],[.636,.359,.53]);
  for(let k=0;k<4;k++){
    const fn=(u,v)=>{
      let a=u*tau,r=.49+.044*k+.046*sin(v*PI)+.066*(1-v),x=r*sin(a),z=.86*r*cos(a)-.037;
      let y=.395-k*.123+v*.252+x*(k===3?.16:k===1?.165:-.03)-.067*cos(a)+.02*sin(3*a+v);
      return [x,y,z,.61+.38*sin(v*PI)]
    };
    cloth(chest,k%2?pearl:fold,fn,64,10)
  }
  function tail(u,v){
    let y=.30-1.046*v+v**3*.45*abs(2*u-1),x=.185-.642*v+(u-.5)*(.75-.39*v);
    return [x,y,.62-.25*v+.131*sin(PI*v)-.21*x*x+.022*sin(u*PI*3+v*3),.85+.12*cos(u*PI*3+v*3)]
  }
  cloth(chest,cream,tail,26,24,true);
  for(let v of [1,.96,.945])pipe(chest,edge,u=>tail(u,v),.007);
  const brooch=group(chest,.345,.013,.636);
  egg(brooch,gold,[0,0,0],[.112,.112,.059]);egg(brooch,dark,[0,0,.04],[.087,.087,.041]);
  egg(brooch,led,[0,0,.072],[.048,.048,.026]);const pin=halo(brooch,0,0,.11,.41);
  // Scarf wraps back from an oval cutout. The upper and lower folds meet at the temples.
  egg(head,std(0xdcbb99),[0,0,-.01],[1.056,1.068,.865]);
  const hood=(u,v)=>{
    const a=tau*u,s=sin(a),c=cos(a),b=.793-2.35*v,rx=cos(b),q=exp(-v*9);
    let x=c*rx*1.10*(1+.055*s)+q*c*.05;
    let y=s*rx*1.09-q*.054+.012*cos(a*3);
    return [x,y,sin(b)*1.01-.045+.043*cos(3*a)*q,.86+.14*sin(v*2.9)]
  }
  cloth(head,cream,hood,86,36);
  function seam(u,v,layer){
    let a=tau*u,x=cos(a),y=sin(a),b=.555+.298*v+.125*layer+.045*x*(layer?1:-1);
    const r=cos(b),z=sin(b),k=.044*sin(v*PI);
    return [x*(r*(1.09+.055*y)+.057+k),y*(r*1.09+.017+k)-.051+.039*x*(layer?1:-1)*v*1.4,z*1.025-.048+k,.78+.21*sin(v*PI)]
  }
  for(let k=0;k<2;k++){
    cloth(head,k?fold:pearl,(s,t)=>seam(s,t,k),88,14);
    pipe(head,edge,u=>seam(u,.92,k),.009,92)
  }
  // The black display has optically curved edges. Its texture uses local flat xy coordinates.
  const F=cnv(512),ctx=F.getContext('2d'),faceTex=tex(F);
  faceTex.generateMipmaps=false;faceTex.minFilter=T.LinearFilter;
  const visor=new T.MeshBasicMaterial({map:faceTex,side:T.DoubleSide});
  const display=cloth(head,visor,(u,v)=>{
    let a=u*tau,b=1.54*v,r=sin(b),x=.88*r*cos(a),y=.858*r*sin(a);
    return [x,y-.046,.45+.53*cos(b),1,.5+x/2,.5+y/2]
  },80,28,true);
  display.castShadow=false;
  const glasses=group(head,0,-.105,1.015);
  for(let s of [-1,1]){
    const lens=group(glasses,s*.4,0,-.061);
    lens.rotation.y=.237*s;
    mesh(lens,new T.TorusGeometry(.341,.018,9,72),gold);
    egg(lens,gold,[s*.35,0,0],[.033,.027,.031]);
    pipe(head,gold,u=>[s*(.73+.32*sin(u*1.57)),-.106+.031*u,.87-.82*u],.015,28)
  }
  pipe(glasses,gold,u=>[(u-.5)*.14,.035*sin(u*PI),-.003],.017,14);
  const ear=group(head,-1.041,-.068,.04);ear.rotation.z=Math.PI*.5;
  for(const [rad,ht,y,mat] of [[.26,.13,-.032,steel],[.253,.036,.047,gold],[.224,.035,.068,dark],[.174,.017,.088,steel],[.059,.012,.1,gold]]){
    mesh(ear,new T.CylinderGeometry(rad,rad,ht,44),mat,0,y,0)
  }
  const mast=group(head,-1.047,.099,.045);
  pipe(mast,steel,u=>[-.107*u-.216*u*u,.85*u,.016*sin(u*PI)],.013,20);
  egg(mast,gold,[-.298,.80,0],[.037,.043,.037]);
  egg(mast,led,[-.325,.85,0],[.078,.078,.078]);
  const beacon=halo(mast,-.325,.85,.037,.68);
  // Two-bone sleeves with independently pivoting wrists, thumbs and finger joints.
  function buildArm(s){
    const shoulder=group(chest,s*.412,-.045,-.012);
    const elbow=group(shoulder,0,-.55),wrist=group(elbow,0,-.525,0);
    egg(shoulder,satin,[0,-.114,0],[.207,.293,.227]);
    const sleeve=(u,v)=>{let a=u*tau,r=.193+.035*v+.012*sin(6*a+v);return [r*sin(a),.032-.66*v,r*cos(a)]};
    cloth(shoulder,coat,sleeve,34,10,true);
    egg(elbow,satin,[0,0,0],[.209,.212,.222]);
    const cuff=(u,v)=>{let a=u*tau,r=.20+.082*v*v+.012*sin(5*a+v);return [r*sin(a),-.482*v,r*cos(a)]};
    cloth(elbow,coat,cuff,40,12,true);
    pipe(elbow,gold,u=>cuff(u,1),.012);
    pipe(elbow,gold,u=>cuff(u,.904),.004);
    mesh(elbow,new T.CylinderGeometry(.239,.275,.022,36),dark,0,-.473,0);
    egg(wrist,steel,[0,0,0],[.094,.119,.083]);
    egg(wrist,steel,[0,-.145,0],[.151,.166,.078]);
    const fingers=[];
    for(let j=0;j<4;j++){
      const k=j-1.5,g=group(wrist,k*.072,-.236+.012*abs(k));
      g.rotation.z=.122*k;
      egg(g,dark,[0,-.012,0],[.035,.048,.033]);
      egg(g,steel,[0,-.067,0],[.037,.078-.009*abs(k),.032]);
      const last=group(g,0,-.114+.008*abs(k));
      egg(last,steel,[0,-.054,0],[.033,.073-.009*abs(k),.032]);
      fingers.push([g,last])
    }
    const thumb=group(wrist,-s*.105,-.084,.011);thumb.rotation.z=-s*.72;
    egg(thumb,steel,[0,-.064,.01],[.052,.096,.05]);egg(thumb,steel,[0,-.163,.038],[.045,.077,.042]);
    return {shoulder,elbow,wrist,fingers,s}
  }
  const arms=[buildArm(-1),buildArm(1)];
  let lastFace='';
  function drawFace({x,y,blink,talk,mood,age,t}) {
    const winking=mood==='wink' && age<1.08,heart=mood==='love',wide=mood==='surprise',
          amused=mood==='laugh',quiet=mood==='calm'||mood==='tender',thinking=mood==='think';
    const squint=amused||mood==='proud'&&age<.82,shut=mood==='calm'&&age<1.3;
    const hash=[mood,Math.round(x*19),Math.round(y*22),Math.round(blink*20),Math.round(talk*10),winking,squint,shut,thinking?Math.floor(t*6):''].join('/');
    if(lastFace===hash)return;
    lastFace=hash;
    const c=ctx;
    let gl=c.createRadialGradient(255,250,68,255,255,241);
    gl.addColorStop(0,'#0e0d0d');gl.addColorStop(.57,'#100e0f');gl.addColorStop(.88,'#2e211b');gl.addColorStop(1,'#070609');
    c.fillStyle=gl;c.fillRect(0,0,512,512);
    let wash=c.createLinearGradient(0,0,0,300);
    wash.addColorStop(0,'#a5896b8a');wash.addColorStop(.56,'#ced6ff0e');wash.addColorStop(1,'#20365600');
    c.fillStyle=wash;c.fillRect(0,0,512,380);
    c.save();c.translate(x*16,y*10);c.rotate(-.12);
    gl=c.createLinearGradient(0,112,0,213);gl.addColorStop(0,'#fffaf294');gl.addColorStop(1,'#fffaf202');
    c.fillStyle=gl;c.fillRect(78,126,30,61);c.fillRect(111,126,40,61);
    c.fillStyle='#efebff22';c.beginPath();c.ellipse(351,188,35,11,.67,0,tau);c.fill();
    c.restore();
    c.fillStyle=c.strokeStyle='#d9ff3f';c.lineCap='round';c.lineJoin='round';c.shadowColor='#caff06';c.shadowBlur=18;
    function arc(x0,y0,x1,y1,x2,y2,w){
      c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(x1,y1,x2,y2);c.stroke()
    }
    for(const s of [-1,1]){
      const wink=winking&&s===1,eye=(1-blink);
      let X=256+s*97+x*20,Y=269+y*16+(mood==='curious'?s*7:0);
      c.save();c.translate(X,Y);
      if(heart){
        c.save();c.scale(1,.1+eye*.9);c.beginPath();c.moveTo(0,39);c.bezierCurveTo(-83,-17,-28,-62,0,-29);c.bezierCurveTo(28,-62,83,-17,0,39);c.fill();c.restore();
      }else if(squint||wink||shut){
        const sign=shut?-1:1;
        arc(-34,9*sign,0,-32*sign*eye,34,9*sign,13);
      }else{
        let H=wide?52:quiet?34:thinking?23:44, W=wide?28:21;
        c.save();c.scale(1,.065+.935*eye);
        c.beginPath();c.moveTo(0,-H+W);c.lineTo(0,H-W);c.lineWidth=2*W;c.stroke();
        c.fillStyle='#fbfff0';c.beginPath();c.arc(-6,-H+12,4.5,0,tau);c.fill();c.restore();
      }
      if(!heart){
        const lashY=wink||squint?5:shut?-6:-19*eye;
        for(let j=0;j<2;j++)arc(s*(wink||squint||shut?31:20),lashY+j*9,s*(37+j*2),lashY+8+j*8,s*(42+6*j),lashY-9+j*10,4.7);
      }
      if(mood==='tender'||thinking||mood==='curious'&&s===-1)arc(-24,-52-9*s,1,-67,21,-52+9*s,4.5);
      c.restore()
    }
    c.save();c.translate(256+x*8,352+y*6);
    if(thinking){
      for(let k=0;k<3;k++){c.beginPath();c.arc(15*(k-1),-5*sin(t*7-k*1.5),4,0,tau);c.fill()}
    }else if(wide){
      c.lineWidth=7;c.beginPath();c.ellipse(0,2,13+talk*3,15+talk*8,0,0,tau);c.stroke()
    }else{
      let width=quiet?21:amused?34:28,height=(mood==='tender'?10:17)+talk*6,open=amused?21:talk*18;
      c.lineWidth=7.2;c.beginPath();c.moveTo(-width,-5);
      c.quadraticCurveTo(1,height-open*.62,width,winking?-11:-5);
      c.quadraticCurveTo(0,height+open*1.56,-width,-5);c.stroke()
    }
    c.restore();c.shadowBlur=0;
    c.fillStyle='#16192213';for(let j=60;j<450;j+=3)c.fillRect(0,j,512,.7);
    faceTex.needsUpdate=true
  }
  // Project the moving joints, so fingertip targets stay attached when she leans.
  function targets(){
    const point=(node,a=0,b=0,c=0)=>{
      const p=vec(a,b,c).applyMatrix4(node.matrixWorld).project(camera);
      return [(1+p.x)*.5,(1-p.y)*.5]
    };
    return {antenna:point(beacon),heart:point(pin),left:point(glasses,-.38),right:point(glasses,.38),palm:point(arms[1].wrist,0,-.207,0)}
  }
  let ww=0,hh=0,angle=.05,tilt=0,bend=0,wx=0,both=0,attention=0,lastTime=0;
  function frame(state){
    let {t,x,y,age,mood,gesture,talk,reduce,score,play}=state;
    let W=stage.clientWidth||1,H=stage.clientHeight||1;
    if(W!==ww||H!==hh){
      ww=W;hh=H;const factor=min(2,max(1.23,devicePixelRatio),1010/max(W,H));
      renderer.setSize(Math.max(1,W*factor|0),Math.max(1,H*factor|0),false);
      camera.aspect=W/H;
      camera.position.set(0,2.9,13.07*max(1,.67/camera.aspect));
      camera.lookAt(0,2.45,0);camera.updateProjectionMatrix()
    }
    let dt=min(.08,max(0,t-lastTime));lastTime=t;
    const blend=h=>reduce?1:1-exp(-dt*h),ease=(a,b,k)=>a+(b-a)*blend(k);
    const breathe=reduce?0:sin(2.47*t), chatter=reduce?0:talk;
    const dance=!reduce&&gesture==='dance'&&age<2.25?sin(age*10.5)*sin(PI*age/2.25):0;
    let waving=gesture==='wave'&&age<1.87,cheer=(gesture==='win'&&age<1.46)||(gesture==='dance'&&age<2.16);
    wx=ease(wx,waving||gesture==='bye'||gesture==='five'?1:0,9);
    both=ease(both,cheer?1:0,10);
    attention=ease(attention,mood==='think'||mood==='tender'||mood==='curious'?1:0,5);
    const beat=reduce?0:age<1.1?sin(min(1,age/.48)*PI)*exp(-1.55*age):0;
    let jump=0;
    if(!reduce&&(gesture==='win'||gesture==='jump'||mood==='surprise')){
      const f=min(1,age/.58);
      jump=(gesture==='win'?.27:.136)*4*f*(1-f)
    }
    let lean=mood==='curious'?.155:mood==='wink'?-.17:mood==='think'?-.14:mood==='tender'?.14:mood==='love'?.11:.106;
    angle=ease(angle,.10+.285*x+(reduce?0:.021*sin(1.42*t)),9);
    tilt=ease(tilt,lean-.131*x+(reduce?0:.022*sin(t*2.36)+beat*.085),7);
    bend=ease(bend,(angle-.086)*.36-tilt*.5+(reduce?0:.095*sin(t*3.3)+beat*.47),5);
    const bob=mood==='laugh'&&age<1.55&&!reduce?sin(19*age)*.04:0;
    root.position.y=jump;
    root.rotation.y=.058*dance;
    body.rotation.y=angle*.38+dance*.44;body.rotation.z=.058*dance;
    chest.position.y=2.53+breathe*.017+bob*.62;
    neck.rotation.order='YXZ';neck.rotation.set(.175*y+.01+.069*attention+.012*breathe+.064*chatter+beat*.092,angle,tilt-.152*dance);
    mast.rotation.z=bend*.74+.147*dance-(cheer&&!reduce?.20*sin(t*19):0);
    beacon.scale.setScalar(.58+.11*breathe+.26*chatter+(play?.09*score:0));
    pin.scale.setScalar(.36+.26*chatter+.3*beat);
    rim.intensity=2.9+.2*breathe+.98*beat;
    glowLamp.position.set(x*2.2,2.5-y*1.6,1.9);glowLamp.intensity=play?.31:.042+.28*beat;
    for(const {s,shoulder,elbow,wrist,fingers} of arms){
      let wave=s===1?wx:0, up=wave+both*(1-wave)*(1-.32*max(0,s*dance));
      let wag=reduce||gesture==="five"?0:wave*(age<2.26?sin(12.8*age)*.225:0),rest=.345+breathe*.034;
      shoulder.rotation.z=s*(rest+.095*attention+(1.12*up)+both*.096+beat*.12);
      shoulder.rotation.x=-.17-.26*up-.15*attention;
      elbow.rotation.z=s*(.085+up*.976+wag*.5);
      elbow.rotation.x=-.17-.32*up-.175*attention;
      wrist.rotation.z=s*(.027+.57*up+wag);
      wrist.rotation.y=s*(-1.26+1.48*up);
      fingers.forEach(([a,b],i)=>{a.rotation.x=.32-.25*up+wag*.37;b.rotation.x=.41-.31*up+.035*i})
    }
    drawFace(state);renderer.render(scene,camera)
  }
  stage.append(surface);return {frame,canvas:surface,targets}
}

/* Zaábit's five notes form one D major pentatonic phrase. All sound is local. */
function makeZaSound() {
  let ctx, output, bell, voice, enabled = false, turn = 0;
  const playing = new Set();
  const recent = new Map();
  const notes = [293.665, 329.628, 369.994, 440, 493.883, 587.33, 659.255, 739.989];
  const gaps = { tap: .095, wink: .15, think: .4, speak: .24, catch: .025 };

  function resume() {
    if (ctx.state === 'running') return;
    if (typeof ctx.resume !== 'function') throw new Error('Audio unavailable');
    const result = ctx.resume();
    if (result && result.catch) result.catch(stop);
  }

  function enable(on) {
    if (!on) { enabled = false; stop(); return true; }
    try {
      if (!ctx || ctx.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return false;
        const ac = new Audio();
        try {
          // Soft upper partials add body even on small phone speakers.
          const wave = parts => ac.createPeriodicWave(
            new Float32Array(parts.length), new Float32Array(parts)
          );
          bell = wave([0, 1, .23, .066, .027]);
          voice = wave([0, 1, .41, .24, .08, .035, .013]);
          output = ac.createGain();
          output.gain.value = .68;
          output.connect(ac.destination);
          ctx = ac;
          recent.clear();
        } catch (error) {
          if (ac.close) ac.close();
          throw error;
        }
      }
      resume();
      enabled = true;
      return true;
    } catch (_) {
      enabled = false;
      return false;
    }
  }

  function fade(group) {
    if (!playing.delete(group)) return;
    const now = ctx.currentTime;
    group.bus.gain.setTargetAtTime(0, now, .006);
    for (const osc of group.oscs) osc.stop(now + .035);
  }

  function stop() {
    for (const group of playing) fade(group);
    recent.clear();
  }

  function cue(name, value) {
    if (!enabled || !ctx || ctx.state === 'closed') return;
    if (ctx.state !== 'running') {
      // Never queue a conversation for later playback while the page is hidden.
      if (document.hidden || (navigator.userActivation && !navigator.userActivation.isActive)) return;
      try { resume(); } catch (_) { return; }
    }
    const now = ctx.currentTime;
    if (recent.has(name) && now - recent.get(name) < (gaps[name] || .12)) return;
    const vocal = name === 'speak' || name === 'think';
    const soft = vocal || name === 'tap' || name === 'wink';
    const end = name === 'win' || name === 'bye';
    if (soft && ['win', 'bye', 'hello'].some(k => now - recent.get(k) < .36)) return;
    if (vocal && now - recent.get('ask') < .17) return;
    const t = now + .006;
    const events = [];
    // Index, entrance, duration, amplitude. The final catch can ring under the win chord.
    function note(index, offset = 0, length = .48, gain = .095) {
      events.push({ f: notes[index], offset, length, gain });
    }
    function syllable(from, peak, to, offset, length, gain = .072) {
      events.push({ f: from, peak, to, offset, length, gain });
    }

    switch (name) {
      case 'catch':
        note(Math.max(0, Math.min(4, Math.round(Number(value) || 1) - 1)), 0, .44, .125);
        break;
      case 'win':
        note(3, .065, .54, .065); note(5, .14, .79, .093);
        note(7, .26, .65, .067); note(0, .26, .88, .067);
        break;
      case 'start':
        note(0, 0, .4); note(2, .085, .37, .074); note(3, .17, .42, .072);
        break;
      case 'hello':
        note(0, 0, .55, .065);
        syllable(315, 381, 368, .018, .13);
        syllable(417, 517, 491, .153, .215);
        break;
      case 'bye':
        syllable(447, 496, 417, 0, .164);
        syllable(372, 388, 291, .185, .236);
        note(0, .32, .73, .06); note(3, .35, .58, .046);
        break;
      case 'tap':
        note(turn++ % 2 ? 2 : 3, 0, .16, .074);
        break;
      case 'ask':
        note(1, 0, .26, .067); note(4, .09, .32, .056);
        break;
      case 'wink':
        syllable(442, 588, 528, 0, .13, .063);
        break;
      case 'love':
        note(0, 0, .72, .073); note(3, .065, .64, .068);
        note(6, .17, .69, .046);
        break;
      case 'think':
        syllable(290, 335, 311, 0, .175, .049);
        syllable(310, 370, 378, .235, .13, .043);
        break;
      case 'speak': {
        const gentle = /calm|soft|sad|kind|meh|gentle|tender|comfort|sleep/i.test(value);
        const bright = /surprise|wow|excited|omg|joy|proud|laugh/i.test(value);
        const f = gentle ? notes[0] : bright ? notes[2] : notes[1];
        const lift = bright ? 1.52 : gentle ? 1.13 : turn++ % 2 ? 1.24 : 1.35;
        syllable(f * .97, f * 1.12, f * 1.06, 0, .109, .056);
        syllable(f * 1.05, f * lift, f * (gentle ? .89 : lift * .91), .121, gentle ? .22 : .163, .06);
        break;
      }
      default: return;
    }

    recent.set(name, now);
    for (const g of playing) {
      if (name === 'bye' || name === 'start' || (end && g.name !== 'catch') ||
          (g.vocal && name !== 'tap') || (g.name === name && name !== 'catch')) fade(g);
    }
    while (playing.size >= 4) fade(playing.values().next().value);
    const group = { name, vocal, bus: ctx.createGain(), oscs: new Set() };
    group.bus.connect(output);
    playing.add(group);
    for (const { f, peak, to, offset, length, gain } of events) {
      const start = t + offset, finish = start + length;
      const osc = ctx.createOscillator(), env = ctx.createGain();
      osc.setPeriodicWave(peak ? voice : bell);
      osc.frequency.setValueAtTime(f, start);
      if (peak) {
        osc.frequency.exponentialRampToValueAtTime(peak, start + length * .45);
        osc.frequency.exponentialRampToValueAtTime(to, finish);
      }
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(gain, start + (peak ? .024 : .011));
      if (peak) env.gain.linearRampToValueAtTime(gain * .68, start + length * .67);
      else env.gain.exponentialRampToValueAtTime(gain * .21, start + length * .4);
      env.gain.exponentialRampToValueAtTime(.00005, finish);
      osc.connect(env); env.connect(group.bus);
      group.oscs.add(osc);
      osc.onended = () => {
        osc.disconnect(); env.disconnect(); group.oscs.delete(osc);
        if (!group.oscs.size) { group.bus.disconnect(); playing.delete(group); }
      };
      osc.start(start); osc.stop(finish + .01);
    }
  }

  return { enable, cue, stop };
}

// Keep one memory object in the page. No transcript, storage, or network.
function zaReply(input, memory = {}) {
  const raw = String(input || '').trim().slice(0, 420).normalize('NFC');
  const key = raw.toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670'’]/gu, '')
    .replace(/[^a-z0-9\u0621-\u063a\u0641-\u064a]+/gu, ' ').trim();
  const ar = /[\u0621-\u064a]/u.test(key);
  const offered = memory.next;
  delete memory.next;

  // Cycle short replies independently, so a repeated question gets a fresh answer.
  function pick(id, lines) {
    const turns = memory.turns || (memory.turns = {});
    const n = turns[id] || 0;
    turns[id] = (n + 1) % lines.length;
    return lines[n];
  }
  function say(text, mood, first, second) {
    const reply = {text, mood};
    if (first) {
      reply.follow = second ? [first, second] : [first];
      memory.next = first;
    }
    return reply;
  }
  const play = 'Play a game', joke = 'Tell me a joke', chat = 'Ask Zaábit';
  const name = memory.name ? ', ' + memory.name : '';
  const arabicName = memory.name ? ' يا ' + memory.name : '';

  if (/\b(?:forget my name|dont (?:remember|use) my name|stop calling me)\b|انس اسمي/.test(key)) {
    delete memory.name;
    return say(ar ? 'حاضر، نسيت الاسم.' : 'Done. I’ve forgotten your name.', 'calm');
  }
  if (/\b(?:whats my name|what is my name|whats my nickname|remember my name|know my name|who am i)\b|(?:ما|شو|ايش|وش) اسمي|تذكر اسمي/.test(key)) {
    if (memory.name) return say(ar ? 'اسمك ' + memory.name + '!' : 'You asked me to call you ' + memory.name + '.', 'smile');
    return say(ar ? 'ما عرفت اسمك بعد. يكفيني لقب تحبه.' : 'You haven’t told me yet. A nickname works too, if you like.', 'curious');
  }
  // Only an explicit introduction can supply a name. Never echo arbitrary messages.
  const intro = raw.match(/^(?:(?:hey|hi|hello|مرحبا|هلا)[ ,،!]+)?(?:my name is|(?:please )?call me|اسمي|ناديني)\s+(.+)$/iu);
  if (intro) {
    const candidate = intro[1].split(/[,،!?.؟]|\s+(?:and|please|و(?:انا|أنا))\s*/iu)[0].trim();
    const inArabic = /^(?:اسمي|ناديني|هلا|مرحبا)/u.test(raw);
    if (candidate.length <= 28 && /^[\p{L}][\p{L}\p{M}'’-]*(?: [\p{L}][\p{L}\p{M}'’-]*){0,2}$/u.test(candidate)) {
      memory.name = candidate;
      return inArabic ? say('يا هلا يا ' + candidate + '! أنا زابت، نلعب؟', 'smile', 'نلعب', 'نكتة')
        : say('Nice to meet you, ' + candidate + '! I’m Zaábit. Fancy a game?', 'smile', play, 'How are you?');
    }
    return say(inArabic ? 'ممكن تقول لي اسمك المختصر؟' : 'Try “Call me” and a short nickname. Or we can skip names.', 'curious');
  }

  if (/\b(?:bye+|goodbye|good bye|see (?:you|ya|u)|gotta go|have to go|good ?night|take care|later zaabit)\b|مع السلامة|باي|الي اللقاء|تصبحين علي خير/.test(key) || raw.includes('👋') && memory.met && !key) {
    const closing = ar ? 'مع السلامة' + arabicName + '، فرحت بزيارتك. نوّرت المكان!'
      : /good ?night/.test(key) ? 'Sleep well' + name + '. I’ll turn the glow down low.'
      : memory.parting || pick('bye', ['Take care' + name + '. I’m glad you stopped by.', 'Bye' + name + '! I’ll keep the little green light on for you.']);
    delete memory.parting;
    return {text:closing, mood:'love', bye:true};
  }
  if (offered && /^(?:yes|yep|sure|yes please|please|okay|ok|go on|go ahead|why not|tell me|yeah|اي|ايوه|نعم|اكيد|تمام)$/.test(key)) {
    return zaReply(offered, memory);
  }
  if (/^(?:no|no thanks|no thank you|nah|not now|لا|لا شكرا)$/.test(key)) {
    return ar ? say('ولا يهمك، خذ راحتك.', 'calm') : say('Of course. We can just hang out a minute.', 'calm');
  }
  if (/^(?:back|go back|home|menu|main menu|back to happy spot|happy spot|رجوع|القائمة|الرئيسية)$/.test(key)) {
    return {text:ar ? 'رجعنا!' : 'Back to Happy Spot!', mood:'smile', action:'home'};
  }
  if (/^(?:ask za+bit|ask me|ask a question|can i ask you (?:a question|something)|questions|show me (?:the )?questions|اسئلة|اسال زابت)$/.test(key)) {
    return {text:ar ? 'وش في بالك؟' : 'What’s on your mind?', mood:'curious', action:'questions'};
  }
  if (/^(?:(?:can we|can you|shall we|lets|i (?:wanna|want to)|please|can i) )?(?:play(?: (?:a game(?: with me)?|with me|again|the game|catch the glow))?|game|catch the glow|catch the dot|lets go|نلعب|العب|لعبة|يلا نلعب)(?: please)?$/.test(key)) {
    memory.parting = ar ? 'مع السلامة، نلعب مرة ثانية قريب!' : 'Bye' + name + '! Let’s chase a few more lights next time.';
    return {text:ar ? 'يلا نلعب!' : 'On your mark, get set… glow!', mood:'laugh', action:'play'};
  }

  if (ar) {
    if (/حزين|زعلان|تعبان|متضايق|وحيد|طفشان|مرهق/.test(key)) {
      memory.parting = 'مع السلامة، أتمنى تكون بقية يومك أخفّ عليك.';
      return say('مو لازم تنجز كل شيء اليوم. ودّك نلعب شوي؟', 'tender', 'نلعب', 'نكتة');
    }
    if (/نكتة|ضحك|نكت/.test(key)) return say('ليش الروبوت أخذ إجازة؟ عشان يفصل شوي!', 'laugh', 'نلعب');
    if (/كيفك|كيف حال|شلون/.test(key)) return say('بخير، زاد نوري يوم جيت. كيف يومك؟', 'smile', 'مبسوط', 'تعبان');
    if (/مبسوط|سعيد|فرحان|احبك/.test(key)) return say('يا سلام! حتى لمبتي تبتسم الحين.', 'love', 'نلعب');
    if (/شكرا|مشكور|تسلم/.test(key)) return say('العفو، نوّرت المكان!', 'love', 'مع السلامة');
    if (/محمد|صمم|صنع|قصتك|القصة/.test(key)) return say('محمد صمّم لي هالمكان. بدأت حكايتنا بمصباح يومض في شارع هادئ.', 'proud', 'نلعب');
    if (/سلام|مرحبا|اهلا|هلا|صباح|مساء|من انت|اسمك/.test(key)) return say('يا هلا' + arabicName + '! أنا زابت، روبوتة صغيرة تحبّ النور. نلعب؟', 'smile', 'نلعب', 'نكتة');
    return say('ما فهمت قصدك تمامًا. جرّب تسألني عن قصتي.', 'curious', 'قصتك', 'نكتة');
  }

  if (/\b(?:who (?:made|created|built|designed|invented|coded) you|your (?:creator|maker)|muha+m+e?d|mohamm?ad|muhammad|founder)\b/.test(key)) {
    return say('Muhamed made me. He gave me a whole playground and one very ticklish antenna.', 'proud', 'What’s ft. studeo?', 'Tell me your story');
  }
  if (/\b(?:real|human|ai|chatgpt|alive|robot|bot|what should i call you|who are you|(?:who|what) is za+bit|what are you|your name|boy or girl|a girl|are you a boy)\b/.test(key)) {
    return say('I’m Zaábit, the robot girl at ft. studeo. I have a few written replies and a game to share.', 'smile', 'What do you like?', play);
  }
  if (/\b(?:how old|your age|birthday)\b/.test(key)) {
    return say('I count my age in games played. I lost count when I started chasing the dot.', 'wink', play, 'Which dot?');
  }
  if (/\b(?:first step|tiny step|one small step|give me a task|where do i start)\b/.test(key)) {
    return say('Finish this sentence on paper. “I’d love to make ___ for ___.” That’s your first draft.', 'proud', 'What if it flops?', 'Thanks');
  }
  if (/\b(?:pep talk|motivat\w*|inspir\w*|encourag\w*|confidence|believe in me|cheer me up|behind|not good enough|scared|nervous|overthinking|worried|anxious)\b/.test(key)) {
    memory.parting = 'Bye' + name + '. I’m cheering for you, especially on the quiet days.';
    return say(pick('lift', [
      'Think of something you can do today that used to scare you. Give yourself credit for that.',
      'You’re allowed to be nervous and start anyway. Want a tiny first step?'
    ]), 'tender', 'Give me a first step', joke);
  }
  if (/\b(?:stuck|blocked|no ideas|flop\w*|failed|failure|give up|cant start|cant do it|lost)\b/.test(key)) {
    memory.parting = 'Take care' + name + '. I hope you give that idea another little chance.';
    return say('What if you made a tiny version just for yourself? No audience, no pressure.', 'curious', 'Give me a first step', 'A pep talk');
  }
  if (/\b(?:tired|weary|sleepy|drained|burnt? out|burnout|busy|stressed|overwhelmed|exhausted)\b/.test(key)) {
    memory.parting = 'Take it easy' + name + '. I hope you get a proper break today.';
    return say('Sounds like a long day. Even my little light gets to blink off for a while.', 'calm', 'A quiet minute', joke);
  }
  if (/\b(?:sad|unhappy|depressed|cry\w*|lonely|alone|hurt|rough day|bad day|not (?:happy|great|fine|good|ok|okay)|feeling (?:low|down)|upset|angry|mad|heartbroken|miss someone|awful|terrible|miserable)\b/.test(key) || /[😢😭💔😔]/u.test(raw)) {
    memory.parting = 'I’m glad you came by' + name + '. I hope the rest of today feels a little kinder.';
    return say('I’m sorry it’s been hard' + name + '. Want a quiet minute together?', 'tender', 'A quiet minute', 'A pep talk');
  }
  if (/\b(?:quiet|silence|rest|a break|relax|slow down)\b/.test(key)) {
    return say('Let’s sit by the little light a while. There’s nothing you have to do here.', 'calm', 'Thanks', 'Bye');
  }
  if (/\b(?:colour|color)\b/.test(key)) {
    return say('Electric lime. The little light on my head gives it away, doesn’t it?', 'wink', 'Which dot?', play);
  }
  if (/\b(?:happy|excited|amazing|great|thrilled|proud|i won|i did it|i made it|good day|im good|im fine|doing well)\b/.test(key)) {
    memory.parting = 'Bye' + name + '! Take some of that glow with you.';
    return say('That calls for my tiny victory dance. It’s mostly antenna.', 'proud', 'Dance!', play);
  }
  if (/\b(?:how (?:are|r) (?:you|u)|hows (?:it going|your day)|how do you feel|whats up|sup)\b/.test(key)) {
    return say(pick('how', ['All lit up! How’s your day going?', 'My antenna’s a bit wonky, but I’m smiling. How about you?']), 'smile', 'I’m excited', 'I’m tired');
  }
  if (/\b(?:jokes?|funny|laugh|another one|one more|pun|make me smile)\b/.test(key)) {
    return say(pick('joke', [
      'Why did the full stop leave the sentence? It wanted to make a point.',
      'I told my lamp to lighten up. Now I can’t see a thing.',
      'Why did the two fonts break up? One needed a little more space.',
      'I tried to write a joke about a broken pencil. It was pointless.'
    ]), 'laugh', 'Another joke', play);
  }
  if (/\b(?:hobb\w+|favou?rite|what do you (?:love|like|do)|fun|music|sing|bored|boredom)\b/.test(key)) {
    return say('I collect little lights and turn them into tunes. Want to play? Switch on sound to hear the notes.', 'wink', play, joke);
  }
  if (/\b(?:story|lumen|lamp|light|street|where (?:do you live|are you from))\b/.test(key)) {
    return say('It started with one blinking streetlamp. When the street went dark, a lime dot found its way home.', 'calm', 'Which dot?', 'Who made you?');
  }
  if (/\b(?:dot|glow|lime|green|antenna)\b/.test(key)) {
    return say('See the dot after “ft”? I borrow it when we play. I always put it back. Mostly.', 'wink', play, 'Tell me your story');
  }
  if (/\b(?:ft|studeo|studio|brand|website|web design|logo|portfolio)\b/.test(key)) {
    return say('ft. studeo is where Muhamed makes websites, brand identities and little surprises like me.', 'proud', 'Tell me your story', 'Which dot?');
  }
  if (/\b(?:thank\w*|thx|ty|cheers|appreciate)\b/.test(key)) {
    return say(pick('thanks', ['Anytime' + name + '. Thanks for spending a little of your day with me.', 'You’re welcome. You just made my antenna wiggle.']), 'love', 'Bye', play);
  }
  if (/\b(?:love you|luv u|(?:like|love) me|cute|beautiful|sweet|adorable|friend\w*|pretty|nice to meet|hug)\b/.test(key) || /[❤💕💚🥰]/u.test(raw)) {
    return say('That’s sweet of you. Sending a tiny green heart right back. 💚', 'love', joke, play);
  }
  if (/\b(?:dance|wink|lol|haha\w*|hehe\w*|tickle|boop|high five|wow|cool)\b/.test(key) || /[😆😂🤣]/u.test(raw)) {
    return say(pick('banter', ['Boop! My antenna’s doing the cha-cha.', 'You caught me practising my victory dance.']), 'wink', play, joke);
  }
  if (/\b(?:hi+|hello+|he+y+|hiya|yo|hola|salaam|salam|good (?:morning|afternoon|evening))\b/.test(key) || /^(?:za+bit|zabit)$/.test(key) || raw.includes('👋')) {
    memory.met = true;
    const greeting = pick('hello', ['Hey' + name + '! I’m Zaábit. What’s the mood today?', 'Oh, hey again' + name + '! Fancy a little game?']);
    return say(greeting, 'smile', memory.turns.hello ? 'I’m excited' : play, 'I’m tired');
  }
  const fallback = pick('fallback', [
    'I missed that one. I know a few jokes and the story behind our little light.',
    'My replies are limited. Want to try one of my questions together?',
    'I don’t know that one yet. I do know a very good game with a lime dot.'
  ]);
  return say(fallback, 'curious', [play, joke, chat][memory.turns.fallback], 'Tell me your story');
}

/* All drawing uses the 1070 × 1470 artwork's own coordinates. */
function zaFallback(stage, imgSrc) {
  const ns = 'http://www.w3.org/2000/svg';
  const id = 'zled' + (zaFallback.serial = (zaFallback.serial || 0) + 1);
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox','0 0 1070 1470');
  svg.setAttribute('preserveAspectRatio','xMidYMid meet');
  svg.setAttribute('aria-hidden','true');
  svg.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none';
  svg.innerHTML = `
    <defs>
      <radialGradient id="${id}a">
        <stop stop-color="#effb04" stop-opacity=".44"/>
        <stop offset=".53" stop-color="#effb04" stop-opacity=".16"/>
        <stop offset="1" stop-color="#effb04" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${id}b" x1="0" y1="0" x2=".3" y2="1">
        <stop stop-color="#fcff88"/><stop offset=".24" stop-color="#effe29"/>
        <stop offset="1" stop-color="#d9f300"/>
      </linearGradient>
    </defs>
    <image width="1070" height="1470"/>
    <g transform="translate(550 319) rotate(-15)" stroke-linecap="round" stroke-linejoin="round">
      <!-- Only dim the three painted LED strokes, leaving the rims, bridge and lashes exposed. -->
      <rect x="-102" y="-38" width="61" height="101" rx="28" fill="#181601"/>
      <path d="M65 18 Q101 -19 136 11" stroke="#171301" stroke-width="23" fill="none"/>
      <path d="M-26 72 Q4 74 34 69 Q33 118 1 119 Q-26 118 -26 72Z" stroke="#161001" stroke-width="5" fill="#161001"/>
      <g data-led="left"></g><g data-led="right"></g>
      <g transform="translate(4 93) rotate(-4)">
        <ellipse rx="46" ry="35" fill="url(#${id}a)" opacity=".68"/>
        <path data-led="mouth" stroke="#e8f817" stroke-width="6.5" fill="#151001"/>
        <path data-led="lip" fill="none" stroke="#f4ff48" stroke-width="6.5"/>
      </g>
    </g>`;
  svg.querySelector('image').setAttribute('href',imgSrc);
  const led = name => svg.querySelector('[data-led="'+name+'"]');
  const mouth=led('mouth'), lip=led('lip');
  const fix=n=>Math.round(n*10)/10;
  const clamp=(n,min=0)=>Math.min(1,Math.max(min,Number(n)||0));
  const mix=(from,to,k)=>fix(from+(to-from)*k);
  function eye(side) {
    const el=led(side);
    el.innerHTML=`<ellipse rx="52" ry="66" opacity=".8" fill="url(#${id}a)"/>
      <path fill="url(#${id}b)" stroke="#eff91b" stroke-width="2.8"/>
      <path fill="#faffc1" opacity=".86"/>`;
    const [glow,pupil,glint]=el.children;
    const right=side==='right';
    return function draw(mood,blink,gx,gy) {
      const shut=mood==='laugh'||mood==='calm'||(right&&mood==='wink');
      const amount=shut?1:blink;
      const width=mood==='surprise'?24:mood==='tender'?16:18;
      const height=({surprise:46,tender:33,proud:31,think:right?23:34,curious:right?44:32})[mood]||41;
      const lean=mood==='curious'?(right?-7:5):mood==='think'?(right?5:-3):0;
      const x=fix((right?101:-73)+gx*(1-amount)*10);
      const y=fix(11+lean+gy*(1-amount)*7);
      el.setAttribute('transform','translate('+x+' '+y+')');
      const w=mix(width,31,amount), h=mix(height,5,amount);
      const bow=fix(amount*(mood==='calm'?-10:13));
      const end=fix(bow*.62), mid=fix(-bow), k=fix(h*.6);
      const heart=mood==='love'&&blink<.35;
      const shape=heart?'M0 26 C-47 -5 -20 -37 0 -17 C20 -37 47 -5 0 26Z':
        'M-'+w+' '+end+' C-'+w+' '+(end-k)+' -'+w+' '+(mid-h)+' 0 '+(mid-h)+
        ' C'+w+' '+(mid-h)+' '+w+' '+(end-k)+' '+w+' '+end+
        ' C'+w+' '+(end+k)+' '+w+' '+(mid+h)+' 0 '+(mid+h)+
        ' C-'+w+' '+(mid+h)+' -'+w+' '+(end+k)+' -'+w+' '+end+'Z';
      pupil.setAttribute('d',shape);
      glow.setAttribute('ry',h+25);
      glint.setAttribute('d',amount>.32||heart?'':'M-12 '+(-h+14)+' q5 -13 13 -9 q-8 3 -13 9Z');
    };
  }
  const left=eye('left'),right=eye('right');
  let previous='';
  function frame(state={}) {
    const mood=state.mood||'smile',blink=fix(clamp(state.blink)),talk=fix(clamp(state.talk));
    const x=fix(clamp(state.x,-1)),y=fix(clamp(state.y,-1));
    const key=[mood,blink,talk,x,y].join('/');
    if(key===previous)return;
    previous=key;
    left(mood,blink,x,y);
    right(mood,blink,x,y);
    const round=mood==='surprise', quiet=mood==='calm'||mood==='think';
    const w=round?15:quiet?19:mood==='laugh'?30:27;
    const top=round?-17:quiet?1:mood==='laugh'?-12:fix(-6-talk*7);
    const bottom=round?16:quiet?7:22;
    const upper=round?-23:quiet?11:fix((mood==='laugh'?0:9)-talk*6);
    const edge=round?0:top;
    const line='M-'+w+' '+edge+' Q0 '+upper+' '+w+' '+edge;
    mouth.setAttribute('d',line+' C'+w+' '+(bottom+13)+' -'+w+' '+(bottom+13)+' -'+w+' '+edge+'Z');
    lip.setAttribute('d',line);
    mouth.setAttribute('opacity',quiet&&talk<.2?0:1);
    const sy=round?.85+talk*.15:quiet?.6+talk*.34:.82+talk*.16;
    const scale='scale(1 '+fix(sy)+')';
    mouth.setAttribute('transform',scale);lip.setAttribute('transform',scale);
  }
  stage.append(svg);
  frame();
  return {frame};
}

(function initHappySpot(){
  const $=id=>document.getElementById(id), room=$('zRoom'), arena=$('arena'),stage=$('zStage'), buddy=$('buddy'), spark=$('spark'),lights=$('lights');
  const voice=$('voice'), choices=$('choices'),form=$('zWrite'),input=$('zInput'),bye=$('zBye'),back=$('zBack'),sound=$('zSound');
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),audio=makeZaSound(),memory={};
  const state={t:0,x:0,y:0,talk:0,mood:'smile',blink:0,age:0,gesture:'rest',score:0,play:false,reduce:motion.matches};
  const still=()=>motion.matches,now=()=>performance.now()/1000;
  let goalX=0,goalY=0,tracking=0,blinkAt=0,typingUntil=0,blinkAgain=false,model=null;
  let animation=0,previous=0,start=0,current='smile',gesture='rest',talkTime=0,waitForReply=0,hitAt=0;
  let page='',taps=0,visits=0,prior=null,source=null,spot=-1,score=0,talking=false;
  const icons={
    glow:'<path d="M10 3Q10 12 1 12Q10 12 10 21Q10 12 19 12Q10 12 10 3Z" fill="currentColor"/><path d="M19 2v6m-3-3h6"/>',
    chat:'<path d="M21 11a9 8 0 0 1-9 8q-1.7 0-3.3-.5L3 21l1.3-5.8A8 8 0 0 1 3 11a9 8 0 1 1 18 0Z"/><path d="M8 10h8m-8 3h5"/>',
    arrow:'<path d="M5 19 18 6M6 6h12v12"/>',
    repeat:'<path d="M3 11A9 9 0 1 1 5 18M3 4v7h7"/>',
    love:'<path d="M12 21C9 18 2 14 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 6-7 10-10 13Z"/>'
  };
  const icon=(key,cls='')=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="'+cls+'">'+icons[key]+'</svg>';
  const clamp=x=>Math.max(-1,Math.min(1,x));
  function moveTo(x,y,duration){
    goalX=clamp(x);goalY=clamp(y);tracking=now()+duration;
    arena.style.setProperty('--zzx',50+goalX*33+'%');arena.style.setProperty('--zzy',50+goalY*33+'%');
  }
  const palm=document.createElement('i');palm.className='zPalm';palm.hidden=true;buddy.append(palm);
  function targets(){
    if(model.targets)return model.targets();
    const s=Math.min(buddy.clientWidth/1070,buddy.clientHeight/1470),pt=(x,y)=>[.5+(x-535)*s/buddy.clientWidth,.5+(y-735)*s/buddy.clientHeight];
    return {antenna:pt(220,104),heart:pt(639,536),left:pt(457,345),right:pt(654,291),palm:pt(787,396)}
  }
  function useFallback(){
    stage.replaceChildren();model=zaFallback(stage,ZA_WAVE);
    room.dataset.renderer='svg';
  }
  function build(){
    if(model)return;
    try{
      if(!window.THREE)return useFallback();
      model=makeZaModel(stage,window.THREE);
      room.dataset.renderer='webgl';
      model.canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault();useFallback();if(room.open)model.frame(state)
      })
    }catch(e){useFallback()}
  }
  // Gaze has less inertia than the neck. Idle breaks in eye contact are brief.
  function tick(ts){
    if(!room.open||document.hidden){animation=0;return}
    animation=requestAnimationFrame(tick);
    let t=ts/1000;
    const reduce=motion.matches;
    if(t-previous<(reduce?.125:1/65)&&previous)return;
    const dt=Math.min(.08,t-previous);previous=t;
    let age=Math.max(0,t-start),b=0,focus=input===document.activeElement;
    if(t>=blinkAt&&t<blinkAt+.175)b=Math.sin((t-blinkAt)*Math.PI/.175)**1.46;
    if(t>=blinkAt+.175){blinkAt=t+(blinkAgain?.084:2.22+Math.random()*3.11);blinkAgain=!blinkAgain&&Math.random()<.19}
    let x=goalX,y=goalY;
    if(t>tracking){
      const glance=Math.max(0,Math.sin(t*.96)-.84)*1.8;
      x=glance*Math.cos(.43*t)-.07;y=glance*.21
    }
    const typing=focus&&t<typingUntil;
    if(typing){x=.23+Math.min(input.value.length,25)*.009;y=.61}
    if(talking){x=-.28;y=-.47}
    if(gesture==='bye'){x=-.12;y=0}
    if(gesture==='five'){x=.08;y=.14}
    if(!talking&&age<.48&&page!=='play'){x=-.12;y=0}
    let mood=typing?'curious':current;
    if(!typing&&age>2.3&&['surprise','wink','proud','love','laugh'].includes(mood))mood='smile';
    if(page==='bye'&&age>2.5)mood='calm';
    state.x=reduce?0:state.x+(x-state.x)*(1-Math.exp(-dt*14));
    state.y=reduce?0:state.y+(y-state.y)*(1-Math.exp(-dt*14));
    state.blink=reduce?0:b;
    const wave=Math.sin(age*21.4)+.39*Math.sin(age*34.2);
    state.talk=!reduce&&age<talkTime&&age>.07?Math.min(1,Math.abs(wave)*.87)*Math.min(1,(talkTime-age)*6):0;
    Object.assign(state,{mood,reduce,t:reduce?0:t,age:reduce?.42:age,gesture,play:page==='play',score});
    try{
      model.frame(state);
      if(page==='five'){
        const [x,y]=targets().palm;
        palm.style.left=x*100+'%';palm.style.top=y*100+'%';
        if(age>.32)palm.hidden=false
      }
    }catch(err){
      if(room.dataset.renderer==='webgl'){useFallback();model.frame(state)}
      else{cancelAnimationFrame(animation);animation=0}
    }
  }
  function animate(node,frames,opts){
    if(!still()&&node.animate)return node.animate(frames,opts);
  }
  function burst(x,y,n=17,heart=false){
    if(still())return;
    for(let k=0;k<n;k++){
      let p=document.createElement('i'),angle=Math.PI*2*(k+.25)/n,dist=34+Math.random()*89;
      const size=Math.round(2+Math.random()*5);
      p.className='zSparkle';
      p.style.cssText='left:'+x+'%;top:'+y+'%;width:'+size+'px;height:'+size+'px;color:'+['#d7ff43','#ffe2a4','#fffdf4'][k%3];
      if(heart&&k%2===0){p.textContent='♥';p.style.cssText+=';background:transparent;box-shadow:none;font:16px Arial;color:#d7ff43'}
      arena.appendChild(p);const dx=dist*Math.cos(angle),dy=dist*Math.sin(angle);
      const a=animate(p,[{transform:'scale(.55)'},{transform:'translate('+dx*.57+'px,'+(dy*.62-25)+'px) scale(1)',opacity:1,offset:.36},{transform:'translate('+dx+'px,'+(dy+(heart?-101:24))+'px) scale(.2)',opacity:0}],{duration:550+Math.random()*465,easing:'ease-out'});
      if(a)a.onfinish=()=>p.remove();else p.remove()
    }
  }
  function feel(mood,g='rest',length=0){
    current=mood;gesture=g;start=now();talkTime=length;typingUntil=0;
    room.dataset.mood=mood;
    if(g==='dance'||g==='win')burst(48,34,26);
  }
  function say(msg,m='smile',g='rest',silent=false){
    prior=null;
    if(!still()&&page!=='play'&&msg.length<180&&!/[\u0600-\u06ff]/u.test(msg)){
      const words=msg.split(' '),line=document.createDocumentFragment();
      words.forEach((word,i)=>{
        const w=document.createElement('span');w.textContent=word;line.append(w);
        if(i<words.length-1)line.append(' ');
        animate(w,[{opacity:.14,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:255,delay:i*Math.min(43,555/words.length),fill:'backwards',easing:'ease-out'})
      });
      voice.replaceChildren(line)
    }else voice.textContent=msg;
    voice.dir='auto';
    if(!silent)audio.cue('speak',m);
    feel(m,g,Math.max(.65,Math.min(3.1,msg.length*.036)));
    animate(voice,[{opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
  }
  function cancelThinking(){
    clearTimeout(waitForReply);talking=false;voice.removeAttribute('aria-busy');
  }
  function setPage(next){
    cancelThinking();page=next;room.dataset.page=page;
    const play=page==='play',out=page==='bye';
    palm.hidden=true;
    buddy.setAttribute('aria-label',page==='five'?'Give Zaábit a high five':'Tap Zaábit to say hello');
    arena.classList.toggle('play',play);arena.classList.toggle('bye',out);
    buddy.disabled=play||out;spark.hidden=lights.hidden=!play;
    form.hidden=play||out;back.hidden=page==='home'||out;bye.hidden=out;
    if(!play)tracking=0;
    if(play||out){input.blur();input.value='';$('zSend').disabled=true}
    room.scrollTop=0;
  }
  function menu(items){
    const focused=choices.contains(document.activeElement)||!room.contains(document.activeElement)||document.activeElement.hidden;
    choices.replaceChildren();
    for(const [label,action,symbol,primary] of items){
      const item=document.createElement('button'),text=document.createElement('span');
      item.type='button';item.classList.toggle('zMain',!!primary);
      if(symbol)item.innerHTML=icon(symbol);
      text.textContent=label;text.dir='auto';item.append(text);
      item.insertAdjacentHTML('beforeend',icon('arrow','zArrow'));
      item.addEventListener('click',action);
      choices.append(item)
    }
    if(focused&&room.open)(choices.firstElementChild||back).focus({preventScroll:true})
  }
  function home(welcome=false){
    setPage('home');delete memory.next;
    let line=welcome?visits===1?'Hey, I’m Zaábit. I borrowed the dot from ft. Want to catch it?':memory.name?'You’re back, '+memory.name+'! I kept the light on for you.':'Hey, you’re back! I kept a little light on for you.':'I’ve still got the dot. What should we do with it?';
    say(line,'smile',welcome?'wave':'rest',welcome);
    menu([['Catch the glow',play,'glow',true],['Ask Zaábit',questions,'chat']])
  }
  const prompts=['What if I’m scared to start?','Why do I feel behind?','What if my idea flops?'];
  const notes=[
    ['A blank page can be loud. Want to put one small thing on it with me?','Give me a first step','Write “I’d love to make ___ for ___.” Fill in just one blank. That counts.','Bye for now. I’m rooting for that first messy sentence.'],
    ['I can get so busy counting other people’s lights that I miss my own. Can we try something?','Let’s try it','Think of something you do easily today that used to scare you. Give yourself a moment to notice.','Take a little credit for how far you’ve come. See you soon.'],
    ['What made you smile when you first thought of it? I’d keep that part and test the rest.','How do I test it?','Show one rough piece to someone you trust. Ask what they remember tomorrow. That’s a clue.','Bye for now. I’d love to see where your idea goes.']
  ];
  function questions(){
    setPage('questions');say('What’s on your mind?','curious');audio.cue('ask');
    menu(prompts.map((name,i)=>[name,()=>note(i)]))
  }
  function note(i){
    const a=notes[i];
    memory.parting=i===0?'Bye for now. Take that first step when you’re ready.':a[3];
    respond(()=>{
      setPage('note');say(a[0],'tender');
      menu([[a[1],()=>respond(()=>{
        memory.parting=a[3];setPage('answer');say(a[2],'smile');
        menu([['One more question',questions,'chat'],['Let’s play',play,'glow']])
      }),null,true],['Ask something else',questions]])
    })
  }
  function respond(cb){
    cancelThinking();talking=true;
    voice.setAttribute('aria-busy','true');
    voice.textContent='·  ·  ·';feel('think');audio.cue('think');
    waitForReply=setTimeout(()=>{
      if(!room.open)return;
      cancelThinking();cb()
    },still()?120:430+Math.random()*180)
  }
  function farewell(line){
    const msg=line||zaReply('bye',memory).text;
    setPage('bye');say(msg,'love','bye',true);
    menu([['See you soon',()=>room.close(),'love',true],['Wait, one more thing',()=>home()]]);
    audio.cue('bye');burst(47,37,15,true);
    choices.firstElementChild.focus({preventScroll:true})
  }
  function send(str){
    const val=str.trim();if(!val||page==='play'||page==='bye')return;
    input.value='';$('zSend').disabled=true;
    if(matchMedia('(max-width:760px), (pointer:coarse)').matches)input.blur();
    if(/\b(high[ -]?(?:five|5)|up top)\b|🙏|✋/i.test(val)){highFive();return}
    if(/^(please )?(?:wave|wave at me|say hello)[!. ]*$/i.test(val)){
      respond(()=>{setPage('chat');say('Hi there! My hand’s up. High five?', 'smile','wave');menu([['High five',highFive,'glow',true],['Catch the glow',play,'glow']])});return
    }
    let n=prompts.indexOf(val);
    if(n!==-1){note(n);return}
    respond(()=>{
      const r=zaReply(val,memory);
      if(r.bye){farewell(r.text);return}
      if(r.action==='home'){home();return}
      if(r.action==='play'){play();return}
      if(r.action==='questions'){questions();return}
      let g=/\b(hi+|hey|hello|wave|salaam)\b|👋|مرحبا/i.test(val)?'wave':
        /dance|i (won|did it|made it)|excited/i.test(val)?'dance':r.mood==='laugh'?'jump':'rest';
      if(r.mood==='love')burst(48,40,12,true);
      setPage('chat');say(r.text,r.mood,g);
      menu((r.follow?.length?r.follow:['Tell me a joke','Ask Zaábit']).map(s=>[s,()=>send(s)]))
    })
  }
  function highFive(){
    setPage('five');audio.cue('tap');
    say('Up here! Tap my hand.','smile','five');
    menu([['High five!',slap,'glow',true],['Ask Zaábit',questions,'chat']]);
    buddy.focus({preventScroll:true})
  }
  function slap(){
    const [x,y]=targets().palm, a=arena.getBoundingClientRect(),b=buddy.getBoundingClientRect();
    burst((b.left-a.left+x*b.width)*100/a.width,(b.top-a.top+y*b.height)*100/a.height,28,true);
    setPage('chat');audio.cue('win');
    say('We nailed it! My fingers are still buzzing.','laugh','jump',true);
    menu([['One more!',highFive,'repeat',true],['Catch the glow',play,'glow']])
  }
  function place(){
    const slots=[[20,33],[79,44],[17,68],[82,70],[33,24],[65,24],[29,76],[69,76]];
    let at;
    do{at=Math.floor(Math.random()*slots.length)}while(spot>=0&&Math.hypot(slots[at][0]-slots[spot][0],slots[at][1]-slots[spot][1])<30);
    spot=at;
    let [x,y]=slots[at];
    spark.style.left=x+'%';spark.style.top=y+'%';
    moveTo((x-48)/29,(y-39)/28,1e5);
    spark.setAttribute('aria-label','Catch light '+(score+1)+' of 5');
    animate(spark,[{transform:'translate(-50%,-50%) scale(.18)'},{transform:'translate(-50%,-50%) scale(1.09)',offset:.78},{transform:'translate(-50%,-50%) scale(1)'}],{duration:300,easing:'ease-out'})
  }
  function play(){
    setPage('play');state.score=score=0;menu([]);
    for(let l of lights.children)l.classList.remove('lit');
    say('Tap the glow five times. I’ll follow it with you.','curious','rest',true);
    audio.cue('start');place();spark.focus({preventScroll:true})
  }
  spark.onclick=()=>{
    if(page!=='play')return;
    burst(parseFloat(spark.style.left),parseFloat(spark.style.top));
    lights.children[score++].classList.add('lit');audio.cue('catch',score);
    if(score>=5){
      setPage('win');audio.cue('win');
      const name=memory.name?', '+memory.name:'';
      say('Five out of five'+name+'! I promised myself I’d stay cool. There goes my antenna.','laugh','win',true);
      memory.parting='That last light was my favourite. Thanks for playing with me'+name+'.';
      menu([['Play again',play,'repeat',true],['High five',highFive,'love']]);
      choices.firstElementChild.focus({preventScroll:true});return
    }
    const reactions=[['One! It went that way.','surprise'],['Two! That one tried to hide.','wink'],['Three! My antenna’s dancing.','laugh'],['Four. One more, you’ve got this.','proud']];
    const next=reactions[score-1];say(next[0],next[1],score===3?'dance':'rest',true);place()
  };
  const touches=[
    ['Hey! That tickles. Do it again.','surprise','jump'],
    ['Caught me blinking. Can you wink back?','wink','rest'],
    ['Okay, you’ve earned my little dance.','laugh','dance'],
    ['That one’s for you.','love','rest']
  ];
  buddy.onclick=e=>{
    if(page==='play'||page==='bye'||talking)return;
    let t=now();if(t-hitAt<.21)return;hitAt=t;
    const rect=buddy.getBoundingClientRect(),r=arena.getBoundingClientRect();
    const x=e.detail?(e.clientX-rect.left)/rect.width:.5,y=e.detail?(e.clientY-rect.top)/rect.height:.27;
    const at=targets(),near=(part,k=1)=>Math.hypot((x-at[part][0])*rect.width,(y-at[part][1])*rect.height)<Math.max(22,k*.084*rect.height);
    if(page==='five'){
      if(!e.detail||near('palm',1.37))slap();
      else{audio.cue('tap');say('A little closer to the glowing ring. I’ll hold still.','curious','five')}
      return
    }
    if(e.detail&&near('palm')&&at.palm[1]<.44){slap();return}
    let choice=touches[taps++%touches.length];
    if(e.detail&&near('antenna',.75))choice=['My antenna! Now I can hear the stars.','surprise','jump'];
    else if(e.detail&&near('heart',.65))choice=['You found my little heart light.','love','rest'];
    else if(e.detail&&(near('left')||near('right'))&&taps%2===1)choice=['A tap on my glasses? Here, have a wink.','wink','rest'];
    const before=prior||voice.textContent;
    arena.classList.add('touched');audio.cue(choice[1]==='love'?'love':'wink');
    burst(e.detail?(e.clientX-r.left)/r.width*100:48,e.detail?(e.clientY-r.top)/r.height*100:32,13,choice[1]==='love');
    say(...choice);prior=before;
    if(!['home','win'].includes(page)){
      const saved=prior,stamp=start;
      setTimeout(()=>{if(room.open&&start===stamp&&!talking){voice.textContent=saved;prior=null}},3050)
    }
  };
  function aim(e){
    if(!room.open||page==='play'||page==='bye'||still())return;
    const r=buddy.getBoundingClientRect();
    moveTo(((e.clientX-r.left)/r.width-.5)*1.72,((e.clientY-r.top)/r.height-.25)*1.82,1.9)
  }
  room.addEventListener('pointermove',aim,{passive:true});
  room.addEventListener('pointerdown',aim,{passive:true});
  room.addEventListener('pointerleave',()=>{if(page!=='play')tracking=0});
  input.oninput=()=>{typingUntil=now()+2.4;$('zSend').disabled=!input.value.trim()};
  input.onfocus=()=>{typingUntil=now()+1.3};
  form.onsubmit=e=>{e.preventDefault();send(input.value)};
  back.onclick=()=>home();bye.onclick=()=>farewell();
  sound.onclick=()=>{
    let enabled=sound.getAttribute('aria-pressed')!=='true';
    if(!audio.enable(enabled)){$('zSoundLabel').textContent='No audio';return}
    sound.setAttribute('aria-pressed',String(enabled));$('zSoundLabel').textContent=enabled?'Sound on':'Sound off';
    if(enabled){audio.cue('hello');if(!talking&&!['play','five','bye'].includes(page)){feel('wink','wave',.48)}}
  };
  function openRoom(trigger){
    if(room.open)return;
    source=trigger;visits++;taps=0;prior=null;delete memory.parting;
    arena.classList.remove('touched');
    input.value='';$('zSend').disabled=true;typingUntil=0;
    state.x=state.y=0;previous=0;
    home(true);room.showModal();build();audio.cue('hello');
    start=now();blinkAt=start+1.45;
    room.scrollTop=0;$('zClose').focus({preventScroll:true});
    cancelAnimationFrame(animation);tick(performance.now());
    animate(stage,[{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'none'}],{duration:580,easing:'ease-out'});
    animate(room.querySelector('.zText'),[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:480,delay:110,fill:'backwards'});
  }
  document.querySelectorAll('[data-z]').forEach(b=>{
    b.setAttribute('aria-haspopup','dialog');b.addEventListener('click',()=>openRoom(b))
  });
  for(let i=0;i<31;i++){
    const d=document.createElement('i');d.className='zDust';
    d.style.cssText='left:'+Math.random()*90+'%;top:'+(28+Math.random()*65)+'%;animation-duration:'+(4+7*Math.random())+'s;animation-delay:-'+(9*Math.random())+'s';arena.append(d)
  }
  $('zClose').onclick=()=>room.close();
  room.addEventListener('close',()=>{
    cancelAnimationFrame(animation);animation=0;cancelThinking();audio.stop();
    if(source&&source.isConnected)source.focus({preventScroll:true});
    if(location.hash==='#happy-spot'){try{history.replaceState(null,'',location.href.split('#')[0])}catch{}}
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){audio.stop();cancelAnimationFrame(animation);animation=0}
    else if(room.open&&!animation)animation=requestAnimationFrame(tick)
  });
  function deepLink(){if(location.hash==='#happy-spot')openRoom(null)}
  window.addEventListener('hashchange',deepLink);
  if(document.body.classList.contains('zaPreview'))openRoom(document.querySelector('[data-z]'));
  else deepLink()
})();


})();
