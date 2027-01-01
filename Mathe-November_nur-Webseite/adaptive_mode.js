'use strict';
// v14: adaptive Lernrunden; bestehende Sterne, Stufen und Fehlerkartei bleiben erhalten.
const ADAPTIVE_LENGTH=30;
const ADAPTIVE_WINDOW=10;
const ADAPTIVE_UP_SCORE=85;
const ADAPTIVE_SECONDS={math:18,geometry:32,german:30,english:16,flags:18,knowledge:22};
const ADAPTIVE_BUILDERS={math:mathAdaptivePool,geometry:geometryAdaptivePool,german:germanAdaptivePool,english:englishAdaptivePool,flags:geographyAdaptivePool,knowledge:knowledgeAdaptivePool};
function adaptiveTier(subject,level){
  const max=MAX_LEVEL[subject];
  return level===1?1:level>=Math.ceil(max*.7)?3:2;
}
function adaptiveSignature(t) {
  return JSON.stringify([t.subject,t.question,t.context,t.answer,t.diagram||null,t.visualFlag||null]);
}
function adaptiveKey(t) {
  if(t.reviewKey)return t.reviewKey;
  // Stabiler Schlüssel für die Fehlerkartei, auch nach Seitenneuladen.
  let hash=2166136261;
  for(const letter of adaptiveSignature(t)) {hash^=letter.codePointAt(0);hash=Math.imul(hash,16777619);}
  return 'v14:'+t.bucket+':'+(hash>>>0).toString(36);
}
function adaptivePool(subject,level) {
  const maxTier=adaptiveTier(subject,level);
  const seen=new Set();
  return ADAPTIVE_BUILDERS[subject]().filter(t=>t.tier<=maxTier).map(t=>{
    const item={...t,subject,studyLevel:level};item.reviewKey=adaptiveKey(item);
    return item;
  }).filter(item=>{const key=adaptiveSignature(item);if(seen.has(key))return false;seen.add(key);return true;});
}
function adaptiveDeck(subject,count){
  const level=progress.skills[subject].level;
  const pool=adaptivePool(subject,level);
  const chosen=[],used=new Set();
  const recent=new Set(subject==='math'?(progress.mathRecent||[]):[]);
  const maxTier=adaptiveTier(subject,level);
  const buckets=[...new Set(pool.map(t=>t.bucket))];
  const pending=progress.reviewBank.filter(e=>e.subject===subject&&e.level<=level).sort((a,b)=>b.errors-a.errors);
  const reviewMatches=(t,e)=>t.reviewKey===e.key||t.legacyReviewKey===e.key
    ||(subject==='english'&&t.postAnswerSpeak===e.key)
    ||(subject==='german'&&(t.question+' :: '+t.answer===e.key||t.question===e.key));
  const reviewTask=(t,e)=>t?{...t,reviewTask:true,previousReviewKey:e.key}:null;
  const take=t=>{if(!t||used.has(t.reviewKey))return false;chosen.push(t);used.add(t.reviewKey);return true;};
  // Breite Lernstoffverteilung: im Lernmix insbesondere alle Geometrie-Grundthemen.
  const prioritized={
    math:['Mal','Geteilt','Plus/Minus','Muster','Größen'],
    geometry:['Körper','Winkel','Umfang','Fläche','Symmetrie'],
    german:['Satzglieder','Wörtliche Rede','Wortfeld','Rechtschreibung','Lesen'],
    english:['school','food','actions','position','phrases'],
    flags:['Hauptstädte','Flaggen','Länder','Kontinente','Orientierung'],
    knowledge:['Natur','Körper','Wasser und Wetter','Weltraum','Alltag und Technik']
  }[subject];
  const rounds=shuffle(prioritized);
  // Bei höheren Stufen pro Runde bevorzugt Aufgaben der neuen Schwierigkeit.
  function choose(list,review=false){
    const unused=list.filter(t=>!used.has(t.reviewKey));
    const fresh=unused.filter(t=>!recent.has(t.reviewKey));
    const available=review||!fresh.length?unused:fresh;
    const harder=available.filter(t=>t.tier===maxTier);
    const easier=available.filter(t=>t.tier<maxTier);
    const share=0.45+0.45*(level-1)/Math.max(1,MAX_LEVEL[subject]-1);
    return shuffle(harder.length&&(!easier.length||Math.random()<share)?harder:easier.length?easier:available)[0];
  }
  for(const bucket of rounds) {
    const list=pool.filter(t=>t.bucket===bucket);
    const review=pending.find(e=>list.some(t=>reviewMatches(t,e)&&!used.has(t.reviewKey)));
    if(!take(review?reviewTask(choose(list.filter(t=>reviewMatches(t,review)),true),review):choose(list)))take(choose(pool));
    if(chosen.length===count)break;
  }
  for(const entry of pending) {
    if(chosen.length>=count||chosen.length>=rounds.length+Math.ceil(count/5))break;
    take(reviewTask(choose(pool.filter(t=>reviewMatches(t,entry)),true),entry));
  }
  // Weitere Durchgänge wechseln die Themen statt dieselben Wörter/Zahlen abzufragen.
  while(chosen.length<count){
    const before=chosen.length;
    for(const bucket of shuffle(buckets)){
      take(choose(pool.filter(t=>t.bucket===bucket)));
      if(chosen.length===count)break;
    }
    if(before===chosen.length)throw new Error('Nicht genügend verschiedene Aufgaben: '+subject);
  }
  return shuffle(chosen);
}
function buildAdaptiveTasks(subject) {
  if(subject!=='mixed')return adaptiveDeck(subject,ADAPTIVE_LENGTH);
  const decks=Object.fromEntries(SUBJECTS.map(s=>[s,adaptiveDeck(s,5)]));
  const result=[];
  for(let i=0;i<5;i++)for(const subject of shuffle(SUBJECTS))result.push(decks[subject][i]);
  if(result.length!==ADAPTIVE_LENGTH)throw new Error('Ungültige Lernmix-Länge');
  return result;
}
function adaptiveSafeEvidence(raw,level) {
  if(!Array.isArray(raw))return [];
  return raw.slice(-ADAPTIVE_WINDOW).filter(x=>x&&x.level===level&&[0,1].includes(x.correct)&&[0,1].includes(x.clean)&&Number.isFinite(x.speed)&&x.speed>=0&&x.speed<=1).map(x=>({level,correct:x.correct,clean:x.correct?x.clean:0,speed:x.correct&&x.clean?x.speed:0}));
}
function adaptiveScore(rows) {
  if(!rows.length)return 0;
  const accuracy=rows.reduce((s,x)=>s+x.correct,0)/rows.length;
  const speed=rows.reduce((s,x)=>s+(x.correct&&x.clean?x.speed:0),0)/rows.length;
  return Math.round(80*accuracy+20*speed);
}
function adaptiveDurationLabel(seconds){
  const n=Math.max(0,Math.round(seconds));return Math.floor(n/60)+' min '+String(n%60).padStart(2,'0')+' s';
}
function adaptivePause(){
  if(session?.mode!=='adaptive'||session.clockStart===null)return;
  session.questionMs+=Math.max(0,performance.now()-session.clockStart);
  session.clockStart=null;
}
function adaptiveResume(){
  if(session?.mode==='adaptive'&&!session.answeredThisTask&&session.clockStart===null&&!document.hidden&&!element('view-play').classList.contains('hidden'))session.clockStart=performance.now();
}
document.addEventListener('visibilitychange',()=>document.hidden?adaptivePause():adaptiveResume());
window.addEventListener('pagehide',adaptivePause);
function beginAdaptiveSession(subject) {
  if(subject!=='mixed'&&!SUBJECTS.includes(subject))return;
  session={mode:'adaptive',subject,tasks:buildAdaptiveTasks(subject),index:0,correctSolved:0,targetCorrect:ADAPTIVE_LENGTH,
    earned:0,misses:0,answeredThisTask:false,hintUsed:false,rows:[],clockStart:null,questionMs:0,finished:false,
    practice:null,practiceQueue:[],reviewIndices:new Set(),reviewedIndices:new Set(),practiceAttempts:[]};
  if(subject!=='mixed')progress.lastSubject=subject;
  // Die letzten 150 ausgewählten Matheaufgaben auch nach Neuladen meiden.
  // Bewusste Fehlerwiederholungen bleiben möglich und haben Vorrang.
  const selected=session.tasks.filter(t=>t.subject==='math').map(t=>t.reviewKey);
  if(selected.length)progress.mathRecent=[...new Set([...(progress.mathRecent||[]).filter(k=>!selected.includes(k)),...selected])].slice(-150);
  saveProgress();showView('play');renderTask();
}
function adaptiveStartClock(){
  session.questionMs=0;session.clockStart=null;adaptiveResume();
}
function adaptiveAnswer(button,choice) {
  if(!session||session.mode!=='adaptive'||session.answeredThisTask||session.finished)return;
  const task=session.tasks[session.index], s=task.subject;
  adaptivePause();session.answeredThisTask=true;
  const correct=choice===task.answer,clean=correct&&!session.hintUsed;
  if(session.practice){
    // Übungsantworten sind getrennt von den 30 bewerteten Erstversuchen.
    session.practiceAttempts.push({index:session.index,kind:session.practice,correct});
    if(correct){button.classList.add('correct');if(session.practice==='review')recordLearningSuccess(task,s,clean);saveProgress();adaptiveAdvance();return;}
    button.classList.add('incorrect');recordLearningMistake(task,s);
    if(session.practice==='rewind'&&s==='math')session.reviewIndices.add(session.index);
    saveProgress();
    showCorrectOption(task);element('answer-feedback').className='feedback try';
    element('answer-feedback').textContent=mathCorrectionText(task);
    advanceAfterWrong(session,session.index);return;
  }
  const seconds=session.questionMs/1000;
  const expected=ADAPTIVE_SECONDS[s]+(task.tier-1)*5+(task.context.length>100?10:0);
  const row={subject:s,level:task.studyLevel,correct:correct?1:0,clean:clean?1:0,speed:clean?Math.min(1,expected/Math.max(1,seconds)):0,seconds};
  session.rows.push(row);
  if(correct){
    button.classList.add('correct');
    session.correctSolved++;
    const earned=clean?2:1;
    session.earned+=earned;progress.stars+=earned;progress.answered++;progress.todayAnswered++;
    recordLearningSuccess(task,s,clean);
    if(task.previousReviewKey && task.previousReviewKey!==task.reviewKey)recordLearningSuccess({...task,reviewKey:task.previousReviewKey},s,clean);
  } else {
    button.classList.add('incorrect');session.misses++;recordLearningMistake(task.previousReviewKey?{...task,reviewKey:task.previousReviewKey}:task,s);
    if(s==='math')session.reviewIndices.add(session.index);
  }
  // Die vorhandenen Fachstatistiken bleiben auch bei falschen Antworten vollständig.
  const skill=progress.skills[s];skill.attempts++;skill.atLevel++;
  if(!correct)skill.misses++;
  if(session.hintUsed)skill.hints++;
  if(clean)skill.mastered++;
  skill.streak=clean?skill.streak+1:0;
  skill.recent=[...skill.recent,clean?1:0].slice(-8);
  skill.adaptiveRecent=[...adaptiveSafeEvidence(skill.adaptiveRecent,skill.level),row].slice(-ADAPTIVE_WINDOW);
  saveProgress();
  if(correct){adaptiveAdvance();return;}
  showCorrectOption(task);
  const feedback=element('answer-feedback');
  feedback.className='feedback try';
  feedback.textContent=s==='math'?mathCorrectionText(task):`Richtige Lösung: ${task.answer}. ${task.explanation}`;
  element('next-button').classList.add('hidden');
  advanceAfterWrong(session,session.index);
}
function adaptiveAdvance(){
  if(!session?.answeredThisTask||session.finished)return;
  const g=session;
  const showPractice=(kind,index)=>{g.practice=kind;g.index=index;renderTask();};
  const nextBase=(index)=>{
    g.practice=null;
    if(index<g.tasks.length){g.index=index;renderTask();return;}
    const review=[...g.reviewIndices].filter(i=>!g.reviewedIndices.has(i));
    if(review.length){g.practiceQueue=review;nextPractice('review');return;}
    finishAdaptiveSession();
  };
  const nextPractice=(kind)=>{
    if(g.practiceQueue.length){
      const index=g.practiceQueue.shift();
      if(kind==='review')g.reviewedIndices.add(index);
      showPractice(kind,index);return;
    }
    nextBase(kind==='rewind'?g.resumeIndex:g.tasks.length);
  };
  if(g.practice){nextPractice(g.practice);return;}
  const index=g.index;
  const last=g.rows[g.rows.length-1];
  if(last&&!last.correct&&g.tasks[index].subject==='math'){
    // Revisit two previous positions, bounded at 0; include failed task at the
    // first position only, then resume the original round. No recursive rewind.
    g.resumeIndex=index+1;
    g.practiceQueue=Array.from({length:Math.min(2,index)||1},(_,i)=>Math.max(0,index-2)+i);
    nextPractice('rewind');return;
  }
  nextBase(index+1);
}
function adaptiveLevelChange(skill,subject){
  const rows=adaptiveSafeEvidence(skill.adaptiveRecent,skill.level);
  if(rows.length<ADAPTIVE_WINDOW)return null;
  const clean=rows.reduce((s,x)=>s+x.clean,0);
  const correct=rows.reduce((s,x)=>s+x.correct,0);
  const score=adaptiveScore(rows);
  let change=null;
  if(clean>=9&&score>=ADAPTIVE_UP_SCORE&&skill.level<MAX_LEVEL[subject])change='up';
  else if(correct<=5&&skill.level>1)change='down';
  if(change){
    skill.level+=change==='up'?1:-1;skill.adaptiveRecent=[];skill.streak=0;skill.atLevel=0;skill.recent=[];
  }
  return change;
}
function finishAdaptiveSession(){
  if(session.finished)return;
  session.finished=true;
  const rows=session.rows;const score=adaptiveScore(rows);
  const total=rows.reduce((s,r)=>s+r.seconds,0);
  const changes=[];
  for(const subject of new Set(rows.map(r=>r.subject))) {
    const change=adaptiveLevelChange(progress.skills[subject],subject);
    if(change==='up')changes.push(SUBJECT_NAMES[subject]+' → Stufe '+progress.skills[subject].level);
    if(change==='down')changes.push(SUBJECT_NAMES[subject]+': wir festigen die Grundlagen.');
  }
  progress.adaptiveLast={score,correct:session.correctSolved,total:rows.length,seconds:Math.round(total)};
  progress.sessions++;saveProgress();
  element('end-copy').textContent=`${session.correctSolved} von ${rows.length} richtig gelöst! ${changes.length?changes.join(' · '):'Weiter so! Jede Runde stärkt dein Wissen.'}`;
  element('end-stars').textContent=`⭐ +${session.earned} Sterne`;
  element('adaptive-result').classList.remove('hidden');
  element('adaptive-score').textContent=score+'/100';
  element('adaptive-accuracy').textContent=Math.round(100*session.correctSolved/rows.length)+' %';
  element('adaptive-duration').textContent=adaptiveDurationLabel(total);
  const details=element('adaptive-details');details.replaceChildren();
  for(const subject of new Set(rows.map(r=>r.subject))){
    const items=rows.filter(r=>r.subject===subject), p=document.createElement('p');
    p.textContent=`${SUBJECT_ICONS[subject]} ${SUBJECT_NAMES[subject]}: ${items.filter(r=>r.correct).length}/${items.length} richtig · Score ${adaptiveScore(items)} · Stufe ${progress.skills[subject].level}`;
    details.append(p);
  }
  showView('end');
}
function adaptiveRenderStatus() {
  const task=session.tasks[session.index],s=task.subject;
  element('mission-count').textContent=session.practice?`🔁 ${session.practice==='review'?'Fehler-Wiederholung am Ende':'Zwei Aufgaben zurück'} · ${session.correctSolved} richtig`:`Aufgabe ${session.index+1} von ${ADAPTIVE_LENGTH} · ${session.correctSolved} richtig`;
  element('mission-fill').style.width=(session.rows.length/ADAPTIVE_LENGTH*100)+'%';
  element('mission-kind').textContent=(session.subject==='mixed'?'🎲 LERNMIX · ':'')+SUBJECT_ICONS[s]+' '+SUBJECT_NAMES[s].toUpperCase();
  element('mixed-note').classList.remove('hidden');
  element('mixed-note').textContent=session.practice?'Diese Übung zählt nicht doppelt für Punkte oder Lernscore.':'Kein Zeitlimit. Löse jede Aufgabe in deinem Tempo.';
  element('current-level').textContent=`Stufe ${task.studyLevel} · ${SUBJECT_NAMES[s]}`;
  if(task.diagram)drawAdaptiveDiagram(task.diagram);
  adaptiveStartClock();
}
function drawAdaptiveDiagram(d){
  const box=element('question-visual');box.classList.remove('hidden');
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=420;canvas.className='adaptive-diagram';
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',d.solid?'Abbildung eines geometrischen Körpers':d.plain?'Geometrische Figur zur Winkel-Frage':'Blaue Figur auf einem regelmäßigen Quadratgitter');
  box.append(canvas);const c=canvas.getContext('2d');if(!c)return;
  if(d.solid){drawAdaptiveSolid(c,d.solid);return;}
  const unit=Math.min(520/d.w,330/d.h),ox=(640-d.w*unit)/2,oy=(420-d.h*unit)/2;
  const point=([x,y])=>[ox+x*unit,oy+y*unit];
  const trace=()=>{c.beginPath();d.points.forEach((p,i)=>{const [x,y]=point(p);i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();};
  c.fillStyle='#fff';c.fillRect(0,0,640,420);
  trace();c.fillStyle='#b9defa';c.fill();
  if(!d.plain){
    c.strokeStyle='#9aa8bb';c.lineWidth=1.5;
    for(let x=0;x<=d.w;x++){c.beginPath();c.moveTo(ox+x*unit,oy);c.lineTo(ox+x*unit,oy+d.h*unit);c.stroke();}
    for(let y=0;y<=d.h;y++){c.beginPath();c.moveTo(ox,oy+y*unit);c.lineTo(ox+d.w*unit,oy+y*unit);c.stroke();}
  }
  trace();c.strokeStyle='#24558e';c.lineWidth=5;c.lineJoin='round';c.stroke();
}
function adaptiveRenderProgress(){
  const last=element('adaptive-last');if(last){
    const r=progress.adaptiveLast;
    last.textContent=r?`Letzte Lernrunde: ${r.correct}/${r.total} richtig · Score ${r.score}/100 · ${adaptiveDurationLabel(r.seconds)} aktive Lernzeit.`:'Dein erster Lernscore erscheint nach einer abgeschlossenen Runde.';
  }
  for(const subject of SUBJECTS){
    const skill=progress.skills[subject], rows=adaptiveSafeEvidence(skill.adaptiveRecent,skill.level);
    const stat=element('skill-'+subject);
    if(stat)stat.textContent+=rows.length?` · Score ${adaptiveScore(rows)}/100 (${rows.length}/10)`:' · noch ohne Score';
    const fill=element('level-fill-'+subject);
    if(fill)fill.style.width=(rows.length/ADAPTIVE_WINDOW*100)+'%';
  }
}

function drawAdaptiveSolid(c,solid){
  c.fillStyle='#fff';c.fillRect(0,0,640,420);
  c.lineWidth=4;c.strokeStyle='#24558e';c.lineJoin='round';
  function poly(points,fill){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();c.stroke();}
  function ellipse(x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fillStyle=fill;c.fill();c.stroke();}
  if(solid==='Würfel'||solid==='Quader'){
    const w=solid==='Würfel'?200:300,h=solid==='Würfel'?200:138,x=(640-w-82)/2,y=135;
    poly([[x,y],[x+82,y-62],[x+w+82,y-62],[x+w,y]],'#d6ebfb');
    poly([[x+w,y],[x+w+82,y-62],[x+w+82,y+h-62],[x+w,y+h]],'#84b8e3');
    poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],'#b9defa');
  } else if(solid==='Zylinder'){
    ellipse(320,312,115,40,'#84b8e3');c.fillStyle='#b9defa';c.fillRect(205,105,230,207);c.beginPath();c.moveTo(205,105);c.lineTo(205,312);c.moveTo(435,105);c.lineTo(435,312);c.stroke();ellipse(320,105,115,40,'#d6ebfb');
    c.beginPath();c.ellipse(320,312,115,40,0,0,Math.PI);c.stroke();
  } else if(solid==='Kegel'){
    ellipse(320,310,132,42,'#84b8e3');poly([[320,65],[188,310],[452,310]],'#b9defa');c.beginPath();c.ellipse(320,310,132,42,0,0,Math.PI);c.stroke();
  } else if(solid==='Kugel'){
    ellipse(320,205,142,142,'#b9defa');ellipse(280,160,40,28,'#d6ebfb');
  } else if(solid==='Pyramide'){
    poly([[320,55],[120,300],[310,360]],'#b9defa');poly([[320,55],[310,360],[515,268]],'#84b8e3');
  } else {
    poly([[140,315],[245,135],[445,65],[340,245]],'#d6ebfb');poly([[245,135],[445,65],[540,245],[340,315]],'#84b8e3');poly([[140,315],[245,135],[340,315]],'#b9defa');
  }
}
