import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Script,runInNewContext} from 'node:vm';
import {startMatchUi} from './match-ui.mjs';
import worker from './worker.mjs';
import {page} from './page.mjs';
import {GET} from './api/tdcds.js';
import {tableFor} from './cricket.mjs';

const temp=mkdtempSync(join(tmpdir(),'tdcds-test-'));
const sqlFile=join(temp,'suite.db');
const adapter='import sqlite3,json,sys\n'+
 'db=sqlite3.connect(sys.argv[1]); db.row_factory=sqlite3.Row\n'+
 'mode,query,params=json.load(sys.stdin)\n'+
 'if mode=="script": db.executescript(query); out=None\n'+
 'else:\n'+
 ' c=db.execute(query,params)\n'+
 ' if mode=="run": out={"meta":{"changes":c.rowcount}}\n'+
 ' elif mode=="all": out={"results":[dict(x) for x in c.fetchall()]}\n'+
 ' else:\n'+
 '  row=c.fetchone(); out=dict(row) if row else None\n'+
 'db.commit(); print(json.dumps(out))';
function sql(mode,query,args=[]) {
  const child=spawnSync('python',['-c',adapter,sqlFile],{input:JSON.stringify([mode,query,args]),encoding:'utf8'});
  if(child.status!==0) throw Error(child.stderr || child.error?.message);
  return JSON.parse(child.stdout);
}
const DB={prepare(query){return {bind(...args){return {
  first:()=>sql('first',query,args),all:()=>sql('all',query,args),run:()=>sql('run',query,args)
};}};}};
const env={DB,TDCDS_ADMIN_EMAILS:'admin@example.test'};
const host='https://tdcds.test';
async function call(path,user,body,status=200) {
  const headers={origin:host,'content-type':'application/json'};
  if (user) {
    headers['oai-authenticated-user-id']=user;
    headers['oai-authenticated-user-email']=user+'@example.test';
  }
  const response=await worker.fetch(new Request(host+'/api/'+path,{method:body?'POST':'GET',headers,body:body&&JSON.stringify(body)}),env);
  const result=await response.json();
  assert.equal(response.status,status,JSON.stringify(result));
  return result;
}

async function testScorerReconnect() {
  const queued={id:'fixture',version:4,op:'saved-delivery-id',action:'ball',bat:1};
  const storage=new Map([['tdcds-pending-score',JSON.stringify(queued)]]);
  const posts=[], listeners=new Map(), elements=new Map();
  const element=key=>{
    if(!elements.has(key)) elements.set(key,{
      addEventListener(){},querySelector:selector=>key==='#match-recovery'?element(selector):null
    });
    return elements.get(key);
  };
  const navigator={onLine:false};
  let canScore=true;
  const response=data=>({ok:true,json:async()=>data});
  runInNewContext('('+startMatchUi.toString()+')(()=>{})',{
    URL,location:{pathname:'/portal',origin:host},navigator,
    document:{querySelector:element},
    window:{addEventListener:(event,callback)=>listeners.set(event,callback)},
    sessionStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)},
    fetch:async(url,options)=>{
      if(options?.method==='POST') {
        posts.push(JSON.parse(options.body));
        if(posts.length===1) throw Error('Response lost after saving');
        return response({ok:true,version:5});
      }
      return response(url.searchParams.has('id')
        ? {canScore,status:'Provisional',score:{status:'Provisional',starts:'2027-02-27T03:30:00Z',innings:[]}}
        : {admin:false,matches:[{id:'fixture',starts:'2027-02-27T03:30:00Z'}]});
    }
  });
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(posts.length,0);
  assert.equal(element('#match-recovery').hidden,false);
  navigator.onLine=true;
  canScore=false;
  await listeners.get('online')();
  assert.equal(posts.length,0);
  canScore=true;
  await listeners.get('online')();
  assert.deepEqual(posts,[queued]);
  assert.deepEqual(JSON.parse(storage.get('tdcds-pending-score')),queued);
  await listeners.get('online')();
  assert.deepEqual(posts,[queued,queued]);
  assert.equal(storage.has('tdcds-pending-score'),false);
  assert.equal(element('#match-recovery').hidden,true);
  assert.equal(element('#match-notice').textContent,'Saved.');
}

async function run() {
  for (const signedIn of [true,false]) new Script(page(signedIn).split('<script>')[1].split('</script>')[0]);
  const {readFileSync}=await import('node:fs');
  const schema=['0000_portal','0001_matches'].map(name=>readFileSync('drizzle/'+name+'.sql','utf8')).join('\n');
  const statements=[schema,`CREATE TABLE club_notices (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  published_at TEXT NOT NULL,
  archived_at TEXT
);
`,`CREATE TABLE player_review_history (
  id TEXT PRIMARY KEY,
  team TEXT NOT NULL,
  player TEXT NOT NULL,
  event TEXT NOT NULL CHECK (event IN ('Submitted','Resubmitted','Approved','Declined','Transferred out','Transferred in')),
  actor TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  FOREIGN KEY (team, player) REFERENCES members(team, player)
);
`,"ALTER TABLE teams ADD COLUMN club_status TEXT NOT NULL DEFAULT 'Approved';",`CREATE TABLE player_registration_details (
  team TEXT NOT NULL,
  player TEXT NOT NULL,
  nic TEXT NOT NULL,
  mobile TEXT NOT NULL,
  address TEXT NOT NULL,
  photo TEXT NOT NULL,
  batting TEXT NOT NULL,
  bowling TEXT NOT NULL,
  wicketkeeper INTEGER NOT NULL CHECK (wicketkeeper IN (0,1)),
  all_rounder INTEGER NOT NULL CHECK (all_rounder IN (0,1)),
  PRIMARY KEY (team, player),
  FOREIGN KEY (team, player) REFERENCES members(team, player)
);
`];
  const squads={};
  for(const [name,owner,legacy] of [['Home','manager1',true],['Away','manager2',false]]) {
    statements.push("INSERT INTO teams(id,owner,name) VALUES('"+name+"','"+owner+"','"+name+" XI');");
    squads[name]=Array.from({length:12},(_,i)=>({code:name+i,name:name+' Player '+i,dob:i<4?'1980-01-01':'2000-01-01'}));
    for(const p of squads[name]) {
      statements.push("INSERT INTO players VALUES('"+p.code+"','"+p.code+"','"+p.name+"','"+p.dob+"');");
      statements.push("INSERT INTO members VALUES('"+name+"','"+p.code+"','Accepted');");
    }
    const snapshot=squads[name].map(({code,...p})=>legacy?p:{code,...p});
    statements.push("INSERT INTO entries VALUES('"+name+"','"+JSON.stringify(snapshot)+"','private-payment','Approved',1);");
  }
  sql('script',statements.join('\n'));
  await call('portal',null,undefined,401);
  const clubPortal=await call('portal','manager1');
  assert.equal('entries' in clubPortal,false);
  const bulletin={kind:'notice',intent:'publish',title:'Scorer briefing',message:'Meet at the ground.'};
  await call('review','manager1',bulletin,403);
  await call('review','admin',bulletin);
  const note=(await call('admin','admin')).notices[0];
  assert.equal(note.title,bulletin.title);
  const clubNote=(await call('portal','manager1')).notices[0];
  assert.equal(clubNote.message,bulletin.message);
  assert.equal('id' in clubNote,false);
  await call('portal',null,undefined,401);
  await call('review','admin',{kind:'notice',intent:'archive',notice:note.id});
  assert.deepEqual((await call('portal','manager1')).notices,[]);
  assert.equal('entries' in await call('portal','admin'),false);
  await call('admin',null,undefined,401);
  await call('admin','manager1',undefined,403);
  assert.equal((await call('admin','admin')).entries.length,2);
  await call('review','manager1',{team:'Home',state:'Declined'},403);
  const adminSignIn=await (await GET(new Request(host+'/admin?mode=signup'))).text();
  assert.match(adminSignIn,/<h1>TDCDS ERP Login<\/h1>/);
  assert.match(adminSignIn,/<img class="crest erp-crest"/);
  assert.doesNotMatch(adminSignIn.split('<script>')[0],/TRINCO PREMIER T20 CRICKET/);
  assert.match(adminSignIn,/action="\/api\/signin\?next=admin"/);
  assert.doesNotMatch(adminSignIn.split('<script>')[0],/<nav\b|href="\/portal|id="public"/);
  assert.doesNotMatch(adminSignIn,/action="\/api\/signup/);
  const scorerSignIn=await (await GET(new Request(host+'/scorer?mode=signup'))).text();
  assert.match(scorerSignIn,/<h1>Scorer Login<\/h1>/);
  assert.match(scorerSignIn,/action="\/api\/signin\?next=scorer"/);
  assert.doesNotMatch(scorerSignIn,/Create a club account/);
  const clubSignIn=await (await GET(new Request(host+'/portal?mode=signup'))).text();
  assert.match(clubSignIn,/<h1>Club Login<\/h1>/);
  assert.doesNotMatch(clubSignIn,/<a href="\/admin"/);
  assert.match(clubSignIn,/action="\/api\/signup"/);
  await call('player','newplayer',{name:'New Player',dob:'2000-01-01'},403);
  await call('team','clubowner',{name:'Trinco XI'});
  const club=(await call('portal','clubowner')).teams[0];
  assert.equal(club.club_status,'Pending');
  assert.ok(!(await call('clubs')).some(row=>row.name==='Trinco XI'));
  await call('review','clubowner',{team:club.id,kind:'club',state:'Approved'},403);
  await call('player','clubowner',{team:club.id,name:'New Player',dob:'2000-01-01'},403);
  await call('review','admin',{team:club.id,kind:'club',state:'Approved'});
  assert.equal((await call('portal','clubowner')).teams[0].club_status,'Approved');
  const registration={team:club.id,name:'New Player',dob:'2000-01-01',nic:'TEST123456',mobile:'0700000000',address:'Test address',
    photo:'data:image/png;base64,iVBORw0KGgo=',batting:'Right-hand bat',bowling:'Does not bowl',wicketkeeper:true,allRounder:true};
  await call('player','newplayer',registration,403);
  await call('player','admin',registration,403);
  await call('player','clubowner',{...registration,photo:'data:image/svg+xml;base64,PHN2Zz4='},400);
  await call('player','clubowner',registration);
  assert.deepEqual(sql('first','SELECT nic,wicketkeeper,all_rounder FROM player_registration_details WHERE team=?',[club.id]),
    {nic:'TEST123456',wicketkeeper:1,all_rounder:1});
  await call('player','clubowner',registration);
  assert.ok(!(await call('players')).some(row=>row.name==='New Player'));
  await call('player','manager1',{...registration,team:'Home',name:'Duplicate Player',nic:'test123456'},409);
  await call('player','clubowner',{...registration,name:'Duplicate Player'},409);
  assert.ok((await call('admin','admin')).clubs.some(row=>row.id===club.id && Number(row.pending_count)===1));
  const [pending]=(await call('admin?club='+club.id,'admin')).players;
  assert.equal(pending.state,'Pending');
  const decision={team:club.id,player:pending.id,kind:'player',state:'Approved'};
  await call('review','clubowner',decision,403);
  await call('review','admin',{...decision,state:'Declined'});
  assert.equal((await call('admin?club='+club.id,'admin')).players[0].state,'Declined');
  await call('player','clubowner',registration);
  await call('review','admin',decision);
  const allSubmissions=await call('admin','admin');
  assert.ok(allSubmissions.clubs.some(row=>row.id===club.id && Number(row.player_count)===1));
  const rosterQuery='admin?club='+club.id;
  const [registered]=(await call(rosterQuery,'admin')).players;
  assert.equal(registered.name,'New Player');
  assert.equal(Number(registered.wicketkeeper),1);
  assert.equal(Number(registered.all_rounder),1);
  assert.equal(registered.over40,null);
  assert.equal('dob' in registered,false);
  assert.equal('nic' in registered,false);
  const detailQuery=rosterQuery+'&player='+registered.id;
  await call(detailQuery,'clubowner',undefined,403);
  const registrationDetails=await call(detailQuery,'admin');
  assert.equal(registrationDetails.nic,'TEST123456');
  assert.deepEqual(registrationDetails.history.map(record=>record.event),['Approved','Resubmitted','Declined','Submitted']);
  assert.equal(registrationDetails.history[0].actor,'admin@example.test');
  assert.ok((await call('clubs')).some(club=>club.name==='Trinco XI'));
  assert.ok(!(await call('teams')).some(team=>team.name==='Trinco XI'));
  const photoUrl='/api/players?photo='+registered.id+'&club='+club.id;
  assert.deepEqual((await call('players')).filter(player=>player.team==='Trinco XI'),
    [{name:'New Player',team:'Trinco XI',photoUrl}]);
  assert.ok((await call('players')).some(player=>player.team==='Home XI' && player.photoUrl===null));
  const photoResponse=await worker.fetch(new Request(host+photoUrl),env);
  assert.equal(photoResponse.status,200);
  assert.equal(photoResponse.headers.get('content-type'),'image/png');
  assert.deepEqual(Buffer.from(await photoResponse.arrayBuffer()),Buffer.from(registration.photo.split(',')[1],'base64'));
  await call('players?photo='+registered.id+'&club=Home',null,undefined,404);
  assert.deepEqual((await call('portal','clubowner')).teams[0].members,[{name:'New Player',state:'Accepted'}]);
  await call('team','receivingowner',{name:'Receiving XI'});
  const destination=(await call('portal','receivingowner')).teams[0].id;
  const transfer={kind:'transfer',team:club.id,player:registered.id,destination};
  await call('review','clubowner',transfer,403);
  await call('review','admin',transfer,409);
  await call('review','admin',{kind:'club',team:destination,state:'Approved'});
  await call('review','admin',{...transfer,destination:'Home'},409);
  await call('review','admin',transfer);
  assert.equal((await call(rosterQuery,'admin')).players[0].state,'Transferred');
  const incoming=await call('admin?club='+destination+'&player='+registered.id,'admin');
  assert.equal(incoming.nic,'TEST123456');
  assert.equal(incoming.history[0].event,'Transferred in');
  assert.equal((await call(detailQuery,'admin')).history[0].event,'Transferred out');
  assert.deepEqual((await call('players')).filter(player=>player.name==='New Player').map(player=>player.team),['Receiving XI']);
  const entry={team:destination,payment:'TEST-PAYMENT-05'};
  await call('enter','clubowner',entry,403);
  await call('enter','receivingowner',{...entry,payment:''},400);
  await call('enter','receivingowner',entry,400);
  for(let i=0;i<10;i++) {
    const player='EntryPlayer'+i;
    sql('run','INSERT INTO players(id,code,name,dob) VALUES (?,?,?,?)',[player,player,player,'1980-01-01']);
    sql('run','INSERT INTO members(team,player,state) VALUES (?,?,?)',[destination,player,i===0?'Pending':'Accepted']);
  }
  await call('enter','receivingowner',entry,400);
  await call('review','admin',{kind:'player',team:destination,player:'EntryPlayer0',state:'Approved'});
  for(let i=10;i<20;i++) {
    const player='EntryPlayer'+i;
    sql('run','INSERT INTO players(id,code,name,dob) VALUES (?,?,?,?)',[player,player,player,'1980-01-01']);
    sql('run','INSERT INTO members(team,player,state) VALUES (?,?,?)',[destination,player,'Accepted']);
  }
  const choices=(await call('portal','receivingowner')).teams[0].squadOptions.map(player=>player.code);
  assert.equal(choices.length,21);
  await call('enter','receivingowner',entry,400);
  await call('enter','receivingowner',{...entry,players:choices},400);
  await call('enter','receivingowner',{...entry,players:[...choices.slice(0,10),'Home0']},400);
  const selectedEntry={...entry,players:choices.slice(0,11)};
  await call('enter','receivingowner',selectedEntry);
  await call('enter','receivingowner',selectedEntry,409);
  assert.ok(!(await call('teams')).some(team=>team.name==='Receiving XI'));
  const submitted=(await call('admin','admin')).entries.find(item=>item.id===destination);
  assert.equal(submitted.state,'Pending');
  assert.equal(submitted.payment,entry.payment);
  assert.equal(JSON.parse(submitted.squad).length,11);
  await call('review','receivingowner',{team:destination,state:'Approved',paid:true},403);
  await call('review','admin',{team:destination,state:'Approved',paid:false},400);
  await call('review','admin',{team:destination,state:'Approved',paid:true});
  assert.ok((await call('teams')).some(team=>team.name==='Receiving XI'));
  await call('matches','admin',{action:'group',team:destination,group:'B'});
  assert.equal((await call('matches','admin')).teams.find(team=>team.id===destination).group_name,'B');
  await call('matches',null,undefined,401);
  await call('matches','manager1',{action:'group',team:'Home',group:'A'},403);
  await call('matches','admin',{action:'rules',cutoff:'2027-02-27',win:3,tie:1,loss:0,noResult:1,tieBreak:'Net run rate',qualifiers:1,confirmed:true});
  const ageRoster=await call('admin?club=Home','admin');
  assert.equal(ageRoster.cutoff,'2027-02-27');
  assert.equal(ageRoster.players.filter(player=>player.over40).length,4);
  for(const team of ['Home','Away']) await call('matches','admin',{action:'group',team,group:'A'});
  await call('matches','admin',{action:'fixture',home:'Home',away:'Away',stage:'Group',starts:'2027-02-27T09:00',venue:'Trincomalee',scorer:'ScoreR@example.test'});
  const season=await call('match-centre');
  const id=season.matches[0].id;
  assert.equal(season.matches[0].starts,'2027-02-27T03:30:00.000Z');
  const detail=user=>call('matches?id='+id,user);
  const act=async(user,action,fields={},status=200)=>call('matches',user,{id,action,op:randomUUID(),version:(await detail(user)).version,...fields},status);
  assert.equal((await detail('manager1')).squads.Home.length,12);
  assert.equal('dob' in (await detail('manager1')).squads.Home[0],false);
  assert.equal('Away' in (await detail('manager1')).squads,false);
  const home=squads.Home.map(p=>p.code);
  const away=squads.Away.map(p=>p.code);
  await act('manager1','lineup',{team:'Away',players:away.slice(0,11)},403);
  await act('manager1','lineup',{team:'Home',players:home.slice(1)},400);
  const revisedSchedule={starts:'2027-02-28T14:30',venue:'Updated ground'};
  await act('scorer','reschedule',revisedSchedule,403);
  await act('admin','reschedule',{...revisedSchedule,starts:'2027-02-30T14:30'},400);
  await act('admin','reschedule',revisedSchedule);
  const rescheduled=(await call('match-centre')).matches.find(match=>match.id===id);
  assert.equal(rescheduled.starts,'2027-02-28T09:00:00.000Z');
  assert.equal(rescheduled.venue,'Updated ground');
  await act('scorer','toss',{winner:'Home',choice:'Bat'},400);
  await act('manager1','lineup',{team:'Home',players:home.slice(0,11)});
  await act('manager2','lineup',{team:'Away',players:away.slice(0,11)});
  await act('admin','toss',{winner:'Home',choice:'Bat'},403);
  await act('scorer','toss',{winner:'Home',choice:'Bat'});
  await act('admin','reschedule',revisedSchedule,409);
  await act('manager1','lineup',{team:'Home',players:home.slice(0,11)},409);
  await act('scorer','innings');
  const opening={striker:home[0],partner:home[1],bowler:away[0],bat:1,extra:0,kind:'none'};
  await act('scorer','ball',{...opening,bat:0,dismissed:home[0],how:'lbw'},400);
  const version=(await detail('scorer')).version;
  const payload={id,version,op:randomUUID(),action:'ball',...opening};
  await call('matches','scorer',payload);
  await call('matches','scorer',payload);
  await call('matches','scorer',{...payload,op:randomUUID()},409);
  assert.equal((await detail('scorer')).score.innings[0].balls,1);
  await act('scorer','ball',{...opening,bat:0,kind:'noball',extra:1});
  assert.equal((await detail('scorer')).score.innings[0].freeHit,true);
  await act('scorer','ball',{...opening,bat:0,kind:'wide',extra:1});
  assert.equal((await detail('scorer')).score.innings[0].freeHit,true);
  await act('scorer','ball',{...opening,bat:0,dismissed:home[0],how:'caught'},400);
  await act('scorer','ball',{...opening,bat:0});
  assert.equal((await detail('scorer')).score.innings[0].freeHit,false);
  await act('scorer','undo');
  assert.equal((await detail('scorer')).score.innings[0].freeHit,true);
  await act('scorer','undo');
  await act('scorer','undo');
  assert.equal((await detail('scorer')).score.innings[0].freeHit,false);
  await act('scorer','correct',{index:1,...opening,bat:0,dismissed:home[0],how:'lbw'},400);
  await act('scorer','correct',{index:1,...opening,bat:2});
  await act('scorer','ball',{...opening,bat:0,kind:'wide',extra:1});
  assert.equal((await detail('scorer')).score.innings[0].runs,3);
  await act('scorer','undo');
  assert.equal((await detail('scorer')).score.innings[0].runs,2);
  await act('scorer','close');
  await act('scorer','innings');
  await act('scorer','ball',{striker:away[0],partner:away[1],bowler:home[0],bat:4,kind:'none',extra:0});
  await act('scorer','submit');
  const provisional=await call('match-centre');
  assert.equal(provisional.matches[0].status,'Provisional');
  assert.equal(provisional.standings[0].rows[0].played,0);
  assert.equal((await detail('admin')).compliance.Home.met,true);
  await act('scorer','approve',{},403);
  await act('admin','reopen');
  await act('scorer','submit');
  await act('admin','approve');
  const official=await call('match-centre');
  assert.equal(official.matches[0].status,'Official');
  assert.equal(official.matches[0].result.winner,'Away XI');
  assert.equal(official.matches[0].innings[0].deliveries.length,1);
  assert.equal(official.standings[0].rows[0].name,'Away XI');
  assert.equal(official.standings[0].rows[0].points,3);
  assert.equal(official.standings[0].rows[0].qualifies,true);
  assert.deepEqual(provisional.leaders.batting,[]);
  assert.equal(official.leaders.batting[0].name,'Away Player 0');
  assert.equal(official.leaders.batting[0].runs,4);
  await call('matches','admin',{action:'fixture',home:'Home',away:'Away',stage:'Playoff',
    starts:'2027-04-04T09:00',venue:'Trincomalee',scorer:'scorer@example.test'});
  const published=await call('match-centre');
  const playoff=published.matches.find(match=>match.stage==='Playoff');
  assert.equal(playoff.status,'Scheduled');
  assert.deepEqual(published.standings,official.standings);
  const playoffAct=async (user,action,fields={})=>{
    const match=await call('matches?id='+playoff.id,user);
    return call('matches',user,{id:playoff.id,version:match.version,op:randomUUID(),action,...fields});
  };
  await playoffAct('manager1','lineup',{team:'Home',players:home.slice(0,11)});
  await playoffAct('manager2','lineup',{team:'Away',players:away.slice(0,11)});
  await playoffAct('scorer','toss',{winner:'Home',choice:'Bat'});
  const playoffState=JSON.parse(sql('first','SELECT state FROM matches WHERE id=?',[playoff.id]).state);
  playoffState.maxOvers=1; // Use a one-over test fixture to reach a regulation tie quickly.
  sql('run','UPDATE matches SET state=? WHERE id=?',[JSON.stringify(playoffState),playoff.id]);
  await playoffAct('scorer','innings');
  await playoffAct('scorer','ball',{...opening,bat:2});
  await playoffAct('scorer','close');
  await playoffAct('scorer','innings');
  for(let ball=0;ball<6;ball++) {
    await playoffAct('scorer','ball',{striker:away[0],partner:away[1],bowler:home[0],bat:ball===0?2:0,kind:'none',extra:0});
  }
  const tie=(await call('matches?id='+playoff.id,'scorer')).score.result;
  assert.equal(tie.kind,'Tie');
  for(const fields of [{},{homeRuns:6,awayRuns:6},{homeRuns:-1,awayRuns:6}]) {
    const match=await call('matches?id='+playoff.id,'scorer');
    await call('matches','scorer',{id:playoff.id,version:match.version,op:randomUUID(),action:'submit',...fields},400);
  }
  await playoffAct('scorer','submit',{homeLog:'1WD 1NB 0 0 4 0 0 0',awayLog:'4 4',batsFirst:'home'});
  assert.equal((await call('match-centre')).matches.find(match=>match.id===playoff.id).status,'Provisional');
  await playoffAct('admin','approve');
  const withPlayoffs=await call('match-centre');
  const final=withPlayoffs.matches.find(match=>match.id===playoff.id);
  assert.equal(final.status,'Official');
  assert.equal(final.result.winner,'Away XI');
  assert.deepEqual(withPlayoffs.standings,official.standings);
  assert.deepEqual(final.superOver,{homeRuns:6,awayRuns:8,deliveryLog:{
    batsFirst:'home',home:['1WD','1NB','0','0','4','0','0','0'],away:['4','4']
  }});
  assert.equal(withPlayoffs.leaders.batting[0].runs,6);
  const publicJson=JSON.stringify(official);
  for (const value of ['1980-01-01','private-payment','@example.test','Home0']) assert(!publicJson.includes(value));
  await act('scorer','undo',{},409);
  const ranks=tableFor(['a','b','c'].map(id=>({id,name:id,group_name:'A'})),[],{qualifiers:1,confirmed:true});
  assert.deepEqual(ranks[0].rows.map(r=>r.rank),[1,1,1]);
  console.log('Verified registration access, legacy squads, fixture setup, playing XI, scorer authorization, retry idempotency, corrections, provisional and official results, standings, and public data privacy.');
}
try {await testScorerReconnect(); await run();} finally {rmSync(temp,{recursive:true});}
