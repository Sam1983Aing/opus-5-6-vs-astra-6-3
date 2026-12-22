import {readFileSync as read,writeFileSync,existsSync} from 'node:fs'
import {build} from 'esbuild'
const b64=p=>read(p).toString('base64')
const js=(await build({entryPoints:['src/main.js'],bundle:true,format:'iife',minify:!process.argv.includes('--dev'),write:false,target:'es2022',legalComments:'none'})).outputFiles[0].text
const css=read('src/style.css','utf8').replace(/FONT-(\w+)/g,(_,f)=>`data:font/woff2;base64,${b64(`node_modules/@fontsource-variable/${f}/files/${f}-latin-${'wdth'}-normal.woff2`)}`)
 .replace('POSTER',existsSync('art/poster.jpg')?'data:image/jpeg;base64,'+b64('art/poster.jpg'):'data:,')
const notes=['three','@fontsource-variable/anybody','@fontsource-variable/archivo'].map(n=>n+'\n'+read(`node_modules/${n}/LICENSE`,'utf8')).join('\n\n').replaceAll('--','- -')
const html=read('src/index.html','utf8').replace('/*STYLE*/',()=>css).replace('/*SCRIPT*/',()=>js.replaceAll('</script','<\\/script')).replace('<!--CREDITS-->',()=>'<!--\n'+notes+'\n-->')
writeFileSync('Petrichor.html',html);console.log('Petrichor.html',(html.length/1e6).toFixed(2)+' MB')
