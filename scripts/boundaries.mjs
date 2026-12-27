import {run,port} from './browser.mjs'
import assert from 'node:assert/strict'
assert.equal(port,'8918')
assert.equal(process.env.PROJECT_DISPOSABLE_FIXTURES,'yes','Prepare two disposable scratch repositories first')
await run(async(p,shot)=>{
const second=await p.context().newPage()
await second.goto(p.url())
const pages=[p,second]
const boxes=await Promise.all(pages.map(async(page,i)=>{
 const button=name=>page.getByRole('button',{name,exact:true}).first()
 await button('New Coordinator project').click()
 await button('Release audit').click()
 await page.locator('.qp-item').filter({hasText:i?'Review onboarding':'Check release notes'}).click()
 const box=page.locator('.qp-columns aside .qp-frame [role=textbox]').first()
 await box.waitFor()
 return box
}))
const send=async(box,msg)=>{await box.fill(msg);await box.press("Enter")}
await Promise.all(boxes.map((b,i)=>send(b,i?'Lab proof beta':'Lab proof alpha')))
await Promise.all(pages.map(page=>page.locator('.qp-columns aside').getByText(/1 file changed|Wrote a file/).first().waitFor()))
await Promise.all(boxes.map(b=>send(b,"Read lab proof")))
for(const [i,value] of ['alpha','beta'].entries()){
 const page=pages[i]
 await page.locator('.qp-columns aside').getByText("Proof from tool: "+value,{exact:true}).first().waitFor()
 await page.screenshot({path:'.review/after/git-'+value+'.png'})
}
console.log("PASS concurrent tool writes and separate read-back")
const side=p.locator('.qp-columns aside')
await send(boxes[0],"Lab read boundary")
const failed=side.locator('button').filter({hasText:/failed/}).last()
await failed.waitFor()
await failed.click()
await p.waitForTimeout(500)
assert.match(await side.innerText(),/pi__agent_to_agent__messages__answer does not exist|takes only replies/)
await shot("after/boundary-030")
await p.keyboard.press("Escape")
await send(boxes[0],"Lab restricted request")
const deny=side.getByRole('button',{name:'Decline',exact:true}).first()
await deny.waitFor()
assert.equal(await p.locator('.qp-main').getByText('Decline',{exact:true}).count(),0)
await shot("after/prompt-030")
await deny.click()
await side.getByText(/Declined by/).first().waitFor()
await shot('after/denied-030')
console.log("PASS scope and decline")
})