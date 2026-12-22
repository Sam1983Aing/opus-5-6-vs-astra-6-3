import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs'
const pack=await build({entryPoints:['src/ride.js'],bundle:true,minify:true,write:false,target:'safari16',legalComments:'inline',metafile:true})
const fonts={Archivo:'-variable/archivo/files/archivo-latin-standard-normal',Anton:'/anton/files/anton-latin-400-normal',Mono:'/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal'}
const css=Object.entries(fonts).map(([key,src])=>'@font-face{font-family:'+key+';font-weight:100 1000;src:url(data:font/woff2;base64,'+read('node_modules/@fontsource'+src+'.woff2','base64')+')}').join('')
let shell=read('src/stage.html','utf8').replace('/*STYLES*/',()=>css+read('src/cover.css','utf8')+read('src/tour.css','utf8')+read('src/hud.css','utf8')+read('src/boot.css','utf8')).replace(':plate:',read('art/pass.png','base64')).replace('/*RIDE*/',()=>pack.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
if(existsSync('art/wide-first.jpg')&&existsSync('art/tall-first.jpg')){
 const first=n=>'data:image/jpeg;base64,'+read('art/'+n+'-first.jpg','base64')
 const sets=[['tall','(max-aspect-ratio:609/1000)'],['portrait','(max-aspect-ratio:97/100)'],['square','(max-aspect-ratio:1539/1000)'],['cinema','(min-aspect-ratio:1644/1000)']]
 const sources=sets.filter(([key])=>existsSync('art/'+key+'-first.jpg')).map(([key,media])=>'<source media="'+media+'" srcset="'+first(key)+'">').join('')
 shell=shell.replace('<!--FIRST_FRAME-->','<picture id="opening" aria-hidden="true">'+sources+'<img id="firstLight" alt="" fetchpriority="high" src="'+first('wide')+'"></picture>')
}
const notices=['Three','Archivo','Anton','ibm-plex-mono','MengTo'].map(k=>read('licenses/'+k+'.txt','utf8')).join('\n')
const html=shell+'\n<!--\n'+notices.replace(/--/g,'- -')+'\n-->'
write('outputs/Cloudbreak.html',html)
write('work/modules.json',JSON.stringify(Object.keys(pack.metafile.inputs)))
console.log(Buffer.byteLength(html),'bytes')
