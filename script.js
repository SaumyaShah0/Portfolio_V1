{
const $=i=>document.getElementById(i), rnd=(a,b)=>a+Math.random()*(b-a), calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const line=(a,c,h=100,w=200,sw=2.5)=>`<polyline fill="none" stroke="${c}" stroke-width="${sw}" stroke-linejoin="round" vector-effect="non-scaling-stroke" points="${a.map((v,i)=>(i*w/(a.length-1)).toFixed(1)+','+(h-4-v*(h-8)).toFixed(1)).join(' ')}"/>`;
const norm=a=>{const lo=Math.min(...a),hi=Math.max(...a);return a.map(v=>(v-lo)/(hi-lo||1))};

/* 1. Signal matching: real Pearson correlation on simulated traces */
const corr=(a,b)=>{const m=x=>x.reduce((s,v)=>s+v,0)/x.length,ma=m(a),mb=m(b);let n=0,p=0,q=0;a.forEach((v,i)=>{const x=v-ma,y=b[i]-mb;n+=x*y;p+=x*x;q+=y*y});return n/Math.sqrt(p*q||1)};
let ref,cands,pick;
const drive=()=>{
  const N=120,thr=[],speed=[],steer=[];let t=.2,g=.2,s=0,st=0,sg=0;
  for(let i=0;i<N;i++){if(i%14===0)g=Math.random()<.35?0:rnd(.3,1);t+=(g-t)*.3;thr.push(t);s+=t*.05-s*.035;speed.push(s);if(i%19===0)sg=rnd(-1,1);st+=(sg-st)*.2;steer.push(st)}
  const cur=thr.map((v,i)=>v*(1.15-speed[i]*.35));
  ref=norm(cur.map(v=>v+rnd(-.02,.02)));
  const list=[{a:cur.map(v=>Math.round(v*42)/42+rnd(-.015,.015)),ok:1},{a:speed},{a:steer},{a:thr.map((_,i)=>i%16)},{a:thr.map((_,i)=>i*.01+Math.sin(i/30)*.1)},{a:thr.map(()=>Math.random())}];
  for(let i=5;i>0;i--){const j=Math.random()*(i+1)|0;[list[i],list[j]]=[list[j],list[i]]}
  cands=list.map(c=>({...c,a:norm(c.a),r:corr(ref,c.a)}));pick=-1;
  $('cands').innerHTML=cands.map((c,i)=>`<button data-i="${i}" aria-pressed="false">Field ${'ABCDEF'[i]}<svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">${line(c.a,'currentColor',100,200,1.6)}</svg></button>`).join('');
  show()};
const show=()=>{const c=cands[pick];$('ref').innerHTML=line(ref,'var(--trace)',100,200,3)+(c?line(c.a,'var(--red)',100,200,2):'');
  $('rval').textContent=c?c.r.toFixed(2):'';
  $('verdict').textContent=!c?'Choose a field to compare it with the sensor.':c.ok?`Field ${'ABCDEF'[pick]} is battery current. It rises and falls with the sensor.`:Math.abs(c.r)>.5?'Related, but not the same signal. Try another. Correlation:':'No match. Try another. Correlation:';
  document.querySelectorAll('#cands button').forEach((b,i)=>b.setAttribute('aria-pressed',i===pick))};
$('cands').onclick=e=>{const b=e.target.closest('button');if(b){pick=+b.dataset.i;show()}};
$('again').onclick=drive;drive();

/* 2. Robot sorting: two-link inverse kinematics */
const base=[210,34],L1=112,L2=104,home=[210,150];
const start=()=>[[70,95,0],[120,165,1],[178,205,0],[62,200,1],[160,110,1],[108,222,0]].map(([x,y,k])=>({x,y,k,on:1}));
const bins=[[352,92],[352,192]];let parts=start(),tip=[...home],held=null,busy=false,run=0,counts=[0,0];
const shape=(k,x,y,x2='')=>k?`<rect x="${x-11}" y="${y-11}" width="22" height="22" rx="2" fill="var(--red)" ${x2}/>`:`<circle cx="${x}" cy="${y}" r="12" fill="#e8a33a" ${x2}/>`;
const drawArm=()=>{
  const dx=tip[0]-base[0],dy=tip[1]-base[1],d=Math.min(Math.hypot(dx,dy),L1+L2-.1),a=Math.atan2(dy,dx),b=Math.acos((L1*L1+d*d-L2*L2)/(2*L1*d)),s=dx<0?1:-1,q=[base[0]+L1*Math.cos(a+s*b),base[1]+L1*Math.sin(a+s*b)];
  $('armg').innerHTML=(held!==null?shape(held,...tip):'')+[['#6d7f82',22,0],['#c9d2d4',15,0]].map(([c,w])=>`<polyline points="${base} ${q} ${tip}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')+[base,q].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="13" fill="#3f8fb0" stroke="#e8eef0" stroke-width="3"/>`).join('')+`<circle cx="${tip[0]}" cy="${tip[1]}" r="6" fill="#26383a"/>`};
const drawParts=()=>{$('partg').innerHTML=parts.map((p,i)=>p.on?shape(p.k,p.x,p.y,`class="part" data-i="${i}" tabindex="0" role="button" aria-label="Pick ${p.k?'square':'round'} part"`):'').join('');
  $('bing').innerHTML=bins.map((b,k)=>`<rect x="${b[0]-46}" y="${b[1]-38}" width="92" height="76" rx="4" fill="var(--card)" stroke="var(--line)" stroke-width="2"/><text x="${b[0]}" y="${b[1]+27}" text-anchor="middle" font-size="14">${k?'Square':'Round'}: ${counts[k]}</text>`).join('')};
$('arm').innerHTML=`<rect x="24" y="66" width="198" height="176" rx="4" fill="var(--card)" stroke="var(--line)" stroke-width="2"/><text x="24" y="54" font-size="14">Camera view</text><g id="bing"></g><g id="partg"></g><g id="armg" style="pointer-events:none"></g>`;
const go=(to,id)=>new Promise(res=>{const f=[...tip],T=calm?1:520;let t0;const step=t=>{if(id!==run)return res(false);t0??=t;const u=Math.min(1,(t-t0)/T),e=u*u*(3-2*u);tip=[f[0]+(to[0]-f[0])*e,f[1]+(to[1]-f[1])*e];drawArm();u<1?requestAnimationFrame(step):res(true)};requestAnimationFrame(step)});
const sort=async i=>{const p=parts[i];if(busy||!p?.on)return;busy=true;$('next').disabled=true;const id=run,px=[Math.round((p.x-24)*6.46),Math.round((p.y-66)*6.46)],mm=[Math.round((p.x-base[0])*4),Math.round((p.y-base[1])*4)];
  $('armread').textContent=`Camera pixel (${px}) becomes robot position (${mm[0]}, ${mm[1]}) mm`;
  if(!await go([p.x,p.y],id))return;p.on=0;held=p.k;drawParts();
  if(!await go([bins[p.k][0],bins[p.k][1]-10],id))return;held=null;counts[p.k]++;drawParts();
  if(!await go(home,id))return;busy=false;const left=parts.some(q=>q.on);$('next').disabled=!left;if(!left)$('armread').textContent='All six parts sorted.'};
$('partg').onclick=e=>{const i=e.target.dataset.i;if(i)sort(+i)};
$('partg').onkeydown=e=>{const i=e.target.dataset.i;if(i&&(e.key==='Enter'||e.key===' ')){e.preventDefault();sort(+i)}};
$('next').onclick=()=>sort(parts.findIndex(p=>p.on));
$('refill').onclick=()=>{run++;parts=start();counts=[0,0];held=null;busy=false;tip=[...home];$('next').disabled=false;$('armread').textContent='Select a part to pick it.';drawParts();drawArm()};
drawParts();drawArm();

/* 3. Data logger */
let sp=0,cu=0,tick=0,recT=0;const buf=[];
const sample=()=>{const th=$('thr').value/100;cu+=(th*(42-sp*.6)-cu)*.35;sp+=(th*25-sp)*.07;tick++;buf.push({t:tick*.2,s:Math.max(0,sp+rnd(-.12,.12)),c:Math.max(0,cu+rnd(-.5,.5))});if(buf.length>90)buf.shift()};
const drawLog=()=>{$('logplot').innerHTML=line(buf.map(b=>b.s/27),'var(--trace)',80)+line(buf.map(b=>b.c/44),'var(--red)',80);
  $('log').innerHTML='<b>Time, s</b><b>km/h</b><b>Amps</b><b>Throttle</b>'+buf.slice(-3).map(b=>`<span>${b.t.toFixed(1)}</span><span>${b.s.toFixed(1)}</span><span>${b.c.toFixed(1)}</span><span>${b.th??$('thr').value}%</span>`).join('');$('recn').textContent=tick+' samples'};
for(let i=0;i<90;i++){$('thr').value=i<25?70:i<45?15:i<70?90:55;sample();buf.at(-1).th=$('thr').value}drawLog();
$('rec').onclick=()=>{if(recT){clearInterval(recT);recT=0}else recT=setInterval(()=>{if(document.hidden)return;sample();buf.at(-1).th=$('thr').value;drawLog()},200);$('rec').textContent=recT?'Stop logging':'Start logging'};

/* 4. PLC rung with seal-in contact and high-level interlock */
let lvl=35,pump=false,drain=false,high=false,plcT=0;
const contact=(x,y,label,on,nc)=>`<g stroke="${on?'var(--red)':'var(--soft)'}" stroke-width="3"><path d="M${x-8} ${y-12}v24M${x+8} ${y-12}v24"/>${nc?`<path d="M${x-13} ${y+13}L${x+13} ${y-13}"/>`:''}</g><text x="${x}" y="${y-20}" text-anchor="middle" font-size="14">${label}</text>`;
const drawPlc=pressed=>{const c=on=>on?'var(--red)':'var(--soft)',w=(d,on)=>`<path d="${d}" fill="none" stroke="${c(on)}" stroke-width="3"/>`,h=lvl*1.4;
  $('plc').innerHTML=w('M14 30V180',true)+w('M14 70H42',true)+w('M58 70H102',pump)+w('M14 135H42',true)+w('M58 135H84V70',pump)+w('M118 70H172',pump)+w('M188 70H222',pump)+w('M258 70H284',pump)+w('M284 30V180',false)+contact(50,70,'Start',pressed)+contact(50,135,'Pump',pump)+contact(110,70,'Stop',true,1)+contact(180,70,'High level',!high,1)+`<circle cx="240" cy="70" r="18" fill="${pump?'var(--red)':'none'}" stroke="${c(pump)}" stroke-width="3"/><text x="240" y="42" text-anchor="middle" font-size="14">Pump</text>
  <rect x="318" y="30" width="84" height="150" rx="5" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/><rect x="323" y="${175-h}" width="74" height="${h}" fill="#4a9fb5"/><path d="M312 49h96" stroke="var(--red)" stroke-width="2" stroke-dasharray="6 4"/><text x="360" y="202" text-anchor="middle" font-size="15" font-weight="600">${Math.round(lvl)}% full</text>`;
  $('pstart').disabled=pump||high;$('pstop').disabled=!pump};
const say=()=>{const m=high?'Alarm: high level. The pump is locked out until the tank drains below 80%.':pump?'Pump running. Its own contact keeps the rung energised.':drain?'Pump off, tank draining.':'Pump off.';if($('plcread').textContent!==m)$('plcread').textContent=m};
const scan=()=>{if(document.hidden)return;lvl=Math.max(0,Math.min(100,lvl+(pump?1.6:0)-(drain?.8:0)));if(lvl>=90){high=true;pump=false}if(high&&lvl<80)high=false;if(!pump&&(!drain||lvl<=0)){clearInterval(plcT);plcT=0}drawPlc();say()};
const wake=()=>{plcT||=setInterval(scan,120)};
$('pstart').onclick=()=>{if(!high){pump=true;drawPlc(true);say();wake()}};
$('pstop').onclick=()=>{pump=false;drawPlc();say()};
$('drain').onclick=e=>{drain=!drain;e.currentTarget.setAttribute('aria-pressed',drain);say();wake()};
drawPlc();say();

/* 5. Energy */
const apps=[['Fridge',150,1],['Air con',1400,0],['Kettle',1800,0],['Lights',60,1],['Television',110,1]];
$('apps').innerHTML=apps.map((a,i)=>`<div class="app"><button data-i="${i}">${a[0]}</button><div class="bar"><i></i></div><span></span></div>`).join('');
const drawE=()=>{$('watt').textContent=apps.reduce((s,a)=>s+a[1]*a[2],0).toLocaleString('en-IN')+' W';document.querySelectorAll('.app').forEach((r,i)=>{const a=apps[i];r.children[0].setAttribute('aria-pressed',!!a[2]);r.querySelector('i').style.width=a[2]*a[1]/18+'%';r.children[2].textContent=a[2]?a[1]+' W':'Off'})};
$('apps').onclick=e=>{const b=e.target.closest('button');if(b){const a=apps[b.dataset.i];a[2]=1-a[2];drawE()}};drawE();

/* 7. Substation: the same scene drawn twice, in visible colours and as heat */
const heat=t=>{const s=[[22,12,66],[106,27,138],[201,54,63],[245,138,31],[255,243,160]],x=Math.min(3.999,t*4),i=x|0,f=x-i;return`rgb(${s[i].map((v,k)=>Math.round(v+(s[i+1][k]-v)*f))})`};
const site=c=>{const R=(x,y,w,h,v,t,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c(v,t)}"/>`,L=(d,v,t,w)=>`<path d="${d}" fill="none" stroke="${c(v,t)}" stroke-width="${w}"/>`,C=(x,y,a,b,v,t)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c(v,t)}"/>`;
const ins=(x,y,n,t)=>Array.from({length:n},(_,i)=>R(x-9,y+i*9,18,6,'#8a4a35',t,3)).join('')+R(x-3,y-3,6,n*9+4,'#6d3828',t);
return R(0,0,640,240,'#bfdbe6',.05)+R(0,232,640,98,'#b3aa9a',.24)+C(585,130,48,62,'#4d7f46',.16)+C(552,165,34,42,'#5d9152',.18)+R(578,180,12,58,'#6b5038',.2)
+[70,510].map(x=>R(x,42,10,196,'#8b979b',.2)).join('')+R(60,42,470,9,'#8b979b',.22)+L('M75 60H515','#4b5559',.42,4)
+ins(150,54,5,.34)+ins(400,54,5,.34)+L('M150 102V140M400 102V128','#4b5559',.45,4)
+R(120,176,9,62,'#8b979b',.2)+R(172,176,9,62,'#8b979b',.2)+ins(125,140,4,.3)+ins(176,140,4,.3)+L('M125 138L176 134','#c58a45',.7,6)+C(176,135,8,8,'#c58a45',1)
+R(240,156,120,82,'#6f8791',.52,4)+[0,1,2,3,4].map(i=>R(250+i*21,166,12,62,'#5b727c',.62,2)).join('')+R(256,132,88,16,'#7d959f',.45,8)+ins(272,96,4,.4)+ins(328,96,4,.55)+L('M272 94V60M328 94V60','#4b5559',.5,4)
+R(376,170,48,68,'#d8dcdc',.36,3)+ins(400,128,5,.34)+R(388,182,24,14,'#2f7d4a',.36)+R(384,206,32,20,'#f0c33c',.3,2)
+R(462,196,12,24,'#e2762b',.55,4)+C(468,186,7,7,'#c98f68',.72)+C(468,182,8,5,'#f4d03a',.5)+R(462,220,5,20,'#2b3f58',.5)+R(469,220,5,20,'#2b3f58',.5)
+C(300,258,44,8,'#40352a',.44)+R(40,268,52,26,'#8d8475',.26,3)+R(47,274,38,14,'#4a443b',.3,2)+R(520,276,26,7,'#e8e4da',.24,3)+R(538,284,24,5,'#7a7f82',.22)+R(70,196,10,20,'#a5562e',.2)};
$('scene').innerHTML=site(v=>v)+`<g id="hot">${site((v,t)=>heat(t))}</g><g id="ring"></g>`;
const checks=[['Temperature measurement',176,135,20,'Find joints that run hotter than they should.'],['SF6 gas leakage',400,150,30,'Look for escaping insulating gas around the breaker.'],['Corrosion',75,206,20,'Spot rust on steel structures.'],['Structural alignment',300,47,26,'See whether beams and supports have shifted.'],['Distance calculation',224,196,24,'Measure the clearance between equipment.'],['Safety work monitoring',468,206,32,'Watch that people on site are working safely.'],['Isolator condition',150,140,38,'Check the blades and contacts of the isolator.'],['Tagging (LOTO) and nameplates',400,216,22,'Read lockout tags and equipment nameplates.'],['Vegetation encroachment',560,155,48,'Notice plants growing too close to live parts.'],['Cotton waste, tools and scrap',541,281,26,'Find items left behind on the ground.'],['Earth pit',66,281,30,'Inspect the pit where equipment is earthed.'],['Breaker and earth switch position',400,189,18,'Read whether the switch is open or closed.'],['Insulator condition',400,76,30,'Look for cracks, dirt or damage on insulators.'],['Oil leakage',300,256,46,'Detect oil pooling under the transformer.']];
/* Working checks, by position in the list above. Add a number here when another one is finished. */
const done=[0,2,3,8,10,13];
$('checks').innerHTML=[['Working now',1],['In development',0]].map(([n,d])=>{const l=checks.map((c,i)=>i).filter(i=>done.includes(i)==d);return`<h4>${n} (${l.length})</h4>${l.map(i=>`<button data-i="${i}">${checks[i][0]}</button>`).join('')}`}).join('');
const check=i=>{const [n,x,y,r,t]=checks[i];$('ring').innerHTML=`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#0d2426" stroke-width="7"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="3.5"/>`;$('checkread').textContent=n+(done.includes(i)?', working now: ':', in development: ')+t;document.querySelectorAll('#checks button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i===i))};
$('checks').onclick=e=>{const b=e.target.closest('button');if(b)check(+b.dataset.i)};
const blend=()=>$('hot').setAttribute('opacity',$('mix').value/100);$('mix').oninput=blend;blend();check(0);

/* 8. LoRa: air time from the standard formula (8 bytes, 125 kHz, 4/5 coding); reach is relative */
const buggy=(x,y,gpr)=>`<g transform="translate(${x} ${y})"><rect x="-24" y="-22" width="48" height="12" rx="2" fill="#c9d2d4"/><rect x="-19" y="-12" width="38" height="7" fill="#26383a"/>${gpr?'<rect x="-13" y="-6" width="26" height="6" fill="#e8a33a"/>':'<path d="M14 -22V-38" stroke="#c9d2d4" stroke-width="2.5"/>'}<circle cx="-17" cy="-3" r="8" fill="#0a1a1b" stroke="#8fa3a5" stroke-width="2"/><circle cx="17" cy="-3" r="8" fill="#0a1a1b" stroke="#8fa3a5" stroke-width="2"/></g>`;
let far=30,sent=null,note='';
const air=s=>{const T=2**s/125,d=s>10?1:0;return T*(12.25+8+Math.max(0,Math.ceil((64-4*s+44)/(4*(s-2*d))))*5)},reach=s=>100*1.24**(s-12),X=d=>44+d*3.4;
const drawL=()=>{const s=+$('sf').value,r=X(reach(s)),ok=far<=reach(s);$('lora').innerHTML=`<rect x="44" y="30" width="${r-44}" height="90" fill="var(--trace)" opacity=".16"/><path d="M${r} 30V120" stroke="var(--trace)" stroke-width="2" stroke-dasharray="5 4"/><text x="${r-6}" y="22" text-anchor="end" font-size="14">Radio reach</text><path d="M10 120H410" stroke="var(--soft)" stroke-width="2"/><path d="M34 120V62M24 120L34 84L44 120" stroke="var(--ink)" stroke-width="3" fill="none"/><circle cx="34" cy="58" r="5" fill="var(--red)"/><text x="12" y="140" font-size="14">Controller</text>${buggy(X(far),117)}${sent!==null?`<circle cx="${34+(X(far)+14-34)*sent}" cy="70" r="6" fill="var(--red)"/>`:''}`;
$('loraread').textContent=(note||(ok?'Vehicle in reach.':'Out of reach. Move the radio setting towards Further.'))+` One command takes ${Math.round(air(s))} ms.`};
const send=dir=>{if(sent!==null)return;const s=+$('sf').value,T=air(s);let t0;note='';$('fwd').disabled=$('back').disabled=$('sf').disabled=true;const f=t=>{t0??=t;sent=Math.min(1,(t-t0)/T);if(sent<1){drawL();requestAnimationFrame(f);return}sent=null;if(far<=reach(s)){const n=Math.max(8,Math.min(100,far+dir*10));note=n===far?'End of the track.':'Command received.';far=n}else note='Command lost, the vehicle is out of reach.';$('fwd').disabled=$('back').disabled=$('sf').disabled=false;drawL()};requestAnimationFrame(f)};
$('fwd').onclick=()=>send(1);$('back').onclick=()=>send(-1);$('sf').oninput=()=>{note='';drawL()};drawL();

/* 9. GPR: echo time from each buried point gives the arch shape */
const cv=$('radar'),cx=cv.getContext('2d'),W=420,H=170;let objs,full,seen=false;
const bury=()=>{objs=[[rnd(60,120),rnd(45,80)],[rnd(185,240),rnd(60,105)],[rnd(310,365),rnd(40,90)]];full=cx.createImageData(W,H);
const rick=u=>(1-2*u*u)*Math.exp(-u*u);
for(let x=0;x<W;x++)for(let y=0;y<H;y++){let v=1.1*rick((y-10)/4)+.3*rick((y-128-7*Math.sin(x/50))/5)+rnd(-.09,.09);for(const[a,d]of objs){const p=Math.hypot(d,x-a);v+=1.1*(d/p)**1.6*rick((y-p)/5)}const g=Math.max(0,Math.min(255,122+v*120)),i=(y*W+x)*4;full.data[i]=full.data[i+1]=full.data[i+2]=g;full.data[i+3]=255}drawG()};
const drawG=()=>{const x=Math.round($('pos').value*W/100);cx.fillStyle='#0a2426';cx.fillRect(0,0,W,H);if(x)cx.putImageData(full,0,0,0,0,x,H);cx.fillStyle='#ff7a78';cx.fillRect(Math.min(x,W-2),0,2,H);
if(seen)for(const[a,d]of objs){cx.beginPath();cx.arc(a,d,8,0,7);cx.lineWidth=5;cx.strokeStyle='#0a2426';cx.stroke();cx.lineWidth=2.5;cx.strokeStyle='#ffb84d';cx.stroke()}
$('cart').innerHTML=`<path d="M0 60H420" stroke="var(--soft)" stroke-width="3"/>${buggy(Math.max(26,Math.min(W-26,x)),58,1)}`;
const n=objs.filter(o=>o[0]+25<x).length;$('gprread').textContent=n?`${n} ${n>1?'arches':'arch'} so far. The top of each arch marks the object.`:'No arches yet. Keep driving.'};
$('pos').oninput=drawG;$('ground').onclick=()=>{seen=false;$('reveal').setAttribute('aria-pressed',false);bury()};$('reveal').onclick=()=>{seen=!seen;$('reveal').setAttribute('aria-pressed',seen);drawG()};bury();

/* 10. Three-joint arm: forward kinematics for the sliders, inverse kinematics for pick and place */
{
const Z0=34,A1=82,A2=78,D=Math.PI/180,P=(x,y,z)=>[210+(x*.35+y*.95),176+x*.42-y*.08-z];
let j=[0,100,95],block=[105,-55],pad=[95,65],hold=false,busy=false;
const fk=([b,s,e])=>{const f=(r,z)=>[r*Math.cos(b*D),r*Math.sin(b*D),z],r1=A1*Math.cos(s*D),z1=Z0+A1*Math.sin(s*D);return[f(0,0),f(0,Z0),f(r1,z1),f(r1+A2*Math.cos((s-e)*D),z1+A2*Math.sin((s-e)*D))]};
const ik=(x,y,z)=>{const r=Math.hypot(x,y),h=z-Z0,d=Math.min(Math.hypot(r,h),A1+A2-.1),e=Math.acos((d*d-A1*A1-A2*A2)/(2*A1*A2)),s=Math.atan2(h,r)+Math.atan2(A2*Math.sin(e),A1+A2*Math.cos(e));return[Math.atan2(y,x)/D,s/D,e/D]};
const quad=(x,y,w,c)=>`<path d="M${[[-w,-w],[w,-w],[w,w],[-w,w]].map(([a,b])=>P(x+a,y+b,0)).join('L')}Z" fill="${c}"/>`;
const cube=(x,y,z)=>{const w=9,h=18,f=(l,c)=>`<path d="M${l.map(p=>P(x+p[0]*w,y+p[1]*w,z+p[2]*h)).join('L')}Z" fill="${c}"/>`;return f([[1,-1,0],[1,1,0],[1,1,1],[1,-1,1]],'#cf1f2b')+f([[-1,-1,0],[1,-1,0],[1,-1,1],[-1,-1,1]],'#94121c')+f([[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],'#f2676f')};
const draw=()=>{const p=fk(j),q=p.map(v=>P(...v)),t=p[3],b=hold?cube(t[0],t[1],t[2]-18):cube(...block,0),front=!hold&&block[0]>t[0];
$('a3').innerHTML=`<path d="M${[[-60,-150],[140,-150],[140,130],[-60,130]].map(([a,c])=>P(a,c,0)).join('L')}Z" fill="var(--card)" stroke="var(--line)" stroke-width="2"/>${quad(...pad,17,'color-mix(in srgb,var(--trace) 35%,transparent)')}<path d="M${P(0,0,0)}L${P(t[0],t[1],0)}" stroke="var(--soft)" stroke-width="2" stroke-dasharray="4 5"/>${front?'':b}<ellipse cx="${q[0][0]}" cy="${q[0][1]}" rx="26" ry="12" fill="#4b5d60"/>${[['#6d7f82',18],['#c9d2d4',12]].map(([c,w])=>`<polyline points="${q.join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}${q.slice(1,3).map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="10" fill="#3f8fb0" stroke="#e8eef0" stroke-width="3"/>`).join('')}<circle cx="${q[3][0]}" cy="${q[3][1]}" r="6" fill="#26383a"/>${front?b:''}`;
$('a3read').textContent=t[2]<0?'The gripper would be below the table. Raise the shoulder.':`Gripper at x ${Math.round(t[0])}, y ${Math.round(t[1])}, height ${Math.round(t[2])}`;
[0,1,2].forEach(i=>$('j'+i).value=j[i])};
[0,1,2].forEach(i=>$('j'+i).oninput=e=>{if(!busy){j[i]=+e.target.value;draw()}});
const to=g=>new Promise(res=>{const f=[...j],T=calm?1:480;let t0;const st=t=>{t0??=t;const u=Math.min(1,(t-t0)/T),k=u*u*(3-2*u);j=f.map((v,i)=>v+(g[i]-v)*k);draw();u<1?requestAnimationFrame(st):res()};requestAnimationFrame(st)});
$('a3go').onclick=async()=>{if(busy)return;busy=true;const ctl=['a3go','j0','j1','j2'];ctl.forEach(i=>$(i).disabled=true);const a=[...block],b=[...pad];
await to(ik(...a,60));await to(ik(...a,18));hold=true;await to(ik(...a,60));await to(ik(...b,60));await to(ik(...b,18));hold=false;block=b;pad=a;await to(ik(...b,60));await to([0,100,95]);busy=false;ctl.forEach(i=>$(i).disabled=false)};
draw();
}

/* 11. Line robot: three simulated infrared sensors steer it, a front sensor spots obstacles */
{
const N=400,path=Array.from({length:N},(_,i)=>{const a=i/N*2*Math.PI;return[210+168*Math.cos(a),120+78*Math.sin(a)+20*Math.sin(3*a)]});
const near=(x,y)=>{let b=1e9,k=0;path.forEach((p,i)=>{const d=(p[0]-x)**2+(p[1]-y)**2;if(d<b){b=d;k=i}});return[Math.sqrt(b),k]};
let x,y,h,mode,last,obs=[],orbit,swept,turnLeft,on=false,raf=0,see=[0,1,0],trips=0;
const reset=()=>{[x,y]=path[60];h=Math.atan2(path[63][1]-y,path[63][0]-x);mode='line';last=0};
const step=()=>{see=[-8,0,8].map(o=>near(x+13*Math.cos(h)-o*Math.sin(h),y+13*Math.sin(h)+o*Math.cos(h))[0]<5?1:0);let v=1.25;
if(mode==='line'){const o=obs.find(o=>{const d=Math.hypot(o[0]-x,o[1]-y),a=Math.atan2(o[1]-y,o[0]-x)-h;return d<36&&Math.cos(a)>.6});
 if(o){mode='round';orbit=o;swept=0;const c=Math.cos(h)*(120-y)-Math.sin(h)*(210-x);turnLeft=c>0?1:-1;trips++;return}
 if(see[0]!==see[2])last=see[2]?1:-1;else if(see[1])last=0;h+=last*.065}
else if(mode==='round'){const dx=x-orbit[0],dy=y-orbit[1],d=Math.hypot(dx,dy),a=Math.atan2(dy,dx),want=a-turnLeft*Math.PI/2+turnLeft*Math.max(-1,Math.min(1,(d-31)*.12))*-1;
 let e=want-h;e=Math.atan2(Math.sin(e),Math.cos(e));h+=Math.max(-.14,Math.min(.14,e));swept+=v/d;if(swept>1.7&&(see[0]||see[1]||see[2])){mode='join';swept=0}}
else{h+=turnLeft*.1;swept+=.1;v=.35;if(swept>1.15){mode='line';last=0}}
x+=v*Math.cos(h);y+=v*Math.sin(h)};
const draw=()=>{const g=h/Math.PI*180;$('lf').innerHTML=`<rect width="420" height="240" rx="4" fill="#eceeec"/><path d="M${path.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')}Z" fill="none" stroke="#1b2b2d" stroke-width="9"/>${obs.map(o=>`<g transform="translate(${o[0]} ${o[1]})"><rect x="-11" y="-9" width="22" height="22" rx="2" fill="#00000030"/><rect x="-11" y="-12" width="22" height="22" rx="2" fill="#d9822b"/><path d="M-11 -1H11M0 -12V10" stroke="#a75d16" stroke-width="2"/></g>`).join('')}<g transform="translate(${x} ${y}) rotate(${g})"><rect x="-13" y="-13" width="12" height="5" rx="2" fill="#0d2426"/><rect x="-13" y="8" width="12" height="5" rx="2" fill="#0d2426"/><rect x="-14" y="-9" width="26" height="18" rx="5" fill="#2f7f9e" stroke="#fff" stroke-width="1.5"/>${[-8,0,8].map((o,i)=>`<circle cx="13" cy="${o}" r="3.4" fill="${see[i]?'#e3262e':'#fff'}" stroke="#0d2426" stroke-width="1"/>`).join('')}</g>`;
const m=!on?'Robot stopped. Select the floor to place an obstacle on the line.':mode==='line'?'Following the line. Red dots are sensors that see it.':'Obstacle ahead. Driving around it.';if($('lfread').textContent!==m)$('lfread').textContent=m};
const loop=()=>{if(!on)return;step();draw();raf=requestAnimationFrame(loop)};
const add=k=>{const p=path[k];if(obs.length>=4||Math.hypot(p[0]-x,p[1]-y)<55||obs.some(o=>Math.hypot(p[0]-o[0],p[1]-o[1])<95))return false;obs.push(p);draw();return true};
$('lfgo').onclick=()=>{on=!on;$('lfgo').textContent=on?'Stop robot':'Start robot';on?loop():(cancelAnimationFrame(raf),draw())};
$('lf').onclick=e=>{const b=$('lf').getBoundingClientRect();if(!add(near((e.clientX-b.left)*420/b.width,(e.clientY-b.top)*240/b.height)[1]))$('lfread').textContent='Too close to the robot or another obstacle. Try another spot.'};
$('lfadd').onclick=()=>{for(let i=0;i<60;i++)if(add(Math.random()*N|0))return;$('lfread').textContent='No room for another obstacle.'};
$('lfclr').onclick=()=>{obs=[];if(mode!=='line')reset();draw()};
reset();obs=[path[170]];draw();$('lf')._state=()=>({x,y,mode,off:near(x,y)[0],trips});$('lf')._step=step;
}

/* 12. Walker: scripted illustration of how training changes an attempt */
{
let raf=0,dist=0,t=0,fall=0,cam=0,goal=0,skill=.35;
const curve=u=>-100+400/(1+Math.exp(-(u-.5)*9));
const draw=()=>{const ph=t*7,am=.25+.35*skill,up=fall?Math.min(1,fall):0,hy=92+up*46+(raf?Math.sin(ph*2)*2:0),til=up*1.35+(raf&&skill<.75?Math.sin(t*4)*.16*(1-skill):0);
const leg=(o,c)=>{const a=(raf||dist?Math.sin(ph+o):o?-.5:.5)*am+up*.8,k=.25+Math.max(0,Math.cos(ph+o))*.7*(raf?1:.3)+up*.9,x1=150+30*Math.sin(a),y1=hy+12+30*Math.cos(a),x2=x1+30*Math.sin(a-k),y2=Math.min(156,y1+30*Math.cos(a-k));return`<polyline points="150,${hy+10} ${x1},${Math.min(156,y1)} ${x2},${y2}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`};
const marks=Array.from({length:12},(_,i)=>{const m=Math.floor(cam/2)*2-4+i*2,x=150+(m-cam)*34;return m<0||m>20?'':`<path d="M${x} 158v8" stroke="var(--soft)" stroke-width="2"/><text x="${x}" y="182" text-anchor="middle" font-size="13">${m} m</text>`}).join('');
const fx=150+(20-cam)*34;
$('bw').innerHTML=`<rect width="420" height="190" fill="var(--card)" rx="4"/><path d="M0 158H420" stroke="var(--ink)" stroke-width="3"/>${marks}<path d="M${fx} 158V96" stroke="var(--ink)" stroke-width="3"/><path d="M${fx} 96h26l-7 9 7 9h-26z" fill="var(--red)"/>${leg(Math.PI,'#6d9aa0')}<g transform="rotate(${til*57} 150 ${hy})"><path d="M122 ${hy-14}h46l12 14-8 14h-50z" fill="#3f8fb0"/><circle cx="168" cy="${hy-2}" r="4" fill="#fff"/></g>${leg(0,'#a9d2d6')}
<g transform="translate(292 14)"><text x="0" y="8" font-size="13">Reward</text><path d="M0 60H112" stroke="var(--line)" stroke-width="1.5"/><path d="M${Array.from({length:29},(_,i)=>`${i*4} ${(58-(curve(i/28)+100)/9.5).toFixed(1)}`).join('L')}" fill="none" stroke="var(--trace)" stroke-width="2.5"/><circle cx="${skill*112}" cy="${58-(curve(skill)+100)/9.5}" r="5" fill="var(--red)"/></g>`};
const stage=()=>skill<.3?'Early training: it barely knows how to stand.':skill<.7?'Halfway: it takes steps, then loses balance.':'Late training: a steady gait.';
$('bwt').oninput=e=>{skill=e.target.value/100;if(!raf){dist=cam=fall=t=0;draw()}$('bwread').textContent=stage()};skill=.35;
$('bwgo').onclick=()=>{cancelAnimationFrame(raf);dist=cam=fall=t=0;const s=skill;goal=s>.8?20:Math.max(.6,20*s**2.2*rnd(.75,1.2));$('bwt').disabled=$('bwgo').disabled=true;$('bwread').textContent='Walking...';let p;
const f=n=>{const d=Math.min(.04,(n-(p??n))/1000);p=n;if(dist<goal){t+=d;dist=Math.min(goal,dist+d*(1.6+3.4*s));cam=dist}else if(goal<20)fall+=d*3;
if((goal>=20&&dist>=20)||fall>=1){raf=0;draw();$('bwt').disabled=$('bwgo').disabled=false;$('bwread').textContent=goal>=20?'Reached the flag at 20 m without falling.':`Fell after ${goal.toFixed(1)} m. Give it more training and run again.`;return}draw();raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
draw();$('bwread').textContent=stage();
}

/* 13. Race cars: a tiny policy improved by keeping the best driver and varying it */
{
const N=300,HALF=15,mid=Array.from({length:N},(_,i)=>{const a=i/N*2*Math.PI,q=1+.17*Math.cos(3*a+.6)-.1*Math.sin(2*a);return[200+158*q*Math.cos(a),120+82*q*Math.sin(a)]});
const gw=210,gh=120,idx=new Int16Array(gw*gh).fill(-1);
for(let i=0;i<N;i++){const[a,b]=mid[i];for(let y=Math.max(0,(b-HALF)>>1);y<=Math.min(gh-1,(b+HALF)>>1);y++)for(let x=Math.max(0,(a-HALF)>>1);x<=Math.min(gw-1,(a+HALF)>>1);x++){const d=(x*2-a)**2+(y*2-b)**2;if(d<HALF*HALF){const c=idx[y*gw+x];if(c<0||d<(x*2-mid[c][0])**2+(y*2-mid[c][1])**2)idx[y*gw+x]=i}}}
const at=(x,y)=>x<0||y<0||x>=420||y>=240?-1:idx[(y>>1)*gw+(x>>1)],rays=[-1.2,-.6,0,.6,1.2];
const gauss=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random());
let best,bestScore,gen,cars,raf=0,on=false,won,n;
const spawn=w=>({w,x:mid[0][0],y:mid[0][1],h:Math.atan2(mid[2][1]-mid[0][1],mid[2][0]-mid[0][0]),v:1,i:0,p:0,ok:true});
const next=()=>{gen++;n=0;cars=Array.from({length:14},(_,k)=>spawn(best?(k?best.map(v=>v+gauss()*(k<9?.16:.4)):best):Array.from({length:12},()=>gauss()*.3)))};
const step=()=>{n++;for(const c of cars){if(!c.ok)continue;const s=rays.map(a=>{let d=4;const X=Math.cos(c.h+a),Y=Math.sin(c.h+a);while(d<84&&at(c.x+X*d,c.y+Y*d)>=0)d+=4;return d/84});
let st=c.w[10],th=c.w[11];s.forEach((v,k)=>{st+=c.w[k]*v;th+=c.w[5+k]*v});c.h+=Math.tanh(st)*.085;c.v+=(1.5+1.7/(1+Math.exp(-th))-c.v)*.1;c.x+=Math.cos(c.h)*c.v;c.y+=Math.sin(c.h)*c.v;
const i=at(c.x,c.y);if(i<0){c.ok=false;continue}let d=i-c.i;if(d<-N/2)d+=N;if(d>N/2)d-=N;c.p+=d;c.i=i;if(c.p<-6||(n>90&&c.p<8))c.ok=false;if(c.p>=N){won=true}}
if(won||n>900||!cars.some(c=>c.ok)){const b=cars.reduce((a,c)=>c.p>a.p?c:a);if(b.p>bestScore){bestScore=b.p;best=b.w}return true}return false};
const pct=()=>Math.min(99,Math.max(0,Math.round(Math.max(bestScore,...cars.map(c=>c.p))/N*100)));
const track='M'+mid.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';
$('rc').innerHTML=`<rect width="420" height="240" rx="4" fill="#5c8a52"/><path d="${track}" fill="none" stroke="#f2f2ee" stroke-width="${HALF*2+5}"/><path d="${track}" fill="none" stroke="#4a5052" stroke-width="${HALF*2}"/><path d="${track}" fill="none" stroke="#d9dcda" stroke-width="1.5" stroke-dasharray="7 9"/><path d="M${mid[0][0]-HALF} ${mid[0][1]}h${HALF*2}" stroke="#fff" stroke-width="5" stroke-dasharray="5 5"/><g id="rcc"></g>`;
const draw=()=>{const lead=cars.reduce((a,c)=>c.p>a.p?c:a);$('rcc').innerHTML=[...cars.filter(c=>c!==lead),lead].map(c=>`<g transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${(c.h*57.3).toFixed(1)})" opacity="${c===lead?1:c.ok?.65:.25}"><rect x="-8" y="-4.5" width="16" height="9" rx="2.5" fill="${c===lead?'#e3262e':'#f1f4f4'}"/><rect x="0" y="-3.5" width="4" height="7" fill="#16282a"/></g>`).join('')};
const say=()=>{const m=won?`Round ${gen}: a car finished a full lap.`:gen===1&&!on?'14 cars that have never driven before.':`Round ${gen}. Best so far: ${pct()}% of a lap.`;if($('rcread').textContent!==m)$('rcread').textContent=m};
const btn=()=>{$('rcgo').textContent=on?'Pause':won?'Learn again':'Start learning'};
const loop=()=>{if(!on)return;for(let k=0;k<3;k++)if(step()){if(won){on=false;draw();say();btn();return}next();break}draw();say();raf=requestAnimationFrame(loop)};
const fresh=()=>{on=false;cancelAnimationFrame(raf);best=null;bestScore=0;gen=0;won=false;next();draw();say();btn()};
$('rcgo').onclick=()=>{if(won)fresh();on=!on;btn();say();if(on)loop()};$('rcnew').onclick=fresh;fresh();
$('rc')._train=()=>{fresh();while(!won&&gen<80)if(step()&&!won)next();const g=gen;fresh();return g};
}

/* 14. Voting: each block's seal is the SHA-256 of its vote plus the previous seal */
{
const pr=[];for(let i=2;pr.length<64;i++)if(pr.every(p=>i%p))pr.push(i);const fr=(v,p)=>{const r=v**p;return(r-Math.floor(r))*2**32|0},K=pr.map(p=>fr(p,1/3)),H0=pr.slice(0,8).map(p=>fr(p,1/2));
const sha=str=>{const b=[...new TextEncoder().encode(str)],l=b.length*8;b.push(128);while(b.length%64!==56)b.push(0);for(let i=7;i>=0;i--)b.push(i>3?0:l>>>(i*8)&255);let h=[...H0];const R=(x,n)=>x>>>n|x<<32-n;
for(let o=0;o<b.length;o+=64){const w=[];for(let i=0;i<64;i++){if(i<16)w[i]=b[o+i*4]<<24|b[o+i*4+1]<<16|b[o+i*4+2]<<8|b[o+i*4+3];else{const a=w[i-15],c=w[i-2];w[i]=(R(a,7)^R(a,18)^a>>>3)+(R(c,17)^R(c,19)^c>>>10)+w[i-16]+w[i-7]|0}}
let[a,c,d,e,f,g,i2,j]=h;for(let i=0;i<64;i++){const t1=j+(R(f,6)^R(f,11)^R(f,25))+(f&g^~f&i2)+K[i]+w[i]|0,t2=(R(a,2)^R(a,13)^R(a,22))+(a&c^a&d^c&d)|0;j=i2;i2=g;g=f;f=e+t1|0;e=d;d=c;c=a;a=t1+t2|0}h=[a,c,d,e,f,g,i2,j].map((v,i)=>v+h[i]|0)}return h.map(v=>(v>>>0).toString(16).padStart(8,'0')).join('')};
$('chain')._sha=sha;const names=['Asha','Ravi','Meera'];let ch=[];
const seal=(b,p)=>sha(`${b.n}|${b.vote}|${p}`);
const cast=v=>{const p=ch.at(-1)?.seal||'0'.repeat(64),b={n:ch.length+1,vote:v,was:v,prev:p};b.seal=seal(b,p);ch.push(b)};
const draw=()=>{const bad=ch.map(b=>seal(b,b.prev)!==b.seal),k=bad.indexOf(true);
$('chain').innerHTML=ch.map((b,i)=>`<div class="blk${bad[i]?' bad':''}"><b>Voter ${b.n}: ${b.vote}</b>Seal ${b.seal.slice(0,8)}<br>${bad[i]?'Now gives '+seal(b,b.prev).slice(0,8):'Previous '+(i?b.prev.slice(0,8):'none')}<button data-i="${i}">Tamper with vote</button></div>`).join('');
$('vread').textContent=k<0?`${ch.length} votes, all valid. `+names.map(n=>`${n} ${ch.filter(b=>b.vote===n).length}`).join(', ')+'.':`Tampering found at voter ${ch[k].n}. The vote no longer matches its seal.`;
$('vfix').disabled=k<0;document.querySelectorAll('#vb button').forEach(b=>b.disabled=k>=0)};
$('vb').onclick=e=>{const v=e.target.dataset.c;if(v){cast(v);draw();$('chain').scrollLeft=1e6}};
$('chain').onclick=e=>{const i=e.target.dataset.i;if(i){const b=ch[i],l=$('chain').scrollLeft;b.vote=names[(names.indexOf(b.vote)+1)%3];draw();$('chain').scrollLeft=l;$('chain').querySelector(`[data-i="${i}"]`).focus({preventScroll:true})}};
$('vfix').onclick=()=>{ch.forEach(b=>b.vote=b.was);draw()};
['Asha','Meera','Asha'].forEach(cast);draw();
}

/* 6. Skills. Letters: A 3-DOF arm, I line robot, W walker, C race car, B voting, M MITRA, L logger, P PLC, V vision, E energy, S substation, R LoRa, G GPR */
const groups={'Instrumentation':'Sensors and transducers:MLE|Data acquisition:MLE|Vehicle telemetry:M|Signal analysis:M|Real-time monitoring:MLPES|Thermal imaging:S|Ground penetrating radar:G|Testing and validation:MLP|Calibration:V',
'Embedded systems':'ESP32-S3:L|Raspberry Pi 5:M|Arduino:LA|Embedded C/C++:L|Embedded Linux:|GPIO:|Serial communication:',
'Communication':'CAN bus:M|CAN protocol analysis:M|USB-CAN:M|Modbus TCP/IP:P|Ethernet/IP:P|TCP/IP:P|LoRa:R',
'Robotics':'Robot kinematics:VA|Motion planning:VA|Servo and motor control:AI|Autonomous navigation:I|Sensor fusion:I|Computer vision:VC|ROS:',
'AI and machine learning':'Reinforcement learning:WC|PyTorch:WC|Stable-Baselines3:WC|Gymnasium:W|TensorBoard:C|Convolutional networks:C',
'Software and blockchain':'Solidity:B|Ethereum:B|Smart contracts:B|MetaMask:B|Ganache:B|Backend APIs:B|C#:|SQL:',
'Programming and tools':'Python:MWC|C/C++:L|MATLAB:M|LabVIEW:M|Linux:|Git:|Data visualization:MPE',
'Industrial automation':'PLC programming:P|Mitsubishi PLC:P|Allen-Bradley PLC:P|HMI development:P|Analog and digital I/O:P',
'Engineering':'System integration:MLPVESG|Prototype development:MLVGA|Mount design and fabrication:G|Feasibility studies:M|Proof of concept:M|Hardware testing:ML|Troubleshooting:MP|Technical documentation:M|Project leadership:SG'};
const names=[['','All skills'],['M','MITRA telemetry'],['S','Substation inspection'],['R','LoRa control'],['G','GPR on VMEM'],['V','Robotic sorting'],['L','Data logger'],['A','3-DOF arm'],['I','Line robot'],['W','Walking robot'],['C','Race car'],['P','PLC and HMI'],['E','Energy monitoring'],['B','Voting']];
$('groups').innerHTML=Object.entries(groups).map(([g,s])=>`<div class="grp"><h3>${g}</h3><ul>${s.split('|').map(x=>{const [n,k]=x.split(':');return`<li data-k="${k}">${n}</li>`}).join('')}</ul></div>`).join('');
$('filters').innerHTML=names.map(([k,n])=>`<button data-k="${k}" aria-pressed="${!k}">${n}</button>`).join('');
$('filters').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;$('groups').classList.toggle('lit',!!k);document.querySelectorAll('#groups li').forEach(l=>l.classList.toggle('on',!!k&&l.dataset.k.includes(k)));document.querySelectorAll('#filters button').forEach(x=>x.setAttribute('aria-pressed',x===b))};

$('copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText('saumyashah516@gmail.com');b.textContent='Email copied'}catch{b.textContent='Select the address above to copy it'}setTimeout(()=>b.textContent='Copy email',2200)};
}
