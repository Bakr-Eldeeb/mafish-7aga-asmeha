'use strict';
const $=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const started=Date.now();
document.body.classList.add('js');
let loading=true, loadStart=performance.now();
function finishLoad(){if(!loading)return;loading=false;$('loader').classList.add('done')}
$('skip').onclick=finishLoad;
const lines=['جاري تحميل اللا شيء...','جاري التواصل مع سيرفر مفيهوش حاجة...','جاري حذف أي حاجة ممكن تكون موجودة...','تم تحميل اللا شيء بنجاح.'];
function loadingLoop(now){if(!loading)return;const p=Math.min(1,(now-loadStart)/(reduced?50:1500));$('loadNum').textContent=Math.floor(p*100)+'%';$('loadBar').style.width=p*100+'%';$('loadText').textContent=lines[Math.min(3,Math.floor(p*4))];if(p<1)requestAnimationFrame(loadingLoop);else setTimeout(finishLoad,200)}
requestAnimationFrame(loadingLoop);
let active=true, pointer=[0,0], scroll=0;
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');e.target.querySelectorAll('[data-count]').forEach(el=>{const target=Number(el.dataset.count);if(!target)return;const b=performance.now();function tick(now){const p=Math.min(1,(now-b)/(reduced?1:1200));el.innerHTML=Math.round(target*(1-Math.pow(1-p,3)))+'<small>%</small>';if(p<1)requestAnimationFrame(tick)}requestAnimationFrame(tick)});observer.unobserve(e.target)}}),{threshold:.13});document.querySelectorAll('.reveal').forEach(e=>observer.observe(e));
new IntersectionObserver(([e])=>{active=e.isIntersecting;},{threshold:0}).observe($('home'));
function scrollUpdate(){scroll=window.scrollY;const max=document.documentElement.scrollHeight-innerHeight;$('scrollbar').style.width=(max>0?scroll/max*100:0)+'%';}
addEventListener('scroll',scrollUpdate,{passive:true});scrollUpdate();
addEventListener('pointermove',e=>{pointer=[(e.clientX/innerWidth-.5)*2,(.5-e.clientY/innerHeight)*2]},{passive:true});
// Original GPU-rendered ray-marched chrome void. Canvas fallback is the CSS atmospheric background.
const canvas=$('void');let gl=null;
try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'})}catch(e){}
if(gl){
const vs='attribute vec2 a; void main(){gl_Position=vec4(a,0.0,1.0);}';
const fs=`precision highp float;
uniform vec2 res; uniform float time; uniform vec2 mouse; uniform float travel;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
float map(vec3 p){p.xy*=rot(.30+sin(time*.25)*.15);p.xz*=rot(.5+mouse.x*.18);p.yz*=rot(.26+mouse.y*.12);float a=atan(p.y,p.x);float r=1.42+.10*sin(a*5.+time*.55);vec2 q=vec2(length(p.xy)-r,p.z);return length(q)-(.32+.07*cos(a*7.-time*.5));}
vec3 normal(vec3 p){vec2 e=vec2(.002,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
void main(){vec2 uv=(gl_FragCoord.xy-.5*res)/res.y; float a=atan(uv.y,uv.x), len=length(uv); vec3 bg=vec3(.015,.019,.022);float glow=exp(-abs(len-.31)*10.)*.15;bg+=glow*vec3(.22,.36,.17);float rays=pow(max(0.,sin(a*21.+len*24.+time*.3)),12.)*exp(-abs(len-.37)*8.);bg+=rays*.035*vec3(.49,.64,.40);vec2 grid=gl_FragCoord.xy/3.;float star=step(.9986,hash(floor(grid)));bg+=star*.22*exp(-len*.8);vec3 ro=vec3(0.,0.,6.7-travel*.7);vec3 rd=normalize(vec3(uv*3.6,-1.));ro.xy=mouse*.12;float d=0.;bool hit=false;vec3 p=ro;for(int i=0;i<65;i++){p=ro+rd*d;float v=map(p);if(v<.002){hit=true;break;}d+=v;if(d>13.)break;}vec3 color=bg;if(hit){vec3 n=normal(p);vec3 r=reflect(rd,n);float fres=pow(1.-max(0.,dot(n,-rd)),3.);float stripe=pow(max(0.,sin(r.y*16.+r.x*6.+.9)),10.);float soft=pow(max(0.,dot(r,normalize(vec3(-.6,.9,1.)))),5.);float edge=pow(max(0.,dot(r,normalize(vec3(.8,-.6,.2)))),9.);color=vec3(.035,.045,.04)+vec3(.74,.86,.72)*stripe*.8+vec3(.9,.97,.9)*soft*.8+vec3(.66,1.,.28)*edge*.75+fres*vec3(.19,.33,.13);color*=.68+.32*sin(p.x*7.+p.y*4.+time*.3); }float grain=(hash(gl_FragCoord.xy+time)-.5)*.023;color+=grain;color*=1.-smoothstep(.28,.9,len)*.55;gl_FragColor=vec4(color,1.);}
`;
function compile(type,src){let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
try{let program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const pos=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);const u={};['res','time','mouse','travel'].forEach(n=>u[n]=gl.getUniformLocation(program,n));let cx=0,cy=0,prev=0;function render(t){if(active&&(t-prev>28||reduced)){prev=t;const factor=Math.min(1,innerWidth<600?.65:.80,1200/canvas.clientWidth);const w=Math.max(1,Math.round(canvas.clientWidth*factor)),h=Math.max(1,Math.round(canvas.clientHeight*factor));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}cx+=(pointer[0]-cx)*.05;cy+=(pointer[1]-cy)*.05;gl.uniform2f(u.res,w,h);gl.uniform1f(u.time,reduced?0:t*.001);gl.uniform2f(u.mouse,reduced?0:cx,reduced?0:cy);gl.uniform1f(u.travel,reduced?0:Math.min(1,scroll/innerHeight));gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}requestAnimationFrame(render)}requestAnimationFrame(render);canvas.addEventListener('webglcontextlost',()=>{canvas.style.display='none'});}catch(e){console.warn('Visual fallback enabled');canvas.style.display='none'}
}else canvas.style.display='none';
const quotes=[['دخلت الموقع ملقتش حاجة. بصراحة صادقين جدًا.','محمود — شخص فاضي'],['بقالي ساعتين بدور على حاجة، مفيش.','أحمد — مستكشف اللا شيء'],['أول موقع ميوعدنيش بحاجة ويحقق وعده.','محمد — عميل غير موجود'],['تجربة غيرت حياتي. مفيش حاجة اتغيرت.','كريم — خبير اللا شيء']];
let qi=0;function showQuote(){ $('quote').textContent=quotes[qi][0];$('author').textContent=quotes[qi][1];$('quoteIndex').textContent=(qi+1)+' / '+quotes.length;}
$('prev').onclick=()=>{qi=(qi+quotes.length-1)%quotes.length;showQuote()};$('next').onclick=()=>{qi=(qi+1)%quotes.length;showQuote()};
let toastTimer;function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2500)}
$('dark').onclick=()=>{document.body.classList.toggle('darker');toast(document.body.classList.contains('darker')?'أهو أسود أغمق. مبسوط؟':'رجعنا للأسود العادي.')};
function download(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('download').onclick=()=>{download('nothing.txt',new Blob([''],{type:'text/plain'}));toast('اتفضل اللا شيء بتاعك.')};
$('search').onclick=()=>{$('searchDialog').showModal();$('query').focus()};$('query').oninput=()=>{$('searchResult').textContent=$('query').value.trim()?'صفر نتيجة. حاول متحاولش تاني.':'النتائج هتظهر هنا (غالبًا لأ).'};
$('share').onclick=async()=>{try{if(navigator.share){await navigator.share({title:'مفيهوش حاجة',text:'موقع مهم جدًا. لازم تشوفه.',url:location.href})}else{await navigator.clipboard.writeText(location.href);toast('اتنسخ اللينك. ضيّع وقت صحابك.')}}catch(e){if(e.name!=='AbortError')toast('انسخ رابط الصفحة من المتصفح.')}};
let countdownTimer=0,secondsSpent=0;
function closeOverlay(){clearInterval(countdownTimer);$('overlay').hidden=true;document.body.style.overflow='';$('reveal').focus()}
$('reveal').onclick=()=>{$('overlay').hidden=false;$('overlay').classList.remove('light');$('result').hidden=true;$('countdown').hidden=false;document.body.style.overflow='hidden';let n=3;$('countdown').textContent=n;clearInterval(countdownTimer);countdownTimer=setInterval(()=>{n--;if(n>0){$('countdown').textContent=n;return}clearInterval(countdownTimer);$('countdown').hidden=true;$('overlay').classList.add('light');$('result').hidden=false;secondsSpent=Math.floor((Date.now()-started)/1000);$('wasteTime').textContent=String(Math.floor(secondsSpent/60)).padStart(2,'0')+':'+String(secondsSpent%60).padStart(2,'0');$('certificate').focus()},900)};
$('again').onclick=()=>{closeOverlay();scrollTo({top:0,behavior:reduced?'instant':'smooth'})};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('overlay').hidden)closeOverlay();if(e.key==='Tab'&&!$('overlay').hidden&&!$('result').hidden){const items=[$('certificate'),$('again')];if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items[1].focus()}else if(!e.shiftKey&&document.activeElement===items[1]){e.preventDefault();items[0].focus()}}});
$('certificate').onclick=()=>{const c=document.createElement('canvas');c.width=1200;c.height=800;const ctx=c.getContext('2d');ctx.fillStyle='#101411';ctx.fillRect(0,0,1200,800);ctx.strokeStyle='#c6ff57';ctx.lineWidth=4;ctx.strokeRect(35,35,1130,730);ctx.textAlign='center';ctx.fillStyle='#c6ff57';ctx.font='bold 120px Arial';ctx.fillText('Ø',600,195);ctx.fillStyle='#f1f2e8';ctx.font='bold 56px Arial';ctx.fillText('شهادة رسمية في الفضا',600,310);ctx.font='30px Arial';ctx.fillText('تشهد إدارة موقع مفيهوش حاجة بأن الحامل',600,405);ctx.fillText('ضيع '+secondsSpent+' ثانية من عمره بنجاح',600,470);ctx.font='bold 30px Arial';ctx.fillStyle='#c6ff57';ctx.fillText('مبروك! لم تنجز أي شيء.',600,600);c.toBlob(b=>{if(b)download('شهادة-الفضا.png',b)},'image/png');toast('مبروك يا فاضي.')};
console.log('إنت كمان فاضي زيي؟');
