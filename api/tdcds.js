import worker, {isAdminEmail} from '../worker.mjs';
import { page } from '../page.mjs';

let pool;

const sqlAdapter = client => ({
  prepare(sql) {
    let index=0;
    const statement = sql.replace(/\?/g, ()=>'$'+(++index));
    return {bind(...args) {
      const execute = ()=>client.query({text:statement,values:args});
      return {
        first:async()=>(await execute()).rows[0],
        all:async()=>({results:(await execute()).rows}),
        run:async()=>({meta:{changes:(await execute()).rowCount}})
      };
    }};
  }
});

const publicActions = ['teams','match-centre','clubs','players'];
const readOnlyActions = new Set([...publicActions,'portal','admin','matches']);
const writeActions = new Set(['player','team','accept','review','invite','enter','matches']);

function html(content,status=200) {
  return new Response(content,{status,headers:{'content-type':'text/html; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'same-origin'}});
}

function authPage(mode, outcome, clubRegistration, adminLogin, status=200, scorerLogin=false, umpireLogin=false) {
  const next = adminLogin ? 'next=admin' : scorerLogin ? 'next=scorer' : umpireLogin ? 'next=umpire' : clubRegistration ? 'next=clubs' : '';
  const query = next ? '?'+next : '';
  const signingUp = !adminLogin && !scorerLogin && !umpireLogin && mode==='signup';
  const label=signingUp?'Create a club account':'Sign in';
  const messages=new Map([
    ['club-access','This account cannot use Club Login.'],
    ['denied','Use an authorized TDCDS admin account to sign in here.'],
    ['scorer-denied','Use the verified account assigned by the committee to a fixture.'],
    ['check','Check your email for a confirmation link, then return here to sign in.'],
    ['error','Sign-in could not be completed. Check your details or verify your email.'],
    ['unavailable','Sign-in is temporarily unavailable.']
  ]);
  return html(page(false,{admin:adminLogin,scorer:scorerLogin,umpire:umpireLogin,signIn:
    '<div class="card login-card"><p>'+(adminLogin?'For authorized TDCDS committee members.':scorerLogin?'For scorers registered and assigned by the committee.':umpireLogin?'For umpires assigned by the committee to submit match reports.':'For club owners registering clubs, players and tournament entries.')+'</p><p role="status">'+(messages.get(outcome)||'')+'</p>'+
    '<form method="post" action="/api/'+(signingUp?'signup':'signin')+query+'">'+
    '<label>Email<input type="email" name="email" autocomplete="username" maxlength="254" required></label>'+
    '<label>Password<input type="password" name="password" autocomplete="'+(signingUp?'new-password':'current-password')+'" minlength="8" maxlength="128" required></label>'+
    '<div><button>'+label+'</button></div></form>'+
    (adminLogin||scorerLogin||umpireLogin?'':'<p><a href="/portal'+(signingUp?query:'?mode=signup'+(next?'&'+next:''))+'">'+(signingUp?'Back to sign in':'Create a club account')+'</a></p>')+'</div>'
  }),status);
}

function finish(response,cookies) {
  const headers=new Headers(response.headers);
  for(const cookie of cookies) headers.append('set-cookie',cookie);
  return new Response(response.body,{status:response.status,headers});
}

const redirect = path => new Response(null,{status:303,headers:{location:path,'cache-control':'private, no-store'}});
const apiError = (message,status) => Response.json({error:message},{status,headers:{'cache-control':'no-store'}});

async function databasePool() {
  if (!pool) {
  const {Pool}=await import('pg');
  const connectionUrl = new URL(process.env.TDCDS_DATABASE_URL);
  connectionUrl.searchParams.delete('sslmode');
  pool ||= new Pool({connectionString:connectionUrl.toString(),ssl:{ca:"-----BEGIN CERTIFICATE-----\nMIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL\nBQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l\ndyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh\nc2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow\nazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD\nYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug\nUm9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW\nQyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q\nDmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2\nGtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi\ncvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4\nO4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt\nNaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX\nuXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt\naUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU\ntVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b\nVW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6\njB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx\nCea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2\nCMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P\no/bKiIz+Fq8=\n-----END CERTIFICATE-----",rejectUnauthorized:true},max:2,connectionTimeoutMillis:5000});
  }
  return pool;
}
async function officialRegistered(user,umpire=false) {
  if(!user?.email_confirmed_at || !user.email || !process.env.TDCDS_DATABASE_URL) return false;
  const connection=await databasePool();
  const result=await connection.query(umpire ? "SELECT 1 FROM tdcds.matches WHERE state::jsonb->>'umpire'=$1 LIMIT 1" : 'SELECT 1 FROM tdcds.matches WHERE scorer=$1 LIMIT 1',[user.email.trim().toLowerCase()]);
  return result.rowCount>0;
}
async function handleRequest(request) {
    const inbound=new URL(request.url);
    const routed=inbound.searchParams.get('__route');
    const pathname=inbound.pathname;
    const visible=pathname==='/'?'home':['/portal','/admin','/scorer','/umpire'].includes(pathname)?pathname.slice(1):
      pathname.startsWith('/api/') && pathname!=='/api/tdcds' ? pathname.slice(5) : routed;
    const route=visible || '';
    const clubRegistration=inbound.searchParams.get('next')==='clubs' ||
      (route==='callback' && (request.headers.get('cookie') || '').split(';').some(cookie=>cookie.trim()==='tdcds_registration=clubs'));
    const adminLogin=route==='admin' ||
      ['signin','signout'].includes(route) && inbound.searchParams.get('next')==='admin';
    const adminSession=adminLogin || route==='review' ||
      route==='matches' && inbound.searchParams.get('next')==='admin';
    const scorerLogin=route==='scorer' ||
      ['signin','signup','signout'].includes(route) && inbound.searchParams.get('next')==='scorer';
    const scorerSession=scorerLogin || route==='matches' && inbound.searchParams.get('next')==='scorer';
    const umpireLogin=route==='umpire' ||
      ['signin','signup','signout'].includes(route) && inbound.searchParams.get('next')==='umpire';
    const umpireSession=umpireLogin || route==='matches' && inbound.searchParams.get('next')==='umpire';
    const adminCookiePrefix='tdcds-erp-', scorerCookiePrefix='tdcds-scorer-', umpireCookiePrefix='tdcds-umpire-';
    const prefix=adminSession?adminCookiePrefix:scorerSession?scorerCookiePrefix:umpireSession?umpireCookiePrefix:'';
    if (route==='signup' && (scorerLogin || umpireLogin)) return apiError('Match official accounts are issued by the committee.',403);
    const afterAuth=adminLogin?'/admin':scorerLogin?'/scorer':umpireLogin?'/umpire':clubRegistration?'/clubs.html':route==='callback'?'/':'/portal';
    const authNotice=notice=>(adminLogin?'/admin':scorerLogin?'/scorer':umpireLogin?'/umpire':'/portal')+'?notice='+notice+(clubRegistration?'&next=clubs':'');
    const clubLoginBlocked = email=>isAdminEmail(email,process.env.TDCDS_CLUB_LOGIN_BLOCKED_EMAILS);
    const canAdmin = user => Boolean(user?.email_confirmed_at && isAdminEmail(user.email,process.env.TDCDS_ADMIN_EMAILS));
    const origin=process.env.TDCDS_PUBLIC_ORIGIN || inbound.origin;
    if (route==='home' && request.method==='GET') return html(page(false));
    const sdk=process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY && !publicActions.includes(route) ? await import('@supabase/ssr') : null;
    const cookies=[];
    const authOptions = {cookies:{
      getAll:()=>sdk.parseCookieHeader(request.headers.get('cookie') || '')
        .filter(({name})=>prefix ? name.startsWith(prefix) : !name.startsWith(adminCookiePrefix) && !name.startsWith(scorerCookiePrefix) && !name.startsWith(umpireCookiePrefix))
        .map(cookie=>prefix?{...cookie,name:cookie.name.slice(prefix.length)}:cookie),
      setAll:values=>{for(const {name,value,options} of values) {
        cookies.push(sdk.serializeCookieHeader(prefix+name,value,{...options,path:'/',httpOnly:true,secure:inbound.protocol==='https:' || origin.startsWith('https:'),sameSite:'lax'}));
      }}
    }};
    const auth = sdk
      ? sdk.createServerClient(process.env.SUPABASE_URL,process.env.SUPABASE_PUBLISHABLE_KEY,authOptions).auth : null;
    if (route==='home' && request.method==='GET') return html(page(false));
    if (route==='callback' && request.method==='GET') {
      const code=inbound.searchParams.get('code');
      const {data,error}=auth && code ? await auth.exchangeCodeForSession(code) : {error:true};
      if(!error && clubLoginBlocked(data.user?.email)) return redirect(authNotice('club-access'));
      cookies.push('tdcds_registration=; Path=/api/callback; Max-Age=0; HttpOnly; SameSite=Lax');
      return finish(redirect(error?authNotice('error'):afterAuth),cookies);
    }
    if (['signin','signup','signout'].includes(route)) {
      if(request.method!=='POST') return apiError('Method not allowed.',405);
      if(request.headers.get('origin')!==origin) return apiError('Request origin could not be verified.',403);
      if(route==='signout') {
        if(!auth) return redirect(authNotice('unavailable'));
        await auth.signOut({scope:'local'});
        return finish(redirect(adminLogin?'/admin':scorerLogin?'/scorer':umpireLogin?'/umpire':'/'),cookies);
      }
      const length=Number(request.headers.get('content-length') || 0);
      if(length>2048) return apiError('Request is too large.',413);
      const fields=new URLSearchParams(await request.text());
      const email=fields.get('email') || '', password=fields.get('password') || '';
      if(!adminSession && !scorerSession && !umpireSession && clubLoginBlocked(email)) return redirect(authNotice('club-access'));
      if(!auth) return redirect(authNotice('unavailable'));
      if(email.length>254 || password.length<8 || password.length>128) return redirect(authNotice('error'));
      const result=route==='signup' ? await auth.signUp({email,password,options:{emailRedirectTo:origin+'/api/callback'}})
        : await auth.signInWithPassword({email,password});
      if(route==='signup' && !result.error && !result.data.session && clubRegistration) {
        const secure=origin.startsWith('https:')?'; Secure':'';
        cookies.push('tdcds_registration=clubs; Path=/api/callback; Max-Age=3600; HttpOnly; SameSite=Lax'+secure);
      }
      if(adminLogin && !result.error && !canAdmin(result.data.user)) return redirect(authNotice('denied'));
      if((scorerLogin || umpireLogin) && !result.error) {
        try {
          if(!await officialRegistered(result.data.user,umpireLogin)) return redirect(authNotice('scorer-denied'));
        } catch {return redirect(authNotice('unavailable'));}
      }
      const destination=result.error?authNotice('error'):result.data.session?afterAuth:authNotice('check');
      return finish(redirect(destination),cookies);
    }
    const isPublic=request.method==='GET' && publicActions.includes(route);
    const isPortal=['portal','admin','scorer','umpire'].includes(route) && (pathname==='/'+route ||
      routed===route && pathname==='/api/tdcds' && inbound.searchParams.get('__page')==='1');
    if(isPortal && request.method!=='GET') return apiError('Method not allowed.',405);
    if(!isPortal && !(request.method==='GET'?readOnlyActions:request.method==='POST'?writeActions:new Set()).has(route)) return apiError('Page not found.',404);
    const user = !isPublic && auth && authOptions.cookies.getAll().length ? (await auth.getUser()).data.user : null;
    if (!adminSession && !scorerSession && !umpireSession && user && clubLoginBlocked(user.email)) {
      await auth.signOut({scope:'local'});
      return finish(isPortal ? redirect(authNotice('club-access')) : apiError('This account cannot use Club Login.',403),cookies);
    }
    if (isPortal) {
      if(!user || adminLogin && !canAdmin(user)) {
        return finish(authPage(inbound.searchParams.get('mode'),user?'denied':inbound.searchParams.get('notice'),clubRegistration,adminLogin,user?403:200,scorerLogin,umpireLogin),cookies);
      }
      if (umpireLogin) {
        try {
          if(!await officialRegistered(user,umpireLogin)) {
            await auth.signOut({scope:'local'});
            return finish(redirect(authNotice('scorer-denied')),cookies);
          }
        } catch {return finish(apiError('Match official access is temporarily unavailable.',503),cookies);}
      }
      const signOut='<form method="post" action="/api/signout'+(adminLogin?'?next=admin':scorerLogin?'?next=scorer':umpireLogin?'?next=umpire':'')+'"><button type="submit">Sign out</button></form>';
      return finish(!adminLogin && !scorerLogin && !umpireLogin && clubRegistration ? redirect('/clubs.html') : html(page(true,{signOut,admin:adminLogin,scorer:scorerLogin,umpire:umpireLogin})),cookies);
    }
    if(!isPublic && !user) return finish(apiError('Sign in to continue.',401),cookies);
    if(adminSession && !canAdmin(user)) return finish(apiError('Committee access is required.',403),cookies);
    if(!process.env.TDCDS_DATABASE_URL) return finish(apiError('The tournament database is temporarily unavailable.',503),cookies);
    if (request.method==='POST' && request.headers.get('origin')!==origin) return apiError('Request origin could not be verified.',403);
    try {
      const client=await databasePool().then(pool=>pool.connect());
      try {
        await client.query('BEGIN');
        await client.query('SET LOCAL search_path TO tdcds');
        if(request.method==='POST') await client.query('SELECT pg_advisory_xact_lock(47201205)');
        const headers=new Headers(request.headers);
        headers.delete('oai-authenticated-user-id');
        headers.delete('oai-authenticated-user-email');
        if(user) {
          headers.set('oai-authenticated-user-id',user.id);
          if(user.email && user.email_confirmed_at) headers.set('oai-authenticated-user-email',user.email);
        }
        const target=new URL('/api/'+route,origin);
        for(const [key,value] of inbound.searchParams) if(!['__route','__page'].includes(key)) target.searchParams.append(key,value);
        const body=request.method==='POST' ? await request.text() : undefined;
        const response=await worker.fetch(new Request(target,{method:request.method,headers,body}),{DB:sqlAdapter(client),TDCDS_ADMIN_EMAILS:adminSession?process.env.TDCDS_ADMIN_EMAILS:undefined,MATCH_ROLE:umpireSession?'umpire':scorerSession?'scorer':adminSession?'admin':'club'});
        await client.query(response.ok?'COMMIT':'ROLLBACK');
        return finish(response,cookies);
      } catch(error) {
        await client.query('ROLLBACK').catch(()=>{});
        throw error;
      } finally {client.release();}
    } catch (error) {
      console.error('TDCDS database connection', error?.code || error?.name);
      return finish(apiError('The tournament database is temporarily unavailable.',503),cookies);
    }
}
export const GET=handleRequest;
export const POST=handleRequest;
