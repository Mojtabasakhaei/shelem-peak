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
