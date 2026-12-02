const dismissalTypes = ['bowled','caught','lbw','run out','stumped','hit wicket','obstructing the field','hit the ball twice'];
export const bowlerWickets = ['bowled','caught','lbw','stumped','hit wicket'];
export const oversLabel = balls => Math.floor(balls / 6) + '.' + (balls % 6);
export class CricketError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
export function need(condition, message, status) {
  if (!condition) throw new CricketError(message, status);
}

export function scoreMatch(state, home, away) {
  const innings = [];
  const participation = new Set();
  let result = null;
  if (!state.toss) return {innings, participation: [], result:state.noResult ? {kind:'No result'} : null};
  const first = state.toss.choice === 'Bat' ? state.toss.winner : state.toss.winner === home ? away : home;
  const sides = [first, first === home ? away : home];
  let active;
  for (const event of state.events || []) {
    if (event.type === 'innings') {
      need(!result && innings.length < 2 && (!active || active.closed), 'Close the current innings before starting the next innings.');
      const batting = sides[innings.length];
      const fielding = sides[1 - innings.length];
      active = {batting, fielding, runs:0, wickets:0, balls:0, extras:{wide:0,noball:0,bye:0,legbye:0}, bat:{}, bowl:{}, deliveries:[], closed:false, freeHit:false};
      innings.push(active);
      continue;
    }
    need(active && !active.closed && !result, 'Start an active innings before recording an event.');
    if (event.type === 'close') {
      need(innings.length === 1 && active.balls >= 1, 'Only the first innings can be closed manually, after at least one legal delivery.');
      active.closed = true;
      continue;
    }
    need(event.type === 'ball', 'Invalid scoring event.');
    const {striker, partner, bowler, bat, extra, kind, dismissed, how} = event;
    const batting = state.lineups[active.batting].map(p=>p.code);
    const fielding = state.lineups[active.fielding].map(p=>p.code);
    need(batting.includes(striker) && batting.includes(partner) && striker !== partner && fielding.includes(bowler), 'Select two different batters and a bowler from the playing XIs.');
    need(!active.bat[striker]?.out && !active.bat[partner]?.out, 'A dismissed player cannot bat again.');
    const previous = active.deliveries.at(-1);
    if (previous) {
      const atCrease = [previous.striker, previous.partner].filter(code=>!active.bat[code]?.out);
      need(atCrease.every(code=>code===striker || code===partner), 'Keep the surviving batters at the crease.');
      const overEnded = active.balls > 0 && active.balls % 6 === 0 && !['wide','noball'].includes(previous.kind);
      need(overEnded ? previous.bowler !== bowler : previous.bowler === bowler, overEnded ? 'Choose a different bowler for the next over.' : 'Keep the same bowler until the over ends.');
    }
    need(Number.isInteger(bat) && bat >= 0 && bat <= 12 && Number.isInteger(extra) && extra >= 0 && extra <= 12, 'Enter valid runs.');
    need(['none','wide','noball','bye','legbye'].includes(kind), 'Choose a valid extra.');
    need(kind === 'none' ? extra === 0 : extra > 0 && (kind === 'noball' || bat === 0), 'Enter valid runs for the selected extra.');
    if (dismissed) {
      need([striker,partner].includes(dismissed) && dismissalTypes.includes(how), 'Choose a batter at the crease and a dismissal.');
      need(how === 'run out' || how === 'obstructing the field' || dismissed === striker, 'This dismissal must apply to the striker.');
      need((kind !== 'noball' && !active.freeHit) || ['run out','obstructing the field','hit the ball twice'].includes(how), 'That dismissal is unavailable on a no-ball or free hit.');
      need(kind !== 'wide' || ['run out','stumped','hit wicket','obstructing the field'].includes(how), 'That dismissal is unavailable on a wide.');
    } else need(!how, 'Select the dismissed batter.');
    const legal = kind !== 'wide' && kind !== 'noball';
    for (const code of [striker,partner]) {
      participation.add(code);
      active.bat[code] ||= {runs:0,balls:0,fours:0,sixes:0,out:null};
    }
    participation.add(bowler);
    active.bowl[bowler] ||= {runs:0,balls:0,wickets:0};
    const batter = active.bat[striker], figures = active.bowl[bowler];
    need(figures.balls < Math.ceil(state.maxOvers/5)*6,'This bowler has completed the maximum number of overs.');
    batter.runs += bat;
    if (kind !== 'wide') batter.balls++;
    if (bat === 4) batter.fours++;
    if (bat === 6) batter.sixes++;
    if (legal) { active.balls++; figures.balls++; }
    active.runs += bat + extra;
    if (kind !== 'none') active.extras[kind] += extra;
    figures.runs += bat + (kind === 'wide' || kind === 'noball' ? extra : 0);
    if (dismissed) {
      active.bat[dismissed].out = {how,bowler:bowlerWickets.includes(how) ? bowler : null};
      active.wickets++;
      if (bowlerWickets.includes(how)) figures.wickets++;
    }
    active.deliveries.push(event);
    if (kind==='noball') active.freeHit=true;
    else if (legal) active.freeHit=false;
    if (active.wickets === 10 || active.balls === state.maxOvers * 6 || (innings.length === 2 && active.runs > innings[0].runs)) active.closed = true;
    if (innings.length === 2 && active.closed) {
      const target = innings[0].runs;
      result = active.runs === target ? {kind:'Tie'} : active.runs > target
        ? {kind:'Win',winner:active.batting,margin:(10-active.wickets)+' wicket(s)'}
        : {kind:'Win',winner:innings[0].batting,margin:(target-active.runs)+' run(s)'};
    }
  }
  if (state.noResult) result = {kind:'No result'};
  return {innings,participation:[...participation],result};
}

export function tableFor(teams, fixtures, rules) {
  const rows = teams.filter(t=>t.group_name).map(t=>({
    id:t.id,name:t.name,group:t.group_name,played:0,wins:0,losses:0,ties:0,noResults:0,points:0,netRunRate:0,
    runsFor:0,ballsFor:0,runsAgainst:0,ballsAgainst:0
  }));
  const index = new Map(rows.map(row=>[row.id,row]));
  for (const match of fixtures) {
    if (match.stage !== 'Group' || match.status !== 'Official') continue;
    const home = index.get(match.home), away = index.get(match.away);
    if (!home || !away || home.group !== away.group) continue;
    const score = scoreMatch(match.state,match.home,match.away);
    for (const row of [home,away]) {
      row.played++;
      const result = score.result;
      if (result.kind === 'No result') { row.noResults++; row.points += rules?.noResult ?? 0; continue; }
      const forInnings = score.innings.find(i=>i.batting === row.id);
      const against = score.innings.find(i=>i.batting !== row.id);
      row.runsFor += forInnings.runs;
      row.ballsFor += forInnings.wickets === 10 ? match.state.maxOvers*6 : forInnings.balls;
      row.runsAgainst += against.runs;
      row.ballsAgainst += against.wickets === 10 ? match.state.maxOvers*6 : against.balls;
      if (result.kind === 'Tie') {row.ties++;row.points += rules?.tie ?? 0;}
      else if (result.winner === row.id) {row.wins++;row.points += rules?.win ?? 0;}
      else {row.losses++;row.points += rules?.loss ?? 0;}
    }
  }
  for (const row of rows) {
    row.netRunRate = row.ballsFor && row.ballsAgainst ? 6*(row.runsFor/row.ballsFor-row.runsAgainst/row.ballsAgainst) : 0;
  }
  const difference = (a,b)=>b.points-a.points || (rules?.tieBreak === 'Wins' ? b.wins-a.wins : rules?.tieBreak === 'Net run rate' ? b.netRunRate-a.netRunRate : 0);
  return ['A','B'].map(group=>{
    const groupRows=rows.filter(r=>r.group===group).sort((a,b)=>difference(a,b)||a.name.localeCompare(b.name));
    const boundary=groupRows[rules?.qualifiers-1], next=groupRows[rules?.qualifiers];
    const cutoffTied=boundary && next && Math.abs(difference(boundary,next))<1e-10;
    let rank = 1;
    return {group,rows:groupRows.map(({id,runsFor,ballsFor,runsAgainst,ballsAgainst,...r},i)=>{
      if (i && Math.abs(difference(groupRows[i-1],r))>=1e-10) rank=i+1;
      return {...r,rank,qualifies:!!(rules?.confirmed && rules.qualifiers && r.played &&
        i<rules.qualifiers && (!cutoffTied || Math.abs(difference(r,boundary))>=1e-10))};
    })};
  });
}
