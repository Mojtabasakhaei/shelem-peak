import {createPublicKey, verify} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const publicKey=createPublicKey({key:JSON.parse(html.match(/var adminPub=(\{[^\n]+?\}),adminKey/)[1]),format:'jwk'});
const card=/^(?:(?:SPADES|CLUBS)_(?:[2-9]|1[0-4])|(?:HEARTS|DIAMONDS)_(?:[3-9]|1[0-4])|JOKER_(?:BLACK|COLOR))$/;
const suit=x=>x===null||['SPADES','HEARTS','DIAMONDS','CLUBS'].includes(x);
const seat=x=>Number.isInteger(x)&&x>=0&&x<4;
const integers=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isSafeInteger);
const cards=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(x=>typeof x==='string'&&card.test(x));
export function verifyBotReport(envelope){
 if(typeof envelope!=='string'||envelope.length>9500)throw Error('Oversized report');
 const parts=envelope.trim().match(/^SPBOT1\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{86})$/);
 if(!parts)throw Error('Invalid envelope');
 const data=Buffer.from(parts[1],'base64url'),sig=Buffer.from(parts[2],'base64url');
 if(!verify('sha256',data,{key:publicKey,dsaEncoding:'ieee-p1363'},sig))throw Error('Invalid owner signature');
 const a=JSON.parse(data.toString('utf8'));
 if(a.schema!==1||typeof a.id!=='string'||!/^[-_A-Za-z0-9]{16}$/.test(a.id)||
   typeof a.release!=='string'||!/^[0-9]{4}-[a-zA-Z0-9-]{8,50}$/.test(a.release)||
   typeof a.at!=='string'||!Number.isFinite(Date.parse(a.at))||
   typeof a.comment!=='string'||a.comment.length>480||!['hard','medium','easy'].includes(a.difficulty)||
   !seat(a.seat)||a.seat===0||!seat(a.dealer)||!Number.isSafeInteger(a.round)||a.round<1||
   !suit(a.lead)||typeof a.blackOut!=='boolean'||!cards(a.botHand,13)||!cards(a.legal,13)||
   !Array.isArray(a.table)||a.table.length>3||!a.table.every(x=>Array.isArray(x)&&x.length===2&&seat(x[0])&&card.test(x[1]))||
   !Array.isArray(a.played)||a.played.length>51||!a.played.every(x=>Array.isArray(x)&&x.length===3&&seat(x[0])&&card.test(x[1])&&suit(x[2]))||
   !integers(a.bids,4)||!integers(a.won,4)||!integers(a.scores,2)||!integers(a.eights,2)||!a.rules||
   !Number.isSafeInteger(a.rules.minBid)||!Number.isSafeInteger(a.rules.eightThreshold)||!Number.isSafeInteger(a.rules.targetScore)||
   typeof a.rules.enableEight!=='boolean'||!suit(a.rules.jokerLeadSuit)||
   (a.kind==='card'?!a.legal.includes(a.choice)||!a.botHand.includes(a.choice)||a.handNumber!==14-a.botHand.length:
    a.kind!=='bid'||!Number.isInteger(a.choice)||a.choice<a.rules.minBid||a.choice>13))
  throw Error('Invalid signed report data');
 return a;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{process.stdout.write(JSON.stringify(verifyBotReport(readFileSync(0,'utf8')),null,2)+'\n');}
 catch(e){process.stderr.write(e.message+'\n');process.exitCode=1;}
}
