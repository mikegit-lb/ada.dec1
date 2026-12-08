// ============================================================
// app.js — engines, rendering and initialisation
// ============================================================

// Always open the course at the very top. Browsers otherwise restore
// the previous scroll position on reload, which can land mid-page.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (!location.hash) {
  const _html = document.documentElement;
  const _prev = _html.style.scrollBehavior;
  _html.style.scrollBehavior = 'auto';
  window.scrollTo(0, 0);
  _html.style.scrollBehavior = _prev;
}

// ---------- helpers ----------
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function makeChip(text,onClick){const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=text;b.onclick=onClick;return b}
const store=(typeof LunaStore!=='undefined')?{get:(k,d)=>LunaStore.get(k,d),set:(k,v)=>LunaStore.set(k,v)}:{get:(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

// ---------- sound ----------
let soundOn=store.get('lunaSound',true),actx;
function tone(f,t=0,dur=.15,type='sine',vol=.14){if(!soundOn)return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.value=f;g.gain.value=vol;o.connect(g);g.connect(actx.destination);const s=actx.currentTime+t;o.start(s);g.gain.setValueAtTime(vol,s);g.gain.exponentialRampToValueAtTime(.001,s+dur);o.stop(s+dur)}catch(e){}}
const correctSnd=()=>{tone(523,0,.12);tone(659,.1,.12);tone(784,.2,.2)};
const wrongSnd=()=>{tone(220,0,.2,'square',.07);tone(174,.12,.25,'square',.07)};
const starSnd=()=>{tone(880,0,.1,'triangle');tone(1320,.08,.15,'triangle')};

// ---------- speech ----------
function speak(t){if(!('speechSynthesis'in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-GB';u.rate=.9;u.pitch=1.1;speechSynthesis.speak(u)}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest('.speak');if(b){speak(b.dataset.say||b.textContent.replace(/🔊|▶/g,'').trim())}});

// ---------- stars ----------
let stars=store.get('lunaStars',0);
function renderStars(){const el=$('#starCount');el.textContent=stars;el.classList.remove('star-pop');void el.offsetWidth;el.classList.add('star-pop')}
function addStar(){stars++;store.set('lunaStars',stars);renderStars();if(typeof renderProgressReport==='function')renderProgressReport();starSnd();confetti(12);scheduleSync()}

// ---------- confetti ----------
function confetti(n=30){const colors=['#ff8fb1','#a78bfa','#ffd166','#4fd1a0','#6cc4ff'];for(let i=0;i<n;i++){const d=document.createElement('div');d.className='confetti';const sz=6+Math.random()*8;d.style.width=sz+'px';d.style.height=sz+'px';d.style.left=Math.random()*100+'vw';d.style.background=colors[i%colors.length];d.style.animationDuration=(1.6+Math.random()*1.4)+'s';d.style.borderRadius=Math.random()>.5?'50%':'2px';document.body.appendChild(d);setTimeout(()=>d.remove(),3200)}}

// ---------- progress ----------
let done=new Set(CourseState.normalizeCompleted(store.get('lunaDone',[]),TOPICS));
function renderProgress(){
 const p=CourseState.getProgress([...done],TOPICS),bar=$('#progressBar');
 bar.style.width=p.pct+'%';
 const track=bar.parentElement;
 track.setAttribute('role','progressbar');
 track.setAttribute('aria-label','Course completion');
 track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');
 track.setAttribute('aria-valuenow',String(p.pct));
}
function markDone(id){
 if(!TOPICS.some(t=>t.id===id))return;
 updateDaily(id);checkStreak();
 const isNew=!done.has(id);
 if(isNew){
  done.add(id);store.set('lunaDone',[...done]);
  const sec=document.getElementById(id);
  if(sec){const b=document.createElement('div');b.className='box tip completion-tip';b.style.marginTop='.6rem';b.textContent='✅ Section complete! Great job!';sec.appendChild(b);confetti(20)}
 }
 renderProgress();
 if(typeof renderModLabels==='function')renderModLabels();
 if(typeof renderModuleGrid==='function')renderModuleGrid();
 if(typeof renderProgressReport==='function')renderProgressReport();
 scheduleSync();
}
// ---------- daily streak ----------
const STREAK_KEY='lunaStreak';
function dateStr(d){const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`}
function todayStr(){return dateStr(new Date())}
function yesterdayStr(){const d=new Date();d.setDate(d.getDate()-1);return dateStr(d)}
function renderStreak(){const el=$('#streakCount');if(!el)return;const s=store.get(STREAK_KEY,{count:0,lastDate:''});el.textContent=s.count||0}
function checkStreak(){const next=CourseState.getNextStreak(store.get(STREAK_KEY,null),todayStr(),yesterdayStr());store.set(STREAK_KEY,next);renderStreak()}
// ---------- daily quest (Today's Adventure) ----------
const DAILY_KEY='lunaDaily';
function buildDaily(){return CourseState.buildDaily({date:todayStr(),doneIds:[...done],topics:TOPICS,random:Math.random})}
function ensureDaily(){let d=store.get(DAILY_KEY,null);if(!d||d.date!==todayStr()||!Array.isArray(d.tasks))d=buildDaily();store.set(DAILY_KEY,d);return d}
function renderDailyQuest(){const c=$('#dailyQuest');if(!c)return;const d=ensureDaily(),doneN=d.status.filter(Boolean).length;let html=`<div class="daily-head">📅 <b>Today's Adventure</b> · ${doneN}/${d.tasks.length} done</div><div class="daily-list">`;d.tasks.forEach((id,i)=>{const t=TOPICS.find(x=>x.id===id);if(!t)return;html+=`<a class="daily-task${d.status[i]?' done':''}" href="#${id}">${d.status[i]?'✅':'▢'} ${t.icon} ${t.title}</a>`});html+='</div>';if(d.tasks.length&&doneN===d.tasks.length)html+=`<div class="daily-done">🎉 Day complete! Come back tomorrow! 🔥</div>`;c.innerHTML=html}
function updateDaily(id){const d=store.get(DAILY_KEY,null);if(!d||d.date!==todayStr())return;const result=CourseState.applyDailyActivity(d,id);store.set(DAILY_KEY,result.daily);renderDailyQuest();if(result.justCompleted){const c=$('#dailyQuest');if(c){const m=document.createElement('div');m.className='daily-celebrate';m.textContent="🎉 Today's Adventure complete!";c.appendChild(m)}confetti(30)}}
// ---------- listen & spell (dictation) ----------
function listenSpell(containerId,words,onDone){const c=document.getElementById(containerId);let i=0,score=0,advance=CourseState.createAdvanceGuard();
 function render(){advance.reset();const w=words[i];c.innerHTML=`<div class="q-meta">Word ${i+1} / ${words.length} · ⭐ ${score} — listen and type</div><div class="center"><button class="btn" id="dsPlay">🔊 Play it</button></div><div class="row" style="justify-content:center;margin-top:.5rem"><input id="dsIn" class="choice" style="max-width:260px;text-align:center" placeholder="type what you hear" autocomplete="off"><button class="btn small check">✔</button></div><div class="feedback center"></div>`;const inp=$('#dsIn',c),f=$('.feedback',c);$('#dsPlay',c).onclick=()=>speak(w);const go=()=>{const v=inp.value.trim().toLowerCase();if(v===w.toLowerCase()){if(!advance.tryStart())return;score++;addStar();f.className='feedback ok center';f.textContent='🎉 Correct!';inp.style.borderColor='var(--green)';setTimeout(next,900)}else{wrongSnd();f.className='feedback no center';f.textContent='🙈 Listen again and try!';inp.style.borderColor='var(--red)';inp.value='';speak(w)}};$('.check',c).onclick=go;inp.onkeydown=e=>{if(e.key==='Enter')go()};}
 function next(){i++;if(i<words.length)render();else{c.innerHTML=`<div class="box tip"><b>🏁 Dictation finish!</b> ${score}/${words.length} ⭐</div>`;if(onDone)onDone()}}
 render()}


// ---------- vocab renderers ----------
function vocabGrid(id,items){const c=document.getElementById(id);c.innerHTML='';items.forEach(([em,w,ex])=>{const d=document.createElement('div');d.className='card';d.innerHTML=`<span class="emoji">${em}</span><div class="word">${w}</div><div class="ex">${ex}</div><button class="btn small ghost speak" data-say="${w}">🔊</button>`;c.appendChild(d)})}
function countryGrid(items){const c=$('#countryGrid');c.innerHTML='';items.forEach(([flag,country,nat,capital])=>{const d=document.createElement('div');d.className='card';d.innerHTML=`<span class="emoji">${flag}</span><div class="word">${country}</div><div class="ex">${nat} · ${capital}</div><button class="btn small ghost speak" data-say="I live in ${country}. I am ${nat}.">🔊</button>`;c.appendChild(d)})}
function adjGrid(items){const c=$('#adjGrid');c.innerHTML='';items.forEach(([w,em])=>{const d=document.createElement('div');d.className='card';d.innerHTML=`<span class="emoji">${em}</span><div class="word">${w}</div><button class="btn small ghost speak" data-say="${w}">🔊</button>`;c.appendChild(d)})}// ---------- quiz engine (random subset each round) ----------
function quiz(containerId,pool,opts){opts=opts||{};const count=opts.count||Math.min(6,pool.length),onDone=opts.onDone;const c=document.getElementById(containerId);let data=[],i=0,score=0,answered=false;
 function newRound(){data=shuffle([...pool]).slice(0,Math.min(count,pool.length));i=0;score=0;render()}
 function render(){answered=false;const q=data[i];c.innerHTML=`<div class="q-meta">Question ${i+1} / ${data.length} · ⭐ ${score}</div><div class="q-text">${q.q}</div><div class="choices">${q.choices.map((ch,j)=>`<button class="choice" data-j="${j}">${ch}</button>`).join('')}</div><div class="feedback"></div><div class="row" style="margin-top:.5rem"><button class="btn small alt next" style="display:none">Next ▶</button></div>`;
  $$('.choice',c).forEach(b=>b.onclick=()=>{if(answered)return;answered=true;const j=+b.dataset.j;const ok=j===q.a;$$('.choice',c).forEach((x,k)=>{if(k===q.a)x.classList.add('correct');if(k===j&&!ok)x.classList.add('wrong')});const f=$('.feedback',c);if(ok){score++;addStar();f.className='feedback ok';f.textContent='🎉 Correct! +1 star'}else{f.className='feedback no';f.textContent='🙈 Not this time. The answer is: '+q.choices[q.a];wrongSnd();recordMistake({q:q.q,choices:q.choices,a:q.a,chosen:q.choices[j],topic:c.closest('section')?.id||'review'})}const n=$('.next',c);n.style.display='inline-block';n.onclick=()=>{i++;if(i<data.length)render();else finish()}})}
 function finish(){c.innerHTML=`<div class="box tip"><b>🏁 Finish!</b> You got <b>${score}/${data.length}</b> and earned <b>${score} ⭐</b>.</div><div class="row"><button class="btn small ghost again">🔁 More questions</button></div>`;const a=$('.again',c);if(a)a.onclick=newRound;if(onDone)onDone(score,data.length)}
 newRound()}

// ---------- matching game ----------
function match(containerId,pairs,onDone){const c=document.getElementById(containerId);let selL=null,selR=null,found=0;
 const left=shuffle(pairs.map(p=>({a:p[0],b:p[1]}))),right=shuffle(pairs.map(p=>({a:p[0],b:p[1]})));
 c.innerHTML=`<div class="match"><div class="col" id="mL"></div><div class="col" id="mR"></div></div><div class="feedback"></div>`;
 const mL=$('#mL',c),mR=$('#mR',c);
 left.forEach(p=>{const b=document.createElement('button');b.textContent=p.a;b.dataset.k=p.a+'|'+p.b;b.onclick=()=>{selL=b.dataset.k;$$('button',mL).forEach(x=>x.classList.remove('sel'));b.classList.add('sel');check()};mL.appendChild(b)});
 right.forEach(p=>{const b=document.createElement('button');b.textContent=p.b;b.dataset.k=p.a+'|'+p.b;b.onclick=()=>{selR=b.dataset.k;$$('button',mR).forEach(x=>x.classList.remove('sel'));b.classList.add('sel');check()};mR.appendChild(b)});
 function check(){if(selL===null||selR===null)return;const f=$('.feedback',c);
  if(selL===selR){found++;addStar();$$('button',c).forEach(b=>{if(b.dataset.k===selL)b.classList.add('done')});f.className='feedback ok';f.textContent=`✅ ${found}/${pairs.length}`;selL=selR=null;
   if(found===pairs.length){const d=document.createElement('div');d.className='box tip';d.innerHTML='🎉 <b>All matched!</b>';c.appendChild(d);if(onDone)onDone()}}
  else{wrongSnd();f.className='feedback no';f.textContent='🙈 Try again!';$$('.sel',c).forEach(x=>{x.classList.add('shake');setTimeout(()=>x.classList.remove('shake'),350)});selL=selR=null;setTimeout(()=>$$('.sel',c).forEach(x=>x.classList.remove('sel')),350)}}}

// ---------- sorting game ----------
function sort(containerId,items,bins,onDone){const c=document.getElementById(containerId);let remaining=shuffle([...items]),sel=null;
 c.innerHTML=`<div class="bank" id="sBank"></div><div class="sort-area">${bins.map(b=>`<div class="bin" data-bin="${b}"><h4>${b==='school'?'🏫 School':'🏡 House'}</h4><div class="items"></div></div>`).join('')}</div><div class="feedback"></div>`;
 const bank=$('#sBank',c);
 function drawBank(){bank.innerHTML='';remaining.forEach(it=>{const s=makeChip(it.v,()=>{sel=(sel===it?null:it);drawBank()});if(sel===it)s.classList.add('sel');bank.appendChild(s)})}
 drawBank();
 $$('.bin',c).forEach(bin=>{bin.tabIndex=0;bin.setAttribute('role','button');bin.setAttribute('aria-label',`Sort into ${bin.dataset.bin}`);bin.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();bin.click()}};bin.onclick=()=>{if(!sel)return;const f=$('.feedback',c);
  if(sel.cat===bin.dataset.bin){remaining=remaining.filter(x=>x!==sel);addStar();bin.querySelector('.items').innerHTML+=`<span class="chip">${sel.v}</span>`;sel=null;drawBank();f.className='feedback ok';f.textContent=`✅ ${items.length-remaining.length}/${items.length}`;
   if(!remaining.length){const d=document.createElement('div');d.className='box tip';d.innerHTML='🎉 <b>All sorted!</b>';c.appendChild(d);if(onDone)onDone()}}
   else{wrongSnd();bin.classList.add('shake');setTimeout(()=>bin.classList.remove('shake'),350);f.className='feedback no';f.textContent='🙈 Is that in the right place?'}}});
}

// ---------- sentence builder ----------
function builder(containerId,sentences,onDone){const c=document.getElementById(containerId);let i=0,advance=CourseState.createAdvanceGuard();
 function render(){advance.reset();const sent=sentences[i];let words=shuffle([...sent.words]);let slot=[];
  c.innerHTML=`<div class="q-meta">Sentence ${i+1} / ${sentences.length} — click the words to build it</div><div class="slot" id="slot"></div><div class="bank" id="bank"></div><div class="row"><button class="btn small check">✔ Check</button><button class="btn small ghost clear">↺ Clear</button></div><div class="feedback"></div><div class="row"><button class="btn small alt next" style="display:none">Next ▶</button></div>`;
  const slotEl=$('#slot',c),bankEl=$('#bank',c);
  function draw(){slotEl.innerHTML='';slot.forEach((w,k)=>{const s=makeChip(w,()=>{slot.splice(k,1);words.push(w);draw()});slotEl.appendChild(s)});bankEl.innerHTML='';words.forEach((w,k)=>{const s=makeChip(w,()=>{words.splice(k,1);slot.push(w);draw()});bankEl.appendChild(s)})}
  draw();
  $('.clear',c).onclick=()=>{slot.length=0;words=shuffle([...sent.words]);draw()};
  $('.check',c).onclick=()=>{const got=slot.join(' ').trim();const f=$('.feedback',c);
   if(got===sent.text){if(!advance.tryStart())return;addStar();f.className='feedback ok';f.textContent='🎉 Perfect!';$('.next',c).style.display='inline-block'}
   else{wrongSnd();f.className='feedback no';f.textContent='🙈 Look again: '+sent.hint}};
  $('.next',c).onclick=()=>{i++;if(i<sentences.length)render();else finish()};
 }
 function finish(){c.innerHTML=`<div class="box tip"><b>🏁 Well done!</b> You built all the sentences. ⭐</div>`;if(onDone)onDone()}
 render()}

// ---------- spelling bee ----------
function spell(containerId,items,onDone){const c=document.getElementById(containerId);let i=0,score=0,advance=CourseState.createAdvanceGuard();
 function render(){advance.reset();const it=items[i];
  c.innerHTML=`<div class="q-meta">Word ${i+1} / ${items.length}</div><div class="center"><span style="font-size:4rem">${it.em}</span><p class="muted">${it.hint}</p></div><div class="row" style="justify-content:center"><input id="spIn" class="choice" style="max-width:260px;text-align:center" placeholder="type the word" autocomplete="off"><button class="btn small check">✔</button></div><div class="feedback center"></div>`;
  const inp=$('#spIn',c);
  const go=()=>{const v=inp.value.trim().toLowerCase();const f=$('.feedback',c);
   if(v===it.a.toLowerCase()){if(!advance.tryStart())return;score++;addStar();inp.style.borderColor='var(--green)';f.className='feedback ok center';f.textContent='🎉 Correct!';setTimeout(next,900)}
   else{wrongSnd();inp.style.borderColor='var(--red)';inp.classList.add('shake');setTimeout(()=>inp.classList.remove('shake'),350);f.className='feedback no center';f.textContent='🙈 Try again!'}};
  $('.check',c).onclick=go;inp.onkeydown=e=>{if(e.key==='Enter')go()};
 }
 function next(){i++;if(i<items.length)render();else{c.innerHTML=`<div class="box tip"><b>🏁 Spelling bee finish!</b> ${score}/${items.length} ⭐</div>`;if(onDone)onDone()}}
 render()}
 // ---------- word scramble ----------
 function scramble(containerId,items,onDone){const c=document.getElementById(containerId);let i=0,score=0,letters=[],built=[],advance=CourseState.createAdvanceGuard();
  function draw(){const it=items[i];
   c.innerHTML=`<div class="q-meta">Word ${i+1} / ${items.length} · ⭐ ${score} — unscramble it</div><div class="center"><span style="font-size:3.6rem">${it.em}</span><p class="muted">${it.hint}</p></div><div class="slot" id="scSlot" style="min-height:44px"></div><div class="bank" id="scBank"></div><div class="row" style="justify-content:center"><button class="btn small check">✔ Check</button><button class="btn small ghost clear">↺ Clear</button></div><div class="feedback center"></div>`;
   const slotEl=$('#scSlot',c),bankEl=$('#scBank',c);
   slotEl.innerHTML='';built.forEach((w,k)=>{const s=makeChip(w,()=>{built.splice(k,1);letters.splice(k,0,w);draw()});slotEl.appendChild(s)});
   bankEl.innerHTML='';letters.forEach((w,k)=>{const s=makeChip(w,()=>{letters.splice(k,1);built.push(w);draw()});bankEl.appendChild(s)});
   $('.check',c).onclick=()=>{const got=built.join('');const f=$('.feedback',c);if(got===it.w){if(!advance.tryStart())return;score++;addStar();f.className='feedback ok center';f.textContent='🎉 Correct!';setTimeout(next,900)}else{wrongSnd();f.className='feedback no center';f.textContent='🙈 Try again!'}};
   $('.clear',c).onclick=()=>{letters=shuffle([...items[i].w.split('')]);built=[];draw()};}
  function next(){i++;if(i<items.length){advance.reset();letters=shuffle([...items[i].w.split('')]);built=[];draw()}else{c.innerHTML=`<div class="box tip"><b>🏁 Unscramble finish!</b> ${score}/${items.length} ⭐</div>`;if(onDone)onDone()}}
  letters=shuffle([...items[0].w.split('')]);built=[];draw()}// ---------- focus timer ----------
let tLeft=300,tRun=false,tId=null;
function fmt(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function renderT(){$('#timerText').textContent=fmt(tLeft)}
function stopT(){tRun=false;clearInterval(tId);$('#timerBtn').style.background='#fff'}
$('#timerBtn').onclick=()=>{if(tRun){stopT();return}if(tLeft<=0)tLeft=300;tRun=true;$('#timerBtn').style.background='#ffd7e6';tId=setInterval(()=>{tLeft--;renderT();if(tLeft<=0){stopT();tLeft=300;renderT();correctSnd();openBreak()}},1000)};

// ---------- modals ----------
const modalFocus=new WeakMap();
function prepareModal(d){d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');const card=$('.card',d);card.tabIndex=-1;const h=$('h2',card);if(h){h.id=h.id||d.id+'Title';d.setAttribute('aria-labelledby',h.id)}else d.setAttribute('aria-label','Course dialog')}
function makeModal(id,html){const old=document.getElementById(id);if(old)old.remove();const d=document.createElement('div');d.className='modal';d.id=id;d.innerHTML=`<div class="card">${html}</div>`;document.body.appendChild(d);prepareModal(d);return d}
function showModal(d){modalFocus.set(d,document.activeElement);prepareModal(d);d.classList.add('show');$('.card',d).focus()}
function closeModal(d){d.classList.remove('show');if(d.id==='breakModal')clearInterval(breakTimer);const previous=modalFocus.get(d);if(previous&&previous.isConnected)previous.focus()}
const mapModal=$('#mapModal');
function openMap(){showModal(mapModal)}
function closeMap(){closeModal(mapModal)}
$('#mapBtn').onclick=openMap;$('#mapClose').onclick=closeMap;
$$('.map-go').forEach(a=>a.addEventListener('click',closeMap));
mapModal.addEventListener('click',e=>{if(e.target===mapModal||e.target.closest('.map-go'))closeMap()});

let breakModal=makeModal('breakModal',`<div class="dance" id="breakEmoji">🧘</div><h2>Brain Break!</h2><p id="breakText">Stretch!</p><div class="timer-big" id="breakTime">0:30</div><div class="row" style="justify-content:center"><button class="btn ghost" id="breakAnother">🎲 Another idea</button><button class="btn" id="breakDone">✅ Done!</button></div>`);
let breakTimer=null,breakLeft=0;
function openBreak(){showModal(breakModal);newBreak()}
function closeBreak(){closeModal(breakModal)}
$('#breakAnother').onclick=()=>newBreak();
$('#breakDone').onclick=closeBreak;
$('#breakBtn').onclick=()=>openBreak();

// ---------- certificate ----------
function showCert(score,total){const saved=(typeof LunaStore!=='undefined')?String(LunaStore.get('lunaName','')||'').trim():'';const entered=(prompt('✍️ Write your name for the certificate:',saved)||saved||'Super Star').trim()||'Super Star';const name=entered;if(typeof LunaStore!=='undefined'&&name!=='Super Star')LunaStore.set('lunaName',name);const m=makeModal('certModal',`<div class="cert" id="certificate"><h2>🏆 Certificate of English</h2><p>This certificate is for</p><div class="cert-name" style="font-size:1.6rem;font-weight:800;color:var(--purple-d)"></div><p>for completing the A1 review with <b>${score}/${total}</b> and earning <b>${stars} ⭐</b>!</p><p class="muted">Luna's English Adventure · ${new Date().toLocaleDateString()}</p></div><div class="row" style="justify-content:center;margin-top:.8rem"><button class="btn" id="printCert">🖨 Print</button><button class="btn ghost" id="closeCert">Close</button></div>`);$('.cert-name',m).textContent=name;showModal(m);$('#printCert').onclick=()=>window.print();$('#closeCert').onclick=()=>closeModal(m)}

// ---------- speaking ----------
function renderSpeaking(){const c=$('#speakList');c.innerHTML='';SPEAK_PHRASES.forEach(p=>{const d=document.createElement('div');d.className='card';d.style.textAlign='left';d.innerHTML=`<div class="example" style="margin-bottom:.4rem">${p}</div><div class="row"><button class="btn small ghost listen">🔊 Listen</button><button class="btn small alt said">🎤 I said it!</button></div>`;$('.listen',d).onclick=()=>speak(p);$('.said',d).onclick=()=>{if(d.dataset.ok)return;d.dataset.ok=1;addStar();$('#speakScore').textContent=+$('#speakScore').textContent+1;markDone('speaking');d.style.borderColor='var(--green)'};c.appendChild(d)});$('#speakTotal').textContent=SPEAK_PHRASES.length;
 const q=$('#speakQuestions');q.innerHTML='';SPEAK_QS.forEach(item=>{const d=document.createElement('div');d.className='speak-q';d.innerHTML=`<div class="q">❓ ${item.q}</div><div class="a">💬 ${item.a}</div><div class="row"><button class="btn small ghost speak" data-say="${item.a}">🔊 Listen</button><button class="btn small alt said-q">🎤 I answered!</button></div>`;$('.said-q',d).onclick=()=>{if(d.dataset.ok)return;d.dataset.ok=1;addStar();markDone('speaking');d.style.borderColor='var(--green)'};q.appendChild(d)})}

// ---------- role plays ----------
function renderRoleplays(){const c=$('#roleplayList');c.innerHTML='';ROLEPLAYS.forEach(r=>{const d=document.createElement('div');d.className='roleplay';d.innerHTML=`<h3>${r.em} ${r.title}</h3><div class="scene"><b>Scene:</b> ${r.scene}<br><b>Roles:</b> ${r.roles}<br><b>Goal:</b> ${r.goal}</div><b>Useful phrases:</b><ul>${r.phrases.map(p=>`<li>${p}</li>`).join('')}</ul><div class="row"><button class="btn small ghost speak" data-say="${r.phrases.join(' ')}">🔊 Listen to phrases</button><button class="btn small alt rp-done">✅ We did it!</button></div>`;$('.rp-done',d).onclick=()=>{if(d.dataset.ok)return;d.dataset.ok=1;addStar();markDone('roleplays');d.style.borderColor='var(--green)'};c.appendChild(d)})}

// ---------- friendly navigation ----------
function secTitle(s){return s.querySelector('h2').textContent.replace(/\s+/g,' ').trim()}
function addPageNav(){const secs=TOPICS.map(t=>document.getElementById(t.id)).filter(Boolean);secs.forEach((s,i)=>{const nav=document.createElement('div');nav.className='pagenav';const p=secs[i-1],n=secs[i+1];nav.innerHTML=(p?`<a href="#${p.id}">◀ ${secTitle(p)}</a>`:'<span></span>')+`<a href="#coursemap" class="map-link">🗺 Map</a>`+(n?`<a href="#${n.id}">▶ ${secTitle(n)}</a>`:'<span></span>');s.appendChild(nav)})}
const toTop=$('#toTop');
window.addEventListener('scroll',()=>toTop.classList.toggle('show',window.scrollY>400));
toTop.onclick=()=>window.scrollTo({top:0,behavior:'smooth'});

// ---------- init ----------
function renderNavigation(){
 const menu=$('#menu');
 if(menu)menu.innerHTML='<a href="#welcome">🏠 Home</a>'+TOPICS.map(t=>`<a href="#${t.id}">${t.icon} ${t.title}</a>`).join('');
  const grid=$('.map-grid',mapModal);
  grid.innerHTML='';const home=document.createElement('a');home.href='#welcome';home.className='map-go';home.textContent='🏠 Home';grid.appendChild(home);
  MODULES.forEach(m=>{const heading=document.createElement('div');heading.className='map-group';heading.textContent=`${m.no} · ${m.title}`;grid.appendChild(heading);m.ids.forEach(id=>{const t=TOPICS.find(x=>x.id===id);if(!t)return;const link=document.createElement('a');link.href='#'+id;link.className='map-go';link.textContent=`${t.icon} ${t.title}`;grid.appendChild(link)})});
 $$('.module-head').forEach(h=>{const match=h.querySelector('.mod-no').textContent.match(/MODULE\s+(\d+)/);if(!match)return;const m=MODULES[Number(match[1])-1];h.querySelector('.mod-no').textContent=`MODULE ${match[1]} · ${m.ids.length} TOPICS`;h.querySelector('h2').textContent=m.title});
}
function init(){renderNavigation();renderStars();renderProgress();renderStreak();renderDailyQuest();vocabGrid('dayVocab',DAY);vocabGrid('schoolVocab',SCHOOL);vocabGrid('houseVocab',HOUSE);countryGrid(COUNTRIES);adjGrid(ADJS);vocabGrid('hobbyVocab',HOBBIES);
 quiz('dayQuiz',DAY_Q,{count:6,onDone:()=>markDone('day')});
 quiz('simpleQuiz',SIMPLE_Q,{count:6,onDone:()=>markDone('simple')});
 quiz('contQuiz',CONT_Q,{count:6,onDone:()=>markDone('continuous')});
 quiz('adjQuiz',ADJ_Q,{count:6,onDone:()=>markDone('adjectives')});
 quiz('schoolQuiz',SCHOOL_Q,{count:5,onDone:()=>markDone('school')});
 quiz('houseQuiz',HOUSE_Q,{count:5,onDone:()=>markDone('house')});
 quiz('countryQuiz',COUNTRY_Q,{count:6,onDone:()=>markDone('countries')});
 quiz('hobbyQuiz',HOBBY_Q,{count:5,onDone:()=>markDone('hobbies')});
 quiz('read1Quiz',READ1_Q,{count:4,onDone:()=>markDone('reading')});
 quiz('read2Quiz',READ2_Q,{count:4,onDone:()=>markDone('reading')});
 quiz('read3Quiz',READ3_Q,{count:4,onDone:()=>markDone('reading')});
 quiz('read4Quiz',READ4_Q,{count:4,onDone:()=>markDone('reading')});
 quiz('oddQuiz',ODD_Q,{count:5,onDone:()=>markDone('games')});
 quiz('gameQuiz',GAME_Q,{count:8,onDone:()=>markDone('games')});
 builder('contBuilder',BUILDER_SENTS);
 match('adjMatch',ADJ_PAIRS);
 match('countryMatch',COUNTRY_PAIRS);
 match('hobbyMatch',HOBBY_PAIRS);
 sort('schoolSort',SCHOOL_SORT,['school','house']);
 sort('houseSort',HOUSE_SORT,['school','house']);
 match('gameMatch',GAME_PAIRS);
 builder('gameBuilder',BUILDER_SENTS2);
 spell('gameSpell',SPELL_ITEMS);
  renderSpeaking();renderRoleplays();addPageNav();scheduleSync();
}
function renderSound(){const b=$('#soundBtn');b.textContent=soundOn?'🔊':'🔇';b.setAttribute('aria-pressed',String(soundOn));b.title=soundOn?'Sound effects on':'Sound effects off'}
$('#soundBtn').onclick=function(){soundOn=!soundOn;store.set('lunaSound',soundOn);renderSound()};
renderSound();
$('#resetBtn').onclick=()=>{if(confirm('Reset stars, progress, streaks, daily tasks, writing and mistakes?')){CourseState.RESET_KEYS.forEach(k=>{store.set(k,null);try{localStorage.removeItem(k)}catch(e){}});location.reload()}};
document.addEventListener('DOMContentLoaded',init);

// ================= MORE ENGINES =================
const FOOD_PAIRS=[['apple','🍎'],['bread','🍞'],['milk','🥛'],['egg','🍳'],['rice','🍚'],['fish','🐟'],['banana','🍌'],['cake','🍰']];
function colorGrid(items){const c=$('#colorGrid');c.innerHTML='';items.forEach(([w,em])=>{const d=document.createElement('div');d.className='card';d.innerHTML=`<span class="emoji">${em}</span><div class="word">${w}</div><button class="btn small ghost speak" data-say="${w}">🔊</button>`;c.appendChild(d)})}
function trueFalse(containerId,pool,opts){opts=opts||{};const count=opts.count||Math.min(6,pool.length),onDone=opts.onDone;const c=document.getElementById(containerId);let data=[],i=0,score=0,answered=false;
 function newRound(){data=shuffle([...pool]).slice(0,Math.min(count,pool.length));i=0;score=0;render()}
 function render(){answered=false;const q=data[i];c.innerHTML=`<div class="q-meta">Question ${i+1} / ${data.length} · ⭐ ${score}</div><div class="q-text">${q.q}</div><div class="row"><button class="choice" data-v="true">✔ True</button><button class="choice" data-v="false">✖ False</button></div><div class="feedback"></div><div class="row" style="margin-top:.5rem"><button class="btn small alt next" style="display:none">Next ▶</button></div>`;
  $$('.choice',c).forEach(b=>b.onclick=()=>{if(answered)return;answered=true;const v=b.dataset.v==='true';const ok=v===q.a;$$('.choice',c).forEach(x=>{const xv=x.dataset.v==='true';if(xv===q.a)x.classList.add('correct');else if(xv===v)x.classList.add('wrong')});const f=$('.feedback',c);if(ok){score++;addStar();f.className='feedback ok';f.textContent='🎉 Correct! +1 star'}else{f.className='feedback no';f.textContent='🙈 The answer is: '+(q.a?'True':'False');wrongSnd();recordMistake({q:q.q,choices:['✔ True','✖ False'],a:q.a?0:1,chosen:v?'✔ True':'✖ False',topic:c.closest('section')?.id||'review'})}const n=$('.next',c);n.style.display='inline-block';n.onclick=()=>{i++;if(i<data.length)render();else finish()}})}
 function finish(){c.innerHTML=`<div class="box tip"><b>🏁 Finish!</b> You got <b>${score}/${data.length}</b> and earned <b>${score} ⭐</b>.</div><button class="btn small ghost again">🔁 More questions</button>`;const a=$('.again',c);if(a)a.onclick=newRound;if(onDone)onDone(score,data.length)}
 newRound()}
function bank(containerId,pool,opts){opts=opts||{};const count=opts.count||Math.min(6,pool.length),onDone=opts.onDone;const c=document.getElementById(containerId);let data=[],i=0,score=0,answered=false;
 function newRound(){data=shuffle([...pool]).slice(0,Math.min(count,pool.length));i=0;score=0;render()}
 function render(){answered=false;const q=data[i];c.innerHTML=`<div class="q-meta">Question ${i+1} / ${data.length} · ⭐ ${score}</div><div class="q-text">${q.q}</div><div class="bank">${q.bank.map((w,k)=>`<button type="button" class="chip" data-k="${k}">${w}</button>`).join('')}</div><div class="feedback"></div><div class="row" style="margin-top:.5rem"><button class="btn small alt next" style="display:none">Next ▶</button></div>`;
  $$('.chip',c).forEach(b=>b.onclick=()=>{if(answered)return;answered=true;const k=+b.dataset.k;const ok=k===q.a;$$('.chip',c).forEach((x,j)=>{if(j===q.a)x.classList.add('sel');else if(j===k)x.classList.add('shake')});const f=$('.feedback',c);if(ok){score++;addStar();f.className='feedback ok';f.textContent='🎉 Correct! +1 star'}else{wrongSnd();f.className='feedback no';f.textContent='🙈 The answer is: '+q.bank[q.a];recordMistake({q:q.q,choices:q.bank,a:q.a,chosen:q.bank[k],topic:c.closest('section')?.id||'review'})}const n=$('.next',c);n.style.display='inline-block';n.onclick=()=>{i++;if(i<data.length)render();else finish()}})}
 function finish(){c.innerHTML=`<div class="box tip"><b>🏁 Finish!</b> You got <b>${score}/${data.length}</b> and earned <b>${score} ⭐</b>.</div><button class="btn small ghost again">🔁 More questions</button>`;const a=$('.again',c);if(a)a.onclick=newRound;if(onDone)onDone(score,data.length)}
 newRound()}
function sequence(containerId,steps,onDone){const c=document.getElementById(containerId);let order=shuffle([...steps]),pos=0;
 c.innerHTML=`<div class="q-meta">Click the steps in the right order · <span id="seqProg">0 / ${steps.length}</span></div><div class="bank" id="seqBank"></div><div class="slot" id="seqSlot" style="min-height:60px"></div><div class="feedback"></div>`;
 const bankEl=$('#seqBank',c),slotEl=$('#seqSlot',c);
 function draw(){bankEl.innerHTML='';order.forEach(s=>{const ch=makeChip(s,()=>{if(s===steps[pos]){pos++;addStar();slotEl.innerHTML+=`<span class="chip">${s}</span>`;ch.remove();$('#seqProg',c).textContent=pos+' / '+steps.length;const f=$('.feedback',c);f.className='feedback ok';f.textContent='✅ Good!';if(pos===steps.length){f.textContent='🎉 All in order!';if(onDone)onDone()}}else{wrongSnd();const f=$('.feedback',c);f.className='feedback no';f.textContent='🙈 Not yet — try again!';ch.classList.add('shake');setTimeout(()=>ch.classList.remove('shake'),350)}});bankEl.appendChild(ch)})}
 draw()}
// ================= MORE RENDERERS =================
function renderSpeak2(){const q=$('#speakQuestions2');q.innerHTML='';SPEAK_QS2.forEach(item=>{const d=document.createElement('div');d.className='speak-q';d.innerHTML=`<div class="q">❓ ${item.q}</div><div class="a">💬 ${item.a}</div><div class="row"><button class="btn small ghost speak" data-say="${item.a}">🔊 Listen</button><button class="btn small alt said-q2">🎤 I answered!</button></div>`;$('.said-q2',d).onclick=()=>{if(d.dataset.ok)return;d.dataset.ok=1;addStar();markDone('speaking');d.style.borderColor='var(--green)'};q.appendChild(d)})}
function renderRoleplays2(){const c=$('#roleplayList2');c.innerHTML='';ROLEPLAYS2.forEach(r=>{const d=document.createElement('div');d.className='roleplay';d.innerHTML=`<h3>${r.em} ${r.title}</h3><div class="scene"><b>Scene:</b> ${r.scene}<br><b>Roles:</b> ${r.roles}<br><b>Goal:</b> ${r.goal}</div><b>Useful phrases:</b><ul>${r.phrases.map(p=>`<li>${p}</li>`).join('')}</ul><div class="row"><button class="btn small ghost speak" data-say="${r.phrases.join(' ')}">🔊 Listen to phrases</button><button class="btn small alt rp-done2">✅ We did it!</button></div>`;$('.rp-done2',d).onclick=()=>{if(d.dataset.ok)return;d.dataset.ok=1;addStar();markDone('roleplays');d.style.borderColor='var(--green)'};c.appendChild(d)})}
function renderSpeak3(){const q=$('#speakQuestions3');if(!q)return;q.innerHTML='';SPEAK_QS3.forEach(item=>{const d=document.createElement('div');d.className='speak-q';d.innerHTML=`<div class="q">❓ ${item.q}</div><div class="a">💬 ${item.a}</div><div class="row"><button class="btn small ghost speak" data-say="${item.a}">🔊 Listen</button><button class="btn small alt said-q3">🎤 I answered!</button></div>`;$('.said-q3',d).onclick=()=>{if(d.dataset.ok)return;d.dataset.ok=1;addStar();markDone('speaking');d.style.borderColor='var(--green)'};q.appendChild(d)})}
function renderRoleplays3(){const c=$('#roleplayList3');if(!c)return;c.innerHTML='';ROLEPLAYS3.forEach(r=>{const d=document.createElement('div');d.className='roleplay';d.innerHTML=`<h3>${r.em} ${r.title}</h3><div class="scene"><b>Scene:</b> ${r.scene}<br><b>Roles:</b> ${r.roles}<br><b>Goal:</b> ${r.goal}</div><b>Useful phrases:</b><ul>${r.phrases.map(p=>`<li>${p}</li>`).join('')}</ul><div class="row"><button class="btn small ghost speak" data-say="${r.phrases.join(' ')}">🔊 Listen to phrases</button><button class="btn small alt rp-done3">✅ We did it!</button></div>`;$('.rp-done3',d).onclick=()=>{if(d.dataset.ok)return;d.dataset.ok=1;addStar();markDone('roleplays');d.style.borderColor='var(--green)'};c.appendChild(d)})}
function renderSpeak4(){const q=$('#speakQuestions4');if(!q)return;q.innerHTML='';SPEAK_QS4.forEach(item=>{const d=document.createElement('div');d.className='speak-q';d.innerHTML=`<div class="q">❓ ${item.q}</div><div class="a">💬 ${item.a}</div><div class="row"><button class="btn small ghost speak" data-say="${item.a}">🔊 Listen</button><button class="btn small alt said-q4">🎤 I answered!</button></div>`;$('.said-q4',d).onclick=()=>{if(d.dataset.ok)return;d.dataset.ok=1;addStar();markDone('speaking');d.style.borderColor='var(--green)'};q.appendChild(d)})}
function renderRoleplays4(){const c=$('#roleplayList4');if(!c)return;c.innerHTML='';ROLEPLAYS4.forEach(r=>{const d=document.createElement('div');d.className='roleplay';d.innerHTML=`<h3>${r.em} ${r.title}</h3><div class="scene"><b>Scene:</b> ${r.scene}<br><b>Roles:</b> ${r.roles}<br><b>Goal:</b> ${r.goal}</div><b>Useful phrases:</b><ul>${r.phrases.map(p=>`<li>${p}</li>`).join('')}</ul><div class="row"><button class="btn small ghost speak" data-say="${r.phrases.join(' ')}">🔊 Listen to phrases</button><button class="btn small alt rp-done4">✅ We did it!</button></div>`;$('.rp-done4',d).onclick=()=>{if(d.dataset.ok)return;d.dataset.ok=1;addStar();markDone('roleplays');d.style.borderColor='var(--green)'};c.appendChild(d)})}
// ---------- memory match game ----------
function memory(containerId,pairs,onDone){const c=document.getElementById(containerId);let cards=[],found=0,open=[],lock=false,mismatchTimer=null;
 pairs.forEach((p,i)=>cards.push({pair:i,face:p[0]},{pair:i,face:p[1]}));cards=shuffle(cards);
 c.innerHTML=`<div class="memory-grid"></div><div class="feedback"></div><div class="row"><button class="btn small ghost again">🔁 New game</button></div>`;
 const grid=$('.memory-grid',c),f=$('.feedback',c);
 function render(){grid.innerHTML='';cards.forEach((card,k)=>{const b=document.createElement('button');b.className='mem-card'+(card.open?' open':'')+(card.done?' done':'');b.textContent=card.open||card.done?card.face:'❓';b.onclick=()=>flip(k,b);grid.appendChild(b)})}
 function flip(k,b){if(lock||cards[k].open||cards[k].done||open.length>=2)return;cards[k].open=true;b.classList.add('open');b.textContent=cards[k].face;open.push(k);
  if(open.length===2){lock=true;const [a,z]=open;
   if(cards[a].pair===cards[z].pair){cards[a].done=cards[z].done=true;found++;addStar();f.className='feedback ok';f.textContent=`✅ ${found}/${pairs.length} pairs`;open=[];lock=false;if(found===pairs.length){f.textContent='🎉 All matched!';if(onDone)onDone()}}
   else{f.className='feedback no';f.textContent='🙈 Not a pair — try again!';mismatchTimer=setTimeout(()=>{cards[a].open=cards[z].open=false;render();open=[];lock=false;mismatchTimer=null},800)}}}
 $('.again',c).onclick=()=>{clearTimeout(mismatchTimer);mismatchTimer=null;lock=false;cards.forEach(x=>x.open=x.done=false);cards=shuffle(cards);found=0;open=[];render();f.textContent=''};
 render()}

function newBreak(idx){const b=ALL_BREAKS[idx===undefined?Math.floor(Math.random()*ALL_BREAKS.length):idx];breakLeft=b.t;$('#breakEmoji').textContent=b.em;$('#breakText').textContent=b.text;$('#breakTime').textContent=fmt(breakLeft);clearInterval(breakTimer);breakTimer=setInterval(()=>{breakLeft--;$('#breakTime').textContent=fmt(breakLeft);if(breakLeft<=0){clearInterval(breakTimer);correctSnd()}},1000)}
function initMore(){
 vocabGrid('foodVocab',FOOD);vocabGrid('animalVocab',ANIMALS);vocabGrid('familyVocab',FAMILY);vocabGrid('clothesVocab',CLOTHES);vocabGrid('weatherVocab',WEATHER);vocabGrid('transportVocab',TRANSPORT);vocabGrid('placesVocab',PLACES);vocabGrid('feelingsVocab',FEELINGS);vocabGrid('numVocab',NUM);vocabGrid('dayWeekVocab',DAYS);colorGrid(COLORS);
 vocabGrid('subjectsVocab',SUBJECTS);vocabGrid('sportsVocab',SPORTS);vocabGrid('musicartVocab',MUSICART);vocabGrid('travelVocab',TRAVEL);vocabGrid('natureVocab',NATURE);vocabGrid('shoppingVocab',SHOPPING);vocabGrid('bodyVocab',BODY);vocabGrid('festivalsVocab',FESTIVALS);vocabGrid('technologyVocab',TECHNOLOGY);
 quiz('foodQuiz',FOOD_Q,{count:6,onDone:()=>markDone('food')});
 quiz('animalQuiz',ANIMAL_Q,{count:6,onDone:()=>markDone('animals')});
 quiz('familyQuiz',FAMILY_Q,{count:6,onDone:()=>markDone('family')});
 quiz('clothesQuiz',CLOTHES_Q,{count:6,onDone:()=>markDone('clothes')});
 quiz('weatherQuiz',WEATHER_Q,{count:6,onDone:()=>markDone('weather')});
 quiz('transportQuiz',TRANSPORT_Q,{count:6,onDone:()=>markDone('transport')});
 quiz('placesQuiz',PLACES_Q,{count:6,onDone:()=>markDone('places')});
 quiz('feelingsQuiz',FEELINGS_Q,{count:6,onDone:()=>markDone('feelings')});
 quiz('numQuiz',NUM_Q,{count:6,onDone:()=>markDone('numbers')});
 quiz('colorQuiz',COLOR_Q,{count:5,onDone:()=>markDone('adjectives')});
 quiz('alphaQuiz',ALPHABET_Q,{count:5,onDone:()=>markDone('alphabet')});
 quiz('classroomQuiz',CLASSROOM_Q,{count:6,onDone:()=>markDone('classroom')});
 quiz('subjectsQuiz',SUBJECTS_Q,{count:6,onDone:()=>markDone('subjects')});
 quiz('sportsQuiz',SPORTS_Q,{count:6,onDone:()=>markDone('sports')});
 quiz('musicartQuiz',MUSICART_Q,{count:6,onDone:()=>markDone('musicart')});
 quiz('travelQuiz',TRAVEL_Q,{count:6,onDone:()=>markDone('travel')});
 quiz('natureQuiz',NATURE_Q,{count:6,onDone:()=>markDone('nature')});
 quiz('shoppingQuiz',SHOPPING_Q,{count:6,onDone:()=>markDone('shopping')});
 quiz('bodyQuiz',BODY_Q,{count:6,onDone:()=>markDone('body')});
 quiz('festivalsQuiz',FESTIVALS_Q,{count:6,onDone:()=>markDone('festivals')});
 quiz('technologyQuiz',TECHNOLOGY_Q,{count:6,onDone:()=>markDone('technology')});
  quiz('g1Quiz',G1_Q,{count:6,onDone:()=>markDone('g1')});
  quiz('g2Quiz',G2_Q,{count:6,onDone:()=>markDone('g2')});
  quiz('g3Quiz',G3_Q,{count:6,onDone:()=>markDone('g3')});
  quiz('g4Quiz',G4_Q,{count:6,onDone:()=>markDone('g4')});
  quiz('g5Quiz',G5_Q,{count:6,onDone:()=>markDone('g5')});
  quiz('g6Quiz',G6_Q,{count:6,onDone:()=>markDone('g6')});
  quiz('g7Quiz',G7_Q,{count:6,onDone:()=>markDone('g7')});
  quiz('g8Quiz',G8_Q,{count:6,onDone:()=>markDone('g8')});
  quiz('g9Quiz',G9_Q,{count:6,onDone:()=>markDone('g9')});
  quiz('g10Quiz',G10_Q,{count:6,onDone:()=>markDone('g10')});
  quiz('g11Quiz',G11_Q,{count:6,onDone:()=>markDone('g11')});
  quiz('g12Quiz',G12_Q,{count:6,onDone:()=>markDone('g12')});
  quiz('g13Quiz',G13_Q,{count:6,onDone:()=>markDone('g13')});
  quiz('g14Quiz',G14_Q,{count:6,onDone:()=>markDone('g14')});
  quiz('g15Quiz',G15_Q,{count:6,onDone:()=>markDone('g15')});
  quiz('g16Quiz',G16_Q,{count:6,onDone:()=>markDone('g16')});
  quiz('g17Quiz',G17_Q,{count:6,onDone:()=>markDone('g17')});
  quiz('g18Quiz',G18_Q,{count:6,onDone:()=>markDone('g18')});
  quiz('g19Quiz',G19_Q,{count:6,onDone:()=>markDone('g19')});
  vocabGrid('shapeVocab',SHAPES);vocabGrid('jobVocab',JOBS);vocabGrid('toyVocab',TOYS);vocabGrid('verbVocab',VERBS);vocabGrid('roomVocab',ROOMS);vocabGrid('monthVocab',MONTHS);vocabGrid('timeVocab',TIMES);
  quiz('shapeQuiz',SHAPES_Q,{count:6,onDone:()=>markDone('shapes')});
  quiz('jobQuiz',JOBS_Q,{count:6,onDone:()=>markDone('jobs')});
  quiz('toyQuiz',TOYS_Q,{count:6,onDone:()=>markDone('toys')});
  quiz('verbQuiz',VERBS_Q,{count:6,onDone:()=>markDone('verbs')});
  quiz('roomQuiz',ROOMS_Q,{count:6,onDone:()=>markDone('rooms')});
  quiz('monthQuiz',MONTHS_Q,{count:6,onDone:()=>markDone('months')});
  quiz('timeQuiz',TIMES_Q,{count:6,onDone:()=>markDone('times')});
  vocabGrid('pastVerbVocab',PAST_VERBS);quiz('pastQuiz',PAST_Q.concat(PAST_BE_Q),{count:6,onDone:()=>markDone('past')});
  vocabGrid('healthVocab',HEALTH);quiz('healthQuiz',HEALTH_Q,{count:6,onDone:()=>markDone('health')});
  vocabGrid('ordinalVocab',ORDINALS);quiz('ordinalQuiz',ORDINALS_Q,{count:6,onDone:()=>markDone('ordinals')});
  quiz('g20Quiz',G20_Q,{count:6,onDone:()=>markDone('g20')});
  quiz('g21Quiz',G21_Q,{count:6,onDone:()=>markDone('g21')});
  quiz('g22Quiz',G22_Q,{count:6,onDone:()=>markDone('g22')});
  scramble('game11',SCRAMBLE_WORDS,()=>markDone('games'));
 quiz('read5Quiz',READ5_Q,{count:4,onDone:()=>markDone('reading')});
 quiz('read6Quiz',READ6_Q,{count:4,onDone:()=>markDone('reading')});
 quiz('read7Quiz',READ7_Q,{count:4,onDone:()=>markDone('reading')});
 match('gameQaMatch',QA_PAIRS);
 sequence('gameOrder',ROUTINE,()=>markDone('games'));
 trueFalse('gameTrue',TRUE_Q,{count:6,onDone:()=>markDone('games')});
 bank('gameBank',BANK_Q,{count:6,onDone:()=>markDone('games')});
 match('gameMatch2',FOOD_PAIRS);
 memory('game12',MEMORY_PAIRS,()=>markDone('games'));
  listenSpell('game13',DICTATE,()=>markDone('games'));
 quiz('reviewQuiz',REVIEW_Q.concat(REVIEW2_Q),{count:8,onDone:(s,t)=>{markDone('review');const a=$('#certArea');if(s>=6){a.innerHTML=`<div class="box tip center"><h3>🎉 Wow! ${s}/${t}!</h3><p>You win the certificate!</p><button class="btn" id="getCert">🏆 Get my certificate</button></div>`;$('#getCert').onclick=()=>showCert(s,t)}else{a.innerHTML=`<div class="box warn center"><h3>💪 Good try! ${s}/${t}</h3><p>Review the games and try again — you can do it!</p></div>`}}});
  renderSpeak2();renderRoleplays2();renderSpeak3();renderRoleplays3();renderSpeak4();renderRoleplays4();alphaGrid(ALPHABET);phraseGrid('classroomList',CLASSROOM);renderProgress();renderProgressReport();buildWsTopics();renderModuleGrid();renderModLabels();renderStats();applyModuleAccents();renderMistakeCards();renderWriting();scheduleSync();
}
// ---------- alphabet ----------
function alphaGrid(items){const c=$('#alphaGrid');c.innerHTML='';items.forEach(([l,w,em])=>{const d=document.createElement('div');d.className='card';d.innerHTML=`<span class="emoji" style="font-size:2.4rem;font-weight:800">${l}</span><div class="word">${w}</div><button class="btn small ghost speak" data-say="${l} is for ${w}.">🔊</button>`;c.appendChild(d)})}
// ---------- classroom phrases ----------
function phraseGrid(id,items){const c=document.getElementById(id);c.innerHTML='';items.forEach(([em,p])=>{const d=document.createElement('div');d.className='card';d.style.textAlign='left';d.innerHTML=`<div class="example" style="margin-bottom:.35rem"><span style="font-size:1.4rem">${em}</span> ${p}</div><button class="btn small ghost speak" data-say="${p}">🔊</button>`;c.appendChild(d)})}
// ---------- progress report ----------
function renderProgressReport(){const c=$('#progressReport');if(!c)return;const p=CourseState.getProgress([...done],TOPICS);const doneList=TOPICS.filter(t=>done.has(t.id)).map(t=>`${t.icon} ${t.title}`);const phrases=$('#speakScore').textContent+' / '+$('#speakTotal').textContent;c.innerHTML=`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))"><div class="card"><div class="emoji">⭐</div><div class="word">${stars}</div><div class="ex">stars</div></div><div class="card"><div class="emoji">✅</div><div class="word">${p.done}/${p.total}</div><div class="ex">topics done</div></div><div class="card"><div class="emoji">🗣</div><div class="word">${phrases}</div><div class="ex">phrases said</div></div><div class="card"><div class="emoji">📊</div><div class="word">${p.pct}%</div><div class="ex">of the course</div></div></div><div class="box rule" style="margin-top:.8rem"><b>Topics done:</b> ${doneList.length?doneList.join(' · '):'Nothing yet — start the adventure! 🚀'}</div>`}
function printReport(){renderProgressReport();markDone('progress');const html=$('#progressReport').innerHTML;const m=makeModal('reportModal',`<div id="reportCert"><h2>📊 My Progress</h2>${html}</div><div class="row" style="justify-content:center;margin-top:.8rem"><button class="btn" id="reportPrint">🖨 Print</button><button class="btn ghost" id="reportClose">Close</button></div>`);showModal(m);$('#reportPrint').onclick=()=>window.print();$('#reportClose').onclick=()=>closeModal(m)}
// ---------- worksheet ----------
let wsTopic='mixed';
function buildWsTopics(){const c=$('#wsTopics');if(!c)return;c.innerHTML='';Object.entries(WORKSHEET_TOPICS).forEach(([k,t])=>{const b=document.createElement('button');b.className='btn small'+(k===wsTopic?'':' ghost');b.textContent=t.label;b.onclick=()=>{wsTopic=k;buildWsTopics()};c.appendChild(b)})}
function generateWorksheet(){const t=WORKSHEET_TOPICS[wsTopic];if(!t)return;const n=Math.min(parseInt($('#wsCount').value,10)||10,t.pool.length);const qs=shuffle([...t.pool]).slice(0,n);const nm=(prompt('✍️ Name for the worksheet (optional):')||'').trim();const m=makeModal('wsModal',`<div id="worksheetCert"><h2>🖨 English Worksheet</h2><p class="muted">${t.label}</p><p><b>Name:</b> <span class="ws-name">____________</span> &nbsp;&nbsp; <b>Date:</b> ____________</p><ol>${qs.map(q=>`<li>${q.q}<br><span class="muted">${q.choices.join(' &nbsp;·&nbsp; ')}</span></li>`).join('')}</ol><h3>Answer key</h3><ol>${qs.map(q=>`<li>${q.choices[q.a]}</li>`).join('')}</ol></div><div class="row" style="justify-content:center;margin-top:.8rem"><button class="btn" id="wsPrint">🖨 Print</button><button class="btn ghost" id="wsClose">Close</button></div>`);$('.ws-name',m).textContent=nm||'____________';showModal(m);$('#wsPrint').onclick=()=>window.print();$('#wsClose').onclick=()=>closeModal(m);markDone('worksheet')}
// ---------- wire up new buttons ----------
const _pr=$('#printReport');if(_pr)_pr.onclick=printReport;
const _rf=$('#refreshReport');if(_rf)_rf.onclick=()=>{renderProgressReport();markDone('progress')};
const _wg=$('#wsGenerate');if(_wg)_wg.onclick=generateWorksheet;
const _ib=$('#ideaDone');if(_ib)_ib.onclick=()=>markDone('ideabank');
// ================= COURSE PAGE =================
const MODULES=buildModules();
const VOCAB_SETS=[DAY,SCHOOL,HOUSE,COUNTRIES,HOBBIES,ADJS,FOOD,ANIMALS,FAMILY,CLOTHES,WEATHER,TRANSPORT,PLACES,FEELINGS,NUM,DAYS,COLORS,SUBJECTS,SPORTS,MUSICART,TRAVEL,NATURE,SHOPPING,BODY,FESTIVALS,TECHNOLOGY,ALPHABET,CLASSROOM,SHAPES,JOBS,TOYS,VERBS,ROOMS,MONTHS,TIMES,PAST_VERBS,HEALTH,ORDINALS];
const Q_SETS=[DAY_Q,SIMPLE_Q,CONT_Q,ADJ_Q,SCHOOL_Q,HOUSE_Q,COUNTRY_Q,HOBBY_Q,READ1_Q,READ2_Q,READ3_Q,READ4_Q,GAME_Q,ODD_Q,REVIEW_Q,REVIEW2_Q,FOOD_Q,ANIMAL_Q,FAMILY_Q,CLOTHES_Q,WEATHER_Q,TRANSPORT_Q,PLACES_Q,FEELINGS_Q,NUM_Q,COLOR_Q,READ5_Q,READ6_Q,READ7_Q,ALPHABET_Q,CLASSROOM_Q,SUBJECTS_Q,SPORTS_Q,MUSICART_Q,TRAVEL_Q,NATURE_Q,SHOPPING_Q,BODY_Q,FESTIVALS_Q,TECHNOLOGY_Q,G1_Q,G2_Q,G3_Q,G4_Q,G5_Q,G6_Q,G7_Q,G8_Q,G9_Q,G10_Q,G11_Q,G12_Q,G13_Q,G14_Q,G15_Q,G16_Q,G17_Q,G18_Q,G19_Q,SHAPES_Q,JOBS_Q,TOYS_Q,VERBS_Q,ROOMS_Q,MONTHS_Q,TIMES_Q,PAST_Q,PAST_BE_Q,HEALTH_Q,ORDINALS_Q,G20_Q,G21_Q,G22_Q];
function modProgress(ids){return {d:ids.filter(id=>done.has(id)).length,t:ids.length}}
function renderModLabels(){MODULES.forEach((m,i)=>{const el=document.querySelector('[data-mod="m'+(i+1)+'"]');if(el){const p=modProgress(m.ids);el.textContent=p.d+'/'+p.t}})}
function renderModuleGrid(){const c=$('#moduleGrid');if(!c)return;c.innerHTML='';MODULES.forEach(m=>{const p=modProgress(m.ids);const topics=m.ids.map(id=>{const s=document.getElementById(id);return s?secTitle(s):''}).filter(Boolean);const card=document.createElement('div');card.className='mod-card';card.innerHTML=`<h3>${m.no} · ${m.title}</h3><p>${m.ids.length} topics: ${topics.slice(0,4).join(', ')}${topics.length>4?' …':''}</p><div class="bar"><i style="width:${Math.round(p.d/p.t*100)}%"></i></div><a class="go" href="#${m.ids[0]}">Start module ▶</a>`;c.appendChild(card)})}
function renderDrawer(){const c=$('#drawerContent');if(!c)return;c.innerHTML='';MODULES.forEach(m=>{const p=modProgress(m.ids);const div=document.createElement('div');div.className='mod';div.innerHTML=`<b>${m.no} · ${m.title} <span class="muted">(${p.d}/${p.t})</span></b>`;m.ids.forEach(id=>{const s=document.getElementById(id);if(!s)return;const a=document.createElement('a');a.href='#'+id;if(done.has(id))a.className='done';a.innerHTML=`<span>${secTitle(s)}</span>`;a.onclick=closeDrawer;div.appendChild(a)});c.appendChild(div)})}
function openDrawer(){renderDrawer();$('#courseDrawer').classList.add('show');$('#overlay').classList.add('show')}
function closeDrawer(){$('#courseDrawer').classList.remove('show');$('#overlay').classList.remove('show')}
function renderStats(){const w=VOCAB_SETS.reduce((a,x)=>a+x.length,0);const q=Q_SETS.reduce((a,x)=>a+x.length,0);const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v};set('statTopics',TOPICS.length);set('statGames',13);set('statWords',w);set('statQuestions',q);set('statStars',stars)}
// ---------- module accent colours (coursebook look) ----------
const MOD_ACCENTS={1:'mod-a1',2:'mod-a2',3:'mod-a3',4:'mod-a4',5:'mod-a5',6:'mod-a6',7:'mod-a7'};
function applyModuleAccents(){TOPICS.forEach(t=>{const s=document.getElementById(t.id);if(s)s.classList.add(MOD_ACCENTS[t.mod]||'mod-a1')})}
const _cb=$('#courseBtn');if(_cb)_cb.onclick=openDrawer;
const _dc=$('#drawerClose');if(_dc)_dc.onclick=closeDrawer;
const _ov=$('#overlay');if(_ov)_ov.onclick=closeDrawer;
// ---------- writing corner ----------
function renderWriting(){const c=$('#writingPrompts');if(!c)return;const saved=store.get('lunaWriting',[]);c.innerHTML='';WRITING_PROMPTS.forEach((p,i)=>{const d=document.createElement('div');d.className='roleplay';d.innerHTML=`<h3>${p.icon} ${p.title}</h3><p class="muted">${p.hint}</p><ul class="starters">${p.starters.map(s=>`<li>${s}</li>`).join('')}</ul><textarea class="write-box" rows="3" placeholder="Write your text here…" aria-label="${p.title} writing response"></textarea>`;const box=$('textarea',d);box.value=typeof saved[i]==='string'?saved[i]:'';box.oninput=()=>{const all=WRITING_PROMPTS.map((_,k)=>$$('.write-box',c)[k].value);store.set('lunaWriting',all);if(all.some(v=>v.trim()))markDone('writing')};c.appendChild(d)})}

const MISTAKE_KEY='lunaMistakes',SYNC_QUEUE_KEY='lunaSyncQueue';
const SYNC_URL=null; // set to e.g. 'https://your-api.example.com' to enable Neon sync
let syncTimer=null,syncInFlight=false;
function getMistakes(){const value=store.get(MISTAKE_KEY,[]);return Array.isArray(value)?value:[]}
function saveMistakes(list){store.set(MISTAKE_KEY,list.slice(0,80))}
function getSyncQueue(){const value=store.get(SYNC_QUEUE_KEY,[]);return Array.isArray(value)?value:[]}
function eventId(){return globalThis.crypto&&crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2)}`}
function scheduleSync(){if(!SYNC_URL||syncTimer)return;syncTimer=setTimeout(()=>{syncTimer=null;flushSync()},500)}
async function flushSync(){
 if(!SYNC_URL||syncInFlight)return;
 const sent=getSyncQueue(),ids=new Set(sent.map(a=>a.event_id));
 syncInFlight=true;
 try{
  const response=await fetch(SYNC_URL+'/api/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({student:'ADA',answers:sent,topicsDone:[...done],stars})});
  if(!response.ok)throw new Error('sync failed');
  store.set(SYNC_QUEUE_KEY,getSyncQueue().filter(a=>!ids.has(a.event_id)));
  }catch(e){/* keep the local outbox for the next online retry */;setTimeout(scheduleSync,5000)}finally{syncInFlight=false}
}
function recordMistake(item){
 if(!item||item.q===undefined)return;
 const previous=getMistakes().find(x=>x.q===item.q);
 const answer={event_id:eventId(),topic:item.topic||previous&&previous.topic||'review',question:item.q,correct:item.choices[item.a],chosen:item.chosen??null,was_correct:false};
 const current={...item,topic:answer.topic,id:answer.event_id};
 const list=getMistakes(),i=list.findIndex(x=>x.q===item.q);
 if(i>=0)list[i]=current;else list.push(current);
 saveMistakes(list);
 const queue=getSyncQueue().filter(x=>x.event_id!==answer.event_id);queue.push(answer);store.set(SYNC_QUEUE_KEY,queue.slice(-200));
 scheduleSync();renderMistakeCards();
}
window.addEventListener('online',scheduleSync);
function clearMistake(q){saveMistakes(getMistakes().filter(x=>x.q!==q))}
function renderMistakeCards(){const c=$('#mistakeCards');if(!c)return;const list=getMistakes();if(!list.length){c.innerHTML='';return}c.innerHTML=`<div class="box tip" id="mistakeBox"><b>🧠 Words to practise</b> — you missed ${list.length} question${list.length===1?'':'s'} in quizzes. Tap the button to try them again!<div class="row" style="margin-top:.5rem"><button class="btn small alt" id="practiseBtn">🔁 Practise mistakes</button><button class="btn small ghost" id="clearMistakes">✖ Clear</button></div></div>`;$('#practiseBtn').onclick=()=>openPractiseModal();$('#clearMistakes').onclick=()=>{saveMistakes([]);renderMistakeCards()}}
function openPractiseModal(){const list=getMistakes();if(!list.length)return;const m=makeModal('mistakeModal',`<h2>🧠 Practise your mistakes</h2><div id="mistakeQuiz" class="quiz"></div><div class="row" style="justify-content:center;margin-top:.8rem"><button class="btn ghost" id="mistakeClose">Close</button></div>`);showModal(m);quiz('mistakeQuiz',list,{count:list.length,onDone:(s,t)=>{if(s>=Math.ceil(t/2)){saveMistakes([]);renderMistakeCards()}}});$('#mistakeClose').onclick=()=>closeModal(m)}

const _ds=$('#drawerSearch');
if(_ds){_ds.oninput=()=>{const q=_ds.value.trim().toLowerCase();$$('.mod',$('#courseDrawer')).forEach(mod=>{let vis=0;const head=mod.querySelector('b');$$('a',mod).forEach(a=>{const ok=!q||a.textContent.toLowerCase().includes(q)||(head&&head.textContent.toLowerCase().includes(q));a.style.display=ok?'':'none';if(ok)vis++});mod.style.display=vis?'':'none'});const e=$('#drawerEmpty');if(e)e.style.display=$$('.mod',$('#courseDrawer')).some(m=>m.style.display!=='none')?'none':'block'}};
// ---------- Esc / keyboard containment for overlays ----------
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){closeDrawer();$$('.modal.show').forEach(closeModal);return}
 if(e.key!=='Tab')return;
 const modal=$('.modal.show');if(!modal)return;
 const focusable=$$('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])',modal).filter(x=>!x.disabled&&x.getClientRects().length);
 if(!focusable.length){e.preventDefault();$('.card',modal).focus();return}
 const first=focusable[0],last=focusable[focusable.length-1];
 if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('.card',modal))){e.preventDefault();last.focus()}
 else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===$('.card',modal))){e.preventDefault();first.focus()}
});
document.addEventListener('DOMContentLoaded',()=>{
  initMore();
  if(typeof renderSidebar==='function')renderSidebar();
  if(typeof initRouter==='function')initRouter();
});
