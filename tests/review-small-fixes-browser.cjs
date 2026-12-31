// Risk panel fits laptop screens, white-on-orange buttons are readable, and R2Q says so when the text is Arabic.
const assert=require('assert'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const base=process.env.QUEST_BASE_URL||'http://127.0.0.1:4173/';
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();
  for(const width of [1280,1366,1536,1920]){
   await page.setViewportSize({width,height:900});
   await page.goto(base+'tools/rbt-register.html');
   await page.waitForSelector('.iso-chip');
   const r=await page.evaluate(()=>{const card=document.querySelector('.top-grid').children[1].getBoundingClientRect();let right=0;document.querySelectorAll('.top-grid *').forEach(e=>{right=Math.max(right,e.getBoundingClientRect().right);});return {card:card.right,right,cut:[...document.querySelectorAll('.iso-name')].filter(e=>e.scrollWidth>e.clientWidth).length};});
   assert(r.card<=width&&r.right<=width,`risk panel is cut off at ${width}px: ${JSON.stringify(r)}`);
   assert.strictEqual(r.cut,0,`quality characteristic names are shortened at ${width}px`);
  }
  const root=path.join(__dirname,'..');
  const pages=fs.readdirSync(root).filter(f=>f.endsWith('.html')).concat(fs.readdirSync(path.join(root,'tools')).filter(f=>f.endsWith('.html')).map(f=>'tools/'+f));
  for(const file of pages){
   await page.goto(base+file);
   const weak=await page.evaluate(()=>{
    const rgb=s=>s.match(/[\d.]+/g).map(Number),lum=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4;});return 0.2126*f[0]+0.7152*f[1]+0.0722*f[2];};
    return [...document.querySelectorAll('button,a.btn')].filter(b=>b.textContent.trim()).map(b=>{const s=getComputedStyle(b),bg=rgb(s.backgroundColor);if(bg[3]===0||!(bg[0]>170&&bg[2]<70&&bg[1]>50&&bg[1]<150))return null;const a=lum(rgb(s.color)),c=lum(bg);return {text:b.textContent.trim().slice(0,40),ratio:(Math.max(a,c)+0.05)/(Math.min(a,c)+0.05)};}).filter(x=>x&&x.ratio<4.5);
   });
   assert.deepStrictEqual(weak,[],`${file} has hard-to-read orange buttons`);
  }
  await page.goto(base+'requirements-intelligence.html');
  const notice=page.locator('#languageNotice');
  await page.fill('#requirementsInput','كعميل، أريد تحويل الأموال بين حساباتي حتى أتمكن من إدارة أموالي.');
  await page.click('#analyzeButton');
  assert(await notice.isVisible()&&/English requirements only/.test(await notice.innerText()));
  assert(!await page.locator('#results').isVisible(),'an Arabic story must not get a score');
  await page.fill('#requirementsInput','As a customer, I want to transfer money between my accounts so that I can manage my funds.');
  assert(!await notice.isVisible(),'the notice goes away when the text changes');
  await page.click('#analyzeButton');
  assert(await page.locator('#results').isVisible()&&!await notice.isVisible());
  await page.fill('#requirementsInput','As a customer, I want to transfer money between my accounts so that I can manage my funds.\nكعميل، أريد عرض الرصيد.');
  await page.click('#analyzeButton');
  assert(await page.locator('#results').isVisible()&&/Some lines are in Arabic/.test(await notice.innerText()));
 }finally{await browser.close();}
 console.log('PASS: risk panel, orange buttons and the R2Q Arabic message.');
})().catch(e=>{console.error(e);process.exit(1);});
