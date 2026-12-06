import { page } from './page.mjs';
import { matchApi } from './matches.mjs';

const reply = (data, status = 200) => Response.json(data, {
  status, headers: {'cache-control': 'no-store', 'x-content-type-options': 'nosniff'}
});
const fail = (message, status = 400) => reply({error: message}, status);
const clean = (value, max) => typeof value === 'string' && value.trim().length <= max ? value.trim() : '';

function decodePlayerPhoto(value) {
  const photo = typeof value==='string' ? value.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/) : null;
  let bytes;
  try { if (photo) bytes=atob(photo[2]); } catch { /* Validation below handles invalid encoding. */ }
  const validPhoto = bytes && bytes.length<=512*1024 && (
    photo[1]==='jpeg' && bytes.startsWith('\xff\xd8\xff') ||
    photo[1]==='png' && bytes.startsWith('\x89PNG\r\n\x1a\n') ||
    photo[1]==='webp' && bytes.startsWith('RIFF') && bytes.slice(8,12)==='WEBP'
  );
  return validPhoto ? {format:photo[1],bytes} : null;
}

export function isAdminEmail(email, allowedEmails = '') {
  const address = email?.trim().toLowerCase();
  return Boolean(address && allowedEmails.split(',').some(value => value.trim().toLowerCase() === address));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const user = request.headers.get('oai-authenticated-user-id');
    const email = (request.headers.get('oai-authenticated-user-email') || '').trim().toLowerCase();
    const admin = Boolean(user && isAdminEmail(email,env.TDCDS_ADMIN_EMAILS));
    if (request.method === 'GET' && ['/', '/portal'].includes(path)) {
      return new Response(page(Boolean(user)), {
        headers: {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin'}
      });
    }
    if (!path.startsWith('/api/')) return new Response('Page not found', {status:404});
    if (!(request.method === 'GET' && ['/api/teams','/api/match-centre','/api/clubs','/api/players'].includes(path)) && !user) return fail('Sign in to continue.', 401);
    const db = env.DB;
    if (!db) return fail('The registration database is temporarily unavailable.', 503);
    const q = (sql, ...args) => db.prepare(sql).bind(...args);
    const all = async (sql, ...args) => (await q(sql, ...args).all()).results;
    const matchContext = {path,method:request.method,url,user,email,admin,role:env.MATCH_ROLE,q,all,reply};
    try {
      if (request.method === 'GET') {
        if (['/api/match-centre','/api/matches'].includes(path)) return await matchApi(matchContext);
        if (path === '/api/teams') return reply(await all("SELECT t.name FROM teams t JOIN entries e ON e.team=t.id WHERE e.state='Approved' ORDER BY t.name"));
        if (path === '/api/clubs') return reply(await all("SELECT name FROM teams WHERE club_status='Approved' ORDER BY name"));
        if (path === '/api/players') {
          if (url.searchParams.has('photo')) {
            const player = clean(url.searchParams.get('photo'),36);
            const club = clean(url.searchParams.get('club'),36);
            if (!player || !club) return fail('Player photo was not found.',404);
            const row = await q(`SELECT d.photo FROM player_registration_details d
              JOIN members m ON m.team=d.team AND m.player=d.player
              WHERE d.team=? AND d.player=? AND m.state='Accepted'`,club,player).first();
            const photo = decodePlayerPhoto(row?.photo);
            if (!photo) return fail('Player photo was not found.',404);
            return new Response(Uint8Array.from(photo.bytes, char=>char.charCodeAt(0)), {
              headers:{'content-type':'image/'+photo.format,'x-content-type-options':'nosniff','cache-control':'no-store'}
            });
          }
          const rows = await all(`SELECT p.name,t.name AS team,d.player AS photo_player,d.team AS photo_club
            FROM members m JOIN players p ON p.id=m.player JOIN teams t ON t.id=m.team
            LEFT JOIN player_registration_details d ON d.team=m.team AND d.player=m.player
            WHERE m.state='Accepted' ORDER BY p.name,t.name`);
          return reply(rows.map(({name,team,photo_player,photo_club})=>({
            name,team,photoUrl:photo_player ? '/api/players?'+new URLSearchParams({photo:photo_player,club:photo_club}) : null
          })));
        }
        if (path === '/api/admin') {
          if (!admin) return fail('Committee access is required.',403);
          const club = clean(url.searchParams.get('club'),36);
          const player = clean(url.searchParams.get('player'),36);
          if (club && player) {
            const record = await q(`SELECT p.name,p.dob,d.nic,d.mobile,d.address,d.photo,d.batting,d.bowling,d.wicketkeeper,d.all_rounder
              FROM members m JOIN players p ON p.id=m.player
              LEFT JOIN player_registration_details d ON d.team=m.team AND d.player=m.player
              WHERE m.team=? AND m.player=?`,club,player).first();
            if (!record) return fail('Player registration was not found.',404);
            const history = await all(`SELECT event,actor,recorded_at FROM player_review_history
              WHERE team=? AND player=? ORDER BY recorded_at DESC,id DESC`,club,player);
            return reply({...record,history});
          }
          if (club) {
            if (!await q('SELECT id FROM teams WHERE id=?',club).first()) return fail('Club was not found.',404);
            const rules = JSON.parse((await q('SELECT settings FROM season_rules WHERE id=1').first())?.settings || 'null');
            const players = await all(`SELECT p.id,p.name,p.dob,m.state,d.wicketkeeper,d.all_rounder
              FROM members m JOIN players p ON p.id=m.player
              LEFT JOIN player_registration_details d ON d.team=m.team AND d.player=m.player
              WHERE m.team=? ORDER BY p.name`,club);
            return reply({cutoff:rules?.cutoff || null,players:players.map(({dob,...player})=>({
              ...player,over40:rules?.cutoffBirth ? dob<rules.cutoffBirth : null
            }))});
          }
          const clubs = await all(`SELECT t.id,t.name,t.club_status,COUNT(CASE WHEN m.state='Accepted' THEN 1 END) AS player_count,
            COUNT(CASE WHEN m.state='Pending' THEN 1 END) AS pending_count
            FROM teams t LEFT JOIN members m ON m.team=t.id GROUP BY t.id,t.name,t.club_status ORDER BY t.name`);
          const entries = await all('SELECT t.id,t.name,e.state,e.paid,e.payment,e.squad FROM entries e JOIN teams t ON t.id=e.team ORDER BY t.name');
          const notices=await all('SELECT id,title,message,published_at FROM club_notices WHERE archived_at IS NULL ORDER BY published_at DESC,id DESC');
          return reply({clubs,entries,notices});
        }
        if (path !== '/api/portal') return fail('Page not found.', 404);
        const teams = await all('SELECT t.*,e.state,e.paid,e.payment FROM teams t LEFT JOIN entries e ON e.team=t.id WHERE t.owner=? ORDER BY t.name', user);
        for (const team of teams) {
          const roster=await all('SELECT p.code,p.name,m.state FROM members m JOIN players p ON p.id=m.player WHERE m.team=? ORDER BY p.name',team.id);
          team.members=roster.map(({name,state})=>({name,state}));
          const approved=roster.filter(player=>player.state==='Accepted');
          if (approved.length>20) team.squadOptions=approved.map(({code,name})=>({code,name}));
        }
        const memberships = await all('SELECT t.id,t.name,m.state FROM members m JOIN teams t ON t.id=m.team WHERE m.player=? ORDER BY t.name', user);
        const notices=await all('SELECT title,message,published_at FROM club_notices WHERE archived_at IS NULL ORDER BY published_at DESC,id DESC');
        return reply({teams,memberships,notices});
      }
      if (request.method !== 'POST') return fail('Method not allowed.', 405);
      if (request.headers.get('origin') !== url.origin || !request.headers.get('content-type')?.startsWith('application/json')) return fail('Request origin could not be verified.', 403);
      const raw = await request.text();
      if (raw.length > (path==='/api/player' ? 710000 : 4096)) return fail('Request is too large.', 413);
      const body = JSON.parse(raw);
      if (!body || typeof body !== 'object') return fail('Invalid request.');
      if (path === '/api/matches') return await matchApi({...matchContext,body});
      const teamId = clean(body.team, 36);
      if (path === '/api/player') {
        const club = await q('SELECT club_status FROM teams WHERE id=? AND owner=?',teamId,user).first();
        if (!club) return fail('You must own this club to register its players.',403);
        if (club.club_status !== 'Approved') return fail('The committee must approve your club before you can register players.',403);
        const name = clean(body.name, 100);
        const dob = clean(body.dob, 10);
        const date = new Date(dob);
        if (name.length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(dob) || !Number.isFinite(+date) || date.toISOString().slice(0,10) !== dob || dob < '1900-01-01' || date > new Date()) return fail('Enter a valid player name and date of birth.');
        const nic = clean(body.nic,20).toUpperCase();
        const mobile = clean(body.mobile,25);
        const address = clean(body.address,300);
        const batting = clean(body.batting,30);
        const bowling = clean(body.bowling,30);
        if (!/^[A-Z0-9]{6,20}$/.test(nic) || !/^\+?[\d ()-]{7,24}$/.test(mobile) || mobile.replace(/\D/g,'').length<7 || !address) {
          return fail('Enter a valid NIC, mobile number and address.');
        }
        if (!["Right-hand bat","Left-hand bat","Not specified"].includes(batting) || !["Does not bowl","Right-arm pace","Left-arm pace","Right-arm off-spin","Right-arm leg-spin","Left-arm orthodox spin","Left-arm wrist spin","Other"].includes(bowling)) {
          return fail('Choose a batting and bowling style.');
        }
        if (!decodePlayerPhoto(body.photo)) return fail('Upload a JPG, PNG or WebP player photo up to 512 KB.');
        const existing = await q(`SELECT p.id,m.state FROM members m JOIN players p ON p.id=m.player
          WHERE m.team=? AND lower(p.name)=lower(?) AND p.dob=?`,teamId,name,dob).first();
        const duplicate = await q(`SELECT player FROM player_registration_details
          WHERE upper(trim(nic))=? AND NOT (team=? AND player=?) LIMIT 1`,
          nic,teamId,existing?.id || '').first();
        if (duplicate) return fail('This NIC is already registered. Contact the committee if you need to correct or transfer a player record.',409);
        if (existing?.state === 'Accepted') return reply({ok:true});
        const playerId = existing?.id || crypto.randomUUID();
        if (!existing) await q('INSERT INTO players(id,code,name,dob) VALUES (?,?,?,?)',playerId,crypto.randomUUID(),name,dob).run();
        await q(`INSERT INTO members(team,player,state) VALUES (?,?,'Pending')
          ON CONFLICT(team,player) DO UPDATE SET state='Pending'`,teamId,playerId).run();
        await q(`INSERT INTO player_registration_details
          (team,player,nic,mobile,address,photo,batting,bowling,wicketkeeper,all_rounder)
          VALUES (?,?,?,?,?,?,?,?,?,?)
          ON CONFLICT(team,player) DO UPDATE SET nic=excluded.nic,mobile=excluded.mobile,
          address=excluded.address,photo=excluded.photo,batting=excluded.batting,bowling=excluded.bowling,
          wicketkeeper=excluded.wicketkeeper,all_rounder=excluded.all_rounder`,
          teamId,playerId,nic,mobile,address,body.photo,batting,bowling,body.wicketkeeper===true?1:0,body.allRounder===true?1:0).run();
        if (!existing || existing.state==='Declined') {
          await q('INSERT INTO player_review_history(id,team,player,event,actor,recorded_at) VALUES (?,?,?,?,?,?)',
            crypto.randomUUID(),teamId,playerId,existing?'Resubmitted':'Submitted',email || user,new Date().toISOString()).run();
        }
      } else if (path === '/api/team') {
        const name = clean(body.name, 100);
        if (name.length < 2) return fail('Enter a team name.');
        const result = await q("INSERT INTO teams (id,owner,name,club_status) VALUES (?,?,?,'Pending') ON CONFLICT DO NOTHING", crypto.randomUUID(),user,name).run();
        if (!result.meta.changes) return fail('That team name is already registered.',409);
      } else if (path === '/api/accept') {
        const result = await q("UPDATE members SET state='Pending' WHERE team=? AND player=? AND state='Invited'",teamId,user).run();
        if (!result.meta.changes) return fail('There is no pending invitation for your account.',404);
      } else if (path === '/api/review') {
        if (!admin) return fail('Committee access is required.',403);
        const state = body.state;
        if (body.kind === 'notice') {
          if (body.intent==='archive') {
            const result=await q('UPDATE club_notices SET archived_at=? WHERE id=? AND archived_at IS NULL',
              new Date().toISOString(),clean(body.notice,36)).run();
            if(!result.meta.changes) return fail('This notice is already archived or unavailable.',409);
          } else if (body.intent==='publish') {
            const title=clean(body.title,120),message=clean(body.message,1200);
            if(!title || !message) return fail('Enter a title and notice message.');
            await q('INSERT INTO club_notices(id,title,message,published_at) VALUES (?,?,?,?)',
              crypto.randomUUID(),title,message,new Date().toISOString()).run();
          } else return fail('Choose a valid notice action.');
          return reply({ok:true});
        }
        if (body.kind === 'transfer') {
          const playerId = clean(body.player,36);
          const destination = clean(body.destination,36);
          if (!playerId || !destination || destination===teamId) return fail('Choose a different destination club.');
          const target = await q("SELECT id FROM teams WHERE id=? AND club_status='Approved'",destination).first();
          if (!target) return fail('Choose an approved destination club.',409);
          const source = await q("SELECT player FROM members WHERE team=? AND player=? AND state='Accepted'",teamId,playerId).first();
          if (!source) return fail('Only an approved player can be transferred.',409);
          const entry = await q("SELECT team FROM entries WHERE team IN (?,?) AND state IN ('Pending','Approved') LIMIT 1",teamId,destination).first();
          if (entry) return fail('A club has a pending or approved tournament entry. Resolve the entry before transferring this player.',409);
          const existing = await q('SELECT state FROM members WHERE team=? AND player=?',destination,playerId).first();
          if (existing && existing.state!=='Transferred') return fail('This player already has a registration at the destination club.',409);
          await q(`INSERT INTO members(team,player,state) VALUES (?,?,'Accepted')
            ON CONFLICT(team,player) DO UPDATE SET state='Accepted'`,destination,playerId).run();
          await q('UPDATE player_registration_details SET team=? WHERE team=? AND player=?',destination,teamId,playerId).run();
          await q("UPDATE members SET state='Transferred' WHERE team=? AND player=?",teamId,playerId).run();
          const recordedAt=new Date().toISOString();
          for (const [club,event] of [[teamId,'Transferred out'],[destination,'Transferred in']]) {
            await q('INSERT INTO player_review_history(id,team,player,event,actor,recorded_at) VALUES (?,?,?,?,?,?)',
              crypto.randomUUID(),club,playerId,event,email || user,recordedAt).run();
          }
          return reply({ok:true});
        }
        if (body.kind === 'player') {
          const playerId = clean(body.player,36);
          if (!['Approved','Declined'].includes(state)) return fail('Choose a valid player decision.');
          const result = await q(`UPDATE members SET state=? WHERE team=? AND player=? AND state='Pending'
            AND EXISTS (SELECT 1 FROM teams WHERE id=? AND club_status='Approved')`,
            state==='Approved'?'Accepted':'Declined',teamId,playerId,teamId).run();
          if (!result.meta.changes) return fail('This player is no longer awaiting approval.',409);
          await q('INSERT INTO player_review_history(id,team,player,event,actor,recorded_at) VALUES (?,?,?,?,?,?)',
            crypto.randomUUID(),teamId,playerId,state,email || user,new Date().toISOString()).run();
          return reply({ok:true});
        }
        if (body.kind === 'club') {
          if (!['Pending','Approved','Declined'].includes(state)) return fail('Choose a valid club decision.');
          const result = await q(`UPDATE teams SET club_status=? WHERE id=? AND
            (?='Approved' OR club_status!='Approved' OR
            (NOT EXISTS (SELECT 1 FROM members WHERE team=?) AND NOT EXISTS (SELECT 1 FROM entries WHERE team=?)))`,
            state,teamId,state,teamId,teamId).run();
          if (!result.meta.changes) return fail('This club is unavailable or already has players or tournament entries.',409);
          return reply({ok:true});
        }
        const paid = body.paid === true ? 1 : 0;
        if (!['Pending','Approved','Declined'].includes(state)) return fail('Choose a valid decision.');
        if (state === 'Approved' && !paid) return fail('Verify the payment before approving the entry.');
        const result = await q(`UPDATE entries SET state=?,paid=? WHERE team=? AND
          (? != 'Approved' OR state='Approved' OR (SELECT count(*) FROM entries WHERE state='Approved') < 16)
          AND (? = 'Approved' OR NOT EXISTS(SELECT 1 FROM matches WHERE home=? OR away=?))`,state,paid,teamId,state,state,teamId,teamId).run();
        if (!result.meta.changes) return fail('The entry is unavailable, has a fixture, or all 16 places have been approved.',409);
        if (state !== 'Approved') await q("DELETE FROM team_groups WHERE team=? AND EXISTS (SELECT 1 FROM entries WHERE team=? AND state!='Approved')",teamId,teamId).run();
      } else if (['/api/invite','/api/enter'].includes(path)) {
        const club = await q('SELECT club_status FROM teams WHERE id=? AND owner=?',teamId,user).first();
        if (!club) return fail('You must manage this team.',403);
        if (club.club_status !== 'Approved') return fail('The committee must approve your club before you can manage its tournament entry.',403);
        if (path === '/api/invite') {
          const code = clean(body.player, 36);
          const player = await q('SELECT id FROM players WHERE code=?',code).first();
          if (!player) return fail('Player code was not found.');
          await q('INSERT INTO members VALUES (?,?,?) ON CONFLICT DO NOTHING',teamId,player.id,player.id===user?'Pending':'Invited').run();
        } else {
          const payment = clean(body.payment,100);
          if (payment.length < 3) return fail('Enter the payment reference supplied by your committee.');
          const approved = await all(`SELECT p.code,p.name,p.dob FROM members m JOIN players p ON p.id=m.player
            WHERE m.team=? AND m.state='Accepted' ORDER BY p.name`,teamId);
          let squad=approved;
          if (body.players!==undefined) {
            if (!Array.isArray(body.players) || body.players.length<11 || body.players.length>20 ||
                new Set(body.players).size!==body.players.length) return fail('Select 11 to 20 different approved players.');
            const selected=new Set(body.players);
            squad=approved.filter(player=>selected.has(player.code));
            if(squad.length!==selected.size) return fail('Choose players from your approved roster.');
          }
          if (squad.length<11) return fail('Register at least 11 players before submitting the club entry.');
          if (squad.length>20) return fail('Select up to 20 players for your tournament squad.');
          const result = await q(`INSERT INTO entries(team,squad,payment) VALUES (?,?,?)
            ON CONFLICT(team) DO UPDATE SET squad=excluded.squad,payment=excluded.payment,state='Pending',paid=0
            WHERE entries.state='Declined'`,teamId,JSON.stringify(squad),payment).run();
          if (!result.meta.changes) return fail('This team already has an active tournament entry.',409);
        }
      } else return fail('Page not found.',404);
      return reply({ok:true});
    } catch (error) {
      if (error instanceof SyntaxError) return fail('Invalid request.');
      return fail('The portal could not complete this request. Please try again.',500);
    }
  }
};
