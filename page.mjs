import { startMatchUi } from './match-ui.mjs';

export function page(signedIn, authUi = {}) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${authUi.admin ? (signedIn?'TDCDS ERP':'TDCDS ERP Login') : authUi.signIn || signedIn ? (authUi.umpire?(signedIn?'Umpire Workspace':'Umpire Login'):authUi.scorer?(signedIn?'Scorer Workspace':'Scorer Login'):(signedIn?'Club Portal':'Club Login')) : 'Trincomalee District Cricket Development Society | Trinco Premier T20'}</title><meta name="description" content="The Trinco Premier T20 Cricket League 2027. Register your club and players, and follow Season 05.">
<style>
.site-links a{white-space:nowrap}.society,.site-links{scroll-margin-top:1rem}#clubs+section{padding-top:0}

.district-hero{background:linear-gradient(130deg,#0c1733 5%,#142851 62%,#243d64);color:#fff;padding:0}
.district-hero .district-layout{min-height:0;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:clamp(1.5rem,5vw,5rem);padding-block:clamp(2.75rem,7vw,6.5rem)}
.district-hero h1{font-size:clamp(2.7rem,7vw,5.3rem);max-width:14ch;margin:.4em 0 .25em}
.district-hero h1 span,.district-hero .meta{color:#ecc66a}
.district-hero p{color:#e3eaf6;max-width:38rem}
.district-hero .button:not(.secondary){background:#ecc66a;color:#101e41}
.district-mark img{display:block;width:clamp(8rem,20vw,14rem);height:auto;border-radius:50%}
#about .grid{margin-top:1.25rem}
@media(max-width:600px){.district-hero .district-layout{grid-template-columns:1fr;gap:1.25rem}.district-mark{grid-row:1}.district-mark img{width:5rem}}

@media(max-width:600px){
  .header .nav{display:flex;flex-direction:column;align-items:stretch;gap:.6rem;padding-block:.75rem}
  .header .links{display:flex;flex-wrap:wrap;justify-content:flex-start;gap:.2rem .6rem;overflow:visible;white-space:normal}
  .header .links a{display:inline-flex;align-items:center;min-height:44px;flex-shrink:0}
  .header .brand{max-width:100%}.header .brand-name{overflow-wrap:anywhere}
  #match-controls button,#match-recovery button{min-height:44px}
  #match-panel{overflow-wrap:anywhere}
}
.player-search{display:grid;gap:.35rem;max-width:27rem;margin-bottom:1rem}
.player-search input{width:100%;min-height:44px;padding:.65rem .8rem;border:1px solid var(--line);border-radius:.5rem}
#player-list .card h3,#player-list .card p{overflow-wrap:anywhere;margin:0}
.player-card-content{display:flex;align-items:center;gap:1rem;min-height:4.5rem}
.player-card-content p{margin-top:.25rem!important}
.player-avatar{width:4.5rem;height:4.5rem;flex:none;display:grid;place-items:center;position:relative;overflow:hidden;border-radius:.6rem;background:#e9f0fb;color:#244a83;font-weight:750}
.player-avatar img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}

:root{--navy:#101e41;--gold:#ecc66a}.header,.footer{background:var(--navy)}.scores-overview .card{border-top:3px solid var(--gold)}.cricket-stats{padding-left:1.3rem}.cricket-stats li{margin:.65rem 0}.cricket-stats span{font-weight:700}

.season-logo{display:block;width:100%;max-width:650px;height:auto;margin:0 0 1.5rem;border-radius:12px}

.brand-name{line-height:1.15;letter-spacing:.015em;max-width:27rem}.brand{max-width:100%}

.crest{display:block;width:48px;height:48px;object-fit:contain;border-radius:50%;flex:none}

[hidden]{display:none!important}
:root{font-family:system-ui,sans-serif;color:#10264c;background:#fffdf7;--ink:#10264c;--field:#173761;--lime:#2459b3;--line:#d4deec}*{box-sizing:border-box}body{margin:0}a{color:inherit}button,input,select{font:inherit}button,.button{padding:.72rem 1.15rem;background:var(--lime);color:#10264c;border:1px solid transparent;border-radius:.35rem;font-weight:750;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}button:hover,.button:hover{filter:brightness(.94)}button:disabled{opacity:.55;cursor:wait}:focus-visible{outline:3px solid #2459b3;outline-offset:3px}.wrap{width:min(1160px,92%);margin:auto}.header{background:#10264c;color:#fff}.nav{min-height:74px;display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;padding:.7rem 0}.brand{display:inline-flex;align-items:center;gap:.7rem;text-decoration:none;font-weight:850;letter-spacing:.06em}.mark{display:grid;place-items:center;border:1px solid #7a93bc;border-radius:.4rem;width:2.5rem;height:2.5rem;color:var(--lime)}.links{display:flex;gap:1.25rem;align-items:center;flex-wrap:wrap}.links a:not(.button){text-decoration:none}.links a:hover{text-decoration:underline}.hero{background:radial-gradient(ellipse at 84% 38%,#294e83 0,#173761 45%,#10264c 100%);color:white;overflow:hidden;position:relative}.hero .wrap{min-height:480px;position:relative;display:grid;align-content:center;padding:3.5rem 0;z-index:1}.hero h1{font-size:clamp(3rem,8vw,7rem);line-height:.92;letter-spacing:-.066em;margin:.45rem 0 1rem;max-width:760px}.hero h1 span{color:var(--lime)}.hero p{max-width:36rem;color:#e7effb}.meta{font-size:.875rem;text-transform:uppercase;letter-spacing:.13em;font-weight:800}.hero .meta{color:var(--lime)}.pitch{position:absolute;width:390px;height:630px;border:2px solid #a9c6f655;border-radius:52%;right:7%;top:-70px;transform:rotate(32deg);box-shadow:0 0 0 46px #aac9ff14,0 0 0 93px #aac9ff10}.pitch:after{content:'';position:absolute;inset:28% 33%;border:2px solid #a9c6f666;background:repeating-linear-gradient(to bottom,transparent 0 34px,#a9c6f655 35px 36px,transparent 37px 56px)}.actions{display:flex;gap:.65rem;flex-wrap:wrap;margin-top:1rem}.secondary{background:transparent;color:inherit;border-color:currentColor}.facts{display:grid;grid-template-columns:repeat(3,1fr);border-bottom:1px solid var(--line)}.facts div{padding:1.1rem .75rem;border-right:1px solid var(--line)}.facts div:last-child{border:0}.facts strong{display:block;font-size:clamp(1.05rem,3vw,1.8rem)}.facts span{color:#40577d}section{padding:2.6rem 0;scroll-margin-top:1rem}h2{font-size:clamp(1.8rem,4vw,2.65rem);letter-spacing:-.04em;margin:0 0 1rem}h3{margin:.2rem 0 .65rem}p{line-height:1.55}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,275px),1fr));gap:1rem}.card,.tabs-content{background:#fff;border:1px solid var(--line);border-radius:.65rem;padding:1.25rem}.tabs{display:flex;flex-wrap:wrap;gap:.4rem;margin-bottom:.6rem}.tabs button{background:#e5edfa}.tabs button[aria-pressed=true]{background:#2459b3;color:white}.tabs-content{min-height:105px}.match{background:#edf3fc}.tag{font-size:.875rem;font-weight:750;color:#40577d}.footer{padding:1.5rem 0;background:#10264c;color:#fff}.footer .wrap{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap}.portal h1{font-size:clamp(2.1rem,5vw,4rem);letter-spacing:-.05em;margin:.4rem 0}.portal section{padding:1.2rem 0}.portal{padding:2rem 0 3rem}.portal form{display:grid;gap:.75rem}.portal label{display:grid;gap:.3rem;font-weight:650}.portal input,.portal select{width:100%;padding:.6rem;border:1px solid #7a8fb0;border-radius:.35rem;background:#fff;color:var(--ink)}.portal input[type=checkbox]{width:auto}.portal .check{display:flex;align-items:center;gap:.5rem}.portal code{overflow-wrap:anywhere;color:#173761}.portal .card{margin-bottom:.5rem}.inline{display:flex;gap:.6rem;flex-wrap:wrap}.inline button{width:auto}.notice{margin:1rem 0;color:#163f7b;font-weight:650}.notice:empty{display:none}small{font-size:.875rem}.list{margin:.5rem 0;padding-left:1.25rem}button.muted{background:#edf3fc}@media(max-width:650px){.nav{gap:.6rem}.links{gap:.65rem;font-size:.9rem}.hero .wrap{min-height:400px}.pitch{right:-130px;opacity:.55}.facts div{padding:.8rem .4rem}.facts span{font-size:.85rem}}
.score-table{overflow:auto;margin:.6rem 0}.score-table table{width:100%;border-collapse:collapse;font-size:.9rem;white-space:nowrap}.score-table th,.score-table td{padding:.5rem .55rem;text-align:left;border-bottom:1px solid var(--line)}.score-table th{background:#edf3fc}.score-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,125px),1fr));gap:.7rem}.score-fields input:disabled,.score-fields select:disabled{background:#edf3fc;color:#536889}.match .grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr))}#match-detail form,#match-detail h3{margin-bottom:1rem}#match-workspace>label{margin:1rem 0}summary{cursor:pointer;font-weight:650}

:root{--ink:#10264c;--line:#d4deec;--lime:#2459b3;--navy:#10264c;color:var(--ink);background:#fffdf7}
.header,.footer{background:#10264c;color:#fff}
.header .brand-name{font-weight:750;line-height:1.25;max-width:26rem}
.button,button{background:#2459b3;color:white;border-color:#2459b3}
.button.secondary,.button.coast-secondary{background:transparent;color:#10264c;border-color:#405f91}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #2459b3;outline-offset:3px}
.coast-hero{padding:0;background:#edf3fc;border-bottom:1px solid #d4deec}
.coast-grid{display:grid;grid-template-columns: minmax(0, .95fr) minmax(0,1.15fr);align-items:center;gap:clamp(1.5rem,4vw,4rem);padding-block:clamp(2rem,5vw,5rem)}
.coast-copy h1{font-family:Georgia,serif;font-size:clamp(3rem,7vw,6.5rem);letter-spacing:-.062em;line-height:.92;margin:.2em 0 .3em;color:#10264c}
.coast-copy>p:not(.coast-kicker){max-width:36rem;font-size:1.1rem;color:#33486c}
.coast-kicker{font-size:.875rem;letter-spacing:.10em;text-transform:uppercase;font-weight:800;color:#2459b3}
.coast-photo{margin:0;background:#10264c;border-radius:1rem;overflow:hidden}
.coast-photo img{display:block;width:100%;height:auto;aspect-ratio:1724/921;object-fit:contain;background:#d4deec}
.coast-photo figcaption{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.6rem;padding:1rem;color:#eaf1fc;font-size:.875rem}
.coast-photo figcaption a{color:inherit}
.coast-sources{font-size:.9rem}
.card{border-color:#d4deec}
.scores-overview .card{border-top-color:#2459b3}
@media(max-width:760px){.coast-grid{grid-template-columns:1fr}.coast-copy h1{font-size:clamp(3rem,12vw,5rem)}}

:root{--ink:#10264c;--line:#d4deec;--lime:#2459b3;--navy:#10264c;color:var(--ink);background:#fffdf7}
.header,.footer{background:#10264c}.coast-hero{background:#fffdf7;border-color:#d4deec}
.coast-copy h1{color:#10264c;font-size:clamp(2.8rem,5.5vw,5.4rem);line-height:.96}
.coast-copy>p:not(.coast-kicker){color:#33486c}.coast-kicker{color:#2459b3}
.button,button{background:#2459b3;border-color:#2459b3;color:white}
.button.secondary,.button.coast-secondary{color:#2459b3;border-color:#2459b3}
.coast-photo{border-left:5px solid #2459b3;background:#10264c}
.coast-photo img{background:#d4deec}
.scores-overview .card{border-top-color:#2459b3}
.quick-links{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;padding-block:1rem}
.quick-links a{display:flex;align-items:center;min-height:3.25rem;padding:.8rem 1rem;border:1px solid #d4deec;border-radius:.55rem;text-decoration:none;font-weight:750}
.quick-links a:hover{border-color:#2459b3;color:#2459b3}
.season-feature{background:#10264c;color:white;padding:1.5rem 0 2rem;border-top:3px solid #e4bb55}
.season-feature h2{margin:.3rem 0;color:white}.season-feature p{margin:.45rem 0}.season-feature .button{margin-top:.5rem}
@media(max-width:600px){.quick-links{grid-template-columns:1fr;gap:.5rem}}

#window-home .coast-photo{position:relative}
#window-home .coast-photo img{aspect-ratio:3/2;object-fit:cover}
#window-home .coast-photo figcaption{position:absolute;bottom:0;right:0;background:#10264ce8;padding:.4rem .7rem}
#window-home .season-feature .wrap{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
#window-home .season-feature h2{font-size:clamp(1.1rem,2.4vw,1.85rem)}
@media(min-width:761px){
 body:has(#window-home){min-height:100svh;display:flex;flex-direction:column}
 #window-home{flex:1;display:grid;align-content:center}
 #window-home .coast-grid{padding-block:clamp(1rem,3vh,2rem)}
 #window-home .coast-copy h1{font-size:clamp(2.4rem,7vh,5rem)}
 #window-home .coast-photo img{max-height:42svh}
 #window-home .season-feature{padding:.8rem 0}
 #window-home .quick-links{padding-block:.7rem}
}

#home-slideshow .slide-controls{position:absolute;top:.6rem;right:.6rem;display:flex;gap:.3rem}
#home-slideshow .slide-controls[hidden]{display:none}
#home-slideshow button{background:#10264c;color:#fff;min-width:44px;min-height:44px;padding:.25rem .6rem}
#home-slideshow figcaption{max-width:100%;flex-wrap:wrap;font-size:.8rem}

.header .crest{width:64px;height:64px}
@media(max-width:600px){.header .crest{width:56px;height:56px}}
.portal .card,.tabs-content{background:#fff}
.login-card{max-width:30rem}
.erp-login{max-width:30rem;margin-inline:auto;padding-top:clamp(2rem,7vh,4.5rem)}
.erp-login .erp-crest{width:clamp(7rem,22vw,9rem);height:auto;margin:0 auto 1rem}
.erp-login h1{text-align:center;font-size:clamp(1.9rem,6vw,2.7rem);margin:0 0 1.25rem}
.erp-login .login-card{padding:clamp(1.25rem,5vw,2rem)}
.erp-login .login-card>:first-child{margin-top:0}
.erp-login .login-card button{width:100%}
.tabs button{color:#10264c}
.tabs button[aria-pressed=true]{color:#fff;background:#2459b3}

.header .nav{display:grid;grid-template-columns:minmax(0,1fr);gap:.65rem;padding:.7rem 0 .55rem}
.header .brand{justify-self:start;gap:1rem}
.header .crest{width:80px;height:80px}
.header .brand-name{max-width:none;line-height:1.2;font-size:clamp(1rem,2vw,1.35rem)}
.header .site-links{display:flex;flex-wrap:wrap;gap:.15rem .35rem;align-items:center;border-top:1px solid #ffffff2e;padding-top:.55rem}
.header .site-links a{display:inline-flex;align-items:center;min-height:44px;padding:.5rem .65rem;border-radius:.45rem;text-decoration:none;white-space:nowrap}
.header .site-links a:not(.button):hover,.header .site-links a:not(.button):focus-visible{background:#ffffff19}
.header .site-links .button{margin-inline-start:auto;padding-inline:1.1rem}
@media(max-width:600px){
 .header .crest{width:64px;height:64px}
 .header .brand{gap:.65rem}
 .header .site-links{gap:.1rem .2rem}
 .header .site-links a{padding-inline:.4rem;font-size:.875rem}
 .header .site-links .button{padding-inline:.75rem}
}

#window-home .coast-hero{position:relative;isolation:isolate;overflow:hidden;background:#10264c}
#window-home .coast-grid{display:flex;align-items:center;min-height:clamp(25rem,58svh,42rem);padding-block:5rem 4.5rem}
#window-home .coast-copy{position:relative;z-index:2;max-width:43rem}
#window-home .coast-copy h1{color:#fff}
#window-home .coast-copy>p:not(.coast-kicker){color:#f1f6ff}
#window-home .coast-kicker{color:#f3cb73}
#window-home .coast-secondary{color:#fff;border-color:#fff;background:#10264c80}
#window-home #home-slideshow{position:absolute;inset:0;border:0;border-radius:0;background:#10264c}
#window-home #home-slideshow img{position:absolute;inset:0;width:100%;height:100%;max-height:none;aspect-ratio:auto;background:#10264c;object-position:center}
#window-home #home-slideshow img[data-fit="contain"]{object-position:right center}
#window-home #home-slideshow::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#08162df5 0%,#08162dbd 42%,#08162d26 100%);pointer-events:none}
#window-home #home-slideshow .slide-controls,#window-home #home-slideshow figcaption{z-index:3}
#window-home #home-slideshow .slide-controls{top:1rem;right:1rem}
#window-home #home-slideshow figcaption{bottom:.75rem;right:1rem;max-width:calc(100% - 2rem);border-radius:.35rem}
@media(max-width:760px){
  #window-home .coast-grid{align-items:flex-end;min-height:clamp(29rem,65svh,37rem);padding-block:4.25rem 4.5rem}
  #window-home #home-slideshow img[data-fit="contain"]{object-position:center}
  #window-home #home-slideshow::after{background:linear-gradient(0deg,#08162df5 5%,#08162dc9 48%,#08162d26 100%)}
}

#window-home{align-content:start;background:#f3f6fb}
#window-home .coast-grid{min-height:clamp(24rem,51svh,38rem);padding-block:3.5rem 5rem}
#window-home .coast-copy h1{font-size:clamp(2.6rem,5.3vw,5rem);line-height:1.02;letter-spacing:-.045em}
#window-home .coast-copy>p:not(.coast-kicker){max-width:29rem}
#window-home #home-slideshow::after{background:linear-gradient(90deg,#08162df8 0%,#08162de8 27%,#08162d78 58%,#08162d08 100%)}
#window-home #home-slideshow .slide-controls,#window-home #home-slideshow figcaption{top:auto;bottom:1rem}
#window-home #home-slideshow .slide-controls{right:max(4%,calc((100% - 1160px)/2))}
#window-home #home-slideshow figcaption{right:auto;left:max(4%,calc((100% - 1160px)/2));max-width:calc(92% - 10rem);background:#10264cbf}
#window-home #home-slideshow button{border:1px solid #ffffff66;border-radius:.5rem}
#window-home .season-feature{padding:1.15rem 0;background:#142e56}
#window-home .season-feature .wrap>div>p:first-child{color:#f3cb73;letter-spacing:.1em;font-size:.78rem;font-weight:800}
#window-home .season-feature .button{margin:0;color:white;border-color:#ffffff50}
#window-home .quick-links{padding-block:1rem}
#window-home .quick-links a{background:#fff;justify-content:space-between}
#window-home .quick-links a::after{content:"→";color:#2459b3}
@media(max-width:760px){
  #window-home .coast-grid{min-height:clamp(27rem,64svh,34rem);padding-block:2rem 5.5rem}
  #window-home #home-slideshow::after{background:linear-gradient(0deg,#08162dfa 12%,#08162de0 43%,#08162d16 100%)}
}

body:has(#window-home){--home-gutter:clamp(1rem,3vw,4rem)}
body:has(#window-home) .header .wrap,#window-home .wrap{width:calc(100% - 2 * var(--home-gutter));max-width:none}
#window-home #home-slideshow .slide-controls{right:var(--home-gutter)}
#window-home #home-slideshow figcaption{left:var(--home-gutter);max-width:calc(100% - 2 * var(--home-gutter) - 10rem)}

body:has(#public){--public-gutter:clamp(1rem,3vw,4rem)}
body:has(#public) .header .wrap,body:has(#public) .footer .wrap,#public.wrap,#public .wrap{width:calc(100% - 2 * var(--public-gutter));max-width:none}

/* Shared alignment for the public pages and portal. */
body{min-height:100vh;display:flex;flex-direction:column}
.footer{margin-top:auto}
.header .site-links a[aria-current="page"]{text-decoration:underline;text-underline-offset:.35em}
#public > .page-heading{padding-top:2rem;padding-bottom:0}
#public > .page-heading h1,#public > section > h1{margin:0 0 .75rem;line-height:1.15;font-size:clamp(1.85rem,5vw,3rem);overflow-wrap:anywhere}
.grid > *, .score-fields > *{min-width:0}
.grid .card{overflow-wrap:anywhere}
a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #bd8224;outline-offset:3px}
@media(max-width:760px){
  .header .nav{flex-wrap:wrap;gap:.45rem}
  .header .site-links{width:100%;flex-wrap:wrap;justify-content:flex-start}
  .tabs{flex-wrap:wrap}
}

.season-entry{margin-bottom:.75rem;padding:0}
.season-entry > summary{cursor:pointer;padding:1rem;font-weight:750}
.season-entry > summary span{margin-left:.45rem;font-weight:500}
.season-entry[open] > summary{border-bottom:1px solid var(--line)}
.season-entry-body{padding:1rem}
.season-event-grid,.season-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:1rem}
.season-event-grid h3{margin-top:0}
.season-gallery figure{margin:0;max-width:28rem}
.season-gallery img{display:block;width:100%;aspect-ratio:4/3;object-fit:contain;background:#edf3fc;border-radius:.35rem}
.season-gallery figcaption{position:static;background:none;color:inherit;padding:.35rem 0}
.season-gallery a{display:block}
summary:focus-visible{outline:3px solid #bd8224;outline-offset:3px}

.header .site-links{position:relative;z-index:5}
.tournament-menu{position:relative}
.tournament-menu > summary{display:flex;align-items:center;gap:.5rem;min-height:44px;padding:.5rem .65rem;border-radius:.45rem;cursor:pointer;white-space:nowrap;list-style:none}
.tournament-menu > summary::-webkit-details-marker{display:none}
.tournament-menu > summary::after{content:"";width:.45rem;height:.45rem;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-2px) rotate(45deg);opacity:.8}
.tournament-menu[open] > summary::after{transform:translateY(2px) rotate(225deg)}
.tournament-menu[open] > summary,.tournament-menu > summary:hover,.tournament-menu:has([aria-current="page"]) > summary{background:#ffffff19}
.tournament-menu-list{position:absolute;top:calc(100% + .4rem);left:0;min-width:15rem;margin:0;padding:.35rem;list-style:none;border:1px solid var(--line);border-radius:.75rem;background:#fff;color:#10264c;box-shadow:0 .85rem 2rem #08162d40}
.header .tournament-menu-list a{display:flex;width:100%;justify-content:space-between;gap:1.25rem}
.header .site-links .tournament-menu-list a:hover,.header .site-links .tournament-menu-list a:focus-visible{background:#edf3fc}
.tournament-menu-list span{color:#47617f}
.season-entry{scroll-margin-top:1rem}
.season-entry:target{border-color:#2459b3}
@media(max-width:600px){
  .tournament-menu{position:static}
  .tournament-menu > summary{padding-inline:.4rem;font-size:.875rem}
  .tournament-menu-list{top:100%;width:min(100%,18rem);min-width:0}
}

.club-page-grid,.player-filters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;align-items:start}
.club-signup-card{border-top:3px solid #2459b3}
.club-actions{align-items:center;flex-wrap:wrap}
.club-signup-card .notice:empty{display:none}
.player-filters{grid-template-columns:minmax(0,2fr) minmax(0,1fr);max-width:45rem}
.player-filters label{max-width:none}
.roster-card,.roster-card form{min-width:0}
.roster-heading{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:.35rem .85rem}
.roster-heading h3,.roster-entry h4{margin:0}
.roster-heading span,.roster-list span{color:#47617f;font-size:.875rem}
.roster-details{margin:.8rem 0;padding:.65rem .8rem;border:1px solid var(--line);border-radius:.45rem}
.roster-details summary{cursor:pointer;font-weight:700}
.roster-list{padding-inline-start:1.25rem;margin-bottom:0}
.roster-entry{border-top:1px solid var(--line);margin-top:1rem;padding-top:1rem}
@media(max-width:620px){.club-page-grid,.player-filters{grid-template-columns:1fr}}
.roster-card fieldset{min-width:0;border:1px solid var(--line);border-radius:.55rem;margin:0 0 .85rem;padding:.8rem}
.roster-card legend{padding:0 .3rem;font-weight:700}
.registration-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem}
.registration-fields label{min-width:0;margin:0}
.registration-wide{grid-column:1/-1}
.registration-fields textarea{display:block;width:100%;font:inherit;padding:.55rem;border:1px solid var(--line);border-radius:.35rem;resize:vertical}
.registration-fields small{display:block;color:#47617f;font-weight:400}
.registration-fields input[type="file"]{width:100%;max-width:100%}
@media(max-width:650px){.registration-fields{grid-template-columns:1fr}}

.admin-club summary,.admin-player summary{cursor:pointer}
.admin-club .admin-detail-body,.admin-player .admin-detail-body{padding-top:.5rem}
.admin-player{padding:.5rem 0;border-top:1px solid var(--line)}
.admin-player-photo{display:block;width:6rem;height:6rem;object-fit:cover;border-radius:.45rem}
.admin-detail-body dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:.35rem .8rem}
.admin-detail-body dt{font-weight:700}
.admin-detail-body dd{margin:0;overflow-wrap:anywhere}
.admin-entry[hidden]{display:none}

#portal.erp-dashboard{width:100%;max-width:none;margin:0;padding:0;min-height:100vh;display:grid;grid-template-columns:16rem minmax(0,1fr);background:#f2f5fa}
#portal.erp-dashboard[hidden],.erp-dashboard [hidden]{display:none!important}
.erp-sidebar{background:#10264c;color:#fff;position:sticky;top:0;height:100vh;display:flex;flex-direction:column;gap:1.4rem;padding:1.2rem}
.erp-brand{display:flex;align-items:center;gap:.7rem;font-size:1.05rem}
.erp-brand .crest{width:2.6rem;height:2.6rem;background:#fff}
.erp-nav{display:flex;flex-direction:column;gap:.35rem}
.erp-nav a{display:flex;align-items:center;min-height:44px;padding:.55rem .75rem;border-radius:.5rem;text-decoration:none;color:#e3ebfa;font-size:.92rem}
.erp-nav a:hover,.erp-nav a[aria-current]{background:#25477d;color:#fff}
.erp-nav a[aria-current]{font-weight:750}
.erp-main{min-width:0;padding:0 clamp(1rem,3vw,3rem) 2rem}
.erp-topbar{display:flex;justify-content:space-between;align-items:center;gap:1rem;min-height:4.5rem;border-bottom:1px solid #d8e2f1}
.erp-topbar h1{font-family:inherit;font-size:clamp(1.2rem,3vw,1.7rem);margin:0}
.erp-topbar form,.erp-topbar form button{margin:0}
.erp-dashboard [data-erp-panel]{padding:1.4rem 0}
.erp-dashboard [data-erp-panel] > h2{font-family:inherit;font-size:clamp(1.4rem,3vw,2rem);margin:0 0 1rem}
.erp-dashboard .notice:empty{display:none}
.erp-dashboard #match-workspace{padding:0}
.erp-dashboard #match-controls > h3{display:none}
.erp-dashboard #match-controls .grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));align-items:start}
.erp-dashboard #match-controls .card h4{margin-top:0}
.erp-dashboard .erp-fixture{max-width:36rem}
.erp-dashboard .card{box-shadow:0 1px 2px #1224480d}
.erp-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:1rem}
.erp-metric{display:flex;flex-direction:column;gap:.35rem;text-decoration:none;min-height:7rem}
.erp-metric:hover{border-color:#2459b3}
.erp-metric span{color:#47617f}
.erp-metric strong{font-size:2rem;font-variant-numeric:tabular-nums}
@media(max-width:800px){
  #portal.erp-dashboard{grid-template-columns:minmax(0,1fr)}
  .erp-sidebar{position:static;height:auto;gap:.5rem;padding:.65rem 1rem}
  .erp-nav{flex-direction:row;overflow-x:auto;padding-bottom:.2rem}
  .erp-nav a{white-space:nowrap}
  .erp-topbar{min-height:3.65rem}
}

.club-notice-message{white-space:pre-wrap;overflow-wrap:anywhere}
#notices textarea{display:block;width:100%;font:inherit;padding:.6rem;border:1px solid var(--line);border-radius:.4rem;resize:vertical}
.header .login-menu > summary{background:#2459b3;color:#fff;font-weight:700;padding-inline:.85rem}
.login-menu > .tournament-menu-list{left:auto;right:0}
</style></head><body>
${authUi.admin ? '' : `<header class="header"><div class="wrap nav"><a class="brand" href="/" aria-label="Trincomalee District Cricket Development Society home"><img class="crest" src="/tdcds-crest.jpg" alt="" width="80" height="80"><span class="brand-name">Trincomalee District Cricket Development Society</span></a><nav class="links site-links" aria-label="Main navigation"><a href="/">Home</a><a href="/about.html">About</a><details class="tournament-menu">
  <summary>Tournaments</summary>
  <ul class="tournament-menu-list">
    <li><a href="/tournaments.html">Tournament overview</a></li>
      <li><a href="/tournament-2027.html"><strong>Season 05</strong><span>2027</span></a></li>
      <li><a href="/tournament-2026.html"><strong>Season 04</strong><span>2026</span></a></li>
      <li><a href="/tournament-2025.html"><strong>Season 03</strong><span>2025</span></a></li>
      <li><a href="/tournament-2024.html"><strong>Season 02</strong><span>2024</span></a></li>
      <li><a href="/tournament-2023.html"><strong>Season 01</strong><span>2023</span></a></li>
  </ul>
</details><a href="/clubs.html">Registered Clubs</a><a href="/players.html">Players</a><a href="/opportunities.html">Opportunities</a><a href="/match-centre.html#match-centre">Online Scores</a><a href="/contact.html">Contact</a><details class="tournament-menu login-menu">
  <summary>Login</summary>
  <ul class="tournament-menu-list">
    <li><a href="/portal">Club Login</a></li>
    <li><a href="/scorer">Scorer Login</a></li>
    <li><a href="/umpire">Umpire Login</a></li>
  </ul>
</details></nav></div></header>
<main id="public"><div id="home"></div>
<section class="coast-hero"><div class="wrap coast-grid"><div class="coast-copy"><p class="coast-kicker">TRINCOMALEE DISTRICT · EASTERN PROVINCE</p><h1>Trincomalee cricket<br>starts here.</h1><p>Follow local teams, find upcoming fixtures and catch the latest match results.</p><div class="actions"><a class="button" href="/match-centre.html#match-centre">Online Scores</a><a class="button coast-secondary" href="/tournament-2027.html">Season 05</a></div></div><figure class="coast-photo" id="home-slideshow" aria-label="TDCDS photo slideshow"><img src="/season-05-logo.webp" alt="Trinco Premier T20 Cricket League 2027 Season 05 artwork" width="1600" height="901" fetchpriority="high" data-fit="contain" style="object-fit:contain"><figcaption><span data-slide-caption>Trinco Premier T20 Cricket League · Season 05</span> <a data-slide-credit hidden>Photo credit</a> <a data-slide-license hidden>License</a></figcaption><div class="slide-controls" hidden><button type="button" data-slide-prev aria-label="Previous photo">‹</button><button type="button" data-slide-toggle>Pause</button><button type="button" data-slide-next aria-label="Next photo">›</button></div></figure></div></section><aside class="season-feature"><div class="wrap"><p>FEATURED TOURNAMENT · SEASON 05</p><h2>Trinco Premier T20 Cricket League 2027</h2><p>27 February – 4 April 2027</p><a class="button" href="/tournament-2027.html">View Season 05</a></div></aside><nav class="wrap quick-links" aria-label="Cricket quick links"><a href="/match-centre.html#match-centre">Fixtures &amp; Results</a><a href="/clubs.html">Registered Clubs</a><a href="/match-centre.html#rankings">Player Rankings</a></nav>
<div class="wrap facts"><div><strong>16 teams</strong><span>Tournament capacity</span></div><div><strong>2 groups</strong><span>Group stage</span></div><div><strong>LKR 20,000</strong><span>Team entry fee</span></div></div>
<section class="wrap scores-overview" aria-labelledby="score-overview-title"><h2 id="score-overview-title">Matchday</h2><div class="grid" id="score-overview" aria-live="polite"><p>Loading fixtures and scores.</p></div></section><section class="wrap" id="about"><div class="coast-kicker">CRICKET &amp; COMMUNITY</div><h2>About Us</h2><p>Trincomalee is on Sri Lanka’s eastern coast, around a natural harbour. Fort Frederick, Koneswaram Temple and nearby Nilaveli are part of the district’s coastal identity. In Sri Lanka Cricket’s development structure, Trincomalee sits within the Eastern Province alongside Batticaloa and Ampara.</p><p>TDCDS brings the local game together here, with fixtures, team entries, player squads and official scorecards.</p><p class="coast-sources"><a href="https://www.srilanka.travel/ArrivebyaCruise/trinco-port.php">Explore Trincomalee with Sri Lanka Tourism</a> · <a href="https://srilankacricket.lk/national-development-plan/">Sri Lanka Cricket’s district structure</a></p><h3>Our objectives</h3><p>The Trincomalee District Cricket Development Society works to develop cricket across the district.</p><ul class="list"><li><strong>Grassroots and talent development</strong>. Identify, nurture, and develop cricket talent from a young age through grassroots programmes and opportunities to progress.</li><li><strong>Cricket facilities</strong>. Support the improvement of cricket grounds, practice facilities, equipment, and related infrastructure across Trincomalee District.</li><li><strong>Training and capacity building</strong>. Organise cricket-specific training for coaches and officials and help local clubs strengthen their ability to develop the game.</li><li><strong>Competitions and tournaments</strong>. Organise and support local cricket competitions that give players and teams regular opportunities to compete.</li><li><strong>Community engagement</strong>. Bring communities together through cricket and encourage wider participation through local outreach.</li><li><strong>Sports culture and fair play</strong>. Promote cricket, good sportsmanship, respect, and fair play on and off the field.</li><li><strong>Collaboration</strong>. Work with cricket clubs, associations, and other cricket organisations to support the development of the game.</li><li><strong>Sustainability and evaluation</strong>. Plan for the long-term continuity of cricket programmes, monitor their progress, and use the findings to improve future activities.</li></ul><p>TDCDS training is specific to cricket. The Society does not provide primary or secondary education.</p></section><section class="wrap society" aria-labelledby="society-title"><h2 id="society-title">The Society</h2><div class="grid"><article class="card" id="committee"><h3>Management Committee</h3><p>Committee names and appointments will be published when confirmed.</p></article><article class="card" id="vision"><h3>Vision</h3><p>A Trincomalee District where cricket thrives in every community and people of all ages and backgrounds have the chance to play, improve and represent their clubs.</p></article><article class="card" id="mission"><h3>Mission</h3><p>Strengthen local clubs, help players develop their skills, and organise fair, well-run competitions. Keep fixtures, live scores and official results easy to find so the whole community can follow the game.</p></article><article class="card" id="why"><h3>Why We Exist</h3><p>Cricket brings Trincomalee together. TDCDS gives players, clubs and supporters a place to connect, celebrate local talent and get involved. From a young player’s first match to a district final, we want more people to feel part of the game.</p></article></div></section><section class="wrap" id="tournaments">
  <h2>Tournaments</h2>
  <h3>Trinco Premier T20 Cricket League</h3>
  <details class="card season-entry" id="season-05">
    <summary>Season 05 <span>2027 · Featured tournament</span></summary>
    <div class="season-entry-body">
      <p>The tournament runs from 27 February to 4 April 2027.</p>
      <div class="season-event-grid">
        <div><h3>Opening</h3><p>Opening programme, time and venue will be announced.</p></div>
        <div><h3>Final</h3><p>Final match details will appear in the Season 05 fixtures once confirmed.</p></div>
      </div>
      <p><a href="#season">View Season 05 details</a> · <a href="/match-centre.html#playoffs">View playoffs</a></p>
    </div>
  </details>
  <details class="card season-entry" id="season-04">
    <summary>Season 04 <span>2026</span></summary>
    <div class="season-entry-body">
      <div class="season-event-grid">
        <div><h3>Opening</h3><p>Opening date, venue and programme are pending publication.</p></div>
        <div><h3>Final</h3><p>Final date, teams and result are pending publication.</p></div>
      </div>
      <p>Event photos are pending publication.</p>
    </div>
  </details>
  <details class="card season-entry" id="season-03">
    <summary>Season 03 <span>2025</span></summary>
    <div class="season-entry-body">
      <div class="season-event-grid">
        <div><h3>Opening</h3><p>Opening date, venue and programme are pending publication.</p></div>
        <div><h3>Final</h3><p>Final date, teams and result are pending publication.</p></div>
      </div>
      <p>Event photos are pending publication.</p>
    </div>
  </details>
  <details class="card season-entry" id="season-02">
    <summary>Season 02 <span>2024</span></summary>
    <div class="season-entry-body">
      <div class="season-event-grid">
        <div><h3>Opening</h3><p>Opening date, venue and programme are pending publication.</p></div>
        <div><h3>Final</h3><p>Final date, teams and result are pending publication.</p>
          <div class="season-gallery"><figure><a href="/home-slides/season-02-final-medallion.webp"><img src="/home-slides/season-02-final-medallion.webp" alt="TS40 medallion from the 2024 Season 02 final" loading="lazy" decoding="async"></a><figcaption>Season 02 final medallion</figcaption></figure></div></div>
      </div>
      <h3>Event photos</h3>
      <div class="season-gallery">
        <figure><a href="/home-slides/season-02-club-flags.webp"><img src="/home-slides/season-02-club-flags.webp" alt="Cricket club flags flying beneath the Sri Lankan flag" loading="lazy" decoding="async"></a><figcaption>Club flags</figcaption></figure>
        <figure><a href="/home-slides/season-02-flag-raising.webp"><img src="/home-slides/season-02-flag-raising.webp" alt="Guests raising the Sri Lankan flag at the cricket ground" loading="lazy" decoding="async"></a><figcaption>Flag raising</figcaption></figure>
        <figure><a href="/home-slides/season-02-sri-lanka-flag.webp"><img src="/home-slides/season-02-sri-lanka-flag.webp" alt="Sri Lankan flag flying above the cricket ground" loading="lazy" decoding="async"></a><figcaption>Sri Lankan flag</figcaption></figure>
        <figure><a href="/home-slides/season-02-ts40-flag.webp"><img src="/home-slides/season-02-ts40-flag.webp" alt="Trinco Super Forty Cricket Club flag" loading="lazy" decoding="async"></a><figcaption>TS40 club flag</figcaption></figure>
      </div>
    </div>
  </details>
  <details class="card season-entry" id="season-01">
    <summary>Season 01 <span>2023</span></summary>
    <div class="season-entry-body">
      <div class="season-event-grid">
        <div><h3>Opening</h3><p>Opening date, venue and programme are pending publication.</p></div>
        <div><h3>Final</h3><p>Final date, teams and result are pending publication.</p></div>
      </div>
      <p>Event photos are pending publication.</p>
    </div>
  </details>
  <article class="card"><h3>Over-40 Tournament</h3><p>Dates and entry details will appear here once confirmed.</p></article>
</section><section class="wrap" id="season"><div class="meta">Featured tournament</div><h2>Trinco Premier T20 Cricket League 2027 · Season 05</h2><p>27 February–4 April 2027 · Organized by TDCDS &amp; TS40</p><img class="season-logo" src="/season-05-logo.webp" alt="Trinco Premier Cricket League 2027, Season 05, by TDCDS and TS40" width="1600" height="901"><div class="actions"><a class="button" href="/official-rules-2027.pdf">View Official Rules &amp; Regulations (PDF)</a><a class="button secondary" href="/official-rules-2027.pdf" download="Official Rules &amp; Regulations 2027.pdf">Download PDF</a></div><div class="grid"><article class="card"><h3>Player registration</h3><p>Club owners register players through the club portal. Contact your club owner to join a squad.</p></article><article class="card"><h3>Tournament entry</h3><p>Register your club and players, then submit the Season 05 entry with your payment reference for committee review.</p><a href="/portal">Enter your team</a></article><article class="card"><h3>Over-40 playing rule</h3><p>Each playing XI must include at least four players over 40. At least two of those players must bat or bowl.</p></article></div></section>
<section class="match" id="match-centre"><div class="wrap"><h2>Match Centre</h2><div class="tabs" aria-label="Match Centre views"><button type="button" aria-pressed="true" data-tab="Fixtures">Fixtures</button><button type="button" aria-pressed="false" data-tab="Live">Live &amp; provisional</button><button type="button" aria-pressed="false" data-tab="Results">Results</button><button type="button" aria-pressed="false" data-tab="Standings">Standings</button></div><div class="tabs-content" id="match-panel" aria-live="polite">Loading matches.</div></div></section>
<section class="wrap" id="players"><h2>Players</h2><p>Browse players registered by TDCDS clubs.</p><div class="player-filters"><label class="player-search">Search players<input id="player-filter" type="search" placeholder="Player or club name" disabled></label><label>Filter by club<select id="player-club" disabled><option value="">All clubs</option></select></label></div><p id="player-count" aria-live="polite">Loading players.</p><div class="grid" id="player-list"></div></section><section class="wrap" id="playoffs"><h2>Season 05 Playoffs</h2><div class="grid" id="playoff-fixtures" aria-live="polite"><p>Loading playoff fixtures.</p></div></section><section class="wrap" id="rankings"><h2>Season 05 leaderboards</h2><div class="grid" id="season-leaders" aria-live="polite"><p>Loading player statistics.</p></div></section><section class="wrap" id="clubs"><h2>Registered Clubs</h2><div class="club-page-grid"><div class="card club-signup-card"><h3>Register your club</h3><p>Sign in to register your club. Once the committee approves it, open your roster to add players.</p><p class="actions club-actions" id="club-signin"><a class="button" href="/portal?next=clubs">Sign in to register</a> <a href="/portal?mode=signup&amp;next=clubs">Create an account</a></p><form id="club-registration" hidden><label>Club name<input name="name" maxlength="100" minlength="2" required></label><div><button type="submit">Register club</button></div></form><p id="club-notice" class="notice" role="status"></p></div><div class="card"><h3>Club directory</h3><div id="club-list" aria-live="polite">Loading clubs.</div></div></div><p><a href="#teams">View confirmed Season 05 teams</a></p></section><section class="wrap" id="teams"><h2>Confirmed teams</h2><div class="card" id="team-list" aria-live="polite">Loading teams.</div></section>
<section class="wrap" id="opportunities"><h2>Opportunities</h2><div class="grid"><article class="card"><h3>Players</h3><p>Contact your club owner to be registered for the tournament.</p></article><article class="card"><h3>Teams and clubs</h3><p>Enter an eligible team for Season 05 through the tournament portal.</p><a href="/portal">Open tournament entry</a></article></div></section><section class="wrap" id="contact"><h2>Contact Us</h2><div class="card"><h3>Trincomalee District Cricket Development Society</h3><p>Trincomalee, Eastern Province, Sri Lanka</p><p>Official enquiry details will be published here once confirmed.</p><a href="/portal">Open the registration portal</a></div></section></main>`}
<main id="portal" class="wrap portal${authUi.admin ? (signedIn?' erp-dashboard':' erp-login') : ''}" hidden>
${authUi.admin && signedIn ? `<aside class="erp-sidebar">
  <div class="erp-brand"><img class="crest" src="/tdcds-crest.jpg" alt="" width="48" height="48"><strong>TDCDS ERP</strong></div>
  <nav class="erp-nav" aria-label="ERP workspace">
    <a href="#overview" data-erp-link>Overview</a>
    <a href="#notices" data-erp-link>Club notices</a>
    <a href="#approvals" data-erp-link>Tournament approvals</a>
    <a href="#registrations" data-erp-link>Clubs &amp; players</a>
    <a href="#setup" data-erp-link>Tournament setup</a>
    <a href="#matches" data-erp-link>Fixtures &amp; results</a>
  </nav>
</aside>
<div class="erp-main">
<header class="erp-topbar"><h1>TDCDS ERP</h1>${authUi.signOut || ''}</header>` : ''}
${authUi.admin && !signedIn
  ? '<img class="crest erp-crest" src="/tdcds-crest.jpg" alt="TDCDS crest" width="144" height="144">'
  : authUi.admin ? '' : `<div class="inline"><span class="tag">TRINCO PREMIER T20 CRICKET  ·  SEASON 05</span>${signedIn?(authUi.signOut || '<a href="/signout-with-chatgpt?return_to=%2F">Sign out</a>'):''}</div>`}
${authUi.admin && signedIn ? '' : `<h1>${authUi.admin ? 'TDCDS ERP Login' : (authUi.umpire?(signedIn?'Umpire Workspace':'Umpire Login'):authUi.scorer?(signedIn?'Scorer Workspace':'Scorer Login'):(signedIn?'Club Portal':'Club Login'))}</h1>`}
${signedIn?(authUi.scorer||authUi.umpire?'':(authUi.admin?'':'<p>Manage your club, register players and submit tournament entries.</p>')+'<p id="notice" class="notice" role="status"></p><div id="workspace">Loading your portal.</div>'):(authUi.signIn || '<div class="card"><h2>Sign in to register</h2><p>Use your ChatGPT account to register as a player, manage a team, or submit a tournament entry.</p><a class="button" target="_top" href="/signin-with-chatgpt?return_to=%2Fportal">Sign in with ChatGPT</a></div>')}
${signedIn?`<section id="match-workspace">${authUi.admin?'':'<h2>Tournament matches</h2>'}
  <p class="notice" id="match-notice" role="status"></p>
  <div id="match-recovery" class="inline" hidden><button type="button" data-retry>Retry pending update</button><button type="button" class="muted" data-discard>Discard and reload</button></div>
  ${authUi.admin?'<section id="setup" data-erp-panel hidden><h2>Tournament setup</h2>':''}
  <div id="match-controls"></div>
  ${authUi.admin?'</section><section id="matches" data-erp-panel hidden><h2>Fixtures &amp; results</h2>':''}
  <div class="registration-fields">
    <label>Find a fixture<input type="search" id="fixture-search" placeholder="Club or venue"></label>
    <label>Status<select id="fixture-status"><option value="">All statuses</option><option>Scheduled</option><option>Live</option><option value="Provisional">Awaiting approval</option><option value="Official">Completed</option></select></label>
    <label>Stage<select id="fixture-stage"><option value="">All stages</option><option>Group</option><option>Playoff</option></select></label>
  </div>
  <p id="fixture-count" role="status"></p>
  <div class="actions"><button class="muted" type="button" id="download-fixtures" disabled>Download matching fixtures (CSV)</button><button class="muted" type="button" id="download-fixture-calendar" disabled>Download scheduled fixtures (.ics)</button></div>
  <label class="erp-fixture">Fixture<select id="match-select"><option>Loading fixtures.</option></select></label>
  <div id="match-detail"></div>
  ${authUi.admin?'</section>':''}
</section>`:''}
${authUi.admin && signedIn ? '</div>' : ''}
</main>
${authUi.admin ? '' : `<footer class="footer"><div class="wrap"><strong>Trincomalee District Cricket Development Society</strong><span>Trinco Premier T20 Cricket League · TDCDS &amp; TS40</span></div></footer>`}
<script>
const adminPage = location.pathname === '/admin';
const scorerPage = ['/scorer','/umpire'].includes(location.pathname);
const portal = adminPage || scorerPage || location.pathname === '/portal';
const dashboard = adminPage ? 'admin' : 'portal';
const publicPage = document.querySelector('#public');
if (publicPage) publicPage.hidden = portal;
const portalPage = document.querySelector('#portal');
if (portalPage) portalPage.hidden = !portal;
const signedIn = ${signedIn};
const esc = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
async function api(path, data) {
  const response = await fetch('/api/'+path, data === undefined ? undefined : {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed.');
  return result;
}
const teamList = document.querySelector('#team-list');
if (!portal && teamList) {
  api('teams').then(teams=>teamList.innerHTML=teams.length ? '<ul class="list">'+teams.map(t=>'<li>'+esc(t.name)+'</li>').join('')+'</ul>' : 'Approved teams will appear here.').catch(()=>teamList.textContent='Team information is temporarily unavailable.');
}
const clubList = document.querySelector('#club-list');
if (!portal && clubList) {
  const loadClubs = () => api('clubs').then(clubs=>{
    clubList.innerHTML = clubs.length ? '<ul class="list">'+clubs.map(club=>'<li>'+esc(club.name)+'</li>').join('')+'</ul>' : 'No clubs have registered yet.';
  }).catch(()=>clubList.textContent='The club directory is temporarily unavailable.');
  loadClubs();
  const registration = document.querySelector('#club-registration');
  const notice = document.querySelector('#club-notice');
  api('portal').then(()=>{
    document.querySelector('#club-signin').hidden=true;
    registration.hidden=false;
  }).catch(()=>{});
  registration.addEventListener('submit',async event=>{
    event.preventDefault();
    const button=registration.querySelector('button');
    button.disabled=true;
    try {
      await api('team',{name:registration.elements.name.value});
      registration.reset();
      notice.innerHTML='Club submitted for committee approval. <a href="/portal#club-rosters">Check your registration status</a>.';
      await loadClubs();
    } catch(error) {
      notice.textContent=error.message;
    } finally {
      button.disabled=false;
    }
  });
}
const field = (label, name, type='text', value='', max=100) => '<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" maxlength="'+max+'" required></label>';
const form = (action, body, button, team='') => '<form data-action="'+action+'" data-team="'+esc(team)+'">'+body+'<div><button type="submit">'+button+'</button></div></form>';
const section = (title, body) => '<section><h2>'+title+'</h2>'+body+'</section>';
const card = body => '<div class="card">'+body+'</div>';
function formatCsv(rows) {
  const cell=value=>{
    const raw=String(value ?? '');
    const safe=/^\\s*[=+@-]|^[\\t\\r\\n]/.test(raw) ? "'"+raw : raw;
    return '"'+safe.replaceAll('"','""')+'"';
  };
  return rows.map(row=>row.map(cell).join(',')).join('\\r\\n');
}
function downloadCsv(filename,rows) {
  const url=URL.createObjectURL(new Blob(['\\uFEFF',formatCsv(rows)],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download=filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function lazyAdminDetails(details, load) {
  details.addEventListener('toggle', async ()=>{
    if(!details.open || details.dataset.loaded) return;
    details.dataset.loaded='true';
    const content=details.querySelector('.admin-detail-body');
    content.textContent='Loading…';
    try {
      await load(content);
    } catch(error) {
      delete details.dataset.loaded;
      content.textContent=error.message+' Close and reopen to retry.';
    }
  });
}
function showErpPanel() {
  const erp=document.querySelector('.erp-dashboard');
  if(!erp) return;
  const links=[...erp.querySelectorAll('[data-erp-link]')];
  const active=links.find(link=>link.hash===location.hash) || links[0];
  for(const link of links) {
    if(link===active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
  const panel=active.hash.slice(1);
  for(const section of erp.querySelectorAll('[data-erp-panel]')) section.hidden=section.id!==panel;
  document.querySelector('#match-workspace').hidden=!['setup','matches'].includes(panel);
}
if(adminPage && signedIn) {
  showErpPanel();
  window.addEventListener('hashchange',showErpPanel);
}
function renderNotices(notices,admin=false) {
  const date=new Intl.DateTimeFormat('en-LK',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Colombo'});
  return notices.map(notice=>card('<h3>'+esc(notice.title)+'</h3><p>'+esc(date.format(new Date(notice.published_at)))+'</p>'+
    '<p class="club-notice-message">'+esc(notice.message)+'</p>'+
    (admin?form('review','<input type="hidden" name="kind" value="notice"><input type="hidden" name="intent" value="archive">'+
    '<input type="hidden" name="notice" value="'+esc(notice.id)+'">','Archive notice'):''))).join('');
}
function renderAdmin(data) {
  const review = data.entries.map(e=>{
    const roster=JSON.parse(e.squad);
    const list='<details><summary>Submitted squad  ·  '+roster.length+' players</summary><ul>'+roster.map(p=>'<li>'+esc(p.name)+'  ·  '+esc(p.dob)+'</li>').join('')+'</ul></details>';
    const select='<label>Entry decision<select name="state">'+['Pending','Approved','Declined'].map(s=>'<option'+(s===e.state?' selected':'')+'>'+s+'</option>').join('')+'</select></label>';
    return '<article class="card admin-entry" data-state="'+esc(e.state)+'" data-entry-name="'+esc(e.name)+'" data-paid="'+(e.paid?'yes':'no')+'"><div class="roster-heading"><h3>'+esc(e.name)+'</h3><span class="tag">'+esc(e.state)+'</span></div>'+
      '<p>Payment reference · '+esc(e.payment)+'</p>'+list+form('review','<label class="check"><input name="paid" type="checkbox" '+(e.paid?'checked':'')+'> Payment verified</label>'+select,'Save decision',e.id)+'</article>';
  }).join('');
  const clubs=data.clubs.map(club=>'<details class="card admin-club" data-club="'+esc(club.id)+'" data-pending="'+esc(club.pending_count)+'" data-club-name="'+esc(club.name)+'" data-club-status="'+esc(club.club_status)+'"><summary><strong>'+esc(club.name)+'</strong> · '+esc(club.player_count)+' approved'+(Number(club.pending_count)?' · '+esc(club.pending_count)+' pending':'')+' <span class="tag">'+esc(club.club_status)+'</span></summary>'+
    form('review','<input type="hidden" name="kind" value="club"><label>Club decision<select name="state">'+
      ['Pending','Approved','Declined'].map(state=>'<option'+(state===club.club_status?' selected':'')+'>'+state+'</option>').join('')+
      '</select></label>','Save club decision',club.id)+'<div class="admin-detail-body"></div></details>').join('');
  const filters='<div class="registration-fields"><label>Club name<input id="entry-name" type="search"></label><label>Payment<select id="entry-payment"><option value="">All payments</option><option value="no">Awaiting verification</option><option value="yes">Verified</option></select></label><label>Filter by status<select id="entry-status"><option value="">All entries</option><option>Pending</option><option>Approved</option><option>Declined</option></select></label></div><p id="entry-filter-count" role="status"></p><button type="button" class="muted" id="entry-export">Download filtered entries (CSV)</button>';
  const workspace=document.querySelector('#workspace');
  const priorFilters=new Map(['entry-status','entry-name','entry-payment','club-name','club-status','pending-player-clubs']
    .map(id=>[id,workspace.querySelector('#'+id)]).filter(([,field])=>field)
    .map(([id,field])=>[id,field.type==='checkbox'?field.checked:field.value]));
  const metric=(label,count,href)=>'<a class="card erp-metric" href="#'+href+'"><span>'+label+'</span><strong>'+count+'</strong></a>';
  const metrics=metric('Registered clubs',data.clubs.length,'registrations')+
    metric('Registered players',data.clubs.reduce((sum,club)=>sum+Number(club.player_count),0),'registrations')+
    metric('Pending approvals',data.entries.filter(entry=>entry.state==='Pending').length,'approvals')+
    metric('Approved entries',data.entries.filter(entry=>entry.state==='Approved').length,'approvals')+
    metric('Clubs awaiting approval',data.clubs.filter(club=>club.club_status==='Pending').length,'registrations')+
    metric('Players awaiting approval',data.clubs.reduce((sum,club)=>sum+Number(club.pending_count || 0),0),'registrations')+
    metric('Payments awaiting verification',data.entries.filter(entry=>entry.state==='Pending' && !entry.paid).length,'approvals');
  const noticeForm=form('review','<input type="hidden" name="kind" value="notice"><input type="hidden" name="intent" value="publish">'+
    field('Title','title','text','',120)+'<label>Message<textarea name="message" rows="5" maxlength="1200" required></textarea></label>','Publish to Club Portal');
  const notices=renderNotices(data.notices || [],true);
  workspace.innerHTML='<section id="notices" data-erp-panel hidden><h2>Club notices</h2>'+card(noticeForm)+
    '<h3>Published notices</h3>'+(notices||'<p>No notices published.</p>')+'</section>'+
    '<section id="overview" data-erp-panel hidden><h2>Overview</h2><div class="erp-metrics">'+metrics+'</div></section>'+
    '<section id="approvals" data-erp-panel hidden><h2>Tournament approvals</h2>'+
      (review?filters+'<div class="grid">'+review+'</div>':card('No tournament entries have been submitted.'))+'</section>'+
    '<section id="registrations" data-erp-panel hidden><h2>Clubs &amp; players</h2>'+
      (clubs?'<div class="registration-fields"><label>Club name<input id="club-name" type="search"></label><label>Club status<select id="club-status"><option value="">All statuses</option><option>Pending</option><option>Approved</option><option>Declined</option></select></label><label class="check"><input type="checkbox" id="pending-player-clubs"> Show clubs with pending players only</label></div><p id="pending-player-count" role="status"></p><div class="grid">'+clubs+'</div>':card('No clubs have registered yet.'))+'</section>';
  showErpPanel();
  for(const [id,value] of priorFilters){
    const field=workspace.querySelector('#'+id);
    if(!field) continue;
    if(field.type==='checkbox') field.checked=value;
    else field.value=value;
  }
  const status=workspace.querySelector('#entry-status');
  if(status) {
    const name=workspace.querySelector('#entry-name');
    const payment=workspace.querySelector('#entry-payment');
    const exportButton=workspace.querySelector('#entry-export');
    const cards=[...workspace.querySelectorAll('.admin-entry')];
    const filter=()=>{
      const term=name.value.trim().toLowerCase();
      let shown=0;
      for(const entry of cards){
        entry.hidden=!(entry.dataset.entryName.toLowerCase().includes(term) &&
          (!status.value || entry.dataset.state===status.value) && (!payment.value || entry.dataset.paid===payment.value));
        if(!entry.hidden) shown++;
      }
      workspace.querySelector('#entry-filter-count').textContent=shown===1?'1 entry':shown+' entries';
      exportButton.disabled=!shown;
    };
    name.addEventListener('input',filter);
    for(const field of [status,payment]) field.addEventListener('change',filter);
    exportButton.onclick=()=>{
      const rows=data.entries.filter((entry,index)=>!cards[index].hidden)
        .map(entry=>[entry.name,entry.state,entry.paid?'Verified':'Awaiting verification',JSON.parse(entry.squad).length]);
      if(rows.length) downloadCsv('season-05-entries.csv',[['Club','Entry status','Payment status','Squad size'],...rows]);
    };
    filter();
  }
  const pendingFilter=workspace.querySelector('#pending-player-clubs');
  if(pendingFilter) {
    const clubName=workspace.querySelector('#club-name'),clubStatus=workspace.querySelector('#club-status');
    const filter=()=>{
      const term=clubName.value.trim().toLowerCase();
      let shown=0;
      for(const club of workspace.querySelectorAll('.admin-club')) {
        club.hidden=!(club.dataset.clubName.toLowerCase().includes(term) &&
          (!clubStatus.value || club.dataset.clubStatus===clubStatus.value) &&
          (!pendingFilter.checked || Number(club.dataset.pending)>0));
        if(!club.hidden) shown++;
      }
      workspace.querySelector('#pending-player-count').textContent=shown ? shown+(shown===1?' club':' clubs') : 'No clubs match these filters.';
    };
    clubName.addEventListener('input',filter);
    clubStatus.addEventListener('change',filter);
    pendingFilter.addEventListener('change',filter);
    filter();
  }
  for(const club of workspace.querySelectorAll('.admin-club')) {
    const query=new URLSearchParams({club:club.dataset.club});
    lazyAdminDetails(club,async content=>{
      const roster=await api('admin?'+query);
      content.innerHTML=roster.players.map(player=>'<details class="admin-player" data-player="'+esc(player.id)+'"><summary>'+esc(player.name)+' · '+esc(player.state==='Accepted'?'Approved':player.state)+'</summary><div class="admin-detail-body"></div></details>').join('') || '<p>No players registered yet.</p>';
      if(roster.players.length) {
        const controls=document.createElement('div');
        controls.className='registration-fields';
        controls.innerHTML='<label>Player name<input type="search" data-roster-name placeholder="Search this club"></label>'+
          '<label>Approval status<select data-roster-state><option value="">All statuses</option><option value="Accepted">Approved</option><option>Pending</option><option>Declined</option><option>Invited</option><option>Transferred</option></select></label>'+
          '<label>Playing role<select data-roster-role><option value="">All roles</option><option value="wicketkeeper">Wicketkeeper</option><option value="all_rounder">All-rounder</option></select></label>'+
          '<label class="check"><input type="checkbox" data-roster-age '+(roster.cutoff?'':'disabled')+'> Over 40 only</label>'+
          '<p class="registration-wide">'+(roster.cutoff?'Eligibility date · '+esc(roster.cutoff):'Set the over-40 eligibility date in Tournament Setup to enable the age filter.')+'</p>';
        const count=document.createElement('p');
        count.setAttribute('role','status');
        const rows=[...content.querySelectorAll('.admin-player')];
        const players=new Map(roster.players.map(player=>[player.id,player]));
        const filter=()=>{
          const name=controls.querySelector('[data-roster-name]').value.trim().toLowerCase();
          const state=controls.querySelector('[data-roster-state]').value;
          const role=controls.querySelector('[data-roster-role]').value;
          const age=controls.querySelector('[data-roster-age]').checked;
          let shown=0;
          for(const row of rows){
            const player=players.get(row.dataset.player);
            row.hidden=!(player.name.toLowerCase().includes(name) && (!state || player.state===state) &&
              (!role || Boolean(player[role])) && (!age || player.over40));
            if(!row.hidden) shown++;
          }
          count.textContent=shown ? shown+(shown===1?' matching player':' matching players') : 'No players match these filters.';
          download.disabled=!shown;
        };
        const download=document.createElement('button');
        download.type='button';
        download.className='muted';
        download.textContent='Download filtered roster (CSV)';
        download.addEventListener('click',()=>{
          const yesNo=value=>value==null?'Not recorded':value?'Yes':'No';
          const clubName=club.querySelector('summary strong').textContent;
          const rosterRows=rows.filter(row=>!row.hidden).map(row=>{
            const player=players.get(row.dataset.player);
            return [clubName,player.name,player.state==='Accepted'?'Approved':player.state,
              yesNo(player.wicketkeeper),yesNo(player.all_rounder),roster.cutoff || '',
              player.over40==null?'Not configured':yesNo(player.over40)];
          });
          if(!rosterRows.length) return;
          const headers=['Club','Player','Approval status','Wicketkeeper','All-rounder','Eligibility date','Over 40'];
          const slug=clubName.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'club';
          downloadCsv(slug+'-roster.csv',[headers,...rosterRows]);
        });
        controls.addEventListener('input',filter);
        controls.addEventListener('change',filter);
        content.prepend(controls,count,download);
        filter();
      }
      for(const detail of content.querySelectorAll('.admin-player')){
        lazyAdminDetails(detail,async body=>{
          const params=new URLSearchParams(query);
          params.set('player',detail.dataset.player);
          const player=await api('admin?'+params);
          const fields=[['Date of birth',player.dob],['NIC',player.nic],['Mobile',player.mobile],['Address',player.address],
            ['Batting style',player.batting],['Bowling style',player.bowling],['Wicketkeeper',player.wicketkeeper===null?null:player.wicketkeeper?'Yes':'No'],
            ['All-rounder',player.all_rounder===null?null:player.all_rounder?'Yes':'No']];
          const photo=/^data:image\\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(player.photo || '') ?
            '<img class="admin-player-photo" src="'+esc(player.photo)+'" alt="Photo of '+esc(player.name)+'">' : '';
          const formatter=new Intl.DateTimeFormat('en-LK',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Colombo'});
          const history=player.history.length?'<ol>'+player.history.map(item=>'<li><strong>'+esc(item.event)+'</strong> · '+
            esc(formatter.format(new Date(item.recorded_at)))+' · '+esc(item.actor)+'</li>').join('')+'</ol>':'<p>No history has been recorded for this player.</p>';
          const playerState=roster.players.find(row=>row.id===detail.dataset.player)?.state;
          const destinations=data.clubs.filter(target=>target.id!==club.dataset.club && target.club_status==='Approved');
          const transfer=playerState==='Accepted' && destinations.length ? '<h4>Transfer player</h4>'+
            form('review','<input type="hidden" name="kind" value="transfer"><input type="hidden" name="player" value="'+esc(detail.dataset.player)+'">'+
              '<label>Destination club<select name="destination" required><option value="">Select club</option>'+
              destinations.map(target=>'<option value="'+esc(target.id)+'">'+esc(target.name)+'</option>').join('')+
              '</select></label>','Transfer player',club.dataset.club):'';
          body.innerHTML=photo+'<dl>'+fields.filter(([,value])=>value!=null).map(([label,value])=>'<dt>'+label+'</dt><dd>'+esc(value)+'</dd>').join('')+'</dl>'+
            (player.nic?'':'<p>This player was registered before the extended form.</p>')+'<h4>Review history</h4>'+history+
            (roster.players.find(row=>row.id===detail.dataset.player)?.state==='Pending'?
              form('review','<input type="hidden" name="kind" value="player"><input type="hidden" name="player" value="'+esc(detail.dataset.player)+'">'+
                '<label>Player decision<select name="state" required><option value="">Select decision</option><option>Approved</option><option>Declined</option></select></label>',
                'Save player decision',club.dataset.club):'')+transfer;
        });
      }
    });
  }
}
function render(data) {
  const today = new Date().toISOString().slice(0,10);
  const invites = data.memberships.map(m=>card('<strong>'+esc(m.name)+'</strong><p>'+esc(m.state)+'</p>'+(m.state==='Invited'?form('accept','','Accept invitation',m.id):''))).join('');
  const teams = data.teams.map(t=>{
    if(t.club_status!=='Approved'){
      const message=t.club_status==='Declined'?'Contact the committee about your registration.':'You can add players after the committee approves your club.';
      return card('<h3>'+esc(t.name)+'</h3><p><strong>'+esc(t.club_status)+'</strong></p><p>'+message+'</p>');
    }
    const registered=t.members.filter(m=>m.state==='Accepted').length;
    const count=registered+' approved '+(registered===1?'player':'players');
    const roster=t.members.length ? '<ul class="roster-list">'+t.members.map(m=>'<li>'+esc(m.name)+(m.state==='Accepted'?'':' <span>'+esc(m.state)+'</span>')+'</li>').join('')+'</ul>' : '<p>No players registered yet.</p>';
    const status = t.state ? '<p><strong>Entry '+esc(t.state)+'</strong>  ·  Payment '+(t.paid?'verified':'awaiting verification')+'</p><p>Entry reference  ·  <code>'+esc(t.id)+'</code></p>' : '';
    const remaining=Math.max(0,11-registered);
    const squadOptions=t.squadOptions?.length ? '<fieldset data-entry-squad><legend>Tournament squad</legend>'+
      '<p>Select 11 to 20 approved players.</p>'+t.squadOptions.map(player=>'<label class="check"><input type="checkbox" name="squad-player" value="'+esc(player.code)+'"> '+esc(player.name)+'</label>').join('')+'</fieldset>' : '';
    let enter='';
    if (!t.state || t.state==='Declined') {
      enter=remaining ? '<p>Add '+remaining+' more '+(remaining===1?'player':'players')+' to submit a Season 05 entry.</p>'
        : form('enter',squadOptions+field('Payment reference','payment','text',t.payment),'Submit Season 05 entry',t.id);
    }
    const stylePicker=(label,name,options)=>'<label>'+label+'<select name="'+name+'" required><option value="">Select style</option>'+
      options.map(option=>'<option>'+esc(option)+'</option>').join('')+'</select></label>';
    const personal='<fieldset><legend>Personal details</legend><div class="registration-fields">'+field('Full name','name')+
      field('Date of birth','dob','date').replace(' type="date"',' type="date" max="'+today+'"')+
      field('National Identity Card (NIC) number','nic','text','',20)+field('Mobile number','mobile','tel','',25)+
      '<label class="registration-wide">Address<textarea name="address" rows="3" maxlength="300" required></textarea></label>'+
      '<label class="registration-wide">Player photo <small>Shown in the public Players directory. JPG, PNG or WebP, up to 512 KB.</small><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required></label></div></fieldset>';
    const playing='<fieldset><legend>Playing profile</legend><div class="registration-fields">'+
      stylePicker('Batting style','batting',["Right-hand bat","Left-hand bat","Not specified"])+
      stylePicker('Bowling style','bowling',["Does not bowl","Right-arm pace","Left-arm pace","Right-arm off-spin","Right-arm leg-spin","Left-arm orthodox spin","Left-arm wrist spin","Other"])+
      '<label class="check"><input type="checkbox" name="wicketkeeper"> Wicketkeeper</label>'+
      '<label class="check"><input type="checkbox" name="allRounder"> All-rounder</label></div></fieldset>';
    const register = form('player',personal+playing+'<p>Only the player’s name and club appear in the public directory.</p>','Register player',t.id);
    return '<article class="card roster-card"><div class="roster-heading"><h3>'+esc(t.name)+'</h3><span>'+count+'</span></div>'+
      '<details class="roster-details"><summary>View roster</summary>'+roster+'</details><h4>Add a player</h4>'+register+
      '<div class="roster-entry"><h4>Season 05 entry</h4>'+status+enter+'</div></article>';
  }).join('');
  document.querySelector('#workspace').innerHTML='<section id="club-rosters"><h2>Club rosters</h2><p><a href="/clubs.html">Register a club</a></p>'+
    (teams?'<p>Season 05 entry requires at least 11 approved players and a payment reference for the LKR 20,000 team entry fee. Contact the committee for payment instructions.</p><div class="grid">'+teams+'</div>':'<p>Register your club to add players.</p>')+'</section>'+
    section('Club notices',renderNotices(data.notices || []) || '<p>No notices published.</p>')+
    (invites?section('Existing team invitations',invites):'');
}
if (portal && signedIn && !scorerPage) {
  const workspace=document.querySelector('#workspace');
  const notice=document.querySelector('#notice');
  const renderDashboard = adminPage ? renderAdmin : render;
  api(dashboard).then(data=>{
    renderDashboard(data);
    if(location.hash==='#club-rosters') document.querySelector('#club-rosters')?.scrollIntoView();
  }).catch(error=>workspace.textContent=error.message);
  const success={player:'Player submitted for committee approval.',team:'Club registered.',invite:'Roster updated.',accept:'Invitation accepted and submitted for committee approval.',enter:'Tournament entry submitted for committee review.',review:'Decision saved.'};
  workspace.addEventListener('submit',async event=>{
    const f=event.target;
    if(!f.matches('form[data-action]')) return;
    event.preventDefault();
    const b=f.querySelector('button');
    const fields=new FormData(f);
    const data=Object.fromEntries(fields);
    if(f.dataset.action==='enter' && f.querySelector('[data-entry-squad]')) {
      data.players=fields.getAll('squad-player');
      delete data['squad-player'];
    }
    data.team=f.dataset.team;
    if(f.dataset.action==='review' && f.elements.paid) data.paid=f.elements.paid.checked;
    b.disabled=true;
    notice.textContent='Saving…';
    try {
      if(f.dataset.action==='player') {
        const file=data.photo;
        if(!file || !file.size || file.size>512*1024) throw Error('Choose a player photo up to 512 KB.');
        data.photo=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(reader.result);
          reader.onerror=()=>reject(Error('The photo could not be read. Choose the file again.'));
          reader.readAsDataURL(file);
        });
        data.wicketkeeper=f.elements.wicketkeeper.checked;
        data.allRounder=f.elements.allRounder.checked;
      }
      await api(f.dataset.action,data);
      notice.textContent=success[f.dataset.action];
      renderDashboard(await api(dashboard));
      if(f.dataset.action==='player') {
        const playerForm=[...workspace.querySelectorAll('form[data-action="player"]')].find(form=>form.dataset.team===f.dataset.team);
        playerForm?.elements.name.focus();
      } else {
        notice.scrollIntoView({block:'nearest'});
      }
    } catch(error) {
      notice.textContent=error.message;
      notice.scrollIntoView({block:'nearest'});
    } finally { b.disabled=false; }
  });
}
(${startMatchUi.toString()})(downloadCsv);
function startPlayerDirectory() {
  const playerFilter=document.querySelector('#player-filter');
  const playerList=document.querySelector('#player-list');
  const playerClub=document.querySelector('#player-club');
  const playerCount=document.querySelector('#player-count');
  let players=[];
  function renderPlayers(){
    const term=playerFilter.value.trim().toLowerCase();
    const club=playerClub.value;
    const found=players.filter(row=>(!club || row.team===club) && (row.name+' '+row.team).toLowerCase().includes(term));
    playerCount.textContent=found.length ? found.length+(found.length===1?' player':' players') : (term || club)?'No players match these filters.':'Players will appear here when their clubs register them.';
    playerList.innerHTML=found.map(row=>{
      const initials=row.name.trim().split(/\\s+/).slice(0,2).map(part=>Array.from(part)[0]||'').join('').toUpperCase();
      const photo=row.photoUrl ? '<img src="'+esc(row.photoUrl)+'" alt="" width="72" height="72" loading="lazy" decoding="async">' : '';
      return card('<div class="player-card-content"><span class="player-avatar" aria-hidden="true">'+esc(initials)+photo+
        '</span><div><h3>'+esc(row.name)+'</h3><p>'+esc(row.team)+'</p></div></div>');
    }).join('');
  }
  playerList.addEventListener('error',event=>{if(event.target.matches('img'))event.target.remove();},true);
  playerFilter.addEventListener('input',renderPlayers);
  playerClub.addEventListener('change',renderPlayers);
  api('players').then(rows=>{
    players=rows;
    for(const club of [...new Set(rows.map(row=>row.team))].sort((a,b)=>a.localeCompare(b))) playerClub.add(new Option(club,club));
    playerFilter.disabled=false;
    playerClub.disabled=!rows.length;
    renderPlayers();
  }).catch(()=>playerCount.textContent='The player directory is temporarily unavailable.');
}
if (!portal && document.querySelector('#player-list')) startPlayerDirectory();
function startTournamentOverview() {
  const overview=document.querySelector('#score-overview'), leaders=document.querySelector('#season-leaders');
  const make=(tag,value)=>{const node=document.createElement(tag);if(value)node.textContent=value;return node;};
  function card(title) {const node=make('article');node.className='card';node.append(make('h3',title));return node;}
  const date=new Intl.DateTimeFormat('en-LK',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Colombo'});
  const pairing = m => m.home+' vs '+m.away;
  const playoffs=document.querySelector('#playoff-fixtures');
  let nextAt=null;
  function tick(){
    const clock=document.querySelector('#next-match-countdown');
    if(!clock || !nextAt)return;
    const minutes=Math.max(0,Math.ceil((nextAt-Date.now())/60000));
    clock.textContent=minutes ? Math.floor(minutes/1440)+'d '+Math.floor(minutes%1440/60)+'h '+minutes%60+'m to start' : 'Scheduled start reached';
  }
  async function refresh(){
    try {
      const response=await fetch('/api/match-centre');
      if(!response.ok)throw Error('Unavailable');
      const data=await response.json();
      const live=card('Live scores'), fixtures=card('Upcoming fixtures'), results=card('Recent results');
      const liveMatches=data.matches.filter(m=>m.status==='Live');
      for(const m of liveMatches)live.append(make('p',pairing(m)+' · '+(m.innings.map(i=>i.team+' '+i.runs+'/'+i.wickets).join(' | ')||'Match in progress')));
      if(!liveMatches.length)live.append(make('p','No matches are live right now.'));
      const upcoming=data.matches.filter(m=>m.status==='Scheduled'&&Date.parse(m.starts)>Date.now()).slice(0,3);
      nextAt=upcoming.length?Date.parse(upcoming[0].starts):null;
      if(nextAt){const clock=make('strong');clock.id='next-match-countdown';fixtures.append(clock);}
      for(const m of upcoming)fixtures.append(make('p',pairing(m)+' · '+date.format(new Date(m.starts))));
      if(!upcoming.length)fixtures.append(make('p','No upcoming fixtures have been published.'));
      const recent=data.matches.filter(m=>m.status==='Official').slice(-3).reverse();
      for(const m of recent)results.append(make('p',pairing(m)+(m.result?.winner?' · '+m.result.winner+' won':'')));
      if(!recent.length)results.append(make('p','Official results will appear after approval.'));
      overview.replaceChildren(live,fixtures,results);tick();
      const playoffMatches=data.matches.filter(m=>m.stage==='Playoff');
      const playoffCards=playoffMatches.map(m=>{
        const node=card(pairing(m));
        node.append(make('p',date.format(new Date(m.starts))+(m.venue?' · '+m.venue:'')));
        if(m.status==='Official'&&m.result?.winner)node.append(make('strong',m.result.winner+(m.superOver?' won the Super Over':' won')));
        if(m.status==='Official'&&m.superOver)node.append(make('p','Super Over · '+m.home+' '+m.superOver.homeRuns+' · '+m.away+' '+m.superOver.awayRuns));
        if(m.status==='Official'&&!m.result?.winner)node.append(make('strong',m.result?.kind||'Official result'));
        if(m.status!=='Official')node.append(make('strong',m.status==='Provisional'?'Awaiting result approval':m.status));
        return node;
      });
      for(const [index,pair] of (data.semifinalPreview || []).entries()){
        const scheduled=playoffMatches.some(m=>(m.home===pair.home && m.away===pair.away) ||
          (m.home===pair.away && m.away===pair.home));
        if(scheduled) continue;
        const node=card('Suggested semi-final '+(index+1));
        node.append(make('p',pairing(pair)),make('p','Pending committee scheduling.'));
        playoffCards.push(node);
      }
      playoffs.replaceChildren(...(playoffCards.length ? playoffCards :
        [make('p','Playoff fixtures will appear here once the committee publishes them.')]));

      const cards=[['Orange Cap','batting','runs'],['Purple Cap','bowling','wickets']].map(([title,key,stat])=>{
        const node=card(title),rows=data.leaders?.[key]||[];
        if(!rows.length){node.append(make('p','Rankings begin after official scorecards are published.'));return node;}
        const list=make('ol');list.className='cricket-stats';
        for(const row of rows)list.append(make('li',row.name+' · '+row.team+' · '+row[stat]+' '+stat));
        node.append(list);return node;
      });
      leaders.replaceChildren(...cards);
    } catch {
      if(!playoffs.querySelector('.card'))playoffs.textContent='Playoff fixtures are temporarily unavailable.';
      if(!overview.querySelector('.card'))overview.textContent='Matchday information is temporarily unavailable.';
      if(!leaders.querySelector('.card'))leaders.textContent='Player statistics are temporarily unavailable.';
    }
  }
  refresh();setInterval(tick,30000);
  setInterval(()=>{if(!document.hidden)refresh();},30000);
}
if (!portal && document.querySelector('#score-overview')) startTournamentOverview();
</script><script type="module">
const navigationMenus = document.querySelectorAll('.tournament-menu');
function showSelectedSeason() {
  const season = document.getElementById(location.hash.slice(1));
  if (season?.matches('details.season-entry')) season.open = true;
}
showSelectedSeason();
window.addEventListener('hashchange', showSelectedSeason);
for(const menu of navigationMenus) {
  menu.addEventListener('click',event=>{if(event.target.closest('a')) menu.open=false;});
  menu.addEventListener('keydown',event=>{
    if(event.key==='Escape' && menu.open){
      menu.open=false;
      menu.querySelector('summary').focus();
    }
  });
}
document.addEventListener('click',event=>{
  for(const menu of navigationMenus) if(!menu.contains(event.target)) menu.open=false;
});
</script></body></html>`;
}
