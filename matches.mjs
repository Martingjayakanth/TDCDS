import {scoreMatch,tableFor,need,CricketError} from './cricket.mjs';

const matchSelect = `SELECT m.*,h.name AS home_name,a.name AS away_name,h.owner AS home_owner,a.owner AS away_owner
  FROM matches m JOIN teams h ON h.id=m.home JOIN teams a ON a.id=m.away`;
const goodDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
async function checkFixtureSlot(q,{id='',home,away,starts,venue,scorer}) {
  const clash=await q(`SELECT id FROM matches WHERE id<>? AND starts=? AND
    (home IN (?,?) OR away IN (?,?) OR lower(trim(venue))=lower(?) OR lower(trim(scorer))=?) LIMIT 1`,
    id,starts,home,away,home,away,venue.trim(),scorer.trim().toLowerCase()).first();
  need(!clash,'A team, venue or scorer already has a fixture at this start time.',409);
}
function fixtureStart(starts) {
  need(typeof starts==='string' && /^2027-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(starts) && goodDate(starts.slice(0,10)) &&
          Number.isFinite(Date.parse(starts+'+05:30')) && starts.slice(0,10)>='2027-02-27' && starts.slice(0,10)<='2027-04-04','Set the fixture between 27 February and 4 April 2027.');
  return new Date(starts+'+05:30').toISOString();
}
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const rulesFor = async q => JSON.parse((await q('SELECT settings FROM season_rules WHERE id=1').first())?.settings || 'null');
const unpack = row => ({...row,state:JSON.parse(row.state)});
const safeLineup = xs => (xs || []).map(({code,name})=>({code,name}));
const signatures = p => JSON.stringify([p.name,p.dob]);

async function approvedSquad(q, all, team) {
  const row = await q("SELECT squad FROM entries WHERE team=? AND state='Approved'",team).first();
  need(row,'An approved entry is required.',403);
  const approved = JSON.parse(row.squad);
  if (approved.every(p=>p.code)) return approved;
  const accepted = await all(`SELECT p.code,p.name,p.dob FROM members m JOIN players p ON p.id=m.player
    WHERE m.team=? AND m.state='Accepted'`,team);
  return approved.flatMap(p=>{
    if (p.code) return [p];
    const matches = accepted.filter(a=>signatures(a)===signatures(p));
    return matches.length === 1 && approved.filter(a=>signatures(a)===signatures(p)).length===1 ? [matches[0]] : [];
  });
}

function compliance(state, score, team) {
  const eligible = (state.lineups?.[team] || []).filter(p=>p.dob < state.cutoff);
  const participated = eligible.filter(p=>score.participation.includes(p.code)).length;
  return {eligible:eligible.length,participated,met:eligible.length>=4 && participated>=2};
}
function superOverInnings(input,target=Infinity) {
  need(typeof input==='string' && input.trim() && input.length<=400,'Enter a delivery log for each team.');
  const deliveries=input.trim().toUpperCase().split(/[\s,]+/);
  let runs=0,balls=0,wickets=0;
  for(const delivery of deliveries) {
    need(balls<6 && wickets<2 && runs<target,'Remove deliveries recorded after the Super Over innings ended.');
    if(delivery==='W') {
      balls++;
      wickets++;
    } else {
      const score=delivery.match(/^(0|[1-9]\d?)(WD|NB|LB|B)?$/);
      need(score && (!score[2] || Number(score[1])>0),'Use runs, W, or an extra such as 1WD, 2NB, 1B or 1LB.');
      runs+=Number(score[1]);
      if(!['WD','NB'].includes(score[2])) balls++;
    }
  }
  need(balls===6 || wickets===2 || runs>=target,'Finish the innings with six legal deliveries, two wickets, or a successful chase.');
  return {runs,deliveries};
}
function publicMatch(match) {
  const {id,home,away,home_name,away_name,starts,venue,stage,status,state} = match;
  const score = scoreMatch(state,home,away);
  const names = new Map(Object.values(state.lineups || {}).flat().map(p=>[p.code,p.name]));
  const side = team=>team===home ? home_name : away_name;
  const innings = score.innings.map(i=>({
    team:side(i.batting),runs:i.runs,wickets:i.wickets,balls:i.balls,extras:i.extras,closed:i.closed,freeHit:!i.closed && Boolean(i.freeHit),
    batting:(state.lineups[i.batting] || []).map(p=>{
      const b = i.bat[p.code];
      return {name:p.name,figures:b ? {...b,out:b.out ? {how:b.out.how,bowler:names.get(b.out.bowler)} : null} : null};
    }),
    bowling:Object.entries(i.bowl).map(([code,b])=>({name:names.get(code),...b})),
    deliveries:i.deliveries.map((d,index)=>({number:index+1,striker:names.get(d.striker),bowler:names.get(d.bowler),runs:d.bat+d.extra,extra:d.kind,dismissed:names.get(d.dismissed),how:d.how}))
  }));
  const superOver=stage==='Playoff' && score.result?.kind==='Tie' ? state.superOver : null;
  const result=superOver ? {kind:'Win',winner:superOver.homeRuns>superOver.awayRuns?home:away,margin:'Super Over'} : score.result;
  return {id,home:home_name,away:away_name,starts,venue,stage,status,innings,superOver:superOver||null,
    toss:state.toss ? {winner:side(state.toss.winner),choice:state.toss.choice} : null,
    result:result ? {...result,winner:result.winner ? side(result.winner) : undefined} : null};
}
function semifinalPreview(standings,matches,rules) {
  if (!rules?.confirmed || rules.qualifiers!==2 || standings.length!==2) return [];
  const seeds=[];
  for (const {rows} of standings) {
    if (rows.length<2 || !rows[0].qualifies || !rows[1].qualifies || rows[0].rank!==1 || rows[1].rank!==2) return [];
    const group=new Set(rows.map(row=>row.name));
    const completed=new Set(matches.filter(match=>match.stage==='Group' && match.status==='Official' &&
      group.has(match.home_name) && group.has(match.away_name) && match.home_name!==match.away_name)
      .map(match=>JSON.stringify([match.home_name,match.away_name].sort())));
    if (completed.size!==rows.length*(rows.length-1)/2) return [];
    seeds.push(rows.slice(0,2).map(row=>row.name));
  }
  return [{home:seeds[0][0],away:seeds[1][1]},{home:seeds[1][0],away:seeds[0][1]}];
}
function tournamentLeaders(matches) {
  const totals = new Map();
  for (const match of matches) {
    if (match.status !== 'Official') continue;
    const score = scoreMatch(match.state, match.home, match.away);
    const lineups = match.state.lineups || {};
    for (const [team, squad] of Object.entries(lineups)) {
      for (const player of squad) {
        const row = totals.get(player.code) || {name:player.name,team:team===match.home?match.home_name:match.away_name,runs:0,wickets:0};
        for (const innings of score.innings) {
          row.runs += innings.bat[player.code]?.runs || 0;
          row.wickets += innings.bowl[player.code]?.wickets || 0;
        }
        totals.set(player.code,row);
      }
    }
  }
  const top = stat => [...totals.values()].filter(row=>row[stat]>0)
    .sort((a,b)=>b[stat]-a[stat] || a.name.localeCompare(b.name)).slice(0,5);
  return {batting:top('runs'),bowling:top('wickets')};
}

const groupTeams = all => all(`SELECT t.id,t.name,g.group_name FROM teams t JOIN entries e ON e.team=t.id
  LEFT JOIN team_groups g ON g.team=t.id WHERE e.state='Approved' ORDER BY t.name`);

export async function matchApi({path,method,url,body,user,email,admin,role,q,all,reply}) {
  try {
    if (method === 'GET' && path === '/api/match-centre') {
      const rules = await rulesFor(q);
      const matches = (await all(matchSelect+' ORDER BY m.starts')).map(unpack);
      const teams = await groupTeams(all);
      const squads = await all(`SELECT t.name AS team, e.squad FROM entries e
        JOIN teams t ON t.id=e.team WHERE e.state='Approved' ORDER BY t.name`);
      const players = squads.flatMap(({team,squad})=>JSON.parse(squad).map(({name})=>({name,team})))
        .sort((a,b)=>a.name.localeCompare(b.name) || a.team.localeCompare(b.team));
      const standings = tableFor(teams,matches,rules);
      return reply({matches:matches.map(publicMatch),standings,players,semifinalPreview:semifinalPreview(standings,matches,rules),leaders:tournamentLeaders(matches),rules:rules ? {
        win:rules.win,loss:rules.loss,tie:rules.tie,noResult:rules.noResult,tieBreak:rules.tieBreak,
        qualifiers:rules.qualifiers,confirmed:rules.confirmed
      } : null});
    }
    if (method === 'GET' && path === '/api/matches') {
      const rules = await rulesFor(q);
      const ownerScope=admin || role==='umpire'?'':role==='scorer'?' WHERE m.scorer=?':role==='club'?
        ' WHERE (h.owner=? OR a.owner=?)':' WHERE (h.owner=? OR a.owner=? OR m.scorer=?)';
      const params=admin || role==='umpire'?[]:role==='scorer'?[email]:role==='club'?[user,user]:[user,user,email];
      if(role==='scorer') need(email,'Use a verified scorer account.',403);
      if(role==='umpire') need(email,'Use a verified umpire account.',403);
      const accessible=await all(matchSelect+ownerScope+' ORDER BY m.starts',...params);
      const rows=role==='umpire'?accessible.filter(row=>unpack(row).state.umpire===email):accessible;
      const id = url.searchParams.get('id');
      if (!id) {
        const teams=admin ? await groupTeams(all) : [];
        const matches=rows.map(row=>{
          const {id,home_name,away_name,starts,status,venue,stage,scorer}=row;
          const fixture={id,home:home_name,away:away_name,starts,status,venue,stage};
          if(!admin) return fixture;
          const {umpire,umpireReports=[]}=unpack(row).state;
          const currentReport=umpireReports.find(report=>report.email===umpire);
          return {...fixture,scorer,umpire,
            umpireReportStatus:currentReport?(currentReport.reviewedAt?'Reviewed':'Awaiting review'):
              umpireReports.length?'Previous umpire reported':umpire?'Awaiting report':'Unassigned'};
        });
        if (!admin) return reply({admin,rules,teams,matches});
        const semifinalPairs=semifinalPreview(tableFor(teams,rows.map(unpack),rules),rows,rules);
        const playoffRows=rows.filter(match=>match.stage==='Playoff');
        const fixturesFor=pair=>playoffRows.filter(match=>
          (match.home_name===pair.home && match.away_name===pair.away) ||
          (match.home_name===pair.away && match.away_name===pair.home));
        const semifinalSuggestions=semifinalPairs.filter(pair=>!fixturesFor(pair).length);
        const winners=semifinalPairs.map(pair=>{
          const fixtures=fixturesFor(pair);
          if(fixtures.length!==1 || fixtures[0].status!=='Official') return null;
          return publicMatch(unpack(fixtures[0])).result?.winner || null;
        });
        const final=winners.length===2 && winners.every(Boolean) && winners[0]!==winners[1]
          ? {home:winners[0],away:winners[1]} : null;
        const finalSuggestion=final && !fixturesFor(final).length ? final : null;
        return reply({admin,rules,teams,matches,semifinalSuggestions,finalSuggestion});
      }
      const row = rows.find(m=>m.id===id);
      need(row,'Match not found.',404);
      const match = unpack(row);
      const {home,away,state,status,version} = match;
      const managed = ['scorer','umpire'].includes(role) ? [] : [home,away].filter(team=>(team===home ? row.home_owner : row.away_owner)===user);
      const canScore = (!role || role==='scorer') && email && email===row.scorer;
      const squads = {};
      if (status==='Scheduled' && !state.toss) for (const team of managed) {
        squads[team] = (await approvedSquad(q,all,team)).map(({code,name,dob})=>({code,name,over40:rules ? dob<rules.cutoffBirth : null}));
      }
      const score = scoreMatch(state,home,away);
      return reply({version,status,home,away,names:{[home]:row.home_name,[away]:row.away_name},managed,
        scorer:admin ? row.scorer : undefined,
        umpire:admin ? state.umpire : undefined,
        umpireReports:admin ? state.umpireReports || [] : role==='umpire' ? (state.umpireReports || []).filter(report=>report.email===email) : undefined,
        canReport:role==='umpire' && email===state.umpire, canScore:Boolean(canScore),admin, cutoff:rules?.cutoff,squads,
        lineups:{[home]:safeLineup(state.lineups?.[home]),[away]:safeLineup(state.lineups?.[away])},
        toss:state.toss,events:canScore ? state.events || [] : [],
        canRedo:Boolean(canScore && status==='Live' && state.undoneEvents?.length),
        score:publicMatch(match), compliance:admin || canScore ? {[home]:compliance(state,score,home),[away]:compliance(state,score,away)} : undefined});
    }
    need(method==='POST','Method not allowed.',405);
    const {action} = body;
    if (['rules','group','fixture'].includes(action)) {
      need(admin,'Committee access is required.',403);
      if (action==='rules') {
        const {cutoff,win,tie,loss,noResult,tieBreak,qualifiers,confirmed} = body;
        need(goodDate(cutoff) && cutoff >= '2026-01-01' && cutoff <= '2027-04-04','Choose an age eligibility date for the season.');
        need([win,tie,loss,noResult].every(n=>Number.isInteger(n)&&n>=0&&n<=20) &&
          Number.isInteger(qualifiers)&&qualifiers>=0&&qualifiers<=8 &&
          ['Shared rank','Wins','Net run rate'].includes(tieBreak) && typeof confirmed==='boolean','Enter valid points and playoff rules.');
        const cutoffBirth = (Number(cutoff.slice(0,4))-40)+cutoff.slice(4);
        need(goodDate(cutoffBirth),'Choose a cutoff other than 29 February.');
        await q(`INSERT INTO season_rules VALUES(1,?) ON CONFLICT(id) DO UPDATE SET settings=excluded.settings`,
          JSON.stringify({cutoff,cutoffBirth,win,tie,loss,noResult,tieBreak,qualifiers,confirmed})).run();
      } else if (action==='group') {
        need(['A','B'].includes(body.group),'Select group A or B.');
        const result = await q(`INSERT INTO team_groups(team,group_name)
          SELECT team,? FROM entries WHERE team=? AND state='Approved'
          AND (SELECT count(*) FROM team_groups WHERE group_name=? AND team<>?) < 8
          AND NOT EXISTS (SELECT 1 FROM matches WHERE stage='Group' AND (home=? OR away=?))
          ON CONFLICT(team) DO UPDATE SET group_name=excluded.group_name`,
          body.group,body.team,body.group,body.team,body.team,body.team).run();
        need(result.meta.changes,'Choose an approved team without group fixtures and a group with space.',409);
      } else {
        const {home,away,starts,stage} = body;
        const venue = typeof body.venue==='string' ? body.venue.trim() : '';
        const scorer = typeof body.scorer==='string' ? body.scorer.trim().toLowerCase() : '';
        need(typeof home==='string' && typeof away==='string' && home!==away && ['Group','Playoff'].includes(stage),'Select two different teams and a stage.');
        const scheduledStart = fixtureStart(starts);
        need(venue.length>0 && venue.length<=120 && scorer.length<=254 && emailPattern.test(scorer),'Enter a venue and scorer email.');
        if (stage==='Group') {
          const existing=await q(`SELECT id FROM matches WHERE stage='Group' AND
            ((home=? AND away=?) OR (home=? AND away=?)) LIMIT 1`,home,away,away,home).first();
          need(!existing,'These teams already have a group fixture. Use Reschedule fixture to change its date, time or venue.',409);
        }
        await checkFixtureSlot(q,{home,away,starts:scheduledStart,venue,scorer});
        const result = await q(`INSERT INTO matches(id,home,away,starts,venue,stage,scorer)
          SELECT ?,?,?,?,?,?,? WHERE (SELECT count(*) FROM entries WHERE team IN (?,?) AND state='Approved')=2
          AND (?='Playoff' OR EXISTS(SELECT 1 FROM team_groups h JOIN team_groups a ON a.group_name=h.group_name WHERE h.team=? AND a.team=?))`,
          crypto.randomUUID(),home,away,scheduledStart,venue,stage,scorer,home,away,stage,home,away).run();
        need(result.meta.changes,'Choose two approved teams in the same group for a group fixture.',409);
      }
      return reply({ok:true});
    }
    need(typeof body.id==='string' && typeof body.op==='string' && /^[a-z0-9-]{16,50}$/.test(body.op) && Number.isInteger(body.version),'Refresh the match before saving.');
    const row = await q(matchSelect+' WHERE m.id=?',body.id).first();
    need(row,'Match not found.',404);
    const {home,away,state} = unpack(row);
    const canScore = (!role || role==='scorer') && email && email===row.scorer;
    let {status,scorer,starts,venue} = row;
    const owner = body.team===home ? row.home_owner : body.team===away ? row.away_owner : null;
    if (action==='umpire-report') need(role==='umpire' && email && email===state.umpire,'Only the assigned umpire can submit a report.',403);
    else if (action==='lineup') need(!['scorer','umpire'].includes(role) && owner===user,'You must manage this team.',403);
    else if (['approve','reopen','assign','reschedule','assign-umpire','review-umpire-report'].includes(action)) need(admin,'Committee access is required.',403);
    else need(canScore,'Only the assigned scorer can record this match.',403);
    const operation = JSON.stringify([user,body.op]);
    if ((state.operations || []).includes(operation)) return reply({ok:true,version:row.version});
    need(row.version===body.version,'The match changed. Refresh and review the latest score before trying again.',409);
    const rules = await rulesFor(q);
    state.lineups ||= {};
    state.events ||= [];
    if (action==='assign-umpire') {
      const umpire=typeof body.umpire==='string'?body.umpire.trim().toLowerCase():'';
      need(umpire.length<=254 && emailPattern.test(umpire),'Enter a valid umpire sign-in email.');
      state.umpire=umpire;
    } else if (action==='review-umpire-report') {
      const report=(state.umpireReports || []).find(item=>item.email===body.reportEmail);
      need(report,'This umpire report is unavailable.',404);
      if(!report.reviewedAt) report.reviewedAt=new Date().toISOString();
    } else if (action==='umpire-report') {
      const report=typeof body.report==='string'?body.report.trim():'';
      need(report.length>0 && report.length<=1500,'Enter a match report of up to 1,500 characters.');
      state.umpireReports=[...(state.umpireReports || []).filter(item=>item.email!==email),
        {email,report,submittedAt:new Date().toISOString()}];
    } else if (action==='reschedule') {
      need(status==='Scheduled' && !state.toss,'A match can only be rescheduled before the toss.',409);
      starts=fixtureStart(body.starts);
      venue=typeof body.venue==='string' ? body.venue.trim() : '';
      need(venue.length>0 && venue.length<=120,'Enter a valid venue.');
      await checkFixtureSlot(q,{id:row.id,home,away,starts,venue,scorer});
    } else if (action==='assign') {
      const value = typeof body.scorer==='string' ? body.scorer.trim().toLowerCase() : '';
      need(value.length<=254 && emailPattern.test(value),'Enter a valid scorer email.');
      need(status!=='Official','An official match is locked.',409);
      if (value!==scorer) await checkFixtureSlot(q,{id:row.id,home,away,starts,venue,scorer:value});
      scorer=value;
    } else if (action==='lineup') {
      need(status==='Scheduled' && !state.toss,'The playing XI is locked after the toss.',409);
      need(rules?.cutoffBirth,'The committee must set the over-40 cutoff before lineups can be submitted.');
      need(Array.isArray(body.players)&&body.players.length===11&&new Set(body.players).size===11,'Select exactly 11 different players.');
      const approved = await approvedSquad(q,all,body.team);
      const players = body.players.map(code=>approved.find(p=>p.code===code));
      need(players.every(Boolean),'Choose players from the approved squad. Older squad entries may require committee reapproval.');
      need(players.filter(p=>p.dob<rules.cutoffBirth).length>=4,'Select at least four players over 40 on the eligibility date.');
      const opponent = body.team===home ? away : home;
      need(!players.some(p=>state.lineups[opponent]?.some(other=>other.code===p.code)),'A player cannot appear in both playing XIs.');
      state.lineups[body.team]=players;
    } else if (action==='approve') {
      need(status==='Provisional','Submit a provisional result before publishing.',409);
      need(rules,'Set the tournament rules before publishing results.');
      const score=scoreMatch(state,home,away);
      need(score.result,'Complete the match before publishing.');
      need(row.stage!=='Playoff' || score.result.kind!=='Tie' || state.superOver,'Record the Super Over before publishing a tied playoff.',409);
      need(score.result.kind==='No result' || [home,away].every(team=>compliance(state,score,team).met) || body.acknowledge===true,
        'Acknowledge the over-40 participation flag before publishing.');
      status='Official';
    } else if (action==='reopen') {
      need(status==='Provisional','Only a provisional result can be returned for corrections.',409);
      delete state.noResult;
      delete state.superOver;
      status=state.toss?'Live':'Scheduled';
    } else if (action==='toss') {
      need(status==='Scheduled' && !state.toss,'The toss is already recorded.',409);
      need([home,away].includes(body.winner) && ['Bat','Field'].includes(body.choice),'Select the toss winner and decision.');
      need(rules?.cutoffBirth && [home,away].every(team=>state.lineups[team]?.length===11 &&
        state.lineups[team].filter(p=>p.dob<rules.cutoffBirth).length>=4),'Both teams need valid playing XIs under the current cutoff.');
      state.toss={winner:body.winner,choice:body.choice};
      state.cutoff=rules.cutoffBirth;
      state.maxOvers=20;
      status='Live';
    } else if (action==='submit') {
      need(['Live','Scheduled'].includes(status),'This result is already submitted.',409);
      const result=scoreMatch(state,home,away).result;
      if(row.stage==='Playoff' && result?.kind==='Tie') {
        let {homeRuns,awayRuns}=body;
        let deliveryLog;
        if (body.homeLog || body.awayLog) {
          need(['home','away'].includes(body.batsFirst),'Select who batted first in the Super Over.');
          const homeFirst=body.batsFirst==='home';
          const first=superOverInnings(homeFirst?body.homeLog:body.awayLog);
          const second=superOverInnings(homeFirst?body.awayLog:body.homeLog,first.runs+1);
          const homeInnings=homeFirst?first:second;
          const awayInnings=homeFirst?second:first;
          homeRuns=homeInnings.runs;
          awayRuns=awayInnings.runs;
          deliveryLog={batsFirst:body.batsFirst,home:homeInnings.deliveries,away:awayInnings.deliveries};
        }
        need([homeRuns,awayRuns].every(runs=>Number.isSafeInteger(runs) && runs>=0) && homeRuns!==awayRuns,
          'Record different Super Over totals before submitting a tied playoff.');
        state.superOver=deliveryLog?{homeRuns,awayRuns,deliveryLog}:{homeRuns,awayRuns};
      } else if (body.noResult===true) state.noResult=true;
      need(result || state.noResult,'Finish both innings or select no result.');
      status='Provisional';
    } else {
      need(status==='Live','The match must be live to edit deliveries.',409);
      if (action==='undo') {
        need(state.events.length,'There are no events to undo.');
        (state.undoneEvents ||= []).push(state.events.pop());
      } else if (action==='redo') {
        need(state.undoneEvents?.length,'There are no events to redo.');
        state.events.push(state.undoneEvents.pop());
      } else if (['innings','close'].includes(action)) {
        state.events.push({type:action});
      } else if (['ball','correct'].includes(action)) {
        const {striker,partner,bowler,bat,extra,kind,dismissed,how} = body;
        need(how!=='lbw','LBW is not permitted in Season 05.');
        const event={type:'ball',striker,partner,bowler,bat,extra,kind,dismissed,how};
        if (action==='ball') state.events.push(event);
        else {
          need(Number.isInteger(body.index) && state.events[body.index]?.type==='ball','Select a delivery to correct.');
          state.events[body.index]=event;
        }
      } else need(false,'Unknown scoring action.');
      if (!['undo','redo'].includes(action)) delete state.undoneEvents;
      scoreMatch(state,home,away);
    }
    state.operations=[...(state.operations || []),operation];
    const result = await q('UPDATE matches SET scorer=?,status=?,state=?,starts=?,venue=?,version=version+1 WHERE id=? AND version=?',
      scorer,status,JSON.stringify(state),starts,venue,row.id,row.version).run();
    need(result.meta.changes,'The match changed before your update was saved. Refresh and retry.',409);
    return reply({ok:true,version:row.version+1});
  } catch (error) {
    if (error instanceof CricketError) return reply({error:error.message},error.status);
    throw error;
  }
}
