#!/usr/bin/env node
/*
Lugna rörelser på förstasidan: rubriker, kort och kalenderrader tonar in en gång när de kommer i bild,
och linjen under sidhuvudet ritas från vänster. Allt är vanlig CSS och lite JavaScript, utan bibliotek.

Regler:
- Allt ligger bakom prefers-reduced-motion: no-preference. Den som stängt av rörelse ser sidan direkt.
- Innehåll göms bara om webbläsaren klarar IntersectionObserver (klassen "js" på <html>).
- Varje element animeras en gång. Vid utskrift visas allt.

Används av make_idag.js efter bygget. Går också att köra för sig:
  node tools/motion.js in.html ut.html
*/
'use strict';

const CSS = `
@media (prefers-reduced-motion: no-preference){
  html{scroll-behavior:smooth}
  .js [data-reveal]{opacity:0;transform:translateY(14px);transition:opacity .6s ease,transform .75s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--i,0)*90ms + 120ms)}
  .js [data-reveal].is-visible{opacity:1;transform:none}
  .mast{position:relative;border-bottom-color:transparent}
  .mast::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:1px;background:var(--ink);transform-origin:0 50%;animation:golvet-rita 1.1s cubic-bezier(.65,0,.35,1) .1s both}
  @keyframes golvet-rita{from{transform:scaleX(0)}}
}
@media print{.js [data-reveal]{opacity:1!important;transform:none!important;transition:none!important}}
`;

const HEAD_JS = "<script>if('IntersectionObserver' in window)document.documentElement.classList.add('js');</script>";

const BODY_JS = `<script>
(function(){
  if(!('IntersectionObserver' in window)) return;
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  },{rootMargin:'0px 0px -8% 0px',threshold:0.05});
  window.observeAnimations=function(root){
    (root||document).querySelectorAll('[data-reveal]:not(.is-visible)').forEach(function(el){ io.observe(el); });
  };
  window.observeAnimations();
})();
</script>`;

const rev = (tag, i) => tag.replace(/>$/, ' data-reveal' + (i ? ' style="--i:' + i + '"' : '') + '>');

function addMotion(html) {
  let n = 0;
  const mark = (re, i) => { html = html.replace(re, m => { n++; return rev(m, i); }); };
  mark(/<section class="lead">/, 0);
  mark(/<div class="glance">/, 1);
  /* varje sektion för sig, så att förskjutningen börjar om i varje grupp och kalender */
  html = html.replace(/<section class="(?:week|group)">[\s\S]*?<\/section>/g, sec => {
    let k = 0;
    sec = sec.replace(/<h2>/, m => { n++; return rev(m, 0); });
    sec = sec.replace(/<p class="gsum">/, m => { n++; return rev(m, 1); });
    return sec.replace(/<li class="row"[^>]*>|<li>(?=<span class="cd">)/g, m => { n++; return rev(m, Math.min(k++, 3) + 1); });
  });
  if (!n || html.indexOf('</head>') < 0 || html.indexOf('</style>') < 0 || html.indexOf('</body>') < 0) throw new Error('hittade inget att animera');
  return html
    .replace('</style>', () => CSS + '</style>')
    .replace('</head>', () => HEAD_JS + '</head>')
    .replace('</body>', () => BODY_JS + '\n</body>');
}

module.exports = { addMotion };

if (require.main === module) {
  const fs = require('fs');
  const [inn, ut] = process.argv.slice(2);
  if (!inn || !ut) { console.error('Användning: node tools/motion.js in.html ut.html'); process.exit(1); }
  const out = addMotion(fs.readFileSync(inn, 'utf8'));
  fs.writeFileSync(ut, out);
  console.log('ok, ' + (out.match(/data-reveal/g) || []).length + ' element animeras');
}
