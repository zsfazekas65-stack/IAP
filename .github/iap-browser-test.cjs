const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({headless:true});
  let failures = 0;
  try {
    for (const viewport of [{width:1440,height:900},{width:820,height:1180},{width:390,height:844}]) {
      const page = await browser.newPage({viewport});
      await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:8765/') ? route.continue() : route.abort());
      for (const file of ['index.html','plc.html','villamosmuvek13.html','versenyfelkeszites13.html','vizsgafelkeszites13.html','elektrotechnika_felnott.html','villamosberendezesek_felnott.html','epuletvillamossag2_felnott_jelenleti.html','epuletvillamossag2_felnott_digitalis.html']) {
        const errors = [];
        const listener = e => errors.push(e.message);
        page.on('pageerror',listener);
        try {
          const response = await page.goto('http://127.0.0.1:8765/'+file,{waitUntil:'load'});
          assert(response.ok());
          await page.waitForTimeout(300);
          if(file !== 'index.html') assert.equal(await page.locator('.het').count(),36);
          assert.equal(errors.length,0,errors.join('; '));
          console.log('PASS',viewport.width,file);
        } catch(e) { failures++; console.error('FAIL',viewport.width,file,e.message); }
        finally {page.off('pageerror',listener);}
      }
      await page.close();
    }
  } finally { await browser.close(); }
  process.exitCode = failures ? 1 : 0;
})().catch(e=>{console.error(e);process.exitCode=1;});
