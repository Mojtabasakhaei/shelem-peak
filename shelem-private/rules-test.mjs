import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
function engine(file='engine-source.html'){const nodes=new Map();function node(){return {style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},value:'',textContent:'',innerHTML:'',scrollLeft:0,appendChild(){},replaceChildren(){},setAttribute(){},removeAttribute(){}};}const document={documentElement:node(),body:node(),getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);},createElement:node,querySelectorAll(){return [];}};const c={document,URL,location:{href:'https://example.test/'},localStorage:{getItem(){return null;},setItem(){}},console,Math,Number,JSON,Array,Object,Error,Date,setTimeout(){return 0;},clearTimeout(){},setInterval(){return 0;},clearInterval(){},confirm:()=>false,alert(){}};c.window=c;c.addEventListener=()=>{};vm.createContext(c);vm.runInContext(fs.readFileSync(file,'utf8').match(/<script>([\s\S]*?)<\/script>/)[1],c);c.renderView=()=>{};c.startTurnTimer=()=>{};c.runBiddingRoutine=()=>{};c.triggerRoundPlay=()=>{};return c;}
const card=(id,type='standard',suit='SPADES',rank=10)=>({id,type,suit,rank});
test('joker leads, final colour exception, release and black deadline',()=>{const c=engine(),s=c.state,p=s.players[0],black=card('b','blackJoker',null),colour=card('c','colorJoker',null),normal=card('s');s.phase='playing';p.hand=[black,colour,normal,card('x')];s.blackJokerPlayed=true;assert.deepEqual(Array.from(c.getLegalMoves(0),x=>x.id),['s','x']);p.hand=[colour];s.blackJokerPlayed=false;assert.deepEqual(Array.from(c.getLegalMoves(0),x=>x.id),['c']);p.hand=[colour,normal];assert.deepEqual(Array.from(c.getLegalMoves(0),x=>x.id),['s']);s.trick=[{playerId:1,card:normal}];s.leadSuit='SPADES';p.hand=[black,colour,normal];assert.deepEqual(Array.from(c.getLegalMoves(0),x=>x.id),['b']);p.hand=[colour,normal];assert(!c.getLegalMoves(0).some(x=>x.id==='c'));s.blackJokerPlayed=true;assert(c.getLegalMoves(0).some(x=>x.id==='c'));p.hand=[black,normal,colour];s.trick=[];assert(c.blackJokerViolation(0));});
test('total 8/9 redeals without points; 10 awards exact points once; >10 plays',()=>{for(const bids of [[2,2,2,2],[3,2,2,2],[4,2,2,2],[3,3,2,2],[3,3,3,3]]){const c=engine(),s=c.state;c.startNewRoundCycle();s.players.forEach((p,i)=>{p.bid=bids[i];p.name='P'+i;});s.teamScores=[100,200];s.teamEights=[1,2];const round=s.roundNumber,dealer=s.dealer,total=bids.reduce((a,b)=>a+b);c.finishBidding();assert.deepEqual(Array.from(s.teamEights),[1,2]);if(total<10){assert(s.repeatDeal);assert.deepEqual(Array.from(s.teamScores),[100,200]);c.nextRoundOrMatch();assert.equal(s.roundNumber,round);assert.equal(s.dealer,dealer);assert(s.players.every(p=>p.bid===0));}else if(total===10){assert.equal(s.phase,'ended');assert.deepEqual(Array.from(s.teamScores),[100+10*(bids[0]+bids[2]),200+10*(bids[1]+bids[3])]);assert.deepEqual(Array.from(s.noPlayPersonal,x=>x.delta),bids.map(x=>3*x));const scores=Array.from(s.teamScores);assert.equal(c.finishBidding(),false);assert.deepEqual(Array.from(s.teamScores),scores);}else assert.equal(s.phase,'playing');}});
test('second teammate can reach eight with supported cards, weak cards remain minimum',()=>{const c=engine(),s=c.state,p=s.players[2];c.aiDifficulty='hard';s.players[0].bid=5;p.hand=[card('a','standard','SPADES',14),card('k','standard','SPADES',13),card('q','standard','SPADES',12),card('h','standard','HEARTS',14),...Array.from({length:9},(_,i)=>card('n'+i,'standard','CLUBS',i+2))];assert(c.calculateBotBid(p)>=3);p.hand=Array.from({length:13},(_,i)=>card('n'+i,'standard','CLUBS',2));assert.equal(c.calculateBotBid(p),2);});

for (const file of ['engine-source.html','../index.html','public/offline.html']) {
 test(`${file}: completed ten-trick contract scores 200 plus extras, with standard eight handling`,()=>{
  for (const [bid,won,opponentEights,score,expectedEights] of [
   [10,9,0,-100,[0,0]], [10,10,0,200,[1,0]], [10,11,0,201,[1,0]],
   [10,12,0,202,[1,0]], [10,13,0,203,[1,0]], [10,10,2,200,[0,1]],
   [8,10,0,82,[1,0]], [11,12,0,111,[1,0]]
  ]) {
   const c=engine(file),s=c.state;
   c.recordPersonalRound=()=>null;
   s.phase='playing';s.teamEights=[0,opponentEights];
   s.players.forEach((p,i)=>{
    p.bid=[Math.floor(bid/2),2,Math.ceil(bid/2),2][i];
    p.tricks=[won,13-won,0,0][i];p.hand=[];
   });
   c.completeRoundScoring();
   assert.equal(s.teamScores[0],score,`bid=${bid} won=${won}`);
   assert.deepEqual(Array.from(s.teamEights),expectedEights);
   assert.equal(s.phase,'ended');assert.equal(c.calculatePersonalScore(5,5).delta,15);
  }
  const c=engine(file),s=c.state;s.phase='bidding';
  s.players.forEach((p,i)=>{p.bid=[3,2,3,2][i]});
  c.finishBidding();assert.deepEqual(Array.from(s.teamScores),[60,40]);
  assert.deepEqual(Array.from(s.teamEights),[0,0]);
 });
}

test('hard is the default, with a manual choice preserved within the current match',()=>{
 for(const file of ['../index.html','public/offline.html']){
  const c=engine(file);
  assert.equal(c.aiDifficulty,'hard');
  c.setAiDifficulty('easy');c.nextRoundOrMatch();
  assert.equal(c.aiDifficulty,'easy');
  c.state.matchWinner=1;c.nextRoundOrMatch();
  assert.equal(c.aiDifficulty,'hard');
  assert.match(fs.readFileSync(file,'utf8'),/class="bot-level-btn active" id="btn-diff-hard"/);
 }
});

test('hard takes supported contracts more often but leaves weak deals at the minimum',()=>{
 for(const file of ['engine-source.html','../index.html','public/offline.html']){
  const c=engine(file),p=c.state.players[2];
  let seed=127117;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const cards=Array.from(c.createFreshDeck()).sort((a,b)=>a.id.localeCompare(b.id));
  let hardTotal=0,mediumTotal=0;let harder=0,moreRiskWhenBehind=0;
  for(let n=0;n<160;n++){
   const deck=cards.slice();
   for(let i=deck.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
   p.hand=deck.slice(0,13);c.state.players[0].bid=2+n%5;
   c.aiDifficulty='hard';const hard=c.calculateBotBid(p);
   c.state.teamScores=[90,220];const chasing=c.calculateBotBid(p);
   assert(chasing>=hard);if(chasing>hard)moreRiskWhenBehind++;
   c.state.teamScores=[0,0];
   c.aiDifficulty='medium';const medium=c.calculateBotBid(p);
   hardTotal+=hard;mediumTotal+=medium;if(hard>medium)harder++;
   assert(hard>=2&&hard<=13);
  }
  assert(hardTotal>mediumTotal&&harder>=24&&moreRiskWhenBehind>=20);
  p.hand=cards.filter(x=>x.type==='standard'&&x.suit!=='SPADES'&&x.rank<9).slice(0,13);
  c.aiDifficulty='hard';assert.equal(c.calculateBotBid(p),2);
 }
});

test('hard promotes bosses from seen cards, preserves partner winners and honors joker deadline',()=>{
 const c=engine('../index.html'),s=c.state,p=s.players[0];c.aiDifficulty='hard';
 const make=(s,r)=>card(s+'_'+r,'standard',s,r);
 const h13=make('HEARTS',13),h3=make('HEARTS',3),d13=make('DIAMONDS',13),s4=make('SPADES',4),black=card('JOKER_BLACK','blackJoker',null,98);
 p.hand=[h13,h3,d13,s4];s.phase='playing';s.trick=[];s.leadSuit=null;
 s.botPlayed=[{playerId:3,card:make('HEARTS',14),lead:'HEARTS'},{playerId:1,card:card('JOKER_BLACK','blackJoker',null,98),lead:'CLUBS'},{playerId:1,card:card('JOKER_COLOR','colorJoker',null,99),lead:'DIAMONDS'}];
 assert.equal(c.selectSmartBotCard(0,c.getLegalMoves(0)).id,h13.id);
 s.leadSuit='HEARTS';
 s.trick=[{playerId:1,card:make('HEARTS',5)},{playerId:2,card:make('HEARTS',12)},{playerId:3,card:make('HEARTS',9)}];
 assert.equal(c.selectSmartBotCard(0,c.getLegalMoves(0)).id,h3.id);
 p.hand=[black,h13,h3];assert.equal(c.selectSmartBotCard(0,c.getLegalMoves(0)).id,black.id);
});

test('hard bots follow the legal move set throughout full rounds without inspecting hidden hands',()=>{
 const c=engine('../index.html'),s=c.state;c.aiDifficulty='hard';c.recordPersonalRound=()=>null;c.openReportModal=()=>{s.phase='ended';};
 for(let trial=0;trial<24;trial++){
  c.startNewRoundCycle();s.teamScores=[0,0];s.teamEights=[0,0];s.players.forEach(p=>{p.bid=c.calculateBotBid(p);});
  s.phase='playing';s.currentTurn=trial%4;
  let moves=0;
  while(s.phase==='playing'&&moves<52){
   const seat=s.currentTurn;if(c.enforceBlackJokerDeadline(seat))break;
   const legal=c.getLegalMoves(seat);
   const other=s.players[(seat+1)%4],saved=other.hand;
   Object.defineProperty(other,'hand',{configurable:true,get(){throw Error('opponent hand access');}});
   let move;try{move=c.selectSmartBotCard(seat,legal);}finally{Object.defineProperty(other,'hand',{configurable:true,writable:true,value:saved});}
   assert(legal.some(x=>x.id===move?.id));assert(c.executeMove(seat,move));moves++;
   if(s.trick.length===4)c.settleTrickWinner();
  }
  assert.equal(s.phase,'ended');assert.equal(s.botPlayed.length,moves);
 }
});

test('late-game deals use public voids and never assume a joker reveals a void',()=>{
 const c=engine('../index.html'),s=c.state;
 const deck=Array.from(c.createFreshDeck()).sort((a,b)=>a.id.localeCompare(b.id));
 const pick=(id)=>deck.find(x=>x.id===id);
 const h=[pick('CLUBS_2'),pick('CLUBS_3')];
 const hidden=[pick('HEARTS_3'),pick('HEARTS_4'),pick('CLUBS_4'),pick('CLUBS_5'),pick('SPADES_2'),pick('JOKER_COLOR')];
 const kept=new Set(h.concat(hidden).map(x=>x.id));
 const cards=deck.filter(x=>!kept.has(x.id));
 // Establish that seat 1 cannot hold hearts; a black joker off-suit from
 // seat 3 cannot establish that same information about seat 3.
 s.botPlayed=cards.map(x=>({playerId:0,card:x,lead:x.suit||'SPADES'}));
 Object.assign(s.botPlayed.find(e=>e.card.id==='SPADES_3'),{playerId:1,lead:'HEARTS'});
 Object.assign(s.botPlayed.find(e=>e.card.id==='JOKER_BLACK'),{playerId:3,lead:'HEARTS'});
 const sample=c.botWorldSampler(0,h,[]);assert.equal(typeof sample,'function');
 const unseen=hidden.map(c.botCardCode).sort((a,b)=>a-b);
 const own=h.map(c.botCardCode);const signatures=new Set();let jokerSeatHasHearts=false;
 for(let i=0;i<80;i++){
  const world=Array.from(sample(),w=>Array.from(w));
  assert.deepEqual(world.map(w=>w.length),[2,2,2,2]);
  assert.deepEqual(world[0],own);
  assert.deepEqual(world.slice(1).flat().sort((a,b)=>a-b),unseen);
  assert(world[1].every(x=>Math.floor(x/13)!==1));
  jokerSeatHasHearts ||= world[3].some(x=>Math.floor(x/13)===1);
  signatures.add(world.map(w=>w.join(',')).join('|'));
 }
 assert(signatures.size>8);
 assert(jokerSeatHasHearts);
});

test('projections run in live entry points and can change a tactical choice',()=>{
 for(const file of ['../index.html','public/offline.html','engine-source.html']){
  const c=engine(file),s=c.state;
  let seed=11961;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const cards=Array.from(c.createFreshDeck()).sort((a,b)=>a.id.localeCompare(b.id));
  const project=c.botProjectedCard;let calls=0,changes=0;
  c.botProjectedCard=(idx,options,fallback)=>{
   const next=project(idx,options,fallback);
   if(s.players[idx].hand.length<=6&&options.length>1)calls++;
   if(next!==fallback)changes++;
   return next;
  };
  c.recordPersonalRound=()=>null;c.openReportModal=()=>{s.phase='ended';};
  for(let trial=0;trial<8;trial++){
   const deck=cards.slice();
   for(let i=deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
   c.startNewRoundCycle();
   s.teamScores=[360,470];s.teamEights=[0,1];
   s.players.forEach((p,i)=>{p.hand=deck.slice(i*13,(i+1)*13);p.bid=[4,4,4,2][i];});
   s.phase='playing';s.currentTurn=trial%4;
   while(s.phase==='playing'){
    const idx=s.currentTurn;if(c.enforceBlackJokerDeadline(idx))break;
    const legal=c.getLegalMoves(idx),move=c.selectSmartBotCard(idx,legal);
    assert(legal.includes(move));assert(c.executeMove(idx,move));
    if(s.trick.length===4)c.settleTrickWinner();
   }
   assert.equal(s.phase,'ended');
  }
  assert(calls>20,file);assert(changes>2,file);
 }
});

test('strong bot saves black joker safely in a replayed eight contract',()=>{
 const hands=[[34,37,45,31,53,19,33,28,1,7,52,44,38],[4,23,0,20,50,18,35,6,48,2,42,21,16],[9,36,11,14,24,46,32,40,39,10,41,30,25],[29,8,17,3,5,51,15,12,22,47,27,43,49]];
 const tricks=[[34,35,36,27],[25,17,19,18],[41,49,45,48],[12,1,2,9],[3,7,6,10],[32,29,33,16],[31,4,30,43],[21,14,15,37],[50,46,47,44],[23,24,22]];
 for(const file of ['../index.html','engine-source.html','public/offline.html']){
  const c=engine(file),s=c.state;
  const deck=new Map(Array.from(c.createFreshDeck(),x=>[c.botCardCode(x),x]));
  c.startNewRoundCycle();s.phase='playing';s.currentTurn=0;
  s.players.forEach((p,i)=>{p.hand=hands[i].map(x=>deck.get(x));p.bid=[4,2,4,3][i];});
  for(const trick of tricks){
   for(const id of trick)assert(c.executeMove(s.currentTurn,deck.get(id)));
   if(s.trick.length===4)c.settleTrickWinner();
  }
  assert.equal(s.currentTurn,0);
  assert.equal(c.trickWinner(s.trick).playerId,2);
  const moves=c.getLegalMoves(0);
  for(const difficulty of ['easy','medium']){
   c.aiDifficulty=difficulty;
   assert.equal(c.selectSmartBotCard(0,moves).id,'JOKER_BLACK');
  }
  c.aiDifficulty='hard';
  // If the public history is unavailable, the previous safe behavior remains.
  const history=s.botPlayed;s.botPlayed=[];
  assert.equal(c.selectSmartBotCard(0,moves).id,'JOKER_BLACK');
  s.botPlayed=history;
  const card=c.selectSmartBotCard(0,moves);
  assert.equal(card.id,'DIAMONDS_4',file);assert(c.executeMove(0,card));
  c.settleTrickWinner();assert.equal(s.currentTurn,2);
  assert(c.executeMove(2,deck.get(40)));assert(c.executeMove(3,deck.get(51)));
  assert.deepEqual(Array.from(c.getLegalMoves(0),x=>x.id),['JOKER_BLACK']);
  for(const id of [52,42,38,0,11,8,39,5,53,20]){
   assert(c.executeMove(s.currentTurn,deck.get(id)));
   if(s.trick.length===4)c.settleTrickWinner();
  }
  assert.equal(c.teamStats(0).won,8);
  assert.equal(s.teamScores[0],80);assert.equal(s.teamEights[0],1);
 }
});

test('with public proof, draw a lower trump to protect a side winner',()=>{
 const c=engine('../index.html'),s=c.state,p=s.players[0];
 const make=(s,r)=>card(s+'_'+r,'standard',s,r);
 const ace=make('SPADES',14),low=make('SPADES',4),side=make('HEARTS',14);
 p.hand=[ace,low,side,make('CLUBS',7)];s.trick=[];s.leadSuit=null;
 s.botPlayed=[{playerId:1,lead:'HEARTS',card:make('DIAMONDS',4)},
  {playerId:2,lead:'SPADES',card:card('JOKER_BLACK','blackJoker',null)},
  {playerId:2,lead:'SPADES',card:card('JOKER_COLOR','colorJoker',null)}];
 assert.equal(c.strongBotCard(0,p.hand).id,ace.id);
 s.botPlayed.shift();
 assert.equal(c.strongBotCard(0,p.hand).id,side.id);
});

test('strong third seat spends the doubleton side ace over a low opening lead, not over a secure partner',()=>{
 for(const file of ['../index.html','public/offline.html']){
  const c=engine(file),s=c.state,p=s.players[2];
  const cards=Object.fromEntries(c.createFreshDeck().map(x=>[x.id,x]));
  for(const suit of ['CLUBS','DIAMONDS','HEARTS']){
   const side=suit==='CLUBS'?'DIAMONDS':'CLUBS';
   const mk=(k,r)=>cards[k+'_'+r];
   p.hand=[mk(suit,14),mk(suit,10),...[2,4,7,12].map(r=>mk('SPADES',r)),
    ...[4,5,7,8,11,12,13].map(r=>mk(side,r))];
   s.phase='playing';s.blackJokerPlayed=false;s.leadSuit=suit;s.players.forEach(p=>{p.bid=3;p.tricks=0;});
   s.trick=[{playerId:0,card:mk(suit,4)},{playerId:1,card:mk(suit,5)}];
   s.botPlayed=s.trick.map(e=>({...e,lead:suit}));
   const pick=()=>c.selectSmartBotCard(2,c.getLegalMoves(2)).id;
   c.setAiDifficulty('hard');assert.equal(pick(),suit+'_14');
   c.setAiDifficulty('medium');assert.equal(pick(),suit+'_10');
   c.setAiDifficulty('hard');
   const full=p.hand.slice();
   p.hand[2]=mk(side,14);assert.equal(pick(),suit+'_10');p.hand=full.slice();
   p.hand[2]=cards.JOKER_COLOR;assert.equal(pick(),suit+'_10');p.hand=full.slice();
   s.trick[0].card=mk(suit,13);assert.equal(pick(),suit+'_10');
   s.trick[0].card=mk(suit,4);s.botPlayed.push({playerId:0,card:mk(suit,6),lead:suit},{playerId:1,card:mk(suit,7),lead:suit});
   p.hand=p.hand.slice(0,12);assert.equal(pick(),suit+'_10');
  }
 }
});

test('in solo Strong, the human partner’s five gets at least three without changing other bids',()=>{
 for(const file of ['../index.html','public/offline.html']){
  const c=engine(file),s=c.state,p=s.players[2],opp=s.players[3];
  const cards=c.createFreshDeck();
  const weak=Array.from(cards).filter(x=>x.type==='standard'&&x.suit!=='SPADES'&&x.rank<9).slice(0,13);
  p.hand=weak;opp.hand=weak.slice();
  c.setAiDifficulty('hard');s.players[0].bid=5;s.players[1].bid=5;
  assert.equal(c.calculateBotBid(p),3);
  assert.equal(c.calculateBotBid(opp),2);
  s.players[0].bid=4;assert.equal(c.calculateBotBid(p),2);s.players[0].bid=5;
  s.rules.enableEight=false;assert.equal(c.calculateBotBid(p),2);s.rules.enableEight=true;
  s.rules.eightThreshold=9;assert.equal(c.calculateBotBid(p),2);s.rules.eightThreshold=8;
  s.serverMode=true;assert.equal(c.calculateBotBid(p),2);s.serverMode=false;
  for(const level of ['medium','easy']){
   c.setAiDifficulty(level);assert.equal(c.calculateBotBid(p),2);
  }
  c.setAiDifficulty('hard');
  p.hand=Array.from(cards).filter(x=>x.suit==='SPADES'||x.type!=='standard').slice(0,13);
  assert(c.calculateBotBid(p)>3);
 }
});

test('bid report preselects the partner in the newest recorded round, not an earlier deal',()=>{
 for(const file of ['../index.html','public/offline.html']){
  const c=engine(file);
  const rec=(seat,round)=>({v:{seat,round},label:'fixture',note:''});
  c.adminRecent.bid=[rec(3,4),rec(2,4),rec(1,4),rec(2,3)];
  c.adminSetKind('bid');assert.equal(c.adminChosen.v.seat,2);assert.equal(c.adminChosen.v.round,4);
  c.adminSelect(0);assert.equal(c.adminChosen.v.seat,3);
  c.adminRecent.bid.unshift(rec(1,5));c.adminSetKind('bid');assert.equal(c.adminChosen.v.round,5);
 }
});

test('owner can review the latest completed trick in play order and select its bot move',()=>{
 for(const file of ['../index.html','public/offline.html']){
  const c=engine(file),s=c.state;
  const cards=Object.fromEntries(c.createFreshDeck().map(x=>[x.id,x]));
  c.adminKey={};c.adminRecent.card=[{v:{id:'pick',round:2,handNumber:1,seat:2,choice:'CLUBS_14'},label:'fixture',note:''}];
  s.roundNumber=2;s.botPlayed=[];c.adminRememberTrick();assert.equal(c.adminLastTrick,null);
  s.botPlayed=[['CLUBS_4',3],['CLUBS_10',0],['CLUBS_13',1],['CLUBS_14',2],['HEARTS_3',2]].map(([key,playerId])=>({playerId,card:cards[key],lead:cards[key].suit}));
  c.adminRememberTrick();
  const review=c.adminLastTrick;
  assert.equal(review.hand,1);assert.equal(review.round,2);assert.equal(review.winner,2);
  assert.deepEqual(Array.from(review.rows,r=>r.seat),[3,0,1,2]);
  assert.equal(review.rows[3].report,'pick');assert.equal(review.rows[1].report,null);
  s.roundNumber=3;s.botPlayed=[];c.adminRememberTrick();assert.equal(c.adminLastTrick,review);
  c.document.getElementById('admin-note').focus=()=>{};
  c.adminReviewSelect('pick');assert.equal(c.adminKind,'card');assert.equal(c.adminChosen.v.id,'pick');
 }
});

test('card report retains named public plays for that selected hand, including later moves; no names in payload',()=>{
 for(const file of ['../index.html','public/offline.html']){
  const c=engine(file),s=c.state;
  const cards=Object.fromEntries(c.createFreshDeck().map(x=>[x.id,x]));
  c.document.querySelector=()=>({content:'test-release'});
  c.crypto={getRandomValues:a=>a};c.btoa=()=> 'testId';
  s.roundNumber=3;s.phase='playing';s.leadSuit='CLUBS';s.blackJokerPlayed=false;
  s.players.forEach((p,i)=>{p.name=['بازیکن نمونه','ربات اول','ربات یار','ربات آخر'][i];p.hand=[];});
  c.adminKey={};c.adminDealSerial=20;
  const play=(playerId,id)=>({playerId,card:cards[id]});
  s.trick=[play(1,'CLUBS_10'),play(2,'CLUBS_4')];s.botPlayed=s.trick.slice();
  s.players[3].hand=[cards.CLUBS_12,cards.CLUBS_3,...Object.values(cards).filter(x=>x.suit==='HEARTS').slice(0,11)];
  c.adminCapture(3,'card',cards.CLUBS_12,s.players[3].hand);
  const rec=c.adminRecent.card[0];
  let preview=c.adminSelectedTrick(rec);
  assert.deepEqual(Array.from(preview.rows,r=>[r.name,r.card]),[
   ['ربات اول (حریف)',c.cardLabel(cards.CLUBS_10)],['ربات یار (یار شما)',c.cardLabel(cards.CLUBS_4)],
   ['ربات آخر (حریف)',null],['بازیکن نمونه (شما)',null]]);
  s.trick.push(play(3,'CLUBS_12'),play(0,'CLUBS_14'));s.botPlayed=s.trick.slice();
  c.adminSyncSelectedTrick();preview=c.adminSelectedTrick(rec);
  assert.equal(preview.rows[2].card,c.cardLabel(cards.CLUBS_12));assert(preview.rows[2].subject);
  assert.equal(preview.rows[3].card,c.cardLabel(cards.CLUBS_14));assert(preview.rows[3].isWinner);
  c.adminDealSerial++;s.players[0].name='نام تازه';s.trick=[play(0,'CLUBS_2')];s.botPlayed=s.trick.slice();
  c.adminSyncSelectedTrick();assert.equal(c.adminSelectedTrick(rec).rows[3].name,'بازیکن نمونه (شما)');
  assert.equal(c.adminSelectedTrick(rec).rows[3].card,c.cardLabel(cards.CLUBS_14));
  assert(!JSON.stringify(rec.v).includes('نمونه'));assert.equal(rec.v.table.length,2);
 }
});

test('strong follows low without spending a side honour it cannot win with against the opposing ace',()=>{
 for(const file of ['../index.html','public/offline.html']){
  const c=engine(file),s=c.state,p=s.players[2];
  const cards=Object.fromEntries(c.createFreshDeck().map(x=>[x.id,x]));
  for(const suit of ['CLUBS','DIAMONDS','HEARTS']){
   const mk=(rank)=>cards[suit+'_'+rank],sid=suit==='CLUBS'?'DIAMONDS':'CLUBS';
   p.hand=[mk(11),mk(9),mk(8),mk(6),mk(4),cards[sid+'_13'],cards.SPADES_10,cards.SPADES_3];
   s.phase='playing';s.blackJokerPlayed=false;s.leadSuit=suit;s.players.forEach(p=>{p.bid=3;p.tricks=0;});
   s.trick=[{playerId:1,card:mk(14)}];s.botPlayed=s.trick.map(e=>({...e,lead:suit}));
   const pick=()=>c.selectSmartBotCard(2,c.getLegalMoves(2)).id;
   assert.equal(pick(),suit+'_4');
   s.trick[0].card=mk(5);assert.equal(pick(),suit+'_6');
   s.trick[0].card=mk(14);s.blackJokerPlayed=true;p.hand.push(cards.JOKER_COLOR);
   assert.equal(pick(),'JOKER_COLOR');
  }
 }
});

test('strong follows low and keeps honours when partner has already won and no opponent remains',()=>{
 for(const file of ['../index.html','public/offline.html']){
  const c=engine(file),s=c.state,p=s.players[0];
  const cards=Object.fromEntries(c.createFreshDeck().map(x=>[x.id,x]));
  for(const suit of ['CLUBS','DIAMONDS','HEARTS']){
   const side=suit==='CLUBS'?'DIAMONDS':'CLUBS';
   const mk=(k,r)=>cards[k+'_'+r];
   p.hand=[mk(suit,12),mk(suit,9),mk(suit,8),mk(suit,5),mk(suit,4),mk(side,14),cards.SPADES_10,cards.SPADES_3];
   s.phase='playing';s.blackJokerPlayed=false;s.leadSuit=suit;s.players.forEach(p=>{p.bid=3;p.tricks=0;});
   s.trick=[[1,3],[2,14],[3,6]].map(([playerId,rank])=>({playerId,card:mk(suit,rank)}));
   s.botPlayed=s.trick.map(e=>({...e,lead:suit}));
   const pick=()=>c.selectSmartBotCard(0,c.getLegalMoves(0)).id;
   assert.equal(pick(),suit+'_4');
   s.trick[1].card=mk(suit,6);s.trick[2].card=mk(suit,7);assert.equal(pick(),suit+'_8');
  }
 }
});

test('strong looks ahead earlier only with public evidence of a void and at most three legal choices',()=>{
 for(const file of ['../index.html','public/offline.html']){
  const c=engine(file),s=c.state,p=s.players[0];
  const cards=Object.fromEntries(c.createFreshDeck().map(x=>[x.id,x]));
  const options=[cards.HEARTS_3,cards.HEARTS_12,cards.HEARTS_6];
  p.hand=[...options,cards.CLUBS_3,cards.CLUBS_8,cards.DIAMONDS_10,cards.SPADES_4];
  s.trick=[{playerId:1,card:cards.HEARTS_5},{playerId:2,card:cards.HEARTS_13},{playerId:3,card:cards.HEARTS_8}];
  s.leadSuit='HEARTS';
  let calls=0;c.botWorldSampler=()=>{calls++;return null;};
  const go=(moves=options)=>c.botProjectedCard(0,moves,moves[0]);
  s.botPlayed=[{playerId:1,lead:'CLUBS',card:cards.JOKER_BLACK}];
  assert.equal(go().id,'HEARTS_3');assert.equal(calls,0);
  s.botPlayed.push({playerId:3,lead:'CLUBS',card:cards.DIAMONDS_8});
  assert.equal(go([...options,cards.HEARTS_10]).id,'HEARTS_3');assert.equal(calls,0);
  assert.equal(go().id,'HEARTS_3');assert.equal(calls,1);
 }
});

test('strong third seat uses the king beneath its ace to deny a cheap opening overtake',()=>{
 for(const file of ['../index.html','public/offline.html']){
  const c=engine(file),s=c.state,p=s.players[2];
  const cards=Object.fromEntries(c.createFreshDeck().map(x=>[x.id,x]));
  for(const suit of ['CLUBS','DIAMONDS','HEARTS']){
   const side=suit==='CLUBS'?'DIAMONDS':'CLUBS';
   const mk=(k,r)=>cards[k+'_'+r];
   p.hand=[mk(suit,14),mk(suit,13),mk(suit,10),mk(suit,7),cards.SPADES_4,cards.JOKER_BLACK,
      ...[4,6,7,8,11,12,13].map(r=>mk(side,r))];
   s.phase='playing';s.blackJokerPlayed=false;s.leadSuit=suit;s.players.forEach(p=>{p.bid=2;p.tricks=0;});
   s.trick=[[0,4],[1,6]].map(([playerId,rank])=>({playerId,card:mk(suit,rank)}));
   s.botPlayed=s.trick.map(e=>({...e,lead:suit}));
   const pick=()=>c.selectSmartBotCard(2,c.getLegalMoves(2)).id;
   c.setAiDifficulty('hard');assert.equal(pick(),suit+'_13');
   c.setAiDifficulty('medium');assert.equal(pick(),suit+'_7');
   c.setAiDifficulty('hard');p.hand[p.hand.indexOf(mk(suit,14))]=mk(side,14);
   assert.equal(pick(),suit+'_7');
  }
 }
});
