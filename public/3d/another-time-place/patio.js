/* Another Time & Place patio, Option 3. Units: feet. X = plan left to right, Y = up, Z = building wall (0) to street (32.33).
   Plan positions are read off the "10 ton - Unit location" drawing; equipment sizes are from the Mitsubishi submittals. */
const Patio = (() => {
const T = THREE; T.ColorManagement.legacyMode = false;
const IN = 1/12, MM = 1/304.8;
const px = x => (x-38)/17.67, pz = y => (y-260)/17.67;      // drawing pixels -> feet
const RIDGE = 37.1, PEAK = 14.29, SLOPE = 0.107, DEPTH = 32.33, W = 75.5, HEAD = 9.4, WIN = 7.7;
const roofY = x => PEAK - SLOPE*Math.abs(x-RIDGE);
const leftX = z => z<19.1 ? 2.8*z/19.1 : 2.8+(z-19.1)*8/13.23;
const SPEC = {
  '36': {model:'PCFY-L36NKMU-A', w:1600*MM, d:680*MM, h:230*MM, outlet:1493*MM, grille:1518*MM, bolt:1557*MM},
  '24': {model:'PCFY-L24NKMU-A', w:1280*MM, d:680*MM, h:230*MM, outlet:1173*MM, grille:1198*MM, bolt:1237*MM},
  hp:  {model:'MXZ-SM120TL', w:1050*MM, d:460*MM, h:1662*MM}
};
// Eric, 2026-12-31: 36k units on the south (heat pump) side, 24k across the ridge. Swapped from the drawing.
const UNITS = [
  {k:'24', x:px(582), z:pz(473), dir:-1}, {k:'24', x:px(582), z:pz(687), dir:-1},
  {k:'36', x:px(780), z:pz(473), dir: 1}, {k:'36', x:px(780), z:pz(687), dir: 1}
];
const UNIT_TOP = 12.05;

function canvasTex(w,h,draw,rep){ const c=document.createElement('canvas'); c.width=w;c.height=h; draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; t.anisotropy=8; if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;} return t; }
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647;};

function build(){
  const scene=new T.Scene(), G={}; for(const k of ['roof','front','units','pipe','air','out']){G[k]=new T.Group();scene.add(G[k]);}
  const std=(c,r=.7,m=0,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o});
  const M={
    steel:std('#2b2e32',.55,.2), steel2:std('#2a2c30',.6,.2), panel:std('#34343a',.62,.15), dark:std('#0c0d0e',.85),
    cushion:std('#59595b',.95), frame:std('#4b4e52',.6,.3), wicker:std('#a99f8a',.9), cane:std('#5a3a26',.6), marble:std('#b9b6b1',.25),
    wood:std('#231f1c',.9), glass:new T.MeshStandardMaterial({color:'#9fb6c0',transparent:true,opacity:.13,roughness:.05,metalness:.2,depthWrite:false,side:T.DoubleSide}),
    railglass:new T.MeshStandardMaterial({color:'#7fa79c',transparent:true,opacity:.28,roughness:.05,depthWrite:false,side:T.DoubleSide}),
    led:new T.MeshBasicMaterial({color:'#ffb14a'}), lamp:new T.MeshBasicMaterial({color:'#ffcf8a'}), leaf:std('#4f7a35',.95), leaf2:std('#6d8f3c',.95), flower:std('#f4f1ea',.8), pink:std('#c8356c',.8),
    trunk:std('#6b5747',.95), door:std('#1f5468',.5,.1), hp:std('#d8d3c4',.5,.05), hpd:std('#4a4a48',.6,.2), pad:std('#a5a39d',.95), hide:std('#1b1c1e',.5,.1), rod:std('#17181a',.4,.6),
    cover:new T.MeshPhysicalMaterial({color:'#050506',roughness:.13,metalness:0,clearcoat:1,clearcoatRoughness:.03,reflectivity:.6}),
    coverDark:std('#070707',.6), vane:new T.MeshPhysicalMaterial({color:'#0a0a0b',roughness:.2,clearcoat:1,clearcoatRoughness:.05}),
    air:new T.MeshBasicMaterial({color:'#7cc7ff',transparent:true,opacity:.0,depthWrite:false,side:T.DoubleSide})
  };
  /* merge boxes and other pieces by material+group */
  const bins=new Map(), m4=new T.Matrix4(), q=new T.Quaternion(), e=new T.Euler();
  function put(group,mat,geo,x,y,z,rx=0,ry=0,rz=0,parent){ const g=geo.index?geo.toNonIndexed():geo.clone();
    m4.compose(new T.Vector3(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),new T.Vector3(1,1,1)); if(parent) m4.premultiply(parent); g.applyMatrix4(m4);
    const key=group+'|'+mat; if(!bins.has(key))bins.set(key,[]); bins.get(key).push(g); }
  const box=(g,m,w,h,d,x,y,z,rx,ry,rz,p)=>put(g,m,new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz,p);
  function flush(){ for(const [key,arr] of bins){ const [g,m]=key.split('|'); let n=0; arr.forEach(a=>n+=a.attributes.position.count);
      const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2); let o=0;
      for(const a of arr){P.set(a.attributes.position.array,o*3);N.set(a.attributes.normal.array,o*3);if(a.attributes.uv)U.set(a.attributes.uv.array,o*2);o+=a.attributes.position.count;}
      const b=new T.BufferGeometry(); b.setAttribute('position',new T.BufferAttribute(P,3)); b.setAttribute('normal',new T.BufferAttribute(N,3)); b.setAttribute('uv',new T.BufferAttribute(U,2));
      const mesh=new T.Mesh(b,M[m]); const see=/glass|led|lamp|air/.test(m); mesh.castShadow=!see&&g!=='roof'; mesh.receiveShadow=!see; if(/glass/.test(m))mesh.renderOrder=2; G[g].add(mesh);} bins.clear(); }

  /* ---------- floor and ground ---------- */
  const poly=[[0,0],[W,0],[W,DEPTH],[10.8,DEPTH],[2.8,19.1]];
  const conc=canvasTex(1024,1024,(c,w,h)=>{c.fillStyle='#7d7975';c.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const r=6+rnd()*70,a=rnd()*.05;c.fillStyle=rnd()<.5?`rgba(40,36,33,${a})`:`rgba(175,168,160,${a})`;c.beginPath();c.ellipse(rnd()*w,rnd()*h,r,r*(.4+rnd()*.6),rnd()*3,0,7);c.fill();}
    c.strokeStyle='rgba(35,32,30,.75)';c.lineWidth=3;for(const k of [0,.5]){c.beginPath();c.moveTo(k*w+1,0);c.lineTo(k*w+1,h);c.moveTo(0,k*h+1);c.lineTo(w,k*h+1);c.stroke();}},true);
  conc.repeat.set(1/21,1/21);
  const shp=new T.Shape(poly.map(p=>new T.Vector2(p[0],-p[1])));
  const floor=new T.Mesh(new T.ShapeGeometry(shp),new T.MeshStandardMaterial({map:conc,roughness:.42,metalness:.0,color:'#a9a39d'})); floor.rotation.x=-Math.PI/2; floor.position.y=.02; floor.receiveShadow=true; scene.add(floor);
  const lot=canvasTex(1024,1024,(c,w,h)=>{c.fillStyle='#756a64';c.fillRect(0,0,w,h);for(let i=0;i<3000;i++){c.fillStyle=`rgba(${rnd()<.5?'50,44,40':'190,178,168'},${rnd()*.07})`;c.beginPath();c.arc(rnd()*w,rnd()*h,3+rnd()*40,0,7);c.fill();}c.strokeStyle='rgba(50,44,40,.6)';c.lineWidth=2;c.strokeRect(0,0,w,h);},true); lot.repeat.set(16,16);
  const ground=new T.Mesh(new T.PlaneGeometry(320,320),std('#ffffff',.95,0,{map:lot})); ground.rotation.x=-Math.PI/2; ground.position.set(38,-.12,30); ground.receiveShadow=true; scene.add(ground);
  const grassT=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#6d6040';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){c.fillStyle=['#6f7f3f','#a58c5e','#5d6c37','#937a4f'][i%4];c.globalAlpha=.5;c.fillRect(rnd()*w,rnd()*h,1.5,5+rnd()*7);}},true); grassT.repeat.set(10,18);
  const grass=(x,z,w,d)=>{const g=new T.Mesh(new T.PlaneGeometry(w,d),std('#ffffff',1,0,{map:grassT}));g.rotation.x=-Math.PI/2;g.position.set(x,-.06,z);g.receiveShadow=true;scene.add(g);};
  grass(118,10,80,150); grass(-52,0,80,170);

  /* ---------- existing building ---------- */
  const brick=canvasTex(1024,2176,(c,w,h)=>{const ft=h/17,col=[['#3c3b3f',14,17],['#77787a',10.6,14],['#3f3e42',7,10.6],['#77797a',3.4,7],['#37373a',0,3.4]];
    for(const [f,a,b] of col){c.fillStyle=f;c.fillRect(0,h-b*ft,w,(b-a)*ft);} const rh=ft*.222,bw=ft*.667; for(let r=0,y=h;y>0;r++,y-=rh){for(let x=-(r%2)*bw/2;x<w;x+=bw){c.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${rnd()*.07})`;c.fillRect(x,y-rh,bw,rh);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x,y-rh,3,rh);} c.fillStyle='rgba(0,0,0,.4)';c.fillRect(0,y-3,w,3);c.fillStyle='rgba(255,255,255,.10)';c.fillRect(0,y,w,2);}},true);
  const wallM=std('#ffffff',.8,0,{map:brick});
  function wall(w,x,z,ry){const g=new T.PlaneGeometry(w,17);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*w/8);const m=new T.Mesh(g,wallM);m.position.set(x,8.5,z);m.rotation.y=ry;m.receiveShadow=true;scene.add(m);return m;}
  wall(W-23.9,(W+23.9)/2,-.02,0); wall(44,W+.0,-22,Math.PI/2); wall(44,23.9,-22,-Math.PI/2);
  box('out','steel2',W-23.9+.4,.5,.5,(W+23.9)/2,17,-.1); box('out','steel2',.5,.5,44,W-.05,17,-22); box('out','steel2',.5,.5,44,23.95,17,-22);
  box('out','panel',W-23.9-.4,.2,43.6,(W+23.9)/2,16.6,-22);
  const inside=(seedN)=>canvasTex(512,360,(c,w,h)=>{seed=seedN;const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2a1d14');g.addColorStop(.6,'#5a3a1f');g.addColorStop(1,'#1b1410');c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<26;i++){const x=rnd()*w,y=20+rnd()*h*.55,r=7+rnd()*20,cl=['255,170,70','255,205,130','235,90,40','90,190,170','255,190,90'][i%5];const q2=c.createRadialGradient(x,y,1,x,y,r*2);q2.addColorStop(0,`rgba(${cl},.95)`);q2.addColorStop(.35,`rgba(${cl},.45)`);q2.addColorStop(1,`rgba(${cl},0)`);c.fillStyle=q2;c.fillRect(x-r*2,y-r*2,r*4,r*4);}
    c.fillStyle='rgba(15,10,8,.75)';for(let i=0;i<7;i++)c.fillRect(i*80+rnd()*30,h*.74+rnd()*20,44,h);});
  const winM=[11,23,37].map(s=>new T.MeshStandardMaterial({color:'#000',emissive:'#ffffff',emissiveMap:inside(s),emissiveIntensity:.75,roughness:.08,metalness:.1}));
  function win(x0,x1,i){const w=x1-x0,m=new T.Mesh(new T.PlaneGeometry(w,5.6),winM[i]);m.position.set((x0+x1)/2,5.4,.06);scene.add(m);
    for(const x of [x0,x1])box('out','steel2',.35,6.1,.3,x,5.4,.1);box('out','steel2',w+.35,.35,.3,(x0+x1)/2,8.3,.1);box('out','steel2',w+.35,.35,.3,(x0+x1)/2,2.5,.1);if(w>4)box('out','steel2',.25,5.6,.25,(x0+x1)/2,5.4,.1);}
  win(24.9,28.9,0);win(29.3,33.3,1);win(41.2,42.8,2);win(43.2,46.6,0);
  for(const s of [-1,1]){box('out','door',2.75,7,.16,37.1+s*1.42,3.55,.12);for(let r=0;r<4;r++)box('out','door',2.1,1.25,.1,37.1+s*1.42,1.1+r*1.62,.2);box('out','led',.5,.7,.05,37.1+s*1.42,5.96,.27);box('out','rod',.08,.9,.14,37.1+s*.25,3.4,.3);}
  box('out','steel2',.45,8.3,.4,34.1,4.15,.15);box('out','steel2',.45,8.3,.4,40.1,4.15,.15);box('out','steel2',6.4,.4,.4,37.1,7.35,.15);
  {const m=new T.Mesh(new T.PlaneGeometry(5.6,.85),winM[1]);m.position.set(37.1,7.95,.1);scene.add(m);}
  box('out','steel2',W-23.9,.5,.35,(W+23.9)/2,8.75,.12);

  /* ---------- steel frame, glass ---------- */
  function bay(g,ax,az,bx,bz,o={}){ const L=Math.hypot(bx-ax,bz-az),ry=-Math.atan2(bz-az,bx-ax),cx=(ax+bx)/2,cz=(az+bz)/2;
    const P=new T.Matrix4().makeRotationY(ry).setPosition(cx,0,cz);
    box(g,'steel',L,.75,.42,0,WIN+.37,0,0,0,0,P); for(let i=0;i<4;i++)box(g,'steel2',L,.09,.5,0,WIN+.9+i*.17,0,.5,0,0,P); box(g,'steel',L,.32,.45,0,HEAD,0,0,0,0,P);
    if(!o.door){box(g,'steel',L,.28,.4,0,.15,0,0,0,0,P);box(g,'railglass',L-.6,2.9,.05,0,1.75,0,0,0,0,P);box(g,'steel',L,.16,.2,0,3.25,0,0,0,0,P);box(g,'glass',L-.6,WIN-3.35,.04,0,(WIN+3.35)/2,0,0,0,0,P);}
    else{const dw=o.door; box(g,'steel',L,.2,.35,0,7,0,0,0,0,P);box(g,'glass',L,.6,.04,0,7.4,0,0,0,0,P);
      const n=dw>4?2:1; for(let i=0;i<n;i++){const w=dw/n,c=(i-(n-1)/2)*w; for(const s of [-1,1])box(g,'steel2',.2,6.9,.18,c+s*(w/2-.12),3.45,0,0,0,0,P);box(g,'steel2',w,.22,.18,c,6.8,0,0,0,0,P);box(g,'steel2',w,.4,.18,c,.25,0,0,0,0,P);box(g,'glass',w-.4,6.4,.04,c,3.6,0,0,0,0,P);box(g,'rod',.07,1.5,.1,c+(n>1?(i?-1:1):1)*(w/2-.4),3.5,.16,0,0,0,P);}
      const rest=(L-dw)/2; if(rest>.8)for(const s of [-1,1]){box(g,'glass',rest,6.8,.04,s*(dw+rest)/2,3.5,0,0,0,0,P);}}
    /* above the header: glass on the gables, steel cover on the sides */
    const n=Math.max(1,Math.round(L/4)); for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,xa=ax+(bx-ax)*a,xb=ax+(bx-ax)*b,ya=roofY(xa)-.4,yb=roofY(xb)-.4;
      const s=new T.Shape([[-L/2+a*L,HEAD],[-L/2+b*L,HEAD],[-L/2+b*L,yb],[-L/2+a*L,ya]].map(p=>new T.Vector2(...p)));
      put(g,o.solid?'steel2':'glass',new T.ShapeGeometry(s),0,0,o.solid?.02:0,0,0,0,P); if(o.solid)put(g,'steel2',new T.ShapeGeometry(s),0,0,-.02,0,Math.PI,0,new T.Matrix4().makeRotationY(ry).setPosition(cx,0,cz).multiply(new T.Matrix4().makeScale(-1,1,1)));
      if(!o.solid&&i)box(g,'steel',.24,ya-HEAD,.28,-L/2+a*L,(ya+HEAD)/2,0,0,0,0,P);} }
  const col=(g,x,z,s=.62,top)=>box(g,'steel',s,(top||roofY(x)-.5),s,x,(top||roofY(x)-.5)/2,z);
  const fx=[10.8,px(405),px(582),px(668),px(757),px(935),px(1111),px(1289),W];
  fx.forEach((x,i)=>{col('front',x,DEPTH);if(i)bay('front',fx[i-1],DEPTH,x,DEPTH,{door:i===4?4.6:0});});
  const rz=[0.3,px(1)*0+11.1,21.1,DEPTH]; rz.forEach((z,i)=>{col('out',W,z);if(i)bay('out',W,rz[i-1],W,z,{solid:1});});
  const lz=[0,6.4,12.8,19.1,25.7,DEPTH]; lz.forEach((z,i)=>{col('out',leftX(z),z);if(i)bay('out',leftX(lz[i-1]),lz[i-1],leftX(z),z,{solid:1});});
  const bx=[0,px(300),px(395),23.6]; bx.forEach((x,i)=>{if(x)col('out',x,0);if(i)bay('out',bx[i-1],0,x,0,{door:i===2?3.4:0});});
  for(const x of [px(365),px(731),px(1099)])box('out','steel',.5,roofY(x)-.9,.5,x,(roofY(x)-.9)/2,pz(563));
  for(const x of [px(582)+0,px(759),px(935),px(1111),px(1289)])box('out','steel',.4,roofY(x)-1,.4,x,(roofY(x)-1)/2,.45);

  /* ---------- roof ---------- */
  const seam=canvasTex(256,64,(c,w,h)=>{c.fillStyle='#ffffff';c.fillRect(0,0,w,h);c.fillStyle='#1a1a1a';c.fillRect(0,0,9,h);c.fillStyle='#9a9a9a';c.fillRect(9,0,7,h);},true);
  const roofM=new T.MeshStandardMaterial({color:'#2b2b2e',map:seam,roughness:.8,metalness:0,side:T.DoubleSide});
  for(const side of [0,1]){const pts=side?[[RIDGE,-0],[W+1,0],[W+1,DEPTH+1],[RIDGE,DEPTH+1]]:[[-1,0],[RIDGE,0],[RIDGE,DEPTH+1],[10.3,DEPTH+1],[1.9,19.3]];
    for(const [dy,off] of [[0,0],[-.32,0]]){const g=new T.ShapeGeometry(new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])))),p=g.attributes.position,u=g.attributes.uv;
      for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getY(i);p.setXYZ(i,x,roofY(x)+dy,z);u.setXY(i,x/.92,z);}g.computeVertexNormals();const m=new T.Mesh(g,roofM);m.receiveShadow=true;G.roof.add(m);}}
  const ang=Math.atan(SLOPE), RB=.72;   // rafter depth below the panels
  const raf=[.75,9,17.15,24.6,31.6];
  raf.forEach((z,i)=>{const x0=leftX(z)+.2; for(const [a,b,s] of [[x0,RIDGE,1],[RIDGE,W-.2,-1]]){const L=(b-a)/Math.cos(ang),c=(a+b)/2,y=roofY(c)-.32-RB/2; box('roof','steel',L,RB,.62,c,y,z,0,0,s*ang);
      for(const k of [-1,1]){if((i===0&&k<0)||(i===4&&k>0))continue; const n=2,gap=.9; for(let j=0;j<n;j++){const l=L/n-gap,cc=a+(b-a)*(j+.5)/n; box('roof','led',l,.1,.07,cc,roofY(cc)-.62,z+k*.36,0,0,s*ang);}}}});
  box('roof','steel',.7,1,DEPTH,RIDGE,PEAK-.8,DEPTH/2); for(const x of [px(365),px(1099)]){box('roof','steel',.6,.8,DEPTH-(x<30?0:0),x,roofY(x)-.72,DEPTH/2);}
  box('roof','steel2',.35,1.1,DEPTH+1,W+1,roofY(W)-.25,DEPTH/2+.5);
  for(const [a,b] of [[[-1,0],[1.9,19.3]],[[1.9,19.3],[10.3,DEPTH+1]]]){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);box('roof','steel2',L,1.1,.35,(a[0]+b[0])/2,(roofY(a[0])+roofY(b[0]))/2-.25,(a[1]+b[1])/2,0,-Math.atan2(b[1]-a[1],b[0]-a[0]),0);}
  for(const [a,b,s] of [[10.3,RIDGE,1],[RIDGE,W+1,-1]])box('roof','steel2',(b-a)/Math.cos(ang),.75,.3,(a+b)/2,roofY((a+b)/2)-.12,DEPTH+1,0,0,s*ang);
  box('front','steel2',W-10.8+2,.45,1.5,(W+10.8)/2+.2,HEAD+.1,DEPTH+.9);

  /* ---------- fence, planters, lamps ---------- */
  function fence(ax,az,bx,bz,skip){const L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(L/6)),ry=-Math.atan2(bz-az,bx-ax);
    for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;box('out','wood',.42,3.5,.42,x,1.75,z);box('out','wood',.56,.14,.56,x,3.55,z);if(i%2===0){put('out','lamp',new T.SphereGeometry(.26,14,10),x,4.12,z);put('out','rod',new T.CylinderGeometry(.09,.14,.3,8),x,3.75,z);put('out','rod',new T.TorusGeometry(.27,.02,5,16),x,4.12,z);put('out','rod',new T.TorusGeometry(.27,.02,5,16),x,4.12,z,0,1.57,0);}
      if(i===n)break; const cx=ax+(bx-ax)*(i+.5)/n,cz=az+(bz-az)*(i+.5)/n,l=L/n,P=new T.Matrix4().makeRotationY(ry).setPosition(cx,0,cz);
      box('out','wood',l,.16,.2,0,3.2,0,0,0,0,P);box('out','wood',l,.16,.2,0,.5,0,0,0,0,P);box('out','wood',l-.5,.95,.8,0,2.05,.1,0,0,0,P);for(let k=0;k<l/.55-1;k++)box('out','wood',.13,1.3,.12,-l/2+.5+k*.55,1,0,0,0,0,P);
      for(let k=0;k<46;k++){const r=.06+rnd()*.12;put('out',rnd()<.5?'leaf':'leaf2',new T.IcosahedronGeometry(r,0),(rnd()-.5)*(l-1),2.5+rnd()*.42,.1+(rnd()-.5)*.7,rnd()*3,rnd()*3,0,P);}
      for(let k=0;k<12;k++)put('out','flower',new T.IcosahedronGeometry(.045,0),(rnd()-.5)*(l-1),2.9+rnd()*.14,.1+(rnd()-.5)*.6,0,0,0,P);}}
  fence(9.8,DEPTH+1.7,34.6,DEPTH+1.7);fence(41.4,DEPTH+1.7,W+1.6,DEPTH+1.7);fence(W+1.6,DEPTH+1.7,W+1.6,1.2);fence(1.2,19.7,9.8,DEPTH+1.7);fence(-1.4,.5,1.2,19.7);
  function tree(x,z,h,p){put('out','trunk',new T.CylinderGeometry(.18,.32,h*.55,7),x,h*.27,z);for(let i=0;i<80;i++){const a=rnd()*6.3,v=rnd(),y=h*(.42+v*.58),r=h*.34*Math.sqrt(rnd())*Math.sin(Math.PI*(.18+v*.8));put('out',rnd()<.5?'leaf':'leaf2',new T.IcosahedronGeometry(h*(.04+rnd()*.055),0),x+Math.cos(a)*r,y,z+Math.sin(a)*r,rnd()*3,rnd()*3);if(p&&i%2)put('out','pink',new T.IcosahedronGeometry(h*.022,0),x+Math.cos(a)*r*1.25,y+.5,z+Math.sin(a)*r*1.25);}}
  tree(83,14,13,1);tree(86,27,12,1);tree(92,2,17);for(let i=0;i<9;i++)tree(-20-rnd()*16,-20+i*9,15+rnd()*9);for(let i=0;i<8;i++)tree(112+rnd()*18,-30+i*13,17+rnd()*9);for(let i=0;i<12;i++)tree(-30+i*13,118+rnd()*10,12+rnd()*8);

  /* ---------- sign on the gable ---------- */
  const signT=canvasTex(1024,320,(c,w,h)=>{c.clearRect(0,0,w,h);c.textAlign='center';c.fillStyle='#0d0d0e';c.fillRect(20,14,w-40,140);c.beginPath();c.roundRect?c.roundRect(300,168,424,130,64):c.rect(300,168,424,130);c.fill();c.fillStyle='#fff2cf';c.font='800 104px Arial,sans-serif';c.fillText('ANOTHER TIME & PLACE',w/2,122,w-90);c.font='800 92px Arial,sans-serif';c.fillText('GRILLE',w/2,266);});
  const sign=new T.Mesh(new T.PlaneGeometry(12.5,3.9),new T.MeshBasicMaterial({map:signT,transparent:true}));sign.position.set(RIDGE,11.3,DEPTH+.9);G.front.add(sign);

  /* ---------- furniture from the plan ---------- */
  const at=(x,z,ry)=>new T.Matrix4().makeRotationY(ry).setPosition(x,0,z);        // local +Z is the way the seat faces
  const face=(x,z,tx,tz)=>Math.atan2(tx-x,tz-z);
  function lounge(x,z,ry,w){const P=at(x,z,ry),D=2.6;for(const s of [-1,1]){const u=s*(w/2-.1);box('out','frame',.2,2.1,.2,u,1.05,D/2-.1,0,0,0,P);box('out','frame',.2,2.1,.2,u,1.05,-D/2+.1,0,0,0,P);box('out','frame',.32,.12,D,u,2.12,0,0,0,0,P);box('out','frame',.1,.1,D,u,1.55,0,0,0,0,P);}
    box('out','frame',w,.2,D-.2,0,.85,0,0,0,0,P);const n=Math.max(1,Math.round((w-.5)/2.1)),cw=(w-.5)/n;for(let i=0;i<n;i++){const u=(i-(n-1)/2)*cw;put('out','cushion',soft(cw-.05,.5,D-.35),u,1.2,.08,0,0,0,P);put('out','cushion',soft(cw-.08,1.35,.5),u,2.05,-D/2+.45,-.22,0,0,P);}}
  const softC={};function soft(w,h,d){const k=[w,h,d].map(v=>v.toFixed(2)).join();if(softC[k])return softC[k];const g=new T.BoxGeometry(w,h,d,6,4,6),p=g.attributes.position,r=.12,v=new T.Vector3(),c=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(T.MathUtils.clamp(v.x,-w/2+r,w/2-r),T.MathUtils.clamp(v.y,-h/2+r,h/2-r),T.MathUtils.clamp(v.z,-d/2+r,d/2-r));v.sub(c);if(v.lengthSq()>0)v.setLength(r);v.add(c);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return softC[k]=g;}
  function slat(x,z,ry,w,d,h){const P=at(x,z,ry);const n=Math.round(d/.36);for(let i=0;i<n;i++)box('out','frame',w,.1,d/n-.05,0,h,(i-(n-1)/2)*d/n,0,0,0,P);box('out','frame',w-.1,.2,d-.1,0,h-.18,0,0,0,0,P);for(const a of [-1,1])for(const b of [-1,1])box('out','frame',.2,h-.1,.2,a*(w/2-.12),h/2-.05,b*(d/2-.12),0,0,0,P);box('out','lamp',.16,.16,.16,0,h+.14,0,0,0,0,P);}
  const back=new T.CylinderGeometry(.86,.78,1.0,14,1,true,Math.PI*.62,Math.PI*.76),rim=new T.TorusGeometry(.86,.05,6,16,Math.PI*1.15);
  M.wicker.side=T.DoubleSide;
  function bistro(x,z,ry){const P=at(x,z,ry);put('out','wicker',new T.CylinderGeometry(.75,.7,.12,16),0,1.5,.05,0,0,0,P);put('out','wicker',back,0,2.25,.05,0,0,0,P);put('out','cane',rim,0,2.55,.0,Math.PI/2,0,-Math.PI*.075+Math.PI,P);
    for(const a of [-1,1])for(const b of [-1,1])put('out','cane',new T.CylinderGeometry(.055,.05,1.55,6),a*.56,.76,b*.52,b*.1,0,-a*.1,P);for(const a of [-1,1])put('out','cane',new T.CylinderGeometry(.045,.045,1.05,6),a*.78,2.05,.12,0,0,a*.05,P);}
  function dine(x,z,ry=0,marble){const P=at(x,z,ry);box('out',marble?'marble':'cane',2.55,.14,2.55,0,2.45,0,0,0,0,P);if(!marble)box('out','railglass',2.6,.05,2.6,0,2.55,0,0,0,0,P);put('out','rod',new T.CylinderGeometry(.09,.09,2.3,8),0,1.2,0,0,0,0,P);box('out','rod',1.7,.09,.2,0,.09,0,0,0,0,P);box('out','rod',.2,.09,1.7,0,.09,0,0,0,0,P);box('out','lamp',.15,.18,.15,0,2.65,0,0,0,0,P);
    for(let i=0;i<4;i++){const a=ry+i*Math.PI/2,r=2.0;bistro(x+Math.sin(a)*r,z+Math.cos(a)*r,a+Math.PI);}}
  const L=(a,b,tx,ty,w=2.5,f)=>{const x=px(a),z=pz(b);lounge(x,z,f!==undefined?f:face(x,z,px(tx),pz(ty)),w);};
  const DN=0,UP=Math.PI,RT=Math.PI/2,LF=-Math.PI/2;
  L(212,317,0,0,7.4,DN);slat(px(212),pz(384),0,5,2.1,1.35);L(105,375,0,0,2.6,RT);L(321,375,0,0,2.6,LF);L(180,467,0,0,2.6,UP);L(258,467,0,0,2.6,UP);
  for(const [cx,l,r] of [[524,453,595],[912,840,983]]){slat(px(cx),pz(cx===524?359:353),Math.PI/2,5.9,2.9,1.6);for(const y of (cx===524?[324,394]:[318,387])){L(l,y,0,0,2.6,RT);L(r,y,0,0,2.6,LF);}}
  L(1207,290,0,0,7.4,DN);slat(px(1203),pz(355),0,5,2.1,1.35);L(1096,346,0,0,2.6,RT);L(1310,346,0,0,2.6,LF);L(1157,437,0,0,2.6,UP);L(1235,437,0,0,2.6,UP);
  L(1157,617,0,0,2.6,DN);L(1235,617,0,0,2.6,DN);slat(px(1203),pz(700),0,5,2.1,1.35);L(1096,710,0,0,2.6,RT);L(1310,710,0,0,2.6,LF);L(1204,765,0,0,7.4,UP);
  L(200,700,252,662,7.2,face(200,700,262,664));slat(px(252),pz(662),-1.02,5,2.1,1.35);L(187,577,252,662);L(297,577,252,662);L(339,643,252,662);L(302,757,252,662);
  for(const [a,b,m] of [[414,535],[552,595,1],[462,722,1],[832,536,1],[996,536],[956,708,1],[800,703]])dine(px(a),pz(b),0,m);

  /* ---------- Mitsubishi PCFY ceiling-suspended unit, from the submittal drawing ---------- */
  const tags=[];
  function pcfy(u,idx){ const s=SPEC[u.k], g=new T.Group(), D=s.d, H=s.h, f=v=>v*MM;    // local: +X = air outlet, Y down from top, Z = width
    const curve=[]; for(let i=0;i<=40;i++){const t=i/40,d=640-(640-330)*t; curve.push([d, 188+42*Math.sin(t*Math.PI/2)]);}
    const prof=(notch)=>{const p=[[0,0],[629,0],[680,45]]; if(notch)p.push([677,58],[575,70],[560,140],[652,150]); p.push([640,185],...curve,[0,230]); return new T.Shape(p.map(([d,y])=>new T.Vector2(f(d)-D/2,-f(y))));};
    const ext=(shape,len,z,m)=>{const e2=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:len,bevelEnabled:false}),m);e2.position.z=z;e2.castShadow=true;g.add(e2);return e2;};
    const cap=(s.w-s.outlet)/2;
    ext(prof(false),cap-.006,-s.w/2,M.cover);ext(prof(false),cap-.006,s.w/2-cap+.006,M.cover);ext(prof(true),s.outlet,-s.outlet/2,M.cover);
    const add=(m,w,h,d,x,y,z,rz=0,ry=0)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.rotation.set(0,ry,rz);g.add(b);return b;};
    add(M.coverDark,.012,f(74),s.outlet-.02,f(572)-D/2,-f(105),0);                                     // dark throat behind the vane
    const nv=Math.round(s.outlet/.33);for(let i=0;i<nv;i++)add(M.coverDark,f(40),f(60),.018,f(590)-D/2,-f(104),-s.outlet/2+(i+.5)*s.outlet/nv,0,.25);
    add(M.vane,f(84),.022,s.outlet-.06,f(640)-D/2,-f(104),0,-.12);                                     // horizontal vane
    const gx=f(20+127)-D/2,ng=17;add(M.coverDark,f(254),.012,s.grille,gx,-H-.001,0);for(let i=0;i<ng;i++)add(M.cover,f(8.5),.022,s.grille,f(24)-D/2+(i+.5)*f(246)/ng,-H-.006,0);
    for(let i=1;i<(u.k==='36'?8:6);i++)add(M.cover,f(254),.024,.03,gx,-H-.006,-s.grille/2+i*s.grille/(u.k==='36'?8:6));
    add(M.coverDark,f(57),.004,f(182),f(560)-D/2,-f(214.5),(s.w/2-f(176))*(u.dir),0.12).visible=false;
    g.position.set(u.x,UNIT_TOP,u.z); if(u.dir<0)g.rotation.y=Math.PI; G.units.add(g);
    /* 3/8 in rods at the submittal bolt pitch, up to strut between the rafters */
    const bays=u.z<17?[9,17.15]:[17.15,31.6];
    for(const a of [-1,1]){const lx=u.x+u.dir*(a*f(160)-D/2+f(240)); const y=roofY(lx)-.32-RB-.07; box('units','steel',.14,.14,bays[1]-bays[0],lx,y,(bays[0]+bays[1])/2);
      for(const b of [-1,1]){put('units','rod',new T.CylinderGeometry(.02,.02,y-UNIT_TOP,8),lx,(y+UNIT_TOP)/2,u.z+b*s.bolt/2);}}
    tags.push({kind:'unit',k:u.k,pos:new T.Vector3(u.x,UNIT_TOP-H-.12,u.z)});
    /* air pattern */
    const air=canvasAir();const am=new T.Mesh(air,airM);am.position.set(u.x+u.dir*D/2,UNIT_TOP-.35,u.z);am.scale.set(u.dir,1,s.outlet);G.air.add(am);
  }
  const airT=canvasTex(512,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(150,215,255,.85)');g.addColorStop(.6,'rgba(150,215,255,.35)');g.addColorStop(1,'rgba(150,215,255,0)');c.strokeStyle=g;c.lineCap='round';for(let i=0;i<9;i++){c.lineWidth=5;c.beginPath();const y=10+i*13.5;for(let x=0;x<=w;x+=8)c.lineTo(x,y+Math.sin(x/38+i)*2.4);c.stroke();}});
  const airM=new T.MeshBasicMaterial({map:airT,transparent:true,depthWrite:false,side:T.DoubleSide});
  function canvasAir(){const g=new T.PlaneGeometry(1,1,24,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getX(i)+.5,z=p.getY(i);p.setXYZ(i,t*16,-5.6*t*t-1.1*t,z*(1+t*.9));}return g;}
  UNITS.forEach(pcfy);

  /* ---------- MXZ-SM120TL heat pump, beside the building wall just behind the patio corner ---------- */
  {const s=SPEC.hp,cz=pz(229),x0=W+.55,c=x0+s.d/2,P=new T.Matrix4().makeRotationY(Math.PI/2).setPosition(c,.3,cz);    // local +Z = fan side, faces away from the wall
    box('out','pad',s.d+1.1,.34,s.w+.5,c+.1,.08,cz);
    box('units','hp',s.w,s.h-.09,s.d,0,s.h/2+.045,0,0,0,0,P);box('units','hp',s.w+.03,.06,s.d+.04,0,s.h-.02,0,0,0,0,P);
    for(const a of [-1,1])box('units','hpd',.2,.09,s.d+.28,a*.985,.045,0,0,0,0,P);
    const fx0=-(1050/2-391)*MM; for(const y of [434,434+816]){const Y=y*MM,r=345*MM;box('units','hpd',.02+r*2,r*2+.06,.05,fx0,Y,s.d/2+.01,0,0,0,P);
      put('units','rod',new T.CylinderGeometry(r*.94,r*.94,.03,40),fx0,Y,s.d/2+.03,Math.PI/2,0,0,P);
      for(let i=0;i<6;i++)box('units','hpd',.34,r*.8,.02,fx0+Math.sin(i*1.047)*r*.47,Y+Math.cos(i*1.047)*r*.47,s.d/2+.05,0,0,-i*1.047,P);
      for(let i=1;i<7;i++)put('units','hpd',new T.TorusGeometry(r*.95*i/6,.012,4,40),fx0,Y,s.d/2+45*MM,0,0,0,P);
      for(let i=-9;i<=9;i++)box('units','hpd',.014,r*2,.02,fx0+i*r/9.4,Y,s.d/2+42*MM,0,0,0,P);
      for(const k of [-1,1]){box('units','hpd',.05,r*2+.06,.16,fx0+k*r,Y,s.d/2+.07,0,0,0,P);box('units','hpd',r*2+.06,.05,.16,fx0,Y+k*r,s.d/2+.07,0,0,0,P);}}
    box('units','hpd',.008,s.h-.3,.01,fx0+345*MM+.09,s.h/2,s.d/2+.004,0,0,0,P);box('units','hpd',.3,.12,.03,1.28,2.6,s.d/2+.01,0,0,0,P);
    for(let i=0;i<10;i++)box('units','hpd',.02,.3,s.d*.6,-s.w/2-.002,.5+i*.49,0,0,0,0,P);
    tags.push({kind:'hp',k:'hp',pos:new T.Vector3(c+.6,s.h+.75,cz)});
    /* refrigerant route in line cover, following the dashed line on the drawing */
    const LH=(w,h,d,x,y,z,rz)=>box('pipe','hide',w,h,d,x,y,z,0,0,rz||0);
    const zc=-.35,yTop=roofY(W)-1.35; LH(.36,yTop-1.1,.3,W+.2,(yTop+1.1)/2,zc); LH(.5,.3,.3,W+.35,1.25,zc);
    LH(.7,.3,.3,W-.05,yTop,zc); LH(.3,.3,1.0,W-.45,yTop,zc+.4);
    const y0=yTop,y1=roofY(RIDGE)-1.55,Lx=W-.4-RIDGE; LH(Math.hypot(Lx,y1-y0),.3,.3,(W-.4+RIDGE)/2,(y0+y1)/2,.3,-Math.atan2(y1-y0,Lx));
    const zt=[pz(452),pz(645)]; LH(.36,.28,zt[1]-.3+.2,RIDGE,y1,(zt[1]+.3)/2);
    UNITS.forEach((u,i)=>{const z0=zt[u.z<17?0:1],bx2=u.x-u.dir*SPEC[u.k].d/2,z1=u.z-.35,yy=UNIT_TOP-.33;const A=new T.Vector3(RIDGE,y1,z0),B=new T.Vector3(bx2,yy,z1);
      for(const o of [-.07,.07]){const len=A.distanceTo(B),t=new T.Mesh(new T.CylinderGeometry(.065,.065,len,10),M.hide);t.position.copy(A).add(B).multiplyScalar(.5);t.position.z+=o;t.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize());G.pipe.add(t);}});
  }
  flush();

  /* ---------- light and sky ---------- */
  const skyU={top:{value:new T.Color()},mid:{value:new T.Color()},low:{value:new T.Color()}};
  const sky=new T.Mesh(new T.SphereGeometry(280,32,16),new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 top,mid,low;varying vec3 p;void main(){float h=clamp(p.y,0.,1.);vec3 c=mix(low,mid,smoothstep(0.,.16,h));c=mix(c,top,smoothstep(.12,.75,h));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'}));
  sky.position.set(38,0,16);scene.add(sky);
  const hemi=new T.HemisphereLight('#ffffff','#666666',1);scene.add(hemi);
  const sun=new T.DirectionalLight('#ffffff',1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-58,right:58,top:40,bottom:-40,near:1,far:140});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;sun.shadow.radius=4;sun.target.position.set(38,0,16);scene.add(sun,sun.target);
  const pts=[];for(const x of [14,31,46,63])for(const z of [8.5,24]){const p=new T.PointLight('#ffd9b0',1,30,1.6);p.position.set(x,8.6,z);scene.add(p);pts.push(p);}
  function setTime(t){const day=t==='day';
    skyU.top.value.set(day?'#3f7fc4':'#16335f');skyU.mid.value.set(day?'#8fbbe2':'#4c6fa0');skyU.low.value.set(day?'#dfeaf2':'#e2a785');
    hemi.color.set(day?'#e3ecf7':'#8ea4cc');hemi.groundColor.set(day?'#8f8a86':'#6a5a4e');hemi.intensity=day?1.15:.95;
    sun.color.set(day?'#fff3df':'#ffd9ae');sun.intensity=day?2.1:.75;sun.position.set(day?56:46,75,day?52:26);
    pts.forEach(p=>p.intensity=day?.7:1.7);M.led.color.set(day?'#ffab45':'#ffb95c');M.lamp.color.set(day?'#e9c58d':'#ffd08a');winM.forEach(m=>m.emissiveIntensity=day?.55:.95);}
  function setFinish(f){const w=f==='white';M.cover.color.set(w?'#e9e7e1':'#050506');M.cover.roughness=w?.5:.13;M.cover.clearcoat=w?0:1;M.vane.color.set(w?'#d8d6d0':'#0a0a0b');M.vane.roughness=w?.5:.2;M.vane.clearcoat=w?0:1;}
  /* gloss covers reflect the actual patio */
  let env=null;
  function reflect(renderer){const hid=[G.units,G.air,G.pipe].map(g=>[g,g.visible]);hid.forEach(h=>h[0].visible=false);const rv=G.roof.visible;G.roof.visible=true;
    const rt=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType}),cam=new T.CubeCamera(.2,400,rt);cam.position.set(36,9.6,18.5);scene.add(cam);const tm=renderer.toneMapping;renderer.toneMapping=T.NoToneMapping;cam.update(renderer,scene);renderer.toneMapping=tm;scene.remove(cam);
    const pm=new T.PMREMGenerator(renderer),o=pm.fromCubemap(rt.texture);if(env)env.dispose();env=o;pm.dispose();rt.dispose();
    for(const m of [M.cover,M.vane]){m.envMap=o.texture;m.envMapIntensity=1.15;m.needsUpdate=true;} for(const m of [M.steel,M.hp,M.marble,M.glass,floor.material]){m.envMap=o.texture;m.envMapIntensity=m===floor.material?.35:.5;m.needsUpdate=true;}
    hid.forEach(h=>h[0].visible=h[1]);G.roof.visible=rv;}
  return {scene,G,M,tags,setTime,setFinish,reflect};
}
return {build,SPEC,UNITS,UNIT_TOP};
})();
