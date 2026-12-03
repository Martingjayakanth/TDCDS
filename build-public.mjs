import {mkdir,writeFile} from 'node:fs/promises';
import {page} from './page.mjs';
const sections = {
  'about.html': ['About TDCDS',['about','committee','vision','mission','why']],
  'tournaments.html': ['Tournaments',['tournaments','season']],
  'clubs.html': ['Registered Clubs',['clubs']],
  'opportunities.html': ['Opportunities',['opportunities']],
  'contact.html': ['Contact Us',['contact']]
};
function publicPages(home) {
  const staticOnly = markup => markup.replace(/<main id="portal"[\s\S]*?<\/main>/,'').replace(/<script>[\s\S]*?<\/script>/g,'');
  const hero = home.match(/<section class="coast-hero">[\s\S]*?<\/aside>[\s\S]*?<\/nav>/)?.[0];
  if(!hero)throw Error('Homepage feature missing');
  const feature=hero.replace('<aside class="season-feature"><div class="wrap">','<aside class="season-feature"><div class="wrap"><div>').replace('</p><a class="button" href="/tournaments.html#season">View Season 05','</p></div><a class="button" href="/tournaments.html#season">View Season 05');
  const index=staticOnly(home.replace(/<main id="public">[\s\S]*?<\/main>/,()=>'<main id="window-home">'+feature+'</main>'));
  const scoreboard=home.replace(hero,'').replace(/<title>[^<]+<\/title>/,'<title>Match Centre | TDCDS</title>');
  const pages={'index.html':index.replace('</body>','<script defer src="/home-slideshow.js"></script></body>'),'match-centre.html':scoreboard};
  for(const [file,[title,ids]] of Object.entries(sections)){
    const blocks=ids.map(id=>{
      const match=home.match(new RegExp('<(section|article)\\b[^>]*id="'+id+'"[^>]*>[\\s\\S]*?<\\/\\1>'));
      if(!match)throw Error('Missing section '+id);
      return match[0];
    });
    pages[file]=home.replace(/<title>[^<]+<\/title>/,'<title>'+title+' | TDCDS</title>')
      .replace(/<main id="public">[\s\S]*?<\/main>/,'<main id="public">'+blocks.join('')+'</main>')
      .replace(/<main id="portal"[\s\S]*?<\/main>/,'').replace(/<script>[\s\S]*?<\/script>/g,'')
      .replaceAll('href="#teams"','href="/match-centre.html#teams"').replaceAll('href="#players"','href="/match-centre.html#players"');
  }
  return pages;
}
await mkdir('public',{recursive:true});
for(const [file,markup] of Object.entries(publicPages(page(false))))await writeFile('public/'+file,markup);
