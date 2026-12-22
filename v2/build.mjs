import {terrainWorkerDefine} from './terrain-worker-build.mjs'
import { build } from 'esbuild';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { existsSync, readdirSync, realpathSync } from 'node:fs';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const modules = existsSync('node_modules/esbuild') ? 'node_modules' : '../node_modules';
const published = modules === 'node_modules' ? '../outputs' : '../../outputs'
const output = process.env.RIFT_TEST_OUTPUT || published
// Staging never consumes a release number. Only the deployed page sets the next one.
async function lastRelease(){
  const file=published+'/Riftmarch.html'
  if(!existsSync(file))return 61
  const page=await readFile(file,'utf8')
  const match=page.match(/<!-- private-release: (\d+) -->\s*$/)
  if(match)return Number(match[1])
  if(page.includes('09.12A.61'))return 61
  throw Error('Unknown published version; refusing to reuse a release number')
}
const previous=await lastRelease()
// A later preview can coexist with the next release in QA. Promotion still
// requires the immediate successor of the live release.
const release=Number(process.env.RIFT_STAGE_VERSION??(previous+1))
if(process.env.RIFT_STAGE_VERSION!==undefined){
  if(!process.env.RIFT_TEST_OUTPUT||!Number.isSafeInteger(release)||release<=previous)
    throw Error('Preview version requires a staging folder and a later release number')
  await mkdir(output,{recursive:true})
  if(realpathSync(output)===realpathSync(published))throw Error('Cannot override the published version')
}
const version='09.12A.'+release
console.log('Preparing V'+version)
const revision=crypto.randomUUID()
const template = await readFile('index.html', 'utf8');
const bundle = await build({
  define:{__CLIENT_VERSION__:JSON.stringify(version),__PRIVATE_BUILD__:JSON.stringify(revision),...await terrainWorkerDefine(),__REVIEW_MOBS__:JSON.stringify((await import('./review-mobs.mjs')).reviewMobs()),__STUDIO_FILES__:JSON.stringify(readdirSync('studio').filter(n=>n.endsWith('.glb')))},
  absWorkingDir: process.cwd(),
  entryPoints: ['main.js'], bundle: true, write: false, minify: true,
  outfile: 'riftmarch.js', format: 'iife', target: 'es2020', legalComments: 'inline',
  loader: Object.fromEntries(['glb','woff','woff2','ttf','png','webp','jpg','svg','gif','mp3','ogg','wav']
    .map(ext => ['.' + ext, 'dataurl'])),
});
const js = bundle.outputFiles.find(f => f.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script');
const css = bundle.outputFiles.find(f => f.path.endsWith('.css')).text.replace(/<\/style/gi, '<\\/style');
const licenses = await Promise.all(['three','@fontsource/cinzel','@fontsource/barlow-condensed']
  .map(async dep => dep + '\n' + await readFile(modules + '/' + dep + '/LICENSE','utf8')));
const notices = licenses.join('\n\n').replace(/--/g,'- -');
for(const marker of ['<!--CSS-->','<!--JS-->']){
  if(template.split(marker).length !== 2) throw Error('Invalid template placeholder ' + marker);
}
if(/url\(\s*['"]?(?:https?:|\.\/|\.\.\/)/i.test(css)) throw Error('External CSS asset');
const html = template.replace('<!--CSS-->', () => '<style>'+css+'</style>')
  .replace('<!--JS-->', () => '<script>'+js+'</script>') + '\n<!-- Third-party licenses\n' + notices + '\n-->\n<!-- private-release: '+release+' -->\n';
if(await lastRelease()!==previous)throw Error("Deployment changed while building. Rebuild against the new version.")
await mkdir(output,{recursive:true});
const modeMarker=' data-mode="solo"'
const soloPage=html.replace('<html lang="en">','<html lang="en"'+modeMarker+'>')
if(soloPage===html||soloPage.replace(modeMarker,'')!==html)throw Error('Mode parity failed')

// Keep the original game URL current. A refresh must only see a complete build.
for (const filename of ['Riftmarch-v2.html', 'Riftmarch.html', 'Solo.html']) {
  const target = output + '/' + filename;
  const stage = target + '.' + process.pid + '.tmp';
  // The mode marker is the only difference. Never patch the generated JS.
  const page=filename==='Solo.html'?soloPage:html
  if(filename==='Solo.html'&&page===html)throw Error('Missing solo bootstrap marker')
  await writeFile(stage, page);
  await rename(stage, target);
  console.log(target + ' built (' + Buffer.byteLength(page) + ' bytes)');
}


const marker=output+'/private-build.txt'
await writeFile(marker+'.'+process.pid,revision)
await rename(marker+'.'+process.pid,marker)
