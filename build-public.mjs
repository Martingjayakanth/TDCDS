import {mkdir,writeFile} from 'node:fs/promises';
import {page} from './page.mjs';
const sections = {
  'about.html': ['About TDCDS',['about','committee','vision','mission','why']],
  'players.html': ['Players',['players']],
  'clubs.html': ['Registered Clubs',['clubs']],
  'opportunities.html': ['Opportunities',['opportunities']],
  'contact.html': ['Contact Us',['contact']]
};
function publicPages(home) {
  const publicMain = /<main id="public">[\s\S]*?<\/main>/;
  const withTitle = (markup,title) => markup.replace(/<title>[^<]+<\/title>/,'<title>'+title+' | TDCDS</title>');
  const markCurrentPage = (markup,href) => markup.replace(
    /<nav class="links site-links"[\s\S]*?<\/nav>/,
    nav => nav.replace('href="'+href+'"','href="'+href+'" aria-current="page"')
  );
  const block = id => {
    const match=home.match(new RegExp('<(section|article)\\b[^>]*id="'+id+'"[^>]*>[\\s\\S]*?<\\/\\1>'));
    if(!match)throw Error('Missing section '+id);
    return match[0];
  };
  const withoutPortal = markup => markup.replace(/<main id="portal"[\s\S]*?<\/main>/,'');
  const staticOnly = markup => withoutPortal(markup).replace(/<script>[\s\S]*?<\/script>/g,'');
  const hero = home.match(/<section class="coast-hero">[\s\S]*?<\/aside>[\s\S]*?<\/nav>/)?.[0];
  if(!hero)throw Error('Homepage feature missing');
  const feature=hero.replace('<aside class="season-feature"><div class="wrap">','<aside class="season-feature"><div class="wrap"><div>').replace('</p><a class="button" href="/tournament-2027.html">View Season 05','</p></div><a class="button" href="/tournament-2027.html">View Season 05');
  const index=staticOnly(home.replace(/<main id="public">[\s\S]*?<\/main>/,()=>'<main id="window-home">'+feature+'</main>'));
  const overview=home.match(/<section class="wrap scores-overview"[\s\S]*?<\/section>/)?.[0];
  if(!overview)throw Error('Matchday overview missing');
  const scoresHeading='<div class="wrap page-heading"><h1>Online Scores</h1></div>';
  const scoreSections=['match-centre','playoffs','rankings','teams'].map(block).join('');
  const scoreboard=withTitle(
    withoutPortal(home.replace(publicMain,()=>'<main id="public">'+scoresHeading+overview+scoreSections+'</main>')),
    'Online Scores'
  );
  const pages={
    'index.html':markCurrentPage(index.replace('</body>','<script defer src="/home-slideshow.js"></script></body>'),'/'),
    'match-centre.html':markCurrentPage(scoreboard,'/match-centre.html#match-centre')
  };
  const tournamentPage = (file,title,content) => {
    const markup=staticOnly(withTitle(home.replace(publicMain,()=>'<main id="public">'+content+'</main>'),title));
    pages[file]=markCurrentPage(markup,'/'+file);
  };
  const overviewContent=block('tournaments')
    .replace('<h2>Tournaments</h2>','<h1>Tournaments</h1>')
    .replace(/<details class="card season-entry" id="(season-0[1-5])">\s*<summary>(Season 0[1-5]) <span>(\d{4})[^<]*<\/span><\/summary>([\s\S]*?)<\/details>/g,
      (_,id,season,year,events)=>{
        const file='tournament-'+year+'.html';
        const title='Trinco Premier T20 Cricket League '+year+' · '+season;
        const heading='<div class="wrap page-heading"><p><a href="/tournaments.html">All tournaments</a></p><h1>'+title+'</h1></div>';
        const featured=id==='season-05'
          ? block('season').replace(/<h2>[^<]+<\/h2>/,'').replace('<div class="meta">Featured tournament</div>','')
          : '';
        const eventContent=featured
          ? events.replace('<a href="#season">View Season 05 details</a> · ','')
          : events;
        tournamentPage(file,title,heading+featured+'<section class="wrap" aria-label="Season events">'+eventContent+'</section>');
        return '<p class="card" id="'+id+'"><a href="/'+file+'">'+season+' · '+year+'</a></p>';
      });
  tournamentPage('tournaments.html','Tournaments',overviewContent);
  for(const [file,[title,ids]] of Object.entries(sections)){
    const [first,...rest]=ids.map(block);
    const heading=first.replace(/<h2>([^<]+)<\/h2>/,'<h1>$1</h1>');
    const pageScripts=['clubs.html','players.html'].includes(file)?withoutPortal:staticOnly;
    const markup=pageScripts(withTitle(home.replace(publicMain,()=>'<main id="public">'+heading+rest.join('')+'</main>'),title))
      .replaceAll('href="#teams"','href="/match-centre.html#teams"')
      .replaceAll('href="#players"','href="/players.html"');
    pages[file]=markCurrentPage(markup,'/'+file);
  }
  return pages;
}
await mkdir('public',{recursive:true});
for(const [file,markup] of Object.entries(publicPages(page(false))))await writeFile('public/'+file,markup);
