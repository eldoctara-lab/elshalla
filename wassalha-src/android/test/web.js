const puppeteer=require('/tmp/shot/node_modules/puppeteer-core');
const fs=require('fs');
(async()=>{
 const base=process.env.BASE, tok=process.env.TOK, OUT='/downloads/wassalha';
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--hide-scrollbars']});
 const p=await b.newPage(); await p.setViewport({width:390,height:844,deviceScaleFactor:2});
 await p.goto(base+'/w?t='+tok,{waitUntil:'domcontentloaded'});
 await new Promise(r=>setTimeout(r,1200));
 await p.screenshot({path:OUT+'/v41-web-recv.png'});
 const info=await p.evaluate(()=>({title:document.title,body:document.body.innerText.slice(0,300),links:[...document.querySelectorAll('a')].map(a=>a.getAttribute('href')).slice(0,5),btns:[...document.querySelectorAll('button')].map(b=>b.textContent).slice(0,5)}));
 console.log(JSON.stringify(info));
 // bad token
 const p2=await b.newPage(); await p2.setViewport({width:390,height:844,deviceScaleFactor:2});
 await p2.goto(base+'/w?t=wrongtoken',{waitUntil:'domcontentloaded'});
 await new Promise(r=>setTimeout(r,900));
 await p2.screenshot({path:OUT+'/v41-web-badtoken.png'});
 console.log('bad:', JSON.stringify(await p2.evaluate(()=>document.body.innerText.slice(0,160))));
 await b.close();
})().catch(e=>{console.error('ERR',e.message);process.exit(1);});
