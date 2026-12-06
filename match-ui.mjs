export function startMatchUi(downloadCsv) {
  const isPortal = ['/portal','/admin','/scorer','/umpire'].includes(location.pathname);
  const publicPanel = isPortal ? null : document.querySelector('#match-panel');
  const workspace = isPortal ? document.querySelector('#match-workspace') : null;
  const escape = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const overs = n=>Math.floor(n/6)+'.'+n%6;
  const date = n=>new Date(n).toLocaleString('en-LK',{timeZone:'Asia/Colombo',dateStyle:'medium',timeStyle:'short'});
  const options = (rows, selected)=>rows.map(([id,name])=>'<option value="'+escape(id)+'"'+(id===selected?' selected':'')+'>'+escape(name)+'</option>').join('');
  const select = (label,name,rows,selected)=>'<label>'+label+'<select name="'+name+'" required>'+options(rows,selected)+'</select></label>';
  const field = (label,name,type,value='',limits='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+escape(value)+'" '+limits+' required></label>';
  const form = (action,fields,label)=>'<form data-match-action="'+action+'">'+fields+'<div><button>'+label+'</button></div></form>';
  const card = html=>'<article class="card">'+html+'</article>';
  const grid = html=>'<div class="grid">'+html+'</div>';
  const table = (head,rows)=>'<div class="score-table"><table><thead><tr>'+head.map(cell=>'<th scope="col">'+escape(cell)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cell=>'<td>'+escape(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  const request = async (path,body)=>{
    const url=new URL('/api/'+path,location.origin);
    if(location.pathname==='/admin') url.searchParams.set('next','admin');
    if(location.pathname==='/scorer') url.searchParams.set('next','scorer');
    if(location.pathname==='/umpire') url.searchParams.set('next','umpire');
    const response=await fetch(url,body ? {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)} : undefined);
    const data=await response.json();
    if(!response.ok) throw Object.assign(new Error(data.error || 'Request failed.'),{status:response.status});
    return data;
  };
  function summary(match) {
    const score = match.innings.map(i=>'<p><strong>'+escape(i.team)+' '+i.runs+'/'+i.wickets+'</strong>  ·  '+overs(i.balls)+' overs</p>').join('');
    const result=match.superOver ? escape(match.result.winner)+' won the Super Over ('+escape(match.home)+' '+match.superOver.homeRuns+', '+escape(match.away)+' '+match.superOver.awayRuns+')' : match.result ? match.result.kind==='Win' ? escape(match.result.winner)+' won by '+escape(match.result.margin) : escape(match.result.kind) : '';
    return '<span class="tag">'+escape(match.status)+'  ·  '+escape(match.stage)+'</span><h3>'+escape(match.home)+' vs '+escape(match.away)+'</h3><p>'+escape(date(match.starts))+' SLST  ·  '+escape(match.venue)+'</p>'+score+(result?'<p><strong>'+result+'</strong></p>':'');
  }
  function scorecard(match) {
    if (!match.toss && !match.innings.length) return '';
    const superOverLog=match.superOver?.deliveryLog;
    const superOver=superOverLog ? '<h4>Super Over deliveries</h4><p>'+escape(match.home)+': '+escape(superOverLog.home.join(' '))+
      '</p><p>'+escape(match.away)+': '+escape(superOverLog.away.join(' '))+'</p>' : '';
    const toss = match.toss ? '<p>'+escape(match.toss.winner)+' won the toss and chose to '+escape(match.toss.choice.toLowerCase())+'.</p>' : '';
    return toss+superOver+match.innings.map(i=>{
      const batting = table(['Batter','Dismissal','R','B','4s','6s','SR'],i.batting.map(p=>{
        const f=p.figures;
        return f?[p.name,f.out ? f.out.how+(f.out.bowler?'  ·  '+f.out.bowler:''):'Not out',f.runs,f.balls,f.fours,f.sixes,f.balls?(100*f.runs/f.balls).toFixed(2):'-']:[p.name,'Did not bat','-','-','-','-','-'];
      }));
      const bowling=table(['Bowler','Overs','Runs','Wickets','Economy'],i.bowling.map(p=>[p.name,overs(p.balls),p.runs,p.wickets,p.balls?(6*p.runs/p.balls).toFixed(2):'-']));
      return '<div><h4>'+escape(i.team)+' innings</h4>'+batting+'<p>Extras  ·  '+Object.entries(i.extras).map(([k,v])=>({wide:'Wd',noball:'Nb',bye:'B',legbye:'Lb'})[k]+' '+v).join('  ·  ')+'</p>'+bowling+'<details><summary>Ball-by-ball log</summary>'+table(['Delivery','Striker','Bowler','Runs','Extra','Wicket'],i.deliveries.map(d=>[d.number,d.striker,d.bowler,d.runs,d.extra==='none'?'-':d.extra,d.dismissed?d.dismissed+'  ·  '+d.how:'-']))+'</details></div>';
    }).join('');
  }
  if (publicPanel) {
    let active='Fixtures', data, sequence=0;
    let linkedMatch=new URL(location.href).searchParams.get('match');
    let jumped=false;
    const tabs=[...document.querySelectorAll('[data-tab]')];
    const statusTab={Scheduled:'Fixtures',Live:'Live',Provisional:'Live',Official:'Results'};
    function selectTab(tab){
      active=tab;
      for(const button of tabs) button.setAttribute('aria-pressed',String(button.dataset.tab===tab));
    }
    const messages={Fixtures:'No fixtures have been published.',Live:'No matches are live or awaiting approval.',Results:'No official results have been published.'};
    function renderPublic() {
      if (!data) return;
      const open = new Set([...publicPanel.querySelectorAll('details[open][data-scorecard]')].map(e=>e.dataset.scorecard));
      if (active==='Standings') {
        const rules=data.rules;
        const note=rules?'<p>'+(rules.confirmed?'Confirmed rules':'Proposed points and qualification rules')+'  ·  Win '+rules.win+'  ·  Tie '+rules.tie+'  ·  Loss '+rules.loss+'  ·  No result '+rules.noResult+'  ·  '+escape(rules.tieBreak)+(rules.qualifiers?'  ·  '+rules.qualifiers+' playoff places per group':'')+'</p>':'<p>The committee will publish the points and playoff rules here.</p>';
        publicPanel.innerHTML=note+data.standings.map(g=>'<h3>Group '+g.group+'</h3>'+(g.rows.length?table(['#','Team','P','W','L','T','NR','NRR','Pts'],g.rows.map(r=>[r.rank,r.name+(r.qualifies?'  ·  Playoff position':''),r.played,r.wins,r.losses,r.ties,r.noResults,r.netRunRate.toFixed(3),r.points])):'<p>No teams have been assigned.</p>')).join('');
        return;
      }
      const status=active==='Fixtures'?['Scheduled']:active==='Live'?['Live','Provisional']:['Official'];
      const fixtures=data.matches.filter(m=>status.includes(m.status));
      publicPanel.innerHTML=fixtures.length ? grid(fixtures.map(m=>'<article class="card" data-public-match="'+escape(m.id)+'">'+
        summary(m)+(m.innings.length || m.toss?'<details data-scorecard="'+escape(m.id)+'"'+
          (open.has(m.id)||(!jumped && linkedMatch===m.id)?' open':'')+'><summary>Full scorecard</summary>'+scorecard(m)+'</details>':'')+
        '<p><a href="/match-centre.html?match='+encodeURIComponent(m.id)+'#match-centre">Match link</a></p></article>').join('')) :
        '<p>'+messages[active]+'</p>';
      if(linkedMatch && !jumped){
        const match=[...publicPanel.querySelectorAll('[data-public-match]')].find(card=>card.dataset.publicMatch===linkedMatch);
        if(match){jumped=true;match.scrollIntoView({block:'start'});}
      }
    }
    async function refresh() {
      const ticket=++sequence;
      try {
        const current=await request('match-centre');
        if(ticket===sequence) {
          data=current;
          const match=linkedMatch && data.matches.find(match=>match.id===linkedMatch);
          if(match && statusTab[match.status]) selectTab(statusTab[match.status]);
          renderPublic();
        }
      } catch {
        if(ticket===sequence && !data) publicPanel.textContent='Match information is temporarily unavailable.';
      }
    }
    tabs.forEach(button=>button.addEventListener('click',()=>{
      linkedMatch=null;
      selectTab(button.dataset.tab);
      renderPublic();
      refresh();
    }));
    refresh();
    setInterval(()=>{if (!document.hidden && (linkedMatch || active==='Live' || active==='Results' || active==='Standings')) refresh();},10000);
  }
  if (!workspace) return;
  let catalog, match, current='', correction=null, busy=false;
  let pending;
  const storage=location.pathname==='/umpire'?'tdcds-umpire-pending-report':location.pathname==='/scorer'?'tdcds-scorer-pending-score':'tdcds-pending-score';
  try {pending=JSON.parse(sessionStorage.getItem(storage)||'null');} catch {}
  function keep(value) {
    pending=value;
    try {if(value) sessionStorage.setItem(storage,JSON.stringify(value));else sessionStorage.removeItem(storage);} catch {}
  }
  const selector=document.querySelector('#match-select');
  const fixtureDownload=document.querySelector('#download-fixtures');
  const calendarDownload=document.querySelector('#download-fixture-calendar');
  function fixtureCalendar(fixtures,generatedAt) {
    const escapeText=value=>String(value ?? '').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[,;]/g,character=>'\\'+character);
    const stamp=value=>new Date(value).toISOString().replace(/[-:]|\.\d{3}/g,'');
    const encoder=new TextEncoder();
    function fold(line){
      let result='',bytes=0;
      for(const character of line){
        const width=encoder.encode(character).length;
        if(bytes+width>75){result+='\r\n ';bytes=1;}
        result+=character;
        bytes+=width;
      }
      return result;
    }
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TDCDS//Fixtures//EN','CALSCALE:GREGORIAN'];
    for(const match of fixtures){
      lines.push('BEGIN:VEVENT','UID:'+escapeText(match.id)+'@tdcds-cricket.vercel.app','DTSTAMP:'+stamp(generatedAt),
        'DTSTART:'+stamp(match.starts),'SUMMARY:'+escapeText(match.home+' vs '+match.away),
        'LOCATION:'+escapeText(match.venue),'DESCRIPTION:'+escapeText(match.stage+' fixture. Confirm any changes in the TDCDS portal.'),
        'END:VEVENT');
    }
    return [...lines.map(fold),'END:VCALENDAR',''].join('\r\n');
  }

  const fixtureSearch=document.querySelector('#fixture-search');
  const fixtureStatus=document.querySelector('#fixture-status');
  const fixtureStage=document.querySelector('#fixture-stage');
  const fixtureCount=document.querySelector('#fixture-count');
  function filterFixtures(matches,search,status,stage) {
    return matches.filter(match=>(!status || match.status===status) && (!stage || match.stage===stage) &&
      [match.home,match.away,match.venue].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  }
  const visibleFixtures=()=>filterFixtures(catalog?.matches || [],fixtureSearch.value || '',fixtureStatus.value,fixtureStage.value);
  function renderFixtureChoices(){
    const visible=visibleFixtures();
    const selected=catalog?.matches.find(match=>match.id===current);
    const rows=visible.map(m=>[m.id,m.home+' vs '+m.away+' · '+m.status+' · '+date(m.starts)]);
    if(selected && !visible.some(match=>match.id===current)) rows.unshift([selected.id,selected.home+' vs '+selected.away+' · current selection']);
    selector.innerHTML=options([['','Choose a match'],...rows],current);
    fixtureCount.textContent=visible.length===1?'1 matching fixture':visible.length+' matching fixtures';
    fixtureDownload.disabled=!visible.length;
    calendarDownload.disabled=!visible.some(match=>match.status==='Scheduled');
  }
  fixtureSearch.addEventListener('input',renderFixtureChoices);
  fixtureStatus.addEventListener('change',renderFixtureChoices);
  fixtureStage.addEventListener('change',renderFixtureChoices);
  calendarDownload.addEventListener('click',()=>{
    const scheduled=visibleFixtures().filter(match=>match.status==='Scheduled');
    if(!scheduled.length) return;
    const calendar=fixtureCalendar(scheduled,Date.now());
    const url=URL.createObjectURL(new Blob([calendar],{type:'text/calendar;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='tdcds-fixtures.ics';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  fixtureDownload.addEventListener('click',()=>{
    const fixtures=visibleFixtures();
    if(!fixtures.length) return;
    const headers=['Home team','Away team','Date and time (Sri Lanka)','Venue','Stage','Status'];
    const rows=fixtures.map(fixture=>[fixture.home,fixture.away,date(fixture.starts),
      fixture.venue,fixture.stage,fixture.status==='Official'?'Completed':fixture.status]);
    downloadCsv('tdcds-fixtures.csv',[headers,...rows]);
  });
  const controls=document.querySelector('#match-controls');
  const detail=document.querySelector('#match-detail');
  const notice=document.querySelector('#match-notice');
  const actions=document.querySelector('#match-recovery');
  function pendingView() {
    actions.hidden=!pending;
    if(pending) notice.textContent=navigator.onLine
      ? 'A match update is pending. Retry it or discard it to reload the server score.'
      : 'A match update is saved in this tab. The scorer will retry it when the connection returns.';
  }
  async function load() {
    catalog=await request('matches');
    if(!current && pending?.id && catalog.matches.some(m=>m.id===pending.id)) current=pending.id;
    renderFixtureChoices();
    if(catalog.admin) organizer();
    if(current) {
      match=await request('matches?id='+encodeURIComponent(current));
      renderMatch();
    } else {match=null;detail.innerHTML='<p>Choose a fixture to manage or score it.</p>';}
    pendingView();
  }
  function groupFixturePlan(teams,matches) {
    const pairKey=(home,away)=>JSON.stringify([home,away].sort());
    const published=new Set(matches.filter(match=>match.stage==='Group').map(match=>pairKey(match.home,match.away)));
    return ['A','B'].map(group=>{
      const clubs=teams.filter(team=>team.group_name===group);
      const missing=[];
      let scheduled=0;
      for(const [index,home] of clubs.entries()){
        for(const away of clubs.slice(index+1)){
          if(published.has(pairKey(home.name,away.name))) scheduled++;
          else missing.push({home:home.name,away:away.name});
        }
      }
      return {group,missing,scheduled};
    });
  }
  function organizer() {
    const r=catalog.rules||{};
    const teams=[['','Select a team'],...catalog.teams.map(t=>[t.id,t.name+(t.group_name?'  ·  Group '+t.group_name:'')])];
    const points=[['win','Win',2],['tie','Tie',1],['loss','Loss',0],['noResult','No result',1]].map(([name,label,fallback])=>field(label+' points',name,'number',r[name]??fallback,'min="0" max="20"')).join('');
    const suggestions=(catalog.semifinalSuggestions || []).map(pair=>({...pair,label:'Semi-final'}));
    if(catalog.finalSuggestion) suggestions.push({...catalog.finalSuggestion,label:'Final'});
    const pairingButtons=suggestions.length?'<p>Suggested playoff fixtures</p><div class="actions">'+
      suggestions.map((pair,i)=>'<button type="button" class="muted" data-playoff-suggestion="'+i+'">'+
        escape(pair.label)+': '+escape(pair.home)+' vs '+escape(pair.away)+'</button>').join('')+'</div>':'';
    const groups=groupFixturePlan(catalog.teams,catalog.matches);
    const groupPairs=groups.flatMap(item=>item.missing);
    const groupOptions=[['','Choose an unscheduled pairing'],...groupPairs.map((pair,index)=>[String(index),pair.home+' vs '+pair.away])];
    const checklist='<ul>'+groups.map(item=>'<li>Group '+item.group+': '+item.scheduled+' scheduled · '+item.missing.length+' to schedule</li>').join('')+'</ul>';
    const groupPlan=checklist+(groupPairs.length?'<div data-group-planner>'+
      select('Unscheduled group pairing','group-pair',groupOptions,'')+
      '<button type="button" class="muted" data-load-group-pair>Load group pairing</button></div>':'');
    controls.innerHTML='<h3>Committee setup</h3>'+grid(
      card('<h4>Tournament rules</h4>'+form('rules',field('Over-40 age eligibility date','cutoff','date',r.cutoff||'2027-02-27')+points+
        select('Tie-break','tieBreak',['Shared rank','Wins','Net run rate'].map(x=>[x,x]),r.tieBreak)+
        field('Playoff places per group','qualifiers','number',r.qualifiers??0,'min="0" max="8"')+
        '<label class="check"><input type="checkbox" name="confirmed" '+(r.confirmed?'checked':'')+'> Committee has confirmed these rules</label>','Save rules'))+
      card('<h4>Assign to group</h4>'+form('group',select('Approved team','team',teams)+select('Group','group',[['A','A'],['B','B']]),'Save group'))+
      card('<h4>Schedule fixture</h4>'+groupPlan+pairingButtons+form('fixture',select('Home team','home',teams)+select('Away team','away',teams)+
        select('Stage','stage',[['Group','Group'],['Playoff','Playoff']])+field('Start time in Sri Lanka','starts','datetime-local','2027-02-27T09:00',
          'min="2027-02-27T00:00" max="2027-04-04T23:59"')+field('Venue','venue','text','','maxlength="120"')+
        field('Scorer sign-in email','scorer','email','','maxlength="254"'),'Publish fixture')));
    const assignments=catalog.matches.map(match=>[match.home+' vs '+match.away,date(match.starts),
      match.scorer||'Unassigned',match.umpire||'Unassigned',match.umpireReportStatus]);
    controls.insertAdjacentHTML('beforeend',card('<h4>Match officials and reports</h4>'+
      (assignments.length?table(['Fixture','Start (Sri Lanka)','Scorer','Umpire','Umpire report'],assignments):'<p>No fixtures scheduled yet.</p>')));
    const fixture=controls.querySelector('[data-match-action="fixture"]');
    const loadPair=(pair,stage)=>{
      fixture.elements.home.value=catalog.teams.find(team=>team.name===pair.home).id;
      fixture.elements.away.value=catalog.teams.find(team=>team.name===pair.away).id;
      fixture.elements.stage.value=stage;
      fixture.elements.starts.focus();
    };
    const groupPlanner=controls.querySelector('[data-group-planner]');
    if(groupPlanner){
      const choice=groupPlanner.querySelector('select');
      const loadButton=groupPlanner.querySelector('button');
      loadButton.disabled=true;
      choice.onchange=()=>loadButton.disabled=choice.value==='';
      loadButton.onclick=()=>{if(choice.value!=='') loadPair(groupPairs[Number(choice.value)],'Group');};
    }
    for(const button of controls.querySelectorAll('[data-playoff-suggestion]')){
      button.onclick=()=>loadPair(suggestions[Number(button.dataset.playoffSuggestion)],'Playoff');
    }
  }
  function renderMatch() {
    const m=match;
    let html=card(summary(m.score)+scorecard(m.score));
    if (m.status==='Scheduled' && !m.toss) for (const [id,squad] of Object.entries(m.squads)) {
      const chosen = new Set(m.lineups[id].map(p=>p.code));
      const list=squad.map(p=>'<label class="check"><input name="player" type="checkbox" value="'+escape(p.code)+'"'+(chosen.has(p.code)?' checked':'')+'> '+escape(p.name)+(p.over40?'  ·  Over 40':'')+'</label>').join('');
      html+=card('<h3>'+escape(m.names[id])+' playing XI</h3><p>Select 11 players, including four who are over 40 on '+escape(m.cutoff||'the eligibility date set by the committee')+'.</p>'+
        (list?form('lineup','<input type="hidden" name="team" value="'+escape(id)+'">'+list,'Save playing XI'):'<p>No eligible squad records are available. Ask the committee to check your approved registration.</p>'));
    }
    if(m.compliance && m.toss) html+=card('<h3>Over-40 participation</h3>'+Object.entries(m.compliance).map(([id,c])=>'<p>'+escape(m.names[id])+'  ·  '+c.eligible+' in the XI  ·  '+c.participated+' batted or bowled  ·  '+(c.met?'Requirement met':m.status==='Live'?'Requirement pending':'Requirement flagged')+'</p>').join(''));
    if (m.admin && m.status==='Scheduled' && !m.toss) {
      const starts=new Date(Date.parse(m.score.starts)+330*60*1000).toISOString().slice(0,16);
      html+=card('<h3>Reschedule fixture</h3>'+form('reschedule',
        field('Start time in Sri Lanka','starts','datetime-local',starts,'min="2027-02-27T00:00" max="2027-04-04T23:59"')+
        field('Venue','venue','text',m.score.venue,'maxlength="120"'),'Save schedule'));
    }
    if(m.admin) html+=card('<h3>Match umpire</h3>'+
      form('assign-umpire',field('Umpire sign-in email','umpire','email',m.umpire,'maxlength="254"'),'Assign umpire'));
    if(m.canReport) html+=card('<h3>Report to the committee</h3>'+
      form('umpire-report','<label>Match report<textarea name="report" rows="6" maxlength="1500" required>'+
        escape(m.umpireReports?.[0]?.report || '')+'</textarea></label>','Submit match report'));
    if(m.umpireReports?.length) html+=card('<h3>Submitted umpire reports</h3>'+
      m.umpireReports.map(report=>'<p><strong>'+escape(report.email)+'</strong> · '+escape(date(report.submittedAt))+
        '</p><p style="white-space:pre-wrap">'+escape(report.report)+'</p>'+
        (report.reviewedAt?'<p>Reviewed · '+escape(date(report.reviewedAt))+'</p>':'<p>Awaiting committee review.</p>')+
        (m.admin && !report.reviewedAt?form('review-umpire-report','<input type="hidden" name="reportEmail" value="'+
          escape(report.email)+'">','Mark as reviewed'):'')).join(''));
    if (m.admin && m.status!=='Official') html+=card('<h3>Committee actions</h3>'+
      form('assign',field('Assigned scorer sign-in email','scorer','email',m.scorer),'Update scorer')+
      (m.status==='Provisional'?form('approve','<label class="check"><input type="checkbox" name="acknowledge"> Acknowledge any over-40 participation flags</label>','Publish official result')+form('reopen','','Return for corrections'):''));
    if(m.canScore && ['Scheduled','Live'].includes(m.status)) html+=card('<h3>Scorer controls</h3>'+scoreControls(m));
    detail.innerHTML=html;
    detail.querySelector('[data-pick-correction]')?.addEventListener('change',event=>{
      correction=event.target.value===''?null:Number(event.target.value);
      renderMatch();
    });
    const delivery=detail.querySelector('[data-match-action="ball"],[data-match-action="correct"]');
    if (delivery) {
      const update=()=>{delivery.elements.extra.disabled=delivery.elements.kind.value==='none'; delivery.elements.how.disabled=!delivery.elements.dismissed.value;};
      delivery.addEventListener('change',update);
      delivery.querySelectorAll('[data-quick-score]').forEach(button=>button.addEventListener('click',()=>{
        const action=button.dataset.quickScore;
        if(action==='wicket'){delivery.elements.dismissed.focus();return;}
        delivery.elements.dismissed.value='';
        delivery.elements.how.value='';
        delivery.elements.bat.value=/^[0-6]$/.test(action)?action:'0';
        delivery.elements.kind.value=/^[0-6]$/.test(action)?'none':action;
        delivery.elements.extra.value='1';
        update();
        if(delivery.elements.kind.value==='none')delivery.requestSubmit();
        else delivery.elements.extra.focus();
      }));
      update();
    }
  }
  function scoreControls(m) {
    const sides=Object.entries(m.names);
    const innings=m.score.innings;
    const last=innings.at(-1);
    if (!m.toss) return form('toss',select('Toss winner','winner',sides)+select('Decision','choice',[['Bat','Bat'],['Field','Field']]),'Record toss')+form('submit','<input type="hidden" name="noResult" value="true">','Submit as no result');
    let html='';
    const deliveries=m.events.flatMap((e,i)=>e.type==='ball'?[[String(i),'Delivery '+(m.events.slice(0,i+1).filter(x=>x.type==='ball').length)]]:[]);
    if(deliveries.length) html+=select('Correct a delivery','pick',[['','New delivery mode'],...deliveries],correction===null?'':String(correction)).replace('<select ','<select data-pick-correction ');
    if (correction!==null || (last && !last.closed)) {
      const split=m.events.reduce((indexes,e,i)=>e.type==='innings'?[...indexes,i]:indexes,[]);
      const inningsIndex=correction===null ? innings.length-1 : split.findLastIndex(i=>i<correction);
      const batting=innings[inningsIndex].team===m.score.home?m.home:m.away;
      const bowling=batting===m.home?m.away:m.home;
      const optionsFor=id=>m.lineups[id].map(p=>[p.code,p.name]);
      const event=correction===null?{}:m.events[correction];
      const previous=m.events.at(-1);
      const batters=optionsFor(batting);
      const bowlers=optionsFor(bowling);
      const nextOver=last?.balls>0 && last.balls%6===0 && !['wide','noball'].includes(previous?.kind);
      const outs=new Set(m.events.slice(split[inningsIndex]+1).map(e=>e.dismissed).filter(Boolean));
      const available=correction===null?batters.filter(([id])=>!outs.has(id)):batters;
      const p=previous?.type==='ball'?previous:null;
      const a=available.some(([id])=>id===p?.striker)?p.striker:available.find(([id])=>id!==p?.partner)?.[0];
      const b=available.some(([id])=>id===p?.partner&&id!==a)?p.partner:available.find(([id])=>id!==a)?.[0];
      const swap=p && ((p.bat + p.extra - (['wide','noball'].includes(p.kind)?1:0))%2===1)!==Boolean(nextOver);
      const extra=[['none','None'],['wide','Wide'],['noball','No-ball'],['bye','Bye'],['legbye','Leg-bye']];
      const freeHit=correction===null && last?.freeHit;
      const dismissals=freeHit ? ['run out','obstructing the field','hit the ball twice']
        : ['bowled','caught','run out','stumped','hit wicket','obstructing the field','hit the ball twice'];
      if(freeHit) html+='<p class="notice" role="status"><strong>Free hit</strong> · A wide or another no-ball carries it forward.</p>';
      html+=form(correction===null?'ball':'correct',
        (correction===null?'':'<input type="hidden" name="index" value="'+correction+'">')+
        (correction===null?'<fieldset style="border:0;padding:0;margin:0 0 1rem"><legend>Quick scoring</legend><p>Tap a run to save the ball. For extras or wickets, complete the details and save.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(48px,1fr));gap:8px">'+
          [['0','0'],['1','1'],['2','2'],['3','3'],['4','4'],['5','5'],['6','6'],['wide','WD'],['noball','NB'],['bye','B'],['legbye','LB'],['wicket','W']].map(([key,label])=>'<button type="button" style="min-height:48px;padding:.5rem" data-quick-score="'+key+'">'+label+'</button>').join('')+'</div></fieldset>':'')+
        '<div class="score-fields">'+select('Striker','striker',available,event.striker??(swap?b:a))+
        select('Non-striker','partner',available,event.partner??(swap?a:b))+
        select('Bowler','bowler',bowlers,event.bowler??(nextOver?bowlers.find(([id])=>id!==p?.bowler)?.[0]:p?.bowler))+
        select('Bat runs','bat',Array.from({length:13},(_,i)=>[String(i),String(i)]),String(event.bat??0))+
        select('Extra type','kind',extra,event.kind??'none')+
        field('Extra runs','extra','number',event.extra||1,'min="1" max="12"')+
        select('Dismissed batter','dismissed',[['','No wicket'],...available],event.dismissed??'').replace(' required','')+
        select('Dismissal','how',[['','Choose dismissal'],...dismissals.map(x=>[x,x])],event.how??'')+'</div>',
        correction===null?'Save delivery':'Save correction');
    }
    if (!last || (last.closed && innings.length===1)) html+=form('innings','','Start '+(innings.length?'second':'first')+' innings');
    if (innings.length===1 && !last.closed && last.balls>0) html+=form('close','','End first innings early');
    if (m.events.length) html+=form('undo','','Undo last scoring event');
    if (m.canRedo) html+=form('redo','','Redo last undone event');
    if (m.score.stage==='Playoff' && m.score.result?.kind==='Tie') {
      html+=form('submit','<p>Enter the totals from the completed Super Over. If it was tied, record the totals from the deciding Super Over.</p>'+
        field(escape(m.score.home)+' Super Over runs','homeRuns','number','','min="0" step="1"').replace(' required','')+
        field(escape(m.score.away)+' Super Over runs','awayRuns','number','','min="0" step="1"').replace(' required','')+
        '<details><summary>Enter delivery logs instead</summary><p>Enter one token per delivery, separated by spaces. Use 0, 1, 4, W, 1WD, 2NB, 1B or 1LB. For wides and no-balls, enter the total runs from the delivery. Use W for a wicket with no runs.</p>'+
        select('Batted first','batsFirst',[['','Choose team'],['home',m.score.home],['away',m.score.away]]).replace(' required','')+
        field(escape(m.score.home)+' deliveries','homeLog','text','','maxlength="400"').replace(' required','')+
        field(escape(m.score.away)+' deliveries','awayLog','text','','maxlength="400"').replace(' required','')+
        '</details>','Submit provisional result');
    } else if (m.score.result) html+=form('submit','','Submit provisional result');
    else html+=form('submit','<input type="hidden" name="noResult" value="true">','Submit as no result');
    return html;
  }
  selector.addEventListener('change',async()=>{
    current=selector.value; correction=null; detail.textContent='Loading match.';
    try {await load();} catch(error){notice.textContent=error.message;}
  });
  async function save(payload) {
    if (busy) return;
    busy=true;
    if(payload.op) keep(payload);
    notice.textContent='Saving.';
    let stored=false;
    try {
      await request('matches',payload);
      stored=true;
      if(payload.op) keep(null);
      correction=null;
      await load();
      notice.textContent='Saved.';
    } catch (error) {
      if(payload.op && !stored && error.status && error.status < 500) keep(null);
      if(error.status===409) {try {await load();} catch {}}
      notice.textContent=stored?'Saved. Refresh to load the updated match.':error.message;
      if(pending) pendingView();
    } finally {busy=false;actions.hidden=!pending;}
  }
  workspace.addEventListener('submit',event=>{
    const f=event.target;
    if(!f.matches('[data-match-action]')) return;
    event.preventDefault();
    if(busy) return;
    if(pending) return pendingView();
    const formData=new FormData(f);
    const payload=Object.fromEntries(formData);
    payload.action=f.dataset.matchAction;
    if(payload.action==='rules') {
      for(const key of ['win','loss','tie','noResult','qualifiers']) payload[key]=Number(payload[key]);
      payload.confirmed=formData.has('confirmed');
    } else if (!['fixture','group'].includes(payload.action)) {
      payload.id=current;payload.version=match.version;payload.op=crypto.randomUUID();
      if(payload.action==='lineup') payload.players=formData.getAll('player');
      if(['ball','correct'].includes(payload.action)) {
        payload.bat=Number(payload.bat);payload.extra=Number(payload.extra??0);
        if(payload.index!==undefined) payload.index=Number(payload.index);
      }
      if(payload.action==='approve') payload.acknowledge=formData.has('acknowledge');
      if(payload.action==='submit') {
        payload.noResult=payload.noResult==='true';
        if(formData.has('homeRuns')) {
          payload.homeRuns=payload.homeRuns===''?null:Number(payload.homeRuns);
          payload.awayRuns=payload.awayRuns===''?null:Number(payload.awayRuns);
        }
      }
      if(['close','undo'].includes(payload.action) || payload.noResult) {
        if(!confirm(f.querySelector('button').textContent+'?')) return;
      }
    }
    save(payload);
  });
  actions.querySelector('[data-retry]').onclick=()=>{if(pending) save(pending);};
  actions.querySelector('[data-discard]').onclick=async()=>{
    if(busy) return;
    keep(null);correction=null;
    try {await load();notice.textContent='Current match reloaded.';} catch(error){notice.textContent=error.message;}
  };
  const scorerActions=new Set(['toss','innings','ball','correct','undo','redo','close','submit']);
  let reconnecting=false;
  async function resumeScoring(){
    if(reconnecting || busy || !pending || !navigator.onLine || !scorerActions.has(pending.action))return;
    const queued=pending;
    reconnecting=true;
    try{
      const assigned=await request('matches?id='+encodeURIComponent(queued.id));
      if(assigned.canScore && pending===queued && navigator.onLine){
        current=queued.id;
        await save(queued);
      }
    }catch{
      pendingView();
    }finally{reconnecting=false;}
  }
  window.addEventListener('offline',pendingView);
  window.addEventListener('online',resumeScoring);
  load().then(resumeScoring).catch(error=>{
    if(pending)pendingView();else notice.textContent=error.message;
  });
}
