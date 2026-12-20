'use strict';
/*
Rörelse för Golvet: samma sorts animationer som på gaidens.se, anpassade till Golvets sida.

  - Linjen under Golvet ritas från vänster när sidan öppnas, och den tjocka linjen i sidfoten
    ritas när man når den.
  - Dagens läge, rubriker, kalenderpunkter, bolagsrader och övriga block tonar in och glider upp
    lite när de kommer in i bild, en i taget. Linjen ovanför varje rad ritas samtidigt.
  - Ankarlänkar (till exempel bolagen under Berörs) scrollar mjukt.

Allt ligger i prefers-reduced-motion: no-preference, och inget göms om JavaScript saknas.
Efteråt ser sidan exakt ut som utan animationer.

Används av make_idag.js. Kan också köras på en färdig sida:
  node tools/motion.js index.html
*/

const MARK = 'id="rorelse"';

const CSS = `
@media (prefers-reduced-motion: no-preference){
  html.rorelse{scroll-behavior:smooth}
  .rorelse [data-reveal]{opacity:0;transform:translateY(14px);transition:opacity .6s ease,transform .75s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--i,0)*90ms + 120ms)}
  .rorelse [data-reveal].is-visible{opacity:1;transform:none}
  .rorelse .mast,.rorelse .row,.rorelse .cal li,.rorelse footer{position:relative}
  .rorelse .mast{border-bottom-color:transparent}
  .rorelse .row,.rorelse .cal li{border-top-color:transparent}
  .rorelse footer{border-top-color:transparent}
  .rorelse .mast::after,.rorelse .row::before,.rorelse .cal li::before,.rorelse footer::before{content:"";position:absolute;left:0;right:0;height:1px;background:var(--line);transform:scaleX(0);transform-origin:0 50%;transition:transform 1.1s cubic-bezier(.65,0,.35,1) calc(var(--i,0)*90ms + 120ms)}
  .rorelse .mast::after{bottom:-1px;background:var(--ink);transition-duration:1.2s;transition-delay:.1s}
  .rorelse .row::before,.rorelse .cal li::before{top:-1px}
  .rorelse footer::before{top:-3px;height:3px;background:var(--ink)}
  .rorelse .mast.is-visible::after,.rorelse .row.is-visible::before,.rorelse .cal li.is-visible::before,.rorelse footer.is-visible::before{transform:scaleX(1)}
}
@media print{
  .rorelse [data-reveal]{opacity:1!important;transform:none!important;transition:none!important}
  .rorelse .mast::after,.rorelse .row::before,.rorelse .cal li::before,.rorelse footer::before{transform:none!important;transition:none!important}
}
`;

const HEAD_JS = "<script>if('IntersectionObserver' in window)document.documentElement.classList.add('rorelse')</script>";

const BODY_JS = `<script>
(function(){
  if(!('IntersectionObserver' in window)) return;
  var show=new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('is-visible'); show.unobserve(e.target); } });
  },{rootMargin:'0px 0px -8% 0px',threshold:0.05});
  /* Kör igen med en behållare om något läggs in med JavaScript senare */
  window.observeAnimations=function(root){
    [].forEach.call((root||document).querySelectorAll('[data-reveal]:not(.is-visible),[data-line]:not(.is-visible)'),function(el){ show.observe(el); });
  };
  window.observeAnimations();
})();
</script>`;

/* Numrerar träffar i ordning, så att förskjutningen kan börja om i varje grupp */
function numbered(text, re, make) {
  let i = 0;
  return text.replace(re, m => make(m, i++));
}

function addMotion(html) {
  try {
    if (typeof html !== 'string' || html.indexOf(MARK) > -1) return html;
    if (html.indexOf('</head>') < 0 || html.lastIndexOf('</body>') < 0) return html;
    let h = html;

    h = h.replace('<div class="mast">', '<div class="mast" data-line>');
    h = h.replace('<section class="lead"><p class="eyebrow">', '<section class="lead"><p class="eyebrow" data-reveal>');
    h = h.replace('<h1>', '<h1 data-reveal style="--i:1">');
    h = h.replace('<div class="glance">', '<div class="glance" data-reveal style="--i:2">');
    h = h.replace('<div class="mine" id="mine">', '<div class="mine" id="mine" data-reveal style="--i:3">');
    h = h.replace('<p class="legend" style="margin-top:34px">', '<p class="legend" data-reveal style="margin-top:34px">');
    h = h.replace('<section class="wish" id="onska"', '<section class="wish" id="onska" data-reveal');
    h = h.replace('<details class="back">', '<details class="back" data-reveal>');

    h = h.replace(/<section class="(week|group|wishnow)">([\s\S]*?)<\/section>/g, (all, kind, inner) => {
      const wish = kind === 'wishnow';
      let s = inner;
      s = s.replace('<p class="eyebrow">', '<p class="eyebrow" data-reveal>');
      s = s.replace('<h2>', wish ? '<h2 data-reveal style="--i:1">' : '<h2 data-reveal>');
      s = s.replace('<p class="gsum">', '<p class="gsum" data-reveal style="--i:' + (wish ? 2 : 1) + '">');
      s = numbered(s, /<li class="row"/g, (m, i) => m + ' data-reveal style="--i:' + (2 + i % 4) + '"');
      s = s.replace(/<ul class="cal">([\s\S]*?)<\/ul>/, (u, items) =>
        '<ul class="cal">' + numbered(items, /<li>/g, (m, i) => '<li data-reveal style="--i:' + (2 + i % 4) + '">') + '</ul>');
      s = numbered(s, /<p class="wa">/g, (m, i) => '<p class="wa" data-reveal style="--i:' + (3 + i % 3) + '">');
      s = s.replace('<p class="legend">', '<p class="legend" data-reveal style="--i:2">');
      return '<section class="' + kind + '">' + s + '</section>';
    });

    h = h.replace('<footer>', '<footer data-line>');

    h = h.replace('</head>', '<style ' + MARK + '>' + CSS + '</style>' + HEAD_JS + '</head>');
    const end = h.lastIndexOf('</body>');
    h = h.slice(0, end) + BODY_JS + '\n' + h.slice(end);
    return h;
  } catch (e) {
    return html;
  }
}

module.exports = { addMotion };

if (require.main === module) {
  const fs = require('fs');
  const file = process.argv[2];
  if (!file) { console.error('Användning: node tools/motion.js <index.html>'); process.exit(1); }
  const before = fs.readFileSync(file, 'utf8');
  const after = addMotion(before);
  if (after === before) console.log('oförändrad: ' + file + ' (redan tillagd eller okänd mall)');
  else { fs.writeFileSync(file, after, 'utf8'); console.log('ok ' + file); }
}
