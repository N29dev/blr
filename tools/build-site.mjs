// Build GitHub Pages from tracked sources without changing the source tree.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,copyFileSync,lstatSync} from 'node:fs';
import {resolve,dirname,posix} from 'node:path';
import {fileURLToPath} from 'node:url';

export function versionedAsset(url,from,files,build){
  if(!/^(?:\/(?!\/)|\.\.?\/|[A-Za-z0-9_-])/.test(url)||/^[A-Za-z][A-Za-z0-9+.-]*:/.test(url))return url;
  const match=url.match(/^([^?#]+\.(?:m?js|css))(\?[^#]*)?(#.*)?$/i);
  if(!match)return url;
  const [,name,query='',hash='']=match;
  if(!from.endsWith('.html')&&!name.startsWith('/')&&!name.startsWith('./')&&!name.startsWith('../'))return url;
  const target=posix.normalize(name.startsWith('/')?name.slice(1):posix.join(posix.dirname(from),name));
  if(!files.has(target))return url;
  const params=query.slice(1).split('&').filter(p=>p&&!p.startsWith('__build='));
  params.push('__build='+build);
  return name+'?'+params.join('&')+hash;
}

export function navigationPage(from,source){
  // Keep embedded widgets, admin pages, test labs and redirect stubs out of transitions.
  return from.endsWith('.html')&&!/(?:^|\/)(?:admin(?:\.html|\/)|embed\/|replays-dev\/|avatar-lab\/|vfx-lab\/)/i.test(from)&&
    !/<meta\b[^>]*http-equiv\s*=\s*["']?refresh/i.test(source)&&
    /<body\b/i.test(source);
}

export function rewrite(source,from,files,build){
  let result=source.replace(/(["'])([^"'\s<>]+?\.(?:m?js|css)(?:\?[^"'\s<>#]*)?(?:#[^"'\s<>]*)?)\1/gi,
    (all,quote,url)=>quote+versionedAsset(url,from,files,build)+quote);
  if(from.endsWith('.css'))result=result.replace(/url\(\s*([^)"'\s]+)\s*\)/gi,(all,url)=>'url('+versionedAsset(url,from,files,build)+')');
  if(from.endsWith('.html')&&/<\/head\s*>/i.test(result)){
    const nav=navigationPage(from,result)&&files.has('site-transitions.css')&&files.has('site-transitions.js')?'<link rel="stylesheet" href="/site-transitions.css?__build='+build+'"><script defer src="/site-transitions.js?__build='+build+'"></script>':'';
    result=result.replace(/<\/head\s*>/i,()=>nav+'<meta name="blr-build" content="'+build+'"><script defer src="/site-updater.js?__build='+build+'"></script></head>');
  }
  return result;
}

async function main(){
  const build=process.env.GITHUB_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
  if(!/^[a-f0-9]{40}$/i.test(build))throw Error('Invalid build SHA');
  const out=resolve('_site');
  const tracked=execFileSync('git',['ls-files','-z'],{encoding:'utf8',maxBuffer:64*1024*1024}).split('\0').filter(Boolean);
  const files=new Set(tracked.filter(p=>!p.startsWith('.')&&!p.endsWith('.test.mjs')&&!p.endsWith('.test.js')||p.startsWith('.well-known/')));
  for(const p of files){
    if(!lstatSync(p).isFile())throw Error('Unexpected non-regular tracked file: '+p);
    const dest=resolve(out,p);if(!dest.startsWith(out+'/'))throw Error('Invalid path');
    mkdirSync(dirname(dest),{recursive:true});
    if(/\.(?:html|m?js|css)$/i.test(p))writeFileSync(dest,rewrite(readFileSync(p,'utf8'),p,files,build));
    else copyFileSync(p,dest);
  }
  const {catalog}=await import('../search/catalog.mjs');
  const readText=path=>readFileSync(path,'utf8');
  const articles=await catalog(path=>JSON.parse(readText(path)),readText);
  writeFileSync(resolve(out,'search/articles.json'),JSON.stringify(articles));
  writeFileSync(resolve(out,'site-build.json'),JSON.stringify({build})+'\n');
  console.log('Prepared '+files.size+' files for build '+build);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
