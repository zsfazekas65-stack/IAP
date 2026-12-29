const { chromium } = require('playwright');
const fs = require('node:fs');
(async()=>{
 const browser=await chromium.launch();
 fs.mkdirSync('visual-comparison',{recursive:true});
 try {
 for(const width of [1440,820,390]){
 const page=await browser.newPage({viewport:{width,height:900}});
 await page.route('**/*',r=>/^http:\/\/127\.0\.0\.1:876[56]\//.test(r.request().url())?r.continue():r.abort());
 for(const file of ['index.html','tanulo.html','oktato.html','plc.html','versenyfelkeszites13.html','epuletvillamossag2_felnott_digitalis.html']){
 for(const [label,port] of [['original',8766],['maintained',8765]]){
 await page.goto('http://127.0.0.1:'+port+'/'+file);
 await page.waitForTimeout(300);
 await page.screenshot({path:'visual-comparison/'+file+'-'+width+'-'+label+'.png',animations:'disabled'});
 }
 }
 await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
