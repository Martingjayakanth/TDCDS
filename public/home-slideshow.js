(() => {
  const root=document.querySelector('#home-slideshow');
  if(!root)return;
  const img=root.querySelector('img'), controls=root.querySelector('.slide-controls');
  const caption=root.querySelector('[data-slide-caption]'), credit=root.querySelector('[data-slide-credit]');
  const license=root.querySelector('[data-slide-license]'), toggle=root.querySelector('[data-slide-toggle]');
  let index=0,timer=null,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const safe=value=>{try{return ['https:','http:'].includes(new URL(value,location.href).protocol);}catch{return false;}};
  fetch('/home-slides.json').then(r=>{if(!r.ok)throw Error('Slides unavailable');return r.json();}).then(input=>{
    const slides=Array.isArray(input)?input.filter(s=>s&&typeof s.src==='string'&&safe(s.src)):[];
    if(!slides.length)return;
    function render(){
      const s=slides[index];
      const landscapePhoto=s.src.startsWith('/home-slides/') && !s.src.endsWith('/season-02-final-medallion.webp');
      img.dataset.fit=s.fit==='contain' && !landscapePhoto?'contain':'cover';
      img.alt=s.alt||'';img.style.objectFit=img.dataset.fit;img.src=s.src;
      caption.textContent=s.caption||'';
      for(const [a,url] of [[credit,s.credit],[license,s.license]]){
        a.hidden=!url||!safe(url);if(!a.hidden)a.href=url;
      }
    }
    function move(dir){index=(index+dir+slides.length)%slides.length;render();}
    function reset(){
      clearInterval(timer);timer=null;toggle.textContent=paused?'Play':'Pause';
      if(!paused && !document.hidden)timer=setInterval(()=>move(1),6500);
    }
    render();
    if(slides.length<2)return;
    controls.hidden=false;
    root.querySelector('[data-slide-prev]').onclick=()=>{move(-1);reset();};
    root.querySelector('[data-slide-next]').onclick=()=>{move(1);reset();};
    toggle.onclick=()=>{paused=!paused;reset();};
    document.addEventListener('visibilitychange',reset);
    reset();
  }).catch(()=>{});
})();