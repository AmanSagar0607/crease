// Local dev only: playwright-cli run-code --filename scripts/developers-ui-check.js
// Synthetic fixtures and mocked rotation; no production key is changed.
async (page) => {
  await page.context().grantPermissions(['clipboard-read','clipboard-write'],{origin:'http://localhost:3000'});
  let configured=true,rotateCalls=0;
  await page.route('**/api/projects/**/overview?**',route=>route.fulfill({json:{ai_traffic:{crawler_key_configured:configured,explorer:{collector_latest_at:'2026-12-04T04:00:00Z'}}}}));
  await page.route('**/api/projects/**/ai-crawler-key',route=>{rotateCalls++;return route.fulfill({status:201,json:{crawler_key:'Zappa_SYNTHETIC_BROWSER_TEST_KEY'}});});
  await page.goto('http://localhost:3000/design-preview/developers');
  await page.getByRole('button',{name:'Rotate private crawler key',exact:true}).waitFor();
  if(await page.locator('#crawler-key h2').evaluate(el=>el!==document.activeElement))throw Error('Deep-link heading not focused');
  const nav=page.getByRole('group',{name:'Developers',exact:true});
  if(await nav.getByRole('link').count()!==4)throw Error('Developer sidebar mismatch');
  if(await page.getByText('Setup and private key',{exact:true}).count())throw Error('Old setup accordion remains');
  await page.getByRole('button',{name:'Rotate private crawler key',exact:true}).click();
  await page.getByRole('button',{name:'Rotate key',exact:true}).click();
  await page.getByRole('heading',{name:'Save your new private key'}).waitFor();
  const done=page.getByRole('button',{name:'Done',exact:true});
  if(!await done.isDisabled())throw Error('Missing acknowledgement guard');
  await page.keyboard.press('Escape');
  if(!await done.isVisible())throw Error('Escape discarded key');
  const env=await page.locator('#crawler-key').innerText();
  if(env.includes('Zappa_SYNTHETIC_BROWSER_TEST_KEY'))throw Error('Secret leaked outside dialog');
  await page.getByRole('button',{name:'Copy new private crawler key',exact:true}).click();
  await page.getByRole('checkbox').check();await done.click();
  if(await page.getByText('Zappa_SYNTHETIC_BROWSER_TEST_KEY',{exact:true}).count())throw Error('Secret retained after close');
  await page.getByRole('button',{name:'Copy project environment variable',exact:true}).click();
  const clipboard=await page.evaluate(()=>navigator.clipboard.readText());if(clipboard!=='ZAPPA_PROJECT_ID=11111111-1111-4111-8111-111111111111')throw Error('Environment copy mismatch');
  await page.getByRole('tab',{name:'Endpoints',exact:true}).click();
  if(!page.url().includes('tab=endpoints'))throw Error('Tabs not URL synced');
  await page.getByRole('tab',{name:'Keys',exact:true}).click();
  for(const width of [375,768,1280])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:950});
    await page.evaluate(theme=>{document.documentElement.setAttribute('data-theme',theme);document.documentElement.classList.toggle('dark',theme==='dark');},theme);
    await page.screenshot({path:`output/developers-${width}-${theme}.png`,fullPage:true});
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
    if(overflow)throw Error(`Page overflow at ${width} ${theme}`);
  }
  await page.setViewportSize({width:375,height:950});
  await page.getByRole('tab',{name:'Endpoints',exact:true}).click();
  await page.goBack();
  await page.locator('[role=tab][data-state=active]').filter({hasText:'Keys'}).waitFor();
  await page.getByRole('tab',{name:'Endpoints',exact:true}).click();
  await page.locator('details').evaluateAll(nodes=>nodes.forEach(node=>node.open=true));
  await page.screenshot({path:'output/developers-endpoints-375.png',fullPage:true});
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Endpoint overflow at 375');
  await page.getByRole('button',{name:'Open sidebar',exact:true}).click();
  if(!await page.getByRole('link',{name:'APIs',exact:true}).isVisible())throw Error('Developer mobile nav missing');
  await page.getByRole('button',{name:'Close navigation',exact:true}).click();
  configured=false;
  await page.goto('http://localhost:3000/design-preview/developers');
  await page.getByRole('button',{name:'Generate private crawler key',exact:true}).waitFor();
  if(!await page.getByRole('link',{name:'APIs â€” crawler key not configured'}).count())throw Error('Missing sidebar health reason');
  await page.getByRole('link',{name:'Manage crawler key',exact:true}).click();
  if(await page.locator('#crawler-key h2').evaluate(el=>el!==document.activeElement))throw Error('Manage key link did not focus heading');
  return {rotationRequests:rotateCalls,secretCleared:true,deepLinkFocus:true,urlTabs:true,viewportThemes:6};
}
