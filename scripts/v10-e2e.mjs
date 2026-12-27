import assert from "node:assert/strict"
import {spawnSync} from "node:child_process"
import {run,port} from "./browser.mjs"
assert.equal(port,"8917","Secondary lab only")
await run(async p=>{
 const errors=[]
 const browser=p.context()
 const attach=()=>{p.setDefaultTimeout(12000);p.on("pageerror",e=>errors.push(e.message))}
 attach()
 const button=label=>p.getByRole("button",{name:label,exact:true}).first()
 const click=label=>button(label).click()
 const main=()=>p.locator(".qp-main .qp-frame")
 const panel=()=>p.locator(".qp-columns > aside")
 async function ask(text){
 const box=main().locator("[role=textbox]").first()
 await box.fill(text);await box.press("Enter")
 }
 async function advanced(){
 await click("Project settings");await click("Advanced");const panel=p.locator(".qp-automation");if(!await panel.evaluate(e=>e.open))await panel.locator("summary").click()
 }
 try{
 await click("New Coordinator project")
 await click("New project")
 await p.getByLabel("Project name").fill("Harbor lab "+Date.now())
 await click("Create project")
 await click("Start coordinator")
 await main().locator("[role=textbox]").first().waitFor()
 await advanced()
 const automatic=p.getByRole("switch",{name:"Start new threads automatically"})
 assert.equal(await automatic.isChecked(),false)
 await click("Save settings")
 await p.locator(".qp-settings").waitFor({state:"hidden"})
 await ask("Review only Harbor")
 await button("Approve and start").waitFor()
 assert.equal(await panel().locator(".qp-item").count(),0)
 await click("Dismiss")
 console.log("PASS default approval gate")
 await advanced()
 await automatic.check()
 await click("Save settings")
 await p.locator(".qp-settings").waitFor({state:"hidden"})
 await ask("Start Harbor checks")
 await panel().locator(".qp-batches").getByText(/Running/).first().waitFor()
 const url=p.url()
 await panel().locator(".qp-item").first().waitFor()
 await p.close()
 assert.equal(browser.pages().length,0)
 if(process.env.PROJECT_RESTART==="1"){
 for(const action of ["stop","start"]){
 const result=spawnSync(process.execPath,["scripts/lab.mjs",action],{timeout:60000})
 assert.equal(result.status,0,action)
 }
 console.log("PASS lab restart while closed")
 }
 const closed=Date.now()
 await new Promise(r=>setTimeout(r,17000))
 p=await browser.newPage();attach()
 await p.goto(url)
 await main().getByText(/Consolidated Harbor evidence/).first().waitFor({timeout:10000})
 await panel().locator(".qp-item").nth(2).waitFor()
 assert.equal(await panel().locator(".qp-item").count(),3)
 console.log("PASS background batch with 3 unique threads and summary",closed,Date.now())
 await p.getByRole("tab",{name:"Context",exact:true}).click()
 await panel().getByText("Summarize Harbor",{exact:true}).last().click()
 await panel().getByText("Both inputs verified.",{exact:true}).waitFor()
 console.log("PASS downstream worker received both reports")
 await p.getByRole("tab",{name:"Threads",exact:true}).click()
 await ask("Follow up on Check Harbor dependencies")
 await main().getByText(/Consolidated Harbor evidence/).nth(1).waitFor({timeout:20000})
 assert.equal(await panel().locator(".qp-item").count(),3)
 console.log("PASS existing thread reused")
 await ask("We decided on a release color")
 await panel().getByText(/Review memory/).click()
 await panel().getByText("Accept note").click()
 await panel().getByText("Accept note").waitFor({state:"hidden"})
 await panel().locator(".qp-library > article").getByText("Release color is blue.",{exact:true}).waitFor()
 await p.getByRole("tab",{name:"Threads",exact:true}).click()
 await ask("Schedule every Monday at nine")
 await panel().getByText(/Review schedule/).click()
 await click("Review schedule")
 assert.equal(await panel().getByLabel("Repeat").getAttribute("data-choice"),"Weekly")
 await click("Approve schedule")
 await panel().getByText(/Weekly · Scheduled/).waitFor()
 await click("Delete");await click("Confirm delete")
 console.log("PASS reviewable memory and schedule proposal with cleanup")
 await p.getByRole("tab",{name:"Threads",exact:true}).click()
 await ask("Start an interruptible example")
 await panel().locator('.qp-item [aria-label="Working"]').first().waitFor()
 await ask("Stop all workers")
 await button("Confirm stop").waitFor()
 assert.equal(await panel().getByText(/Stopped by you/).count(),0)
 await click("Confirm stop")
 await panel().getByText("Stopped by you.",{exact:true}).waitFor()
 console.log("PASS scoped stop only after confirmation")
 assert.deepEqual(errors,[])
 }catch(e){
 if(!p.isClosed()){
 console.log((await p.locator("body").innerText()).slice(-1350))
 await p.screenshot({path:".review/live/v10-error.png"})
 }
 throw e
 }
})
