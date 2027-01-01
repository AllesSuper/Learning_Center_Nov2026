'use strict';
// v14: Originale, thematisch gestaffelte Aufgaben für Klassenstufe 3/4.
// Fachliche Orientierung: LehrplanPLUS Bayern (Mathematik, Deutsch, Englisch, HSU);
// Geografie ist eine altersgerechte Erweiterung, keine verbindliche Lehrplanliste.
function adaptiveQ(label,question,answer,others,explanation,tier=1,bucket=label,context='',hint='',diagram=null) {
  answer=String(answer);
  return {label,question,answer,options:multipleChoice(answer,others.map(String)),explanation,
    tier,bucket,context,hint:hint||'Lies die Frage noch einmal. Schließe unpassende Antworten aus.',diagram};
}
function adaptiveN(label,question,answer,explanation,tier,bucket,context='',hint='',diagram=null) {
  return adaptiveQ(label,question,answer,numericChoices(answer).filter(x=>x!==String(answer)),explanation,tier,bucket,context,hint,diagram);
}
function adaptiveRows(rows) {
  return rows.map(([tier,bucket,question,answer,...rest])=>{
    const [a,b,c,explanation,context='',hint='']=rest;
    return adaptiveQ(bucket,question,answer,[a,b,c],explanation,tier,bucket,context,hint);
  });
}
function mathAdaptivePool() {
  const q=[];
  for(let a=3;a<=11;a++) for(let b=2;b<=10;b++) {
    const tier=a===11?2:1;
    q.push({...adaptiveN('Einmaleins',`Was ergibt ${a} × ${b}?`,a*b,`${a} × ${b} = ${a*b}.`,tier,'Mal','', 'Nutze eine bekannte Malaufgabe.'),legacyReviewKey:'mul:'+a});
    q.push({...adaptiveN('Geteilt-Rechnen',`Was ergibt ${a*b} ÷ ${b}?`,a,`${a*b} ÷ ${b} = ${a}.`,tier,'Geteilt','','Welche Malaufgabe passt dazu?'),legacyReviewKey:'div:'+a});
  }
  for(let i=0;i<36;i++) {
    const tier=i<12?1:i<24?2:3;
    const a= tier===1?32+i*3:tier===2?125+i*12:350+(i-24)*23;
    const b= tier===1?17+i:tier===2?48+i*5:125+(i-24)*13;
    q.push({...adaptiveN('Plus-Rechnen',`${a} + ${b} = ?`,a+b,`${a} + ${b} = ${a+b}.`,tier,'Plus/Minus'),legacyReviewKey:tier===1?'add:100':null});
    q.push({...adaptiveN('Minus-Rechnen',`${a} − ${b} = ?`,a-b,`${a} − ${b} = ${a-b}.`,tier,'Plus/Minus'),legacyReviewKey:tier===1?'sub:100':null});
    const n=i+3, step=i%5+2;
    q.push(adaptiveN('Zahlenmuster',`${n}, ${n+step}, ${n+2*step}, ${n+3*step}, ?`,n+4*step,`Die Zahlen steigen immer um ${step}.`,tier,'Muster'));
    const cents=20+5*i;
    if(cents<=200)q.push(adaptiveN('Geld und Größen',`Du bezahlst ${cents} Cent mit 2 €. Wie viele Cent bekommst du zurück?`,200-cents,`200 − ${cents} = ${200-cents} Cent.`,tier,'Größen','','2 € sind 200 Cent.'));

  }
  // Stabile, sehr große Variantenbank: identische Aufgaben behalten ihre Fehlerkartei-ID.
  // Der Zahlenraum wächst stufenweise, sämtliche Ergebnisse bleiben 0..999.
  for(let tier=1;tier<=3;tier++){
    const max=[0,100,500,999][tier];
    for(let i=0;i<120;i++){
      const a=12+(i*37+11*tier)%(max-22);
      const b=2+(i*19+7*tier)%Math.max(1,max-a-1);
      const total=a+b;
      q.push(adaptiveN('Plus-Rechnen',`${a} + ${b} = ?`,total,`${a} + ${b} = ${total}.`,tier,'Plus/Minus'));
      q.push(adaptiveN('Minus-Rechnen',`${total} − ${a} = ?`,b,`${total} − ${a} = ${b}.`,tier,'Plus/Minus'));
      q.push(adaptiveN('Fehlende Zahl',`${a} + ? = ${total}`,b,`${total} − ${a} = ${b}.`,tier,'Plus/Minus','','Rechne die Umkehraufgabe.'));
      const step=2+(i*7)%17, n=1+(i*23)%(max-4*step);
      q.push(adaptiveN('Zahlenmuster',`${n}, ${n+step}, ${n+2*step}, ${n+3*step}, ?`,n+4*step,`Immer + ${step}.`,tier,'Muster'));
      const price=1+(i*13)%(max-2), paid=price+1+(i*17)%(max-price);
      q.push(adaptiveN('Wechselgeld',`Du kaufst etwas für ${price} Cent und bezahlst ${paid} Cent. Wie viel Wechselgeld bekommst du?`,paid-price,`${paid} − ${price} = ${paid-price} Cent.`,tier,'Größen'));
      const row=3+i%9, factor=1+Math.floor(i/9)%10;
      const product=row*factor;
      q.push(adaptiveN('Mal-Sachaufgabe',`${factor} Kisten enthalten je ${row} Äpfel. Wie viele Äpfel sind es zusammen?`,product,`${factor} × ${row} = ${product}.`,tier,'Mal','','Rechne gleich große Gruppen zusammen.'));
      q.push(adaptiveN('Teil-Sachaufgabe',`${product} Murmeln werden auf ${factor} Kinder gleich verteilt. Wie viele bekommt jedes Kind?`,row,`${product} ÷ ${factor} = ${row}.`,tier,'Geteilt'));
      const cm=1+i%Math.floor(max/10);
      q.push(adaptiveN('Längen',`Wie viele Millimeter sind ${cm} Zentimeter?`,cm*10,`${cm} × 10 = ${cm*10} mm.`,tier,'Größen','','Ein Zentimeter hat 10 Millimeter.'));
    }
  }
  // Nur ganze Minuten bis einschließlich fünf; keine zusätzlichen Sekunden.
  for(let minutes=1;minutes<=5;minutes++) {
    const seconds=minutes*60;
    q.push(adaptiveQ('Zeit',`Wie viele Sekunden ${minutes===1?'hat 1 Minute':`haben ${minutes} Minuten`}?`,seconds,[60,120,180,240,300].filter(x=>x!==seconds),`${minutes} × 60 = ${seconds} Sekunden.`,minutes<=3?1:2,'Größen','','Eine Minute hat 60 Sekunden.'));
  }
  // Unzulässige Altaufgaben nicht erneut anbieten, auch nicht aus der Fehlerkartei.
  // Antwortmöglichkeiten halten denselben Zahlenraum ein.
  return q.filter(t=>/^\d+$/.test(t.answer)&&Number(t.answer)<1000).map(t=>{
    if(t.options.every(x=>/^\d+$/.test(x)&&Number(x)<1000))return t;
    const answer=Number(t.answer);
    return {...t,options:numericChoices(answer,1,999)};
  });
}
function geometryAdaptivePool() {
  const q=adaptiveRows([
    [1,'Körper','Welche Körperform hat ein Spielwürfel?','Würfel','Kugel','Kegel','Zylinder','Ein Spielwürfel hat sechs gleich große quadratische Flächen.'],
    [1,'Körper','Welche Körperform hat eine gewöhnliche Getränkedose?','Zylinder','Kegel','Kugel','Pyramide','Eine Dose hat zwei kreisförmige ebene Flächen und eine Mantelfläche.'],
    [1,'Körper','Welche Körperform hat eine Eistüte ohne Eiskugel ungefähr?','Kegel','Quader','Zylinder','Würfel','Ein Kegel hat eine Spitze und eine kreisförmige Grundfläche.'],
    [1,'Körper','Welcher Körper hat keine Ecken, keine Kanten und nur eine gekrümmte Oberfläche?','Kugel','Zylinder','Kegel','Würfel','Eine Kugel ist rund in alle Richtungen.'],
    [1,'Körper','Wie heißt ein Körper mit 8 Ecken, 12 Kanten und 6 gleich großen quadratischen Flächen?','Würfel','Kegel','Zylinder','Dreiecksprisma','Das ist ein Würfel.'],
    [1,'Körper','Welcher Körper hat 5 Ecken, 8 Kanten und eine quadratische Grundfläche?','Quadratische Pyramide','Würfel','Kegel','Zylinder','Vier dreieckige Seitenflächen treffen sich an der Spitze.'],
    [2,'Körper','Welcher Körper hat zwei dreieckige Grundflächen und drei rechteckige Seitenflächen?','Gerades Dreiecksprisma','Kegel','Quader','Quadratische Pyramide','Ein gerades Dreiecksprisma hat insgesamt fünf Flächen.'],
    [2,'Körper','Worin unterscheiden sich Würfel und Quader mit unterschiedlich langen Kanten?','Beim Würfel sind alle Kanten gleich lang.','Der Würfel hat weniger Ecken.','Der Quader hat keine Kanten.','Der Quader hat mehr Flächen.','Beide haben 8 Ecken, 12 Kanten und 6 Flächen.'],
    [1,'Winkel','Wie viele rechte Winkel hat jedes Rechteck?','4','0','2','3','Alle vier Ecken eines Rechtecks bilden rechte Winkel.'],
    [1,'Winkel','Wie viele Grad hat ein rechter Winkel?','90°','45°','180°','360°','Ein rechter Winkel ist ein Viertel einer ganzen Drehung.'],
    [1,'Winkel','Welche Aussage stimmt immer?','Ein Quadrat hat vier rechte Winkel.','Jedes Viereck hat vier rechte Winkel.','Jedes Dreieck hat einen rechten Winkel.','Ein Kreis hat vier rechte Winkel.','Ein Quadrat ist ein besonderes Rechteck.'],
    [2,'Winkel','Wie viele rechte Winkel kann ein Dreieck höchstens haben?','1','2','3','4','Ein Dreieck kann höchstens einen rechten Winkel haben.'],
    [1,'Symmetrie','Wie viele Spiegelachsen hat ein Quadrat?','4','1','2','8','Zwei Achsen verlaufen durch Seitenmitten und zwei durch gegenüberliegende Ecken.'],
    [1,'Symmetrie','Wie viele Spiegelachsen hat ein Rechteck, das kein Quadrat ist?','2','1','3','4','Die beiden Achsen verlaufen durch gegenüberliegende Seitenmitten.'],
    [1,'Symmetrie','Was passiert beim Spiegeln einer Figur?','Die Form und Größe bleiben gleich.','Die Figur wird größer.','Die Figur wird kleiner.','Jede Ecke verschwindet.','Eine Spiegelung ändert nicht Form und Größe.'],
    [2,'Symmetrie','Wie viele Spiegelachsen hat ein gleichseitiges Dreieck?','3','1','2','4','Von jeder Ecke führt eine Spiegelachse zur gegenüberliegenden Seitenmitte.'],
    [3,'Körper','Wie viele Einheitswürfel passen in einen Quader mit 3 × 2 × 4 Würfeln?','24','9','12','18','3 × 2 × 4 = 24.'],
    [3,'Symmetrie','Was ist bei einer Spiegelung mit einem Punkt auf der Spiegelachse?','Er bleibt an seinem Ort.','Er verdoppelt sich.','Er wandert eine Einheit.','Er verschwindet.','Punkte auf der Spiegelachse bleiben unverändert.']
  ]);
  for(const [solid,tier] of [['Würfel',1],['Quader',1],['Kugel',1],['Zylinder',1],['Kegel',1],['Pyramide',1],['Dreiecksprisma',2]]){
    const choices=['Würfel','Quader','Kugel','Zylinder','Kegel','Pyramide','Dreiecksprisma'];
    // Bei Würfeln keinen Quader als falsche Antwort anbieten (ein Würfel ist ein spezieller Quader).
    const other=shuffle(choices.filter(x=>x!==solid&&!(solid==='Würfel'&&x==='Quader'))).slice(0,3);
    q.push(adaptiveQ('Körper erkennen','Welche Körperform siehst du?',solid,other,'Das ist ein '+solid+'.',tier,'Körper','','Vergleiche die Form der Flächen und Kanten.',{solid}));
  }
  const solids=[['Würfel',8,12,6,1],['Quader',8,12,6,1],['Quadratische Pyramide',5,8,5,1],['Dreiecksprisma',6,9,5,2],['Zylinder',0,2,3,1],['Kugel',0,0,1,1]];
  for(const [name,e,k,f,tier] of solids) {
    for(const [property,num] of [['Ecken',e],['Kanten',k],['Flächen (auch gekrümmte)',f]]) {
      q.push(adaptiveN('Körper-Steckbrief',`Körper: ${name}. Wie viele ${property} hat dieser Körper?`,num,`${name}: ${e} Ecken, ${k} Kanten, ${f} Flächen.`,tier,'Körper'));
    }
  }
  for(let w=2;w<=9;w++) for(let h=2;h<=7;h++) {
    const tier=w+h<=10?1:2;
    const d={points:[[0,0],[w,0],[w,h],[0,h]],w,h};
    q.push(adaptiveN('Umfang',`Ein Rechteck ist ${w} cm lang und ${h} cm breit. Wie groß ist der Umfang in cm?`,2*(w+h),`Umfang = ${w} + ${h} + ${w} + ${h} = ${2*(w+h)} cm.`,tier,'Umfang'));
    q.push(adaptiveN('Flächeninhalt',`Wie viele Maßquadrate sind in der blauen Figur?`,w*h,`${w} Reihenbreite × ${h} Reihen = ${w*h} Maßquadrate.`,tier,'Fläche','Jedes kleine Kästchen ist ein Maßquadrat.','Zähle vollständige Kästchen oder multipliziere.',d));
    if(w>=3&&h>=3) {
      const cutW=1,cutH=h-1;
      const shape={points:[[0,0],[w,0],[w,1],[w-cutW,1],[w-cutW,h],[0,h]],w,h};
      q.push(adaptiveN('Flächeninhalt',`Wie viele Maßquadrate bedeckt die L-förmige Figur?`,w*h-cutW*cutH,`${w*h} − ${cutW*cutH} = ${w*h-cutW*cutH} Maßquadrate.`,2,'Fläche','Jedes Kästchen zählt als 1.','Ergänze das Rechteck und ziehe die fehlenden Kästchen ab.',shape));
      q.push(adaptiveN('Umfang im Gitter','Wie lang ist der Rand der blauen Figur in cm?',2*(w+h),`Alle waagerechten und senkrechten Randstücke ergeben zusammen ${2*(w+h)} cm.`,2,'Umfang','Eine Kästchenseite ist 1 cm lang.','Zähle alle Randstücke, auch die Einbuchtung.',shape));
    }
    if(w%2===0) {
      const triangle={points:[[0,h],[w,h],[w,0]],w,h};
      q.push(adaptiveN('Halbe Maßquadrate','Wie groß ist die Fläche des Dreiecks in Maßquadraten?',w*h/2,`Das Dreieck ist halb so groß wie das passende Rechteck: ${w*h} : 2 = ${w*h/2}.`,3,'Fläche','Zwei halbe Kästchen ergeben ein ganzes.','Ergänze das Dreieck zu einem Rechteck.',triangle));
    }
  }
  for(let n=2;n<=12;n++) q.push(adaptiveN('Umfang rückwärts',`Ein Quadrat hat einen Umfang von ${4*n} cm. Wie lang ist eine Seite?`,n,`${4*n} : 4 = ${n} cm.`,2,'Umfang'));
  for(const [points,count,tier] of [
    [[[0,0],[5,0],[5,3],[0,3]],4,1],
    [[[1,0],[4,0],[4,3],[0,3]],2,1],
    [[[1,0],[5,0],[4,3],[0,3]],0,2],
    [[[0,2],[2,0],[4,2],[2,4]],4,2],
    [[[0,0],[4,0],[0,3]],1,1],
    [[[0,1],[3,0],[4,3],[1,4]],4,3]
  ]) q.push(adaptiveN('Rechte Winkel','Wie viele rechte Winkel hat die abgebildete Figur?',count,`Die Figur hat ${count} rechte Winkel.`,tier,'Winkel','','Stell dir die Ecke eines Geodreiecks vor.',{points,w:5,h:4,plain:true}));
  return q;
}
function germanAdaptivePool() {
  const q=adaptiveRows([
    [1,'Wortfeld','Welches Verb passt zu sehr leisem Sprechen?','flüstern','brüllen','jubeln','rufen','Flüstern bedeutet sehr leise sprechen.'],
    [1,'Wortfeld','Welches Verb beschreibt besonders lautes Sprechen?','schreien','murmeln','flüstern','hauchen','Wer schreit, spricht sehr laut.'],
    [1,'Wortfeld','Welches Verb passt? „Kannst du mir helfen?“, … Lea.','fragt','erzählt','jubelt','befiehlt','Eine Frage erwartet eine Antwort.'],
    [1,'Wortfeld','Welches Wort gehört nicht zum Wortfeld gehen?','trinken','schlendern','marschieren','spazieren','Trinken ist keine Art der Fortbewegung.'],
    [2,'Wortfeld','Welches Verb bedeutet, etwas undeutlich und leise zu sagen?','murmeln','verkünden','rufen','schreien','Beim Murmeln spricht man leise und undeutlich.'],
    [2,'Wortfeld','Welches Verb passt zu einer genauen Beschreibung, wie etwas funktioniert?','erklären','schluchzen','rufen','flüstern','Erklären macht etwas verständlich.'],
    [1,'Satzglieder','Welches Satzglied sagt, wer etwas tut?','Subjekt','Prädikat','Ortsangabe','Zeitangabe','Mit „Wer oder was?“ findest du das Subjekt.'],
    [1,'Satzglieder','Welches Satzglied sagt, was jemand tut?','Prädikat','Subjekt','Zeitangabe','Ortsangabe','Das Prädikat enthält das Verb.'],
    [1,'Wörtliche Rede','Welches Zeichen steht nach einem vorangestellten Redebegleitsatz?','Doppelpunkt','Komma','Fragezeichen','Bindestrich','Vor der wörtlichen Rede steht hier ein Doppelpunkt.'],
    [1,'Wörtliche Rede','Welche Schreibweise ist richtig?','Lina ruft: „Warte!“','Lina ruft „Warte!“','Lina ruft: Warte!','Lina ruft: „Warte“!','Doppelpunkt, Anführungszeichen und Ausrufezeichen stehen an der richtigen Stelle.'],
    [2,'Wörtliche Rede','Welche Schreibweise mit nachgestelltem Begleitsatz stimmt?','„Kommst du?“, fragt Tim.','„Kommst du“, fragt Tim?','„Kommst du?“ fragt Tim.','„Kommst du?“, Fragt Tim.','Das Fragezeichen steht in der Rede, danach folgt ein Komma.'],
    [1,'Rechtschreibung','Welches Wort ist richtig geschrieben?','Schmetterling','Schmeterling','Schmetterlinck','schmetterling','Das Nomen Schmetterling wird groß und mit tt geschrieben.'],
    [1,'Rechtschreibung','Welche Mehrzahl gehört zu „das Haus“?','die Häuser','die Hause','die Häusen','die Hausen','Die Mehrzahl lautet Häuser.'],
    [2,'Rechtschreibung','Welches Wort hilft dir bei der Schreibweise von „Hund“?','Hunde','Hütte','Hand','Hut','Beim Verlängern hörst du das d in Hunde.'],
    [2,'Rechtschreibung','Welches Wort ist richtig?','Fahrrad','Farad','Fahrad','Farrad','Fahr + Rad ergibt Fahrrad.'],
    [1,'Wortarten','Welche Wortart ist „mutig“?','Adjektiv','Nomen','Verb','Artikel','Mutig beschreibt eine Eigenschaft.'],
    [1,'Wortarten','Welche Wortart ist „entdecken“?','Verb','Nomen','Adjektiv','Artikel','Entdecken bezeichnet eine Tätigkeit.'],
    [2,'Wortarten','Welche Zeitform ist „sie spielte“?','Vergangenheit','Gegenwart','Zukunft','Befehlsform','Spielte ist Präteritum, also Vergangenheit.'],
    [3,'Wortarten','Welche Steigerung von „gut“ ist richtig?','gut – besser – am besten','gut – guter – am gutesten','gut – besten – besser','gut – mehr gut – am gut','Gut hat eine unregelmäßige Steigerung.'],
    [3,'Rechtschreibung','Welche Wortgruppe ist korrekt?','das schnelle Fahrrad','das Schnelle Fahrrad','das schnelle fahrrad','Das schnelle fahrrad','Im Satzinneren wird das Adjektiv klein und das Nomen groß geschrieben.','Die Wortgruppe steht mitten im Satz.']
  ]);
  q.push(...adaptiveRows([
    [1,'Lesen','Warum bringt Ida den Regenschirm mit?','Sie rechnet mit Regen.','Sie möchte etwas essen.','Sie geht schwimmen.','Sie sucht einen Ball.','Die dunklen Wolken lassen Regen erwarten.','Ida schaut aus dem Fenster. Dunkle Wolken ziehen auf. Bevor sie zur Schule geht, steckt sie einen Regenschirm ein.'],
    [1,'Lesen','Was tut Amir zuerst?','Er füttert den Hund.','Er deckt den Tisch.','Er spielt Fußball.','Er liest ein Buch.','Zuerst füttert Amir den Hund.','Amir füttert den Hund. Danach deckt er den Tisch und ruft seine Schwester zum Frühstück.'],
    [2,'Lesen','Woran merkt man, dass Jule erleichtert ist?','Sie atmet tief aus und lächelt.','Sie sucht weiter.','Sie läuft nach draußen.','Sie schläft sofort.','Das Ausatmen und Lächeln zeigen Erleichterung.','Jule sucht lange nach ihrem Schlüssel. Plötzlich entdeckt sie ihn in der Jackentasche. Sie atmet tief aus und lächelt.'],
    [2,'Lesen','Was könnte die beste Überschrift sein?','Ein unerwarteter Fund','Ein Tag am Meer','Der leere Kühlschrank','Ein neues Fahrrad','Die Geschichte handelt von einem Fund im Wald.','Beim Spaziergang entdeckt Emil eine Feder unter einem Baum. Er zeigt sie seiner Schwester. Zusammen betrachten sie die feinen Linien.'],
    [3,'Lesen','Warum entscheidet sich Nuri anders?','Er möchte seinem Freund helfen.','Er hat keine Hausaufgaben.','Er möchte allein essen.','Er hat Angst vor der Bibliothek.','Nuri verändert seinen Plan, weil sein Freund Hilfe braucht.','Nuri wollte nach der Schule in die Bibliothek. Sein Freund kann jedoch eine Rechenaufgabe nicht lösen. Nuri bleibt noch eine Weile bei ihm.']
  ]));
  const sentences=[
    ['Mara','liest','am Abend','im Wohnzimmer','ein Buch'],
    ['Ben','malt','am Vormittag','im Klassenzimmer','ein Bild'],
    ['Die Kinder','bauen','am Samstag','im Garten','eine Höhle'],
    ['Oma','backt','am Sonntag','in der Küche','einen Kuchen'],
    ['Lukas','sucht','nach der Schule','auf dem Spielplatz','seinen Ball'],
    ['Die Lehrerin','erklärt','am Morgen','im Klassenraum','eine Aufgabe'],
    ['Der Hund','findet','heute','im Park','einen Stock'],
    ['Emil','zeichnet','nachmittags','am Schreibtisch','ein Raumschiff'],
    ['Meine Freundin','schreibt','am Montag','in der Schule','einen Brief']
  ];
  for(const [sub,verb,time,place,obj] of sentences) {
    const context=`${sub} ${verb} ${time} ${place} ${obj}.`;
    for(const [question,answer,tier,why] of [
      ['Wer oder was handelt?',sub,1,'Wer oder was? ergibt das Subjekt.'],
      ['Welches Wort ist das Prädikat?',verb,2,'Das Prädikat nennt die Tätigkeit.'],
      ['Welches Satzglied sagt, wann etwas passiert?',time,1,'Die Zeitangabe beantwortet Wann?'],
      ['Welches Satzglied sagt, wo etwas passiert?',place,1,'Die Ortsangabe beantwortet Wo?'],
      ['Welches Satzglied beantwortet die Frage Wen oder was?',obj,3,'Das ist hier das Akkusativobjekt.']
    ]) q.push(adaptiveQ('Satzglieder',question,answer,[sub,verb,time,place,obj].filter(x=>x!==answer).slice(0,3),`${answer}. ${why}`,tier,'Satzglieder',context));
    const cap=time[0].toUpperCase()+time.slice(1), low=sub.toLowerCase().startsWith('die ')||sub.toLowerCase().startsWith('der ')||sub.startsWith('Meine ')?sub[0].toLowerCase()+sub.slice(1):sub;
    const good=`${cap} ${verb} ${low} ${place} ${obj}.`;
    // Behalte Substantive und Eigennamen; nur den Satzanfang bei Umstellung anpassen.
    q.push(adaptiveQ('Umstellprobe','Welcher Aussagesatz ist richtig umgestellt?',good,[`${cap} ${low} ${verb} ${place} ${obj}.`,`${cap} ${place} ${low} ${obj} ${verb}.`,`${verb[0].toUpperCase()+verb.slice(1)} ${cap.toLowerCase()} ${low} ${place} ${obj}.`],'Im Aussagesatz steht das gebeugte Verb an zweiter Satzgliedstelle.',2,'Satzglieder',context));
  }
  for(const item of [...GERMAN_EASY,...germanBank,...GERMAN_BONUS]) {
    q.push({...copyTask(item),tier:item.level>=3||GERMAN_BONUS.includes(item)?2:1,bucket:item.label.includes('Lese')||item.label==='Sinnverstehen'?'Lesen':'Rechtschreibung'});
  }
  return q;
}
const ADAPTIVE_ENGLISH=[
  ['school','Schule','school',1],['pencil','Bleistift','school',1],['pen','Stift','school',1],['schoolbag','Schultasche','school',1],['chair','Stuhl','school',1],['teacher','Lehrkraft','school',1],['classroom','Klassenzimmer','school',2],['rubber','Radiergummi','school',2],['board','Tafel','school',2],
  ['mother','Mutter','family',1],['father','Vater','family',1],['brother','Bruder','family',1],['sister','Schwester','family',1],['friend','Freund/Freundin','family',1],['family','Familie','family',2],
  ['bread','Brot','food',1],['cheese','Käse','food',1],['egg','Ei','food',1],['milk','Milch','food',1],['butter','Butter','food',1],['chicken','Hähnchen','food',2],['strawberry','Erdbeere','food',2],['tomato','Tomate','food',2],['salad','Salat','food',2],
  ['shirt','Hemd','clothes',1],['shoes','Schuhe','clothes',1],['dress','Kleid','clothes',1],['jeans','Jeans','clothes',1],['pullover','Pullover','clothes',2],['jacket','Jacke','clothes',2],
  ['swim','schwimmen','actions',1],['play','spielen','actions',1],['eat','essen','actions',1],['drink','trinken','actions',1],['ride','reiten/fahren','actions',2],['help','helfen','actions',2],['take','nehmen','actions',2],['give','geben','actions',2],['know','wissen','actions',3],
  ['happy','fröhlich','adjectives',1],['sad','traurig','adjectives',1],['big','groß','adjectives',1],['small','klein','adjectives',1],['cold','kalt','adjectives',1],['hot','heiß','adjectives',1],['old','alt','adjectives',2],
  ['under','unter','position',1],['on','auf','position',1],['behind','hinter','position',2],['next to','neben','position',2],['in front of','vor','position',3],['in','in','position',1],
  ['Monday','Montag','days',2],['Tuesday','Dienstag','days',2],['Wednesday','Mittwoch','days',3],['Thursday','Donnerstag','days',3],['Friday','Freitag','days',2],['Saturday','Samstag','days',2],['Sunday','Sonntag','days',2],
  ['where','wo','questions',2],['when','wann','questions',2],['what','was','questions',2],['who','wer','questions',2],['how','wie','questions',2]
];
function englishAdaptivePool(){
  const words=[...ENGLISH_WORDS.map(w=>[w.en,w.de,w.group,w.from===1?1:w.from===4?2:1]),...ADAPTIVE_ENGLISH];
  const q=[];
  for(const [en,de,group,tier] of words){
    const peers=shuffle(words.filter(w=>w[2]===group&&w[0]!==en&&w[1]!==de));
    const uniq=peers.filter((w,i)=>peers.findIndex(x=>x[1]===w[1]&&x[0]===w[0])===i).slice(0,3);
    if(uniq.length<3)continue;
    q.push({...adaptiveQ('Wörter-Safari',`Wie heißt „${de}“ auf Englisch?`,en,uniq.map(w=>w[0]),`„${de}“ heißt „${en}“.`,tier,group),postAnswerSpeak:en,reviewKey:'v14:word:'+en});
    q.push({...adaptiveQ('English detective',`Was heißt „${en}“ auf Deutsch?`,de,uniq.map(w=>w[1]),`„${en}“ bedeutet „${de}“.`,tier,group),speakText:en,speechLang:'en-GB',postAnswerSpeak:en,reviewKey:'v14:word:'+en});
  }
  q.push(...adaptiveRows([
    [1,'phrases','Was bedeutet „How are you?“?','Wie geht es dir?','Wie alt bist du?','Wie heißt du?','Wo wohnst du?','How are you? fragt nach dem Befinden.'],
    [1,'phrases','Was bedeutet „I can swim.“?','Ich kann schwimmen.','Ich mag Fußball.','Ich kann lesen.','Ich bin müde.','Can bedeutet können.'],
    [2,'phrases','Ergänze: My name ___ Mia.','is','are','am','have','My name is Mia.'],
    [2,'phrases','Ergänze: I ___ nine years old.','am','is','are','has','I am nine years old.'],
    [2,'phrases','Was bedeutet „The book is under the chair.“?','Das Buch liegt unter dem Stuhl.','Das Buch liegt auf dem Tisch.','Der Stuhl steht neben dem Buch.','Das Buch ist hinter dem Stuhl.','Under bedeutet unter.'],
    [3,'phrases','Welche Frage bedeutet „Wo ist meine Schultasche?“?','Where is my schoolbag?','What is my schoolbag?','Who is my schoolbag?','When is my schoolbag?','Where fragt nach dem Ort.'],
    [3,'phrases','Ergänze: She ___ got a dog.','has','have','am','are','She has got a dog.'],
    [3,'phrases','Welche Antwort passt auf „Do you like apples?“?','Yes, I do.','Yes, I am.','It is red.','I am nine.','Yes, I do beantwortet die Frage nach einer Vorliebe.']
  ]));
  return q;
}
// Eindeutige Hauptstadtpaare; Schweiz gesondert als Bundesstadt behandeln.
const ADAPTIVE_CAPITALS=[
  ['de','Berlin',1],['at','Wien',1],['fr','Paris',1],['it','Rom',1],['es','Madrid',1],['gb','London',1],['nl','Amsterdam',1],['pl','Warschau',1],['be','Brüssel',1],['dk','Kopenhagen',1],
  ['fi','Helsinki',2],['se','Stockholm',2],['no','Oslo',2],['pt','Lissabon',2],['gr','Athen',2],['ie','Dublin',2],['cz','Prag',2],['hu','Budapest',2],['hr','Zagreb',2],['us','Washington, D.C.',2],['jp','Tokio',2],['au','Canberra',3],['ca','Ottawa',3],['tr','Ankara',3],['br','Brasília',3],['eg','Kairo',3],['is','Reykjavík',3],['ro','Bukarest',3],['ee','Tallinn',3],['lv','Riga',3],['lt','Vilnius',3],['sk','Bratislava',3],['si','Ljubljana',3],['ua','Kyjiw',3],['cn','Peking',3],['in','Neu-Delhi',3],['nz','Wellington',3],['ar','Buenos Aires',3]
];
function geographyAdaptivePool(){
  const q=adaptiveRows([
    [1,'Länder','Welches Land grenzt direkt an Deutschland?','Frankreich','Portugal','Island','Griechenland','Frankreich ist eines der deutschen Nachbarländer.'],
    [1,'Länder','Welches Land hat die Form eines Stiefels?','Italien','Norwegen','Polen','Irland','Die italienische Halbinsel erinnert an einen Stiefel.'],
    [1,'Länder','Welches Land liegt südlich von Deutschland?','Österreich','Dänemark','Finnland','Island','Österreich grenzt im Süden an Deutschland.'],
    [1,'Länder','In welchem Land liegt Barcelona?','Spanien','Italien','Portugal','Frankreich','Barcelona liegt in Spanien.'],
    [1,'Länder','In welchem Land liegt London?','Vereinigtes Königreich','Irland','Frankreich','Niederlande','London liegt in England, einem Teil des Vereinigten Königreichs.'],
    [1,'Länder','Welche Stadt ist die Bundesstadt der Schweiz?','Bern','Zürich','Genf','Basel','Bern ist der Sitz von Regierung und Parlament.'],
    [1,'Kontinente','Auf welchem Kontinent liegt Deutschland?','Europa','Asien','Afrika','Südamerika','Deutschland liegt in Europa.'],
    [1,'Kontinente','Auf welchem Kontinent liegt Brasilien?','Südamerika','Europa','Afrika','Asien','Brasilien liegt in Südamerika.'],
    [1,'Kontinente','Auf welchem Kontinent liegt Japan?','Asien','Europa','Afrika','Nordamerika','Japan liegt in Ostasien.'],
    [1,'Kontinente','Auf welchem Kontinent liegen die Pyramiden von Gizeh?','Afrika','Europa','Südamerika','Australien','Gizeh liegt in Ägypten, auf der afrikanischen Seite des Landes.'],
    [1,'Orientierung','In welcher Himmelsrichtung geht die Sonne ungefähr auf?','Osten','Westen','Norden','Süden','Die Sonne geht ungefähr im Osten auf.'],
    [1,'Orientierung','Welche Stadt ist die Landeshauptstadt Bayerns?','München','Nürnberg','Augsburg','Regensburg','München ist die Landeshauptstadt Bayerns.'],
    [2,'Orientierung','Welches Meer liegt zwischen Europa und Nordafrika?','Mittelmeer','Nordsee','Ostsee','Karibisches Meer','Das Mittelmeer liegt zwischen Europa und Afrika.'],
    [2,'Orientierung','Welche Himmelsrichtung liegt gegenüber von Süden?','Norden','Westen','Osten','Südwesten','Norden und Süden liegen gegenüber.'],
    [2,'Länder','Welches Land ist kein Nachbar Deutschlands?','Spanien','Polen','Dänemark','Tschechien','Spanien hat keine gemeinsame Grenze mit Deutschland.'],
    [2,'Kontinente','Welcher Kontinent ist flächenmäßig der größte?','Asien','Europa','Afrika','Antarktika','Asien ist der flächenmäßig größte Kontinent.'],
    [3,'Orientierung','Welcher Ozean liegt zwischen Europa und Nordamerika?','Atlantischer Ozean','Pazifischer Ozean','Indischer Ozean','Arktischer Ozean','Der Atlantik trennt Europa und Nordamerika.'],
    [3,'Länder','In welchem Land liegt die Stadt Krakau?','Polen','Ungarn','Tschechien','Österreich','Krakau liegt im Süden Polens.']
  ]);
  const country=id=>FLAG_COUNTRIES.find(c=>c.id===id);
  for(const [id,capital,tier] of ADAPTIVE_CAPITALS){
    const c=country(id);
    const others=shuffle(ADAPTIVE_CAPITALS.filter(x=>x[0]!==id&&x[2]<=tier)).slice(0,3);
    q.push({...adaptiveQ('Hauptstädte',`Wie heißt die Hauptstadt von ${c.name}?`,capital,others.map(x=>x[1]),`${capital} ist die Hauptstadt von ${c.name}.`,tier,'Hauptstädte'),reviewKey:'v14:capital:'+id});
    q.push({...adaptiveQ('Hauptstädte rückwärts',`Zu welchem Land gehört die Hauptstadt ${capital}?`,c.name,others.map(x=>country(x[0]).name),`${capital} liegt in ${c.name}.`,tier,'Hauptstädte'),reviewKey:'v14:capital:'+id});
  }
  for(const c of FLAG_COUNTRIES){
    const tier=Math.min(c.from,3), others=shuffle(FLAG_COUNTRIES.filter(x=>x.id!==c.id&&x.from<=c.from)).slice(0,3);
    q.push({...adaptiveQ('Flaggen-Detektiv','Zu welchem Land gehört diese Flagge?',c.name,others.map(x=>x.name),`Das ist die Flagge von ${c.name}.`,tier,'Flaggen'),visualFlag:flagAsset(c),reviewKey:c.name});
  }
  return q;
}
function knowledgeAdaptivePool(){return adaptiveRows([
  [1,'Natur','Welches Tier ist ein Säugetier?','Delfin','Forelle','Krokodil','Pinguin','Delfine atmen Luft und säugen ihre Jungen.'],
  [1,'Natur','Was braucht eine grüne Pflanze zum Wachsen?','Licht, Wasser und Nährstoffe','Nur Steine','Nur Zucker','Nur Schnee','Pflanzen brauchen unter anderem Licht, Wasser und Nährstoffe.'],
  [1,'Natur','Welches Tier entwickelt sich aus einer Kaulquappe?','Frosch','Amsel','Igel','Schmetterling','Aus Kaulquappen werden Frösche oder andere Amphibien; hier ist Frosch die passende Antwort.'],
  [1,'Natur','Womit atmen Fische normalerweise im Wasser?','Kiemen','Federn','Flossen','Ohren','Kiemen nehmen Sauerstoff aus Wasser auf.'],
  [1,'Natur','Welche Jahreszeit folgt auf den Herbst?','Winter','Frühling','Sommer','Herbst','Nach dem Herbst beginnt der Winter.'],
  [1,'Natur','Welches Tier legt Eier?','Huhn','Pferd','Hund','Kaninchen','Hühner legen Eier.'],
  [1,'Natur','Was sammelt eine Biene unter anderem an Blüten?','Nektar','Sand','Salz','Steine','Bienen sammeln Nektar und Pollen.'],
  [2,'Natur','Welche Aufgabe haben Wurzeln einer Pflanze?','Wasser aufnehmen','Sonnenlicht erzeugen','Blüten bestäuben','Samen fliegen lassen','Wurzeln nehmen Wasser und Mineralstoffe auf und halten die Pflanze fest.'],
  [2,'Natur','Welches Tier verbringt den Winter oft im Winterschlaf?','Igel','Amsel','Reh','Fuchs','Igel können im Winter in einen Winterschlaf fallen.'],
  [3,'Natur','Was leisten Pilze und Bakterien im Boden?','Sie zersetzen abgestorbene Lebewesen.','Sie erzeugen Sonnenlicht.','Sie machen alle Pflanzen krank.','Sie verwandeln Erde in Glas.','Zersetzer helfen, Nährstoffe wieder verfügbar zu machen.'],
  [1,'Körper','Welches Organ pumpt Blut durch den Körper?','Herz','Magen','Lunge','Darm','Das Herz pumpt Blut.'],
  [1,'Körper','Mit welchem Organ nehmen wir vor allem Gerüche wahr?','Nase','Ohr','Auge','Zunge','Die Nase ist unser Riechorgan.'],
  [1,'Körper','Welche Teile schützen Herz und Lunge?','Rippen','Finger','Zehen','Kniescheiben','Der Brustkorb mit seinen Rippen schützt die Organe.'],
  [1,'Körper','Womit hören wir?','Ohren','Augen','Nase','Zähne','Mit den Ohren hören wir Geräusche.'],
  [1,'Körper','Was hilft den Zähnen gesund zu bleiben?','Regelmäßiges Zähneputzen','Nur Süßigkeiten essen','Nie Wasser trinken','Zähne nicht reinigen','Zähneputzen entfernt Zahnbelag.'],
  [2,'Körper','Was tun Muskeln, damit wir uns bewegen können?','Sie ziehen sich zusammen.','Sie werden zu Knochen.','Sie pumpen Luft.','Sie erzeugen Licht.','Muskeln ziehen sich zusammen und bewegen über Sehnen die Knochen.'],
  [3,'Körper','Wohin gelangt eingeatmeter Sauerstoff aus der Lunge?','Ins Blut','In die Haare','In den Magen','In die Zähne','Sauerstoff gelangt über die Lungenbläschen ins Blut.'],
  [1,'Wasser und Wetter','Wie heißt Wasser im festen Zustand?','Eis','Dampf','Nebel','Regen','Gefrorenes Wasser ist Eis.'],
  [1,'Wasser und Wetter','Was misst ein Thermometer?','Temperatur','Windrichtung','Länge','Gewicht','Ein Thermometer misst die Temperatur.'],
  [1,'Wasser und Wetter','Was passiert mit einer Pfütze bei warmem, trockenem Wetter?','Wasser verdunstet.','Wasser wird zu Sand.','Wasser wird zu Metall.','Wasser vermehrt sich immer.','Flüssiges Wasser geht in gasförmiges Wasser über.'],
  [1,'Wasser und Wetter','Was entsteht, wenn Wasser bei Frost gefriert?','Eis','Öl','Salz','Sand','Wasser wird bei Normaldruck um 0 °C fest.'],
  [2,'Wasser und Wetter','Wie entstehen Wolken aus feuchter Luft?','Wasser bildet kleine Tröpfchen oder Eiskristalle.','Luft verwandelt sich in Sand.','Sonnenlicht gefriert.','Regen wird zu Rauch.','Beim Abkühlen kann Wasserdampf kondensieren.'],
  [2,'Wasser und Wetter','Was ist Niederschlag?','Regen, Schnee oder Hagel','Nur Wind','Nur Sonnenlicht','Nur Nebel am Boden','Niederschlag fällt aus der Atmosphäre auf die Erde.'],
  [3,'Wasser und Wetter','Was passiert bei der Kondensation?','Wasserdampf wird flüssig.','Eis wird gasförmig.','Wasser wird zu Salz.','Luft wird zu Metall.','Wasserdampf wird zu Wassertröpfchen.'],
  [1,'Weltraum','Welcher Himmelskörper spendet der Erde Licht und Wärme?','Sonne','Mond','Mars','Jupiter','Die Sonne ist unser Stern.'],
  [1,'Weltraum','Welcher Himmelskörper umkreist die Erde?','Mond','Sonne','Mars','Venus','Der Mond ist der natürliche Satellit der Erde.'],
  [1,'Weltraum','Wie heißt unser Planet?','Erde','Mars','Saturn','Merkur','Wir leben auf der Erde.'],
  [1,'Weltraum','Warum wird es auf der Erde Tag und Nacht?','Die Erde dreht sich um sich selbst.','Die Sonne erlischt nachts.','Der Mond schaltet das Licht aus.','Die Erde steht still.','Die der Sonne zugewandte Seite erlebt Tag.'],
  [2,'Weltraum','Wie lange dauert eine Umrundung der Sonne durch die Erde ungefähr?','Ein Jahr','Ein Tag','Eine Woche','Ein Monat','Die Erde braucht etwa 365 Tage für einen Umlauf.'],
  [2,'Weltraum','Welcher Planet ist bekannt für seine auffälligen Ringe?','Saturn','Merkur','Erde','Mars','Saturn hat ein besonders auffälliges Ringsystem.'],
  [3,'Weltraum','Warum sieht der Mond manchmal wie eine Sichel aus?','Wir sehen unterschiedlich viel von seiner beleuchteten Seite.','Er verliert einen Teil seiner Masse.','Er wird kleiner und wächst wieder.','Die Sonne wird halbiert.','Die Stellung von Sonne, Erde und Mond bestimmt die Mondphase.'],
  [1,'Alltag und Technik','Wozu dient ein Kompass?','Himmelsrichtungen finden','Temperatur messen','Zeit stoppen','Wasser wiegen','Ein Kompass zeigt die magnetische Nordrichtung.'],
  [1,'Alltag und Technik','Was zeigt eine rote Fußgängerampel an?','Warten','Sofort loslaufen','Rückwärts gehen','Hüpfen','Bei Rot bleibt man stehen und wartet.'],
  [1,'Alltag und Technik','Was gehört üblicherweise ins Altpapier?','Saubere Zeitung','Glasscherbe','Batterie','Apfelschale','Sauberes Papier kann wiederverwertet werden.'],
  [1,'Alltag und Technik','Welcher Gegenstand zeigt die Uhrzeit an?','Uhr','Waage','Lineal','Thermometer','Eine Uhr zeigt die Zeit an.'],
  [1,'Alltag und Technik','Womit misst du die Länge eines Bleistifts?','Lineal','Waage','Uhr','Kompass','Ein Lineal hat eine Längenskala.'],
  [2,'Alltag und Technik','Warum tragen Radfahrer einen Helm?','Zum Schutz des Kopfes','Damit das Rad schneller fährt','Zum Messen der Zeit','Damit die Reifen Luft haben','Ein Helm kann Kopfverletzungen bei einem Sturz mindern.'],
  [2,'Alltag und Technik','Was braucht ein einfacher Stromkreis, damit eine Lampe leuchtet?','Einen geschlossenen Stromkreis mit Energiequelle','Nur ein loses Kabel','Nur einen offenen Schalter','Nur Papier','Strom fließt im geschlossenen Kreis.'],
  [3,'Alltag und Technik','Welches Material leitet elektrischen Strom normalerweise gut?','Kupfer','Trockenes Holz','Kunststoff','Glas','Kupfer ist ein guter elektrischer Leiter.'],
  [1,'Natur','Welcher Baum trägt Eicheln?','Eiche','Birke','Tanne','Ahorn','Eicheln sind die Früchte der Eiche.'],
  [1,'Körper','Welches Organ brauchen wir vor allem zum Atmen?','Lunge','Magen','Herz','Blase','Die Lunge ermöglicht den Gasaustausch.'],
  [1,'Wasser und Wetter','Was zeigt ein Regenmesser an?','Niederschlagsmenge','Windrichtung','Temperatur','Luftfarbe','Ein Regenmesser erfasst gefallenen Niederschlag.'],
  [1,'Weltraum','Ist die Sonne ein Stern oder ein Planet?','Ein Stern','Ein Planet','Ein Mond','Ein Komet','Die Sonne ist ein Stern.'],
  [1,'Alltag und Technik','Welcher Gegenstand zieht Büroklammern aus Eisen an?','Magnet','Radiergummi','Holzlöffel','Papierblatt','Ein Magnet zieht Eisen an.'],
  [1,'Natur','Was wird aus einer Schmetterlingsraupe?','Schmetterling','Frosch','Spinne','Schnecke','Nach der Verpuppung entsteht ein Schmetterling.'],
  [1,'Körper','Was verbinden Gelenke miteinander?','Knochen','Haare','Wimpern','Nägel','Gelenke ermöglichen Bewegung zwischen Knochen.'],
  [1,'Weltraum','Welche Form hat die Erde ungefähr?','Kugel','Würfel','Scheibe','Kegel','Die Erde ist annähernd kugelförmig.']
]);}
