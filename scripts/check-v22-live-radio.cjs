const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const urls=[
 'https://service.webvideocore.net/CL1olYogIrDWvwqiIKK7eCxOS4PStqG9DuEjAr2ZjZQtvS3d4y9r0cvRhvS17SGN/a_7a4vuubc6mo8.m3u8',
 'https://live.kwikmotion.com/sbrksaquranradiolive/srpksaquranradio/playlist.m3u8'];
 const results=await Promise.all(urls.map(async(url,i)=>{
 const page=await browser.newPage();
 await page.route('https://localhost/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><button id="play">Play</button><script src="https://localhost/hls.js"></script>'}));
 await page.route('https://localhost/hls.js',r=>r.fulfill({path:'www/vendor/hls-1.6.13.light.min.js',contentType:'application/javascript'}));
 await page.goto('https://localhost/');
 await page.evaluate(url=>{
 window.result=null;document.querySelector('button').onclick=()=>{
 const a=new Audio();a.muted=true;const hls=new Hls({enableWorker:false,lowLatencyMode:false});window.hls=hls;window.a=a;
 hls.on(Hls.Events.ERROR,(_,d)=>{if(d.fatal)window.result={error:d.details}});
 hls.attachMedia(a);hls.loadSource(url);
 a.play().catch(e=>{window.result={error:e.message}});
 let count=0;const interval=setInterval(()=>{if(a.currentTime>0&&!a.paused&&++count>2){window.result={playing:true};clearInterval(interval)}},500);
 };
 },url);
 await page.click('#play');let result;
 try{await page.waitForFunction(()=>window.result!==null,{},{timeout:30000});result=await page.evaluate(()=>window.result)}catch(e){result={error:'timeout'}}
 console.log(i===0?'Cairo':'Saudi',JSON.stringify(result));await page.close();return result;
 }));
 assert.ok(results.every(x=>x.playing),'At least one station was not actually decoded by the browser');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});