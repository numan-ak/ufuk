// Yayından önce dosya adreslerine sürüm ekler (app.js?v=...). Böylece tarayıcı yeni sayfayı eski dosyalarla karıştıramaz.
import fs from 'node:fs';
const [klasor, surum] = process.argv.slice(2), v = '?v=' + surum;
const degis = (yol, ...kural) => { let s = fs.readFileSync(yol, 'utf8'); for (const [a, b] of kural) s = s.replace(a, b); fs.writeFileSync(yol, s); };
degis(`${klasor}/index.html`, [/(href="stil\.css|src="js\/\w+\.js)"/g, `$1${v}"`]);
for (const f of fs.readdirSync(`${klasor}/js`)) degis(`${klasor}/js/${f}`, [/(from '\.\/\w+\.js)'/g, `$1${v}'`]);
degis(`${klasor}/sw.js`, [/'(stil\.css|js\/\w+\.js)'/g, `'$1${v}'`], [/SURUM = '(ufuk-\d+)'/, `SURUM = '$1-${surum}'`], ['/^ufuk-\\d+$/', '/^ufuk-\\d+(-\\w+)?$/']);
