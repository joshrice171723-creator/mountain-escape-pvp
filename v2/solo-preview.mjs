// Standalone review only. No realm, account database or save files.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const port=43130
createServer(async(req,res)=>{
  const path=req.url.split('?')[0]
  res.setHeader('Cache-Control','no-store')
  if(req.headers.host!=='127.0.0.1:'+port){res.writeHead(403).end();return}
  if(path==='/review-character'||path==='/review-ratings'){res.writeHead(403).end('{}');return}
  if(req.method!=='GET'){res.writeHead(405).end();return}
  if(path==='/review-fit/list'){res.writeHead(200,{'Content-Type':'application/json'}).end('[]');return}
  try{
    if(path==='/play'||path==='/arena'||path==='/'){
      const html=await readFile(new URL('../solo-test/Solo.html',import.meta.url),'utf8')
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(path==='/play'?html.replace('<title>Riftmarch</title>','<title>Riftmarch · Offline test</title>'):html.replace('<head>','<head><meta name="arena-only">'))
      return
    }
    if(/^\/studio\/[a-z0-9_-]+\.glb$/i.test(path)){
      const mesh=await readFile(new URL('.'+path,import.meta.url))
      res.writeHead(200,{'Content-Type':'model/gltf-binary'}).end(mesh)
      return
    }
  }catch{res.writeHead(404).end();return}
  res.writeHead(404).end()
}).listen(port,'127.0.0.1')
