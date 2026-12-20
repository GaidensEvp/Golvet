#!/usr/bin/env node
/*
Ordmärket: G:et i "Golvet" ersätts av G-logotypen (g-mark.png i repots rot), så att ordet läser logotyp + "olvet".
Logotypen läggs in som en mask, så att färgen följer ljust/mörkt läge. För skärmläsare och vid kopiering finns
bokstaven G kvar som dold text. Saknas g-mark.png eller ordmärket lämnas sidan orörd (anroparen fångar felet).

Används av make_idag.js efter bygget. Går också att köra för sig:
  node tools/logo.js in.html ut.html [REPO]
*/
'use strict';
const fs = require('fs'), path = require('path');

const FROM = '<span class="word">Golvet</span>';
const TO = '<span class="word"><span class="sr">G</span><span class="gm" aria-hidden="true"></span>olvet</span>';

function addLogo(html, repo) {
  const png = fs.readFileSync(path.join(repo, 'g-mark.png')).toString('base64');
  if (html.split(FROM).length !== 2) throw new Error('hittar inte ordmärket i sidhuvudet');
  if (html.split('</style>').length < 2) throw new Error('hittar ingen style-del');
  const css = '\n.word .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    '\n.word .gm{--m:url(data:image/png;base64,' + png + ');display:inline-block;width:.84em;height:.87em;margin-right:.04em;vertical-align:-.06em;background:#2C5138;-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}' +
    '\n@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]) .word .gm{background:var(--up)} }' +
    '\n:root[data-theme="dark"] .word .gm{background:var(--up)}\n';
  return html.replace(FROM, () => TO).replace('</style>', () => css + '</style>');
}

module.exports = { addLogo };

if (require.main === module) {
  const [inn, ut, repo] = process.argv.slice(2);
  if (!inn || !ut) { console.error('Användning: node tools/logo.js in.html ut.html [REPO]'); process.exit(1); }
  fs.writeFileSync(ut, addLogo(fs.readFileSync(inn, 'utf8'), repo || path.join(__dirname, '..')));
  console.log('ok');
}
