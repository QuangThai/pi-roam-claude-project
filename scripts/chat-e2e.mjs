import assert from "node:assert/strict"
import {mkdtempSync,writeFileSync} from "node:fs"
import {tmpdir} from "node:os"
import {join,sep,basename} from "node:path"
import {run,port} from "./browser.mjs"
assert.equal(port,"8917","Use only the secondary lab")
const name="LabTarget"+Date.now()
const folder=mkdtempSync(join(tmpdir(),"roam-chat-"))
writeFileSync(join(folder,"example.ts"),"export const fixtureCode = 428")
await run(async p=>{
 const errors=[]
 p.on("pageerror",e=>errors.push(e.message))
 const click=label=>p.getByRole("button",{name:label,exact:true}).first().click()
 const create=async label=>{
 await click("New Coordinator project")
 await click("New project");await p.getByLabel("Project name").fill(label)
 await click("Create project")
 await p.getByRole("button",{name:"Start coordinator"}).waitFor()
 return p.url()
 }
 const dest=await create(name)
 await click("Link repository or folder")
 await p.getByRole("combobox").filter({visible:true}).first().fill(folder+sep)
 await p.getByRole("option").filter({hasText:basename(folder)}).first().click()
 await p.getByText("Unlink folder",{exact:true}).first().waitFor()
 await click("Project settings")
 await click("Environment");await p.getByRole("switch",{name:/Allow other projects to read repository files/}).check()
 await p.getByRole("switch",{name:/Allow other projects to manage threads/}).check()
 await click("Save settings");await p.getByRole("tab",{name:"Context",exact:true}).click()
 await p.getByText("Working folder",{exact:true}).waitFor()
 await p.getByRole("tab",{name:"Threads",exact:true}).click()
 await click("+ New thread")
 await p.getByLabel("Assignments",{exact:true}).fill("Original title")
 await click("Save draft")
 await p.locator(".qp-item").filter({hasText:"Original title"}).waitFor()
 await create("Source "+Date.now())
 await click("Start coordinator")
 const main=p.locator(".qp-main")
 const send=async message=>{
 const box=main.locator(".qp-frame [role=textbox]").first()
 await box.fill(message)
 await box.press("Enter")
 }
 await send("Read file example.ts in project "+name)
 await main.getByText("Found the fixture value 428.",{exact:true}).waitFor({timeout:20000})
 console.log("PASS chat file read and agent reply")
 const rename="Rename thread Original title to Updated title in project "+name
 await send(rename)
 await main.locator(".qp-confirm").waitFor()
 await send("Cancel this request")
 await main.getByText(/Previous request cancelled/).waitFor()
 await send(rename)
 await main.locator(".qp-confirm").waitFor()
 await send("Xác nhận đổi tên")
 await main.locator(".qp-action-note").filter({hasText:"Completed"}).waitFor()
 await p.goto(dest)
 await p.locator(".qp-item").filter({hasText:"Updated title"}).waitFor()
 assert.deepEqual(errors,[])
 console.log("PASS chat cancellation, Vietnamese confirmation and persisted rename")
})