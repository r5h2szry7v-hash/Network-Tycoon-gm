// Local stand-in for Firebase Hosting: directory index, gzip, same cache headers.
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const root=path.resolve(process.argv[2]),port=+process.argv[3]||8080,logFile=process.argv[4]||'';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff2':'font/woff2','.txt':'text/plain'};
http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);
  let f=path.join(root,p);
  if(!f.startsWith(root)){res.writeHead(403);return res.end();}
  try{ if(fs.statSync(f).isDirectory()){ if(!p.endsWith('/')){res.writeHead(301,{Location:p+'/'});return res.end();} f=path.join(f,'index.html'); } }catch(e){}
  fs.readFile(f,(err,buf)=>{
    if(err){res.writeHead(404,{'content-type':'text/html'});return res.end('not found');}
    const ext=path.extname(f), t=types[ext]||'application/octet-stream';
    const h={'content-type':t,'cache-control':/\.(png|jpe?g|webp|svg|woff2?)$/.test(f)?'public, max-age=86400':'no-cache, max-age=0, must-revalidate'};
    if(/service-worker\.js|version\.json/.test(f)) h['cache-control']='no-cache, no-store, must-revalidate';
    if(/text|javascript|json|svg|manifest/.test(t)&&/gzip/.test(req.headers['accept-encoding']||'')){h['content-encoding']='gzip';buf=zlib.gzipSync(buf,{level:9});}
    h['content-length']=buf.length; res.writeHead(200,h); res.end(buf); if(logFile) fs.appendFileSync(logFile,Date.now()+' '+buf.length+' '+req.url+'\n');
  });
}).listen(port,()=>console.log('serving',root,'on',port));
