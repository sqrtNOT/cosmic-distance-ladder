"use strict";
// The measurement model: your readings, the maths at each rung, and where every error bar comes from.
// No DOM here, so tests/check.mjs can run it in Node.

// ======================= constants =======================
const AU=1.495978707e11, PC=3.0857e16, LY=9.4607e15, RE=6.371e6, D2R=Math.PI/180, AS=D2R/3600, C_KMS=299792.458;
const MARS_AU=0.381;           // Earth–Mars distance at the 1672 opposition, in AU (from Kepler's laws)
const CEPH_OBS=19.66;          // observed mean apparent magnitude of our M31 Cepheid (dimmed by dust)
const DUST=0.5;                // extinction toward it, in magnitudes
const Z_SN=0.1;                // redshift of our supernova host
const GNOMON=100;              // gnomon height in cm
const MASER_ERR=0.015;         // NGC 4258 water-maser geometric distance, 7.576 Mpc ± 1.5% (Reid et al. 2019)
const RADAR_ERR=1e-9;          // radar and spacecraft ranging of the AU: metres in 150 million km

// real geography, 240 BC: Sun overhead at noon on the June solstice at latitude 23.73° (the obliquity then).
// Syene (Aswan) is at 24.09° N, so the Sun was 0.36° from its zenith. Alexandria is 7.11° further north and ~3° west.
const SYENE_LL=[24.088,32.90],ALEX_LL=[31.198,29.92],SUN_LAT=23.73,TROPIC_OFF=SYENE_LL[0]-SUN_LAT;
const ALEX_SHADOW=GNOMON*Math.tan((ALEX_LL[0]-SUN_LAT)*D2R);   // the real noon shadow of a 1 m stick: 13.11 cm (7.47°)
const MODERN_SURVEY_KM=790.6;  // Syene to Alexandria, north–south component (7.11° of latitude)

// ======================= your measurement chain =======================
// every value here is something YOU measure in an instrument (or a switch you set)
const HIST  ={tropic:false,shadow:12.63,distKm:787.5,pMoon:54.6, pMars:25.0, pStar:314,period:31.4,mix:true, dust:false,dm15:1.10,mSN:18.86,H0fit:null,radar:false,maser:false};
const MODERN={tropic:true, shadow:13.11,distKm:790.6,pMoon:56.98,pMars:23.06,pStar:286,period:31.4,mix:false,dust:true, dm15:1.10,mSN:18.86,H0fit:null,radar:false,maser:false};
let S={...HIST};
// repeated readings you record at the four direct-measurement rungs
const READ_KEYS=["shadow","pMoon","pMars","pStar"];
let READS={shadow:[],pMoon:[],pMars:[],pStar:[]};

function chain(s){
  const theta=Math.atan(s.shadow/GNOMON)/D2R-(s.tropic?TROPIC_OFF:0);
  const R=s.distKm*1e3/(theta*D2R);
  const moon=R/Math.sin(s.pMoon/60*D2R);
  const dMars=R/Math.tan(s.pMars*AS);
  const auPar=dMars/MARS_AU;
  const Mc=-2.43*(Math.log10(s.period)-1)-4.05+(s.mix?2.14:0);
  const m0=CEPH_OBS-(s.dust?DUST:0);
  const m31raw=Math.pow(10,(m0-Mc+5)/5)*PC;
  const Ms=-19.3+0.78*(s.dm15-1.1);
  const snraw=Math.pow(10,(s.mSN-Ms+5)/5)*PC;
  return {theta,R,moon,dMars,auPar,Mc,m0,m31raw,Ms,snraw,pStar:s.pStar};
}
const T0=chain(MODERN);
T0.au=T0.auPar;T0.star=T0.au/Math.tan(T0.pStar/1000*AS);

// ---- simulated observations (fixed seed so everyone sees the same sky) ----
let dseed=42;const drnd=()=>{dseed=(dseed*16807)%2147483647;return dseed/2147483647;};
const dg=()=>{let u=0;for(let i=0;i<6;i++)u+=drnd();return (u-3)*1.41;};
const cephShape=ph=>{ph-=Math.floor(ph);return ph<.18?ph/.18:1-(ph-.18)/.82;};   // 0 faint .. 1 bright
const CEPH_DATA=[];for(let i=0;i<55;i++){const t=drnd()*320;CEPH_DATA.push([t,CEPH_OBS+.35-.7*cephShape(t/31.4)+dg()*.05]);}
const snTemplate=(d,dm)=>d<0?(d*d)/90:(d<15?dm*d/15:dm+(d-15)*.028);
const SN_DATA=[];for(let i=0;i<26;i++){const d=-11+i*2+drnd()*1.2;SN_DATA.push([d,18.86+snTemplate(d,1.10)+dg()*.06]);}
const HUB_DATA=[];for(let i=0;i<42;i++){const d=40+drnd()*560;HUB_DATA.push([d*(1+dg()*.05),70*d+dg()*350]);} // [true-calibrated Mpc, km/s]
function bestFit(k2){let a=0,b=0;for(const[d,v]of HUB_DATA){const D=d*k2;a+=v*D;b+=D*D;}return a/b;}
// how messy the Cepheid data look folded on period P: rms jump between neighbours in phase (mag)
function cephMess(P){const srt=CEPH_DATA.map(([d,m])=>[(d/P)%1,m]).sort((a,b)=>a[0]-b[0]);let sc=0;for(let i=1;i<srt.length;i++)sc+=(srt[i][1]-srt[i-1][1])**2;return Math.sqrt(sc/srt.length);}
// supernova template fit: chi-squared per point (each point is ±0.06 mag)
function snChi(m,dm){let c=0;for(const[d,mm]of SN_DATA)c+=((mm-m-snTemplate(d,dm))/.06)**2;return c/SN_DATA.length;}

// ======================= where your error bars come from =======================
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const sdev=a=>{const m=mean(a);return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(a.length-1));};
// Statistical error of a direct reading: from the scatter of your repeated readings when you have 2 or more,
// otherwise the instrument's single-reading resolution. Returned in the units of the reading.
function readingErr(k,single,rd){const r=rd[k]||[];return r.length>=2?{e:Math.max(sdev(r)/Math.sqrt(r.length),single/10),n:r.length}:{e:single,n:r.length};}
const q2=(...a)=>Math.sqrt(a.reduce((s,x)=>s+x*x,0));
const P1=x=>(x*100).toFixed(1)+"%";
function ownErrors(s,rd,v,H0){
  const f={},why={};
  // Earth: the shadow edge is blurred by the Sun's half-degree disc. One reading of the edge is good to about
  // ±0.15° (the penumbra ±0.265°, read uniformly across it). The stadion is uncertain by ~8% unless you use the survey.
  {const dtds=GNOMON/(GNOMON*GNOMON+s.shadow*s.shadow)/D2R;   // degrees of θ per cm of shadow
   const r=readingErr("shadow",.153/dtds,rd),st=r.e*dtds/v.theta,sys=Math.abs(s.distKm-MODERN_SURVEY_KM)<.05?.001:.08;
   f.R=q2(st,sys);why.R=`${r.n>=2?`the scatter of your ${r.n} readings`:"one reading of a shadow edge blurred by the Sun's half-degree disc"} (±${P1(st)}) and ${sys>.01?"the unknown length of the stadion (±8%)":"the modern survey distance (±0.1%)"}`;}
  // Moon: centring a 31′ disc to about 1′ in one reading; plus ~1% for timing and the Moon's own motion.
  {const r=readingErr("pMoon",1,rd),st=r.e/s.pMoon;f.moon=q2(st,.01);why.moon=`${r.n>=2?`the scatter of your ${r.n} readings`:"centring the Moon's disc to about 1′ in one reading"} (±${P1(st)}) and ±1% for timing`;}
  // AU: seeing makes Mars jump by up to ±1.7″ between exposures and the 21.6″ disc is hard to centre: ~1.4″ per reading.
  if(s.radar){f.au=RADAR_ERR;why.au="radar ranging (metres in 150 million km)";}
  else{const r=readingErr("pMars",1.4,rd),st=r.e/s.pMars;f.au=q2(st,.03);why.au=`${r.n>=2?`the scatter of your ${r.n} readings`:"one reading of a wobbling 21.6″ disc (about ±1.4″)"} (±${P1(st)}) and ±3% for refraction and timing`;}
  // Star: seeing of ±22 px on a 0.4 px/mas scale gives ~16 mas per reading of the full 2p shift, i.e. ~8 mas in p.
  {const r=readingErr("pStar",8,rd),st=r.e/s.pStar;f.star=q2(st,.01);why.star=`${r.n>=2?`the scatter of your ${r.n} readings`:"one reading through the seeing (about ±8 mas in p)"} (±${P1(st)}) and ±1% because the reference stars aren't infinitely far`;}
  // Cepheid: period error from how cleanly it folds, plus the intrinsic width of Leavitt's law (0.15 mag for one star)
  // and ±0.1 mag in the dust correction if you made it.
  {const sc=cephMess(s.period),sP=s.period*s.period*.05/320*Math.max(1,sc/.07),sM=q2(.15,2.43*sP/(s.period*Math.LN10),s.dust?.1:0);
   f.m31=.4605*sM;why.m31=`how cleanly your period folds (±${sP.toFixed(2)} days), the 0.15 mag width of Leavitt's law for a single star${s.dust?" and ±0.1 mag in the dust correction":""}`;}
  // Supernova: formal fit errors scaled by your χ²/N, plus the 0.12 mag scatter left after the Phillips correction.
  {const c=Math.max(1,snChi(s.mSN,s.dm15)),sm=.012*Math.sqrt(c),sd=.025*Math.sqrt(c);f.sn=.4605*q2(.12,sm,.78*sd);
   why.sn=`your fit (χ²/N = ${snChi(s.mSN,s.dm15).toFixed(1)}) and the 0.12 mag scatter that remains after the decline-rate correction`;}
  // H0: standard error of the slope, from how far the points scatter about YOUR line (a bad line gives a big error).
  {const D=HUB_DATA.map(([d,vv])=>[d*v.k2,vv]),N=D.length;let rss=0,sxx=0;for(const[d,vv]of D){rss+=(vv-H0*d)**2;sxx+=d*d;}
   f.H0=Math.sqrt(rss/(N-1)/sxx)/H0;why.H0=`the scatter of the 42 supernovae about your line`;}
  return{f,why};
}

function compute(s=S,rd=READS){
  const v=chain(s);
  v.au=s.radar?T0.au:v.auPar;                              // radar ranging replaces the Mars parallax
  v.star=v.au/Math.tan(s.pStar/1000*AS);
  v.k1=s.maser?1:v.star/T0.star;                          // parallax calibration inherited by Cepheids (or the maser anchor)
  v.m31=v.m31raw*v.k1;
  v.k2=v.m31/(T0.m31raw);                                 // Cepheid calibration inherited by supernovae
  v.sn=v.snraw*v.k2;
  v.H0=s.H0fit??bestFit(v.k2);
  v.cmb=4.4e26;
  const{f,why}=ownErrors(s,rd,v,v.H0);v.own=f;v.why=why;
  const e=v.err={};
  e.R=f.R;e.moon=q2(f.moon,e.R);e.au=s.radar?f.au:q2(f.au,e.R);e.star=q2(f.star,e.au);
  e.m31=q2(f.m31,s.maser?MASER_ERR:e.star);e.sn=q2(f.sn,e.m31);e.H0=q2(f.H0,e.sn);
  // what each rung contributes to the error on H0 (share of the variance)
  const B=[["H₀ fit",f.H0],["Supernovae",f.sn],["Cepheids",f.m31]];
  if(s.maser)B.push(["Maser anchor",MASER_ERR]);
  else{B.push(["Parallax",f.star]);if(s.radar)B.push(["Radar AU",f.au]);else B.push(["Mars parallax",f.au],["Earth radius",f.R]);}
  const tot=B.reduce((a,[,x])=>a+x*x,0);v.budget=B.map(([n,x])=>[n,x*x/tot,x]);
  return v;
}
const TRUE={R:T0.R,moon:T0.moon,au:T0.au,star:T0.star,m31:T0.m31raw,sn:T0.snraw,cmb:4.4e26};
