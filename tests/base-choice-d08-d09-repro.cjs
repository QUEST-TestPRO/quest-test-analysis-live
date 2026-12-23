const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true}),context=await browser.newContext(),page=await context.newPage({viewport:{width:1440,height:900}});
 const failures=[],runtimeErrors=[];
 const protocol=process.env.QUEST_TEST_PROTOCOL||'http';
 const root=process.env.QUEST_PACKAGE_ROOT||'/tmp/quest-v7356-site';
 const url=path=>protocol==='file'?'file://'+root+'/'+path:'http://127.0.0.1:4173/'+path;
 const check=(name,ok,detail='')=>{console.log(`${ok?'PASS':'FAIL'}: ${name}${detail?' — '+detail:''}`);if(!ok)failures.push(name)};
 page.on('pageerror',e=>runtimeErrors.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')runtimeErrors.push('console: '+m.text())});
 try{
  await page.goto(url('project-portfolio.html'),{waitUntil:'networkidle'});
  await page.locator('#newProjectBtn').click();
  await page.locator('#projectName').fill('D08 Base Choice Reproduction');
  await page.locator('#projectCode').fill('D08-REPRO');
  await page.getByRole('button',{name:'Create Project'}).click();
  await page.locator('.notice.ok').waitFor({timeout:10000});
  await page.locator('.project').filter({hasText:'D08 Base Choice Reproduction'}).waitFor();
  await page.goto(url('tools/base-choice.html'),{waitUntil:'networkidle'});
  await page.waitForSelector('#quest-suite-global-header');
  await page.waitForFunction(()=>{const e=document.querySelector('#testpro-sticky-toolbar .tp-project-save-status');return e&&/^(Loaded|New project data|Saved)/.test(e.textContent)});
  const state=await page.evaluate(async()=>{
   const repo=window.QUESTTestAnalysisProjectRepository,adapter=window.QUESTToolPersistence;
   return {title:document.title,activeProjectId:await repo?.getActiveProjectId(),adapter:!!adapter,toolKey:adapter?.toolKey,saveDesign:typeof adapter?.saveDesign,listDesigns:typeof adapter?.listDesigns,snapshot:typeof adapter?.snapshot,projectStatus:document.querySelector('#testpro-sticky-toolbar .tp-project-save-status')?.textContent,globalProject:document.querySelector('#quest-suite-global-header .qsg-project')?.textContent};
  });
  console.log('v7.3.56 Base Choice runtime state: '+JSON.stringify(state));
  check('Exact v7.3.56 Base Choice loads a named-design adapter',state.adapter&&state.toolKey==='base-choice'&&state.saveDesign==='function'&&state.listDesigns==='function'&&state.snapshot==='function',JSON.stringify(state));
  check('Exact v7.3.56 Base Choice has an active project',!!state.activeProjectId,JSON.stringify(state));
  await page.locator('#quest-suite-global-header button',{hasText:'Saved Designs'}).click();
  await page.locator('#quest-saved-designs-dialog').waitFor({state:'visible'});
  const initialMessage=await page.locator('#qsd-message').innerText();
  console.log('Saved Designs initial message: '+initialMessage);
  await page.locator('#qsd-name').fill('Room Reservation');
  await page.locator('#qsd-save-new').click();
  await page.waitForTimeout(1000);
  const result=await page.evaluate(()=>({message:document.querySelector('#qsd-message')?.textContent.trim(),designs:document.querySelectorAll('#qsd-list .qsd-item').length,adapter:typeof window.QUESTToolPersistence?.saveDesign,activeProjectStatus:document.querySelector('#testpro-sticky-toolbar .tp-project-save-status')?.textContent}));
  console.log('v7.3.56 Save Design result: '+JSON.stringify(result));
  check('Save Design does not display the reported readiness error',result.message!=='This tool is not ready for named designs.',JSON.stringify(result));
  check('Room Reservation is persisted as a named design',result.message==='Design saved: Room Reservation'&&result.designs===1,JSON.stringify(result));
  await page.reload({waitUntil:'networkidle'});
  await page.waitForSelector('#quest-suite-global-header');
  await page.locator('#quest-suite-global-header button',{hasText:'Saved Designs'}).click();
  await page.locator('#qsd-list').getByText('Room Reservation').waitFor({timeout:10000});
  check('Room Reservation remains available after reload',await page.locator('#qsd-list .qsd-item').count()===1);
  check('No browser runtime errors occurred',runtimeErrors.length===0,JSON.stringify(runtimeErrors));
 }catch(e){console.error(e);failures.push(e.message)}
 finally{await browser.close()}
 if(failures.length){console.error('D08/D09 exact-package reproduction failed: '+failures.join('; '));process.exit(1)}
 console.log('Exact v7.3.56 D08/D09 reproduction checks passed for '+protocol+'.');
})();
