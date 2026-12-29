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
      try {
        await page.goto('http://127.0.0.1:8765/index.html');
        await page.locator('a.student').click();
        assert(page.url().endsWith('/tanulo.html'));
        await page.locator('a.subject[href="plc.html"]').click();
        assert(page.url().endsWith('/plc.html'));
        assert.equal(await page.locator('.het').count(),36);
        await page.goto('http://127.0.0.1:8765/oktato.html');
        await page.locator('a[href="orarend.html"]').click();
        assert(page.url().endsWith('/orarend.html'));
        await page.goto('http://127.0.0.1:8765/versenyfelkeszites13.html');
        assert.equal(await page.locator('a[aria-disabled="true"][href]').count(),0);
        const pdf = await page.locator('a[href="ppt/versenyfelkeszites13/01_het.pdf"]').getAttribute('href');
        assert((await page.request.get('http://127.0.0.1:8765/'+pdf)).ok());
        console.log('PASS navigation and PDF',viewport.width);
      } catch(e) { failures++; console.error('FAIL navigation',viewport.width,e.message); }
      await page.close();
    }
  } finally { await browser.close(); }
  process.exitCode = failures ? 1 : 0;
})().catch(e=>{console.error(e);process.exitCode=1;});
