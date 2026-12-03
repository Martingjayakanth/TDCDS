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
  const pages={'index.html':home};
  for(const [file,[title,ids]] of Object.entries(sections)){
    const blocks=ids.map(id=>{
      const match=home.match(new RegExp('<(section|article)\\b[^>]*id="'+id+'"[^>]*>[\\s\\S]*?<\\/\\1>'));
      if(!match)throw Error('Missing section '+id);
      return match[0];
    });
    pages[file]=home.replace(/<title>[^<]+<\/title>/,'<title>'+title+' | TDCDS</title>')
      .replace(/<main id="public">[\s\S]*?<\/main>/,'<main id="public">'+blocks.join('')+'</main>')
      .replace(/<main id="portal"[\s\S]*?<\/main>/,'').replace(/<script>[\s\S]*?<\/script>/g,'')
      .replaceAll('href="#teams"','href="/#teams"').replaceAll('href="#players"','href="/#players"');
  }
  return pages;
}
await mkdir('public',{recursive:true});
for(const [file,markup] of Object.entries(publicPages(page(false))))await writeFile('public/'+file,markup);
