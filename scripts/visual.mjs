import {run,port} from './browser.mjs'
import assert from 'node:assert/strict'
assert(["8917","8918"].includes(port))
await run(async(p,shot)=>{
 const click=name=>p.getByRole('button',{name,exact:true}).first().click()
 const isStock=process.argv.includes("--stock")
 const mode=isStock?"stock":"ink"
 const errors=[]
 p.on("pageerror",e=>errors.push(e.message))
 p.setDefaultTimeout(8000)
 await click("New Coordinator project")
 await click(process.env.PROJECT_FIXTURE||(port==="8918"?"Release checklist":"Mobile release"))
 await p.locator(".qp-item").nth(1).waitFor()
 await p.locator('.qp-main').getByText(/TASK: Review onboarding/).first().waitFor()
 const theme=await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue("--th-canvas").trim())
 assert.equal(!!theme,!isStock)
 if(!isStock){await shot("after/light-project");await p.emulateMedia({colorScheme:"dark"})}
 for(const [w,h] of [[1920,1080],[1440,900],[1280,800],[1024,768],[768,1024],[390,844],[360,800]]){
 await shot("after/"+mode+"-overview-"+w,w,h)
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 if(w<=900){
 await click("Close overview")
 await shot("after/"+mode+"-chat-"+w,w,h)
 await click("Overview")
 }
 }
 await p.setViewportSize({width:1440,height:900})
 const overview=p.locator(".qp-columns > aside")
 const groups=overview.locator(".qp-group summary")
 if(await groups.count()>1){
 const original=await groups.allTextContents()
 await groups.first().press("Alt+ArrowDown")
 assert.equal((await groups.allTextContents())[1],original[0])
 await overview.getByLabel("View options",{exact:true}).click()
 await p.getByRole("menuitem",{name:"Show",exact:true}).click();await p.getByRole("menuitem",{name:"Project tasks",exact:true}).click()
 await p.keyboard.press("Escape");await p.keyboard.press("Escape")
 await p.reload();await groups.nth(1).waitFor()
 assert.equal((await groups.allTextContents())[1],original[0])
 await overview.getByLabel("View options",{exact:true}).click()
 await p.getByRole("menuitem",{name:"Show",exact:true}).click()
 assert.equal(await p.getByRole("menuitem",{name:"Project tasks"}).getAttribute("data-selected"),"true")
 await p.keyboard.press("Escape");await p.getByRole("menuitem",{name:"Reset to defaults",exact:true}).click();await p.keyboard.press("Escape")
 assert.deepEqual(await groups.allTextContents(),original)
 }
 for(const [i,name] of ["Check release notes","Review onboarding"].entries()){
 await p.locator(".qp-item").filter({hasText:name}).first().click()
 await p.locator('.qp-columns aside .qp-frame').getByText(/Checked the requested viewport|Please confirm which viewport/).first().waitFor()
 const report=overview.locator(".qp-report-trigger")
 if(await report.count()){
 await report.click()
 await p.locator(".qp-report-popup pre").first().waitFor()
 await click("Dismiss artifacts")
 await report.click();await p.keyboard.press("Escape")
 await p.locator(".qp-report-popup").waitFor({state:"hidden"})
 assert(await report.evaluate(el=>el===document.activeElement))
 }
 await click("Thread controls");await p.getByRole("menuitem",{name:"Thread details",exact:true}).click()
 await p.locator(".qp-run").getByText(/Submitted|Saved report/).first().waitFor()
 assert.equal(await p.locator('.qp-run').count(),1)
 await click("Thread controls");await p.getByRole("menuitem",{name:"Hide thread details",exact:true}).click()
 await shot("after/"+mode+"-worker-"+i)
 await shot("after/"+mode+"-worker-phone-"+i,390,844)
 await p.setViewportSize({width:1440,height:900})
 await click("‹ Threads")
 }
 await click('Project settings'); await shot('after/'+mode+'-settings')
 const panel=p.locator('.qp-columns > aside')
 await p.setViewportSize({width:390,height:844})
 const save=p.getByRole('button',{name:'Save settings'})
 assert(await save.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
 const prefs=p.locator("[role=dialog].qp-settings")
 for(const width of [320,390]){
 await p.setViewportSize({width,height:844})
 for(const name of ["General","Notifications","Environment","Advanced"]){
 const tab=prefs.locator("nav").getByRole("button",{name,exact:true})
 await tab.click()
 assert.equal(await tab.getAttribute("aria-pressed"),"true")
 assert(await tab.evaluate(el=>{
 const r=el.getBoundingClientRect(),nav=el.parentElement.getBoundingClientRect()
 return r.left>=nav.left-1&&r.right<=nav.right+1
 }),name+" navigation clipped at "+width)
 assert(await prefs.locator("form").evaluate(el=>el.scrollWidth<=el.clientWidth+1),name+" overflow at "+width)
 if(name==="Notifications")assert(await prefs.locator(".qp-rule .qp-dropdown-text:visible").evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 if(name==="Environment")assert.equal(await prefs.locator(".qp-access-row [role=switch]").count(),5)
 }
 }
 await click("Close settings")
 await panel.evaluate(el=>{el.scrollTop=el.scrollHeight})
 await p.getByRole("tab",{name:"Context",exact:true}).click()
 assert.equal(await panel.evaluate(el=>el.scrollTop),0)
 await p.getByRole("tab",{name:"Threads",exact:true}).click()
 await panel.getByLabel('View options').click()
 await p.getByRole("menuitem",{name:"Group by",exact:true}).click();await p.getByRole("menuitem",{name:"None",exact:true}).click()
 await p.getByRole("menuitem",{name:"Sort by",exact:true}).click();await p.getByRole("menuitem",{name:"Name",exact:true}).click()
 await p.keyboard.press("Escape")
 assert.equal(await panel.locator('.qp-group').count(),1)
 await panel.getByLabel('View options').click()
 await p.getByRole("menuitem",{name:"Reset to defaults",exact:true}).click()
 await p.keyboard.press("Escape")
 await panel.getByLabel('Search threads').fill('no matching fixture')
 await click('Clear filters')
 assert.equal(await panel.getByLabel('Search threads').inputValue(),'')
 await click('+ New thread')
 const draft=panel.getByLabel('Assignments',{exact:true})
 await draft.fill('Check layout\nCheck layout')
 await panel.getByText('1 assignment',{exact:true}).waitFor()
 await draft.fill('x'.repeat(241))
 assert(await panel.getByRole('button',{name:'Save draft'}).isDisabled())
 await panel.getByText('Assignment 1 exceeds 240 characters.').waitFor()
 await draft.fill(Array(13).fill('Task').join('\n'))
 await panel.getByText('Keep up to 12 assignments.').waitFor()
 assert.deepEqual(errors,[])
 console.log('PASS',mode,'7 viewports, 2 independent workers, no page errors')
})
