import {spawnSync} from "node:child_process"
import {join} from "node:path"
import {existsSync} from "node:fs"
import {chromium} from "playwright-core"
const fresh=process.env.PROJECT_FRESH==="1"
const secondary=process.env.PROJECT_SECONDARY==="1"
export const lab=join(process.env.LOCALAPPDATA,"Pi",fresh?"project-lab-release030-8126":secondary?"project-lab-package-8126":"project-lab-8126")
export const port=fresh?"8918":secondary?"8917":"8916"
const url="http://127.0.0.1:"+port
const state=join(lab,'project-browser.json')
export async function run(fn){
const b=await chromium.launch({channel:"chrome"})
try{
const c=await b.newContext({storageState:existsSync(state)?state:undefined,viewport:{width:1440,height:900}})
const p=await c.newPage()
p.setDefaultTimeout(15000)
p.on('pageerror',e=>console.error(e.message.slice(0,120)))
if(!existsSync(state)){
const r=spawnSync(process.execPath,['node_modules/@earendil-works/pi-roam/dist/pi-roam.js','start','--dir',lab,'--port',port],{encoding:'utf8'})
const link=/http:\/\/127\.0\.0\.1:891[678]\/\S+/.exec(r.stdout+r.stderr)?.[0]
if(!link?.startsWith(url+"/"))throw Error("Missing lab link")
await p.goto(link,{timeout:30000,waitUntil:"domcontentloaded"}).catch(()=>{throw Error("Lab sign-in failed")});await p.waitForTimeout(3000);await c.storageState({path:state})
}
await p.goto(url+'/?app=pi.coding.app')
await p.waitForTimeout(1800)
const shot=async(name,w=1440,h=900)=>{await p.setViewportSize({width:w,height:h});await p.waitForTimeout(500);await p.screenshot({path:'.review/'+name+'.png'})}
await fn(p,shot)
}finally{await b.close()}
}
if(process.argv[2]==="baseline")await run(async(p,shot)=>{
console.log((await p.locator('body').innerText()).slice(0,250))
for(const [w,h] of [[1440,900],[1920,1080],[1280,800],[1024,768],[768,1024],[390,844],[360,800]])await shot('before/stock-'+w,w,h)
})

export async function pickOption(trigger,name){
 await trigger.click()
 const option=trigger.page().getByRole("option",{name,exact:typeof name==="string"})
 await option.click()
 await option.waitFor({state:"hidden",timeout:3500})
}

export async function projectAction(p,name){
 await p.getByRole('button',{name:'Project actions',exact:true}).click()
 await p.getByRole('menuitem',{name,exact:true}).click()
}
