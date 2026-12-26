const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const committee=fs.existsSync('executive-motion.js');
const base='http://127.0.0.1:8123/';
const server=spawn('python3',['-m','http.server','8123','--bind','127.0.0.1'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  for(let i=0;i<30;i++){try{await new Promise((ok,no)=>http.get(base,r=>{r.resume();ok()}).on('error',no));break}catch{await sleep(100)}}
  const b=await chromium.launch({args:['--no-sandbox']});
  try{
    for(const width of [1366,360])for(const reducedMotion of ['reduce','no-preference']){
      const ctx=await b.newContext({viewport:{width,height:900},reducedMotion});
      const p=await ctx.newPage();const errors=[];const external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('data:'))external.push(r.url())});
      try{
        await p.goto(base+(committee?'index.html':'demo/v4.html'));
        const theme=p.locator('.exec-theme:visible').first();await theme.waitFor();
        const seen=new Set();
        for(let i=0;i<3;i++){
          await theme.click();const state=await p.locator('html').getAttribute('data-theme');seen.add(state);
          assert.equal(await theme.getAttribute('data-state'),state);
          const themes=await theme.boundingBox();assert(themes.height>=44);
          for(const lang of committee?['ar','en']:['ar']){
            if(committee&&await p.locator('html').getAttribute('lang')!==lang)await p.locator('.exec-language').click();
            assert.equal(await p.locator('html').getAttribute('lang'),lang);assert.equal(await p.locator('html').getAttribute('dir'),lang==='ar'?'rtl':'ltr');
            const companion=p.locator('[data-cpd-companion]:visible');
            assert.equal(await companion.count(),1);
            const href=await companion.getAttribute('href');
            assert.equal(href,committee?'https://cpdaatc.github.io/cpd-platform-/v4.html?release=20261226-2':'https://cpdaatc.github.io/cpd-committees-governance/?lang=ar&release=20261226-2');
            assert.equal(await companion.getAttribute('target'),'_blank');
            assert((await companion.getAttribute('rel')).includes('noopener'));
            assert.equal(await companion.innerText(),committee?(lang==='ar'?'المنصة التشغيلية | CPD Platform':'Open the CPD Platform'):'إطار حوكمة اللجان');
            const w=await p.evaluate(()=>({view:innerWidth,doc:document.documentElement.scrollWidth}));
            assert(w.doc<=w.view+1,'horizontal overflow '+JSON.stringify(w));
          }
          if(reducedMotion==='reduce')assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.exec-thumb')).transitionDuration),'0s');
        }
        assert.equal(seen.size,3);const themeBefore=await p.locator('html').getAttribute('data-theme');
        await p.reload();await theme.waitFor();assert.equal(await p.locator('html').getAttribute('data-theme'),themeBefore);
        if(committee){
          await p.locator('.nkb-fab').click();await p.locator('#nkbQ').waitFor();await p.locator('.nkb-x').click();
        }else{
          for(const role of ['ORGANIZATION_SYSTEM_ADMIN','AUDITOR','MANAGEMENT_VIEWER']){
            await p.locator('#role').selectOption(role);await p.locator('#loginForm button[type=submit]').click();
            await p.locator('#app:not(.hidden)').waitFor();
            assert.equal(await p.locator('.top-actions [data-cpd-companion]:visible').count(),1);
            const nav=await p.locator('.nav [data-page]:visible').evaluateAll(a=>a.map(e=>e.dataset.page));
            for(const id of nav){await p.locator('.nav [data-page="'+id+'"]').click();assert(await p.locator('#'+id+'.page').isVisible(),id)}
            if(role!=='ORGANIZATION_SYSTEM_ADMIN')assert.equal(await p.locator('[data-mutate]:not(:disabled)').count(),0);
            await p.locator('#logout').click();await p.locator('#login:not(.hidden)').waitFor();
          }
        }
        assert.equal(errors.length,0,errors.join('; '));assert.equal(external.length,0,external.join('; '));
        console.log('PASS',width,reducedMotion,committee?'ar/en':'ar');
      }finally{await ctx.close();}
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.kill());
