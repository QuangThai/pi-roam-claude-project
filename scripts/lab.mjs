import {cpSync,existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {lab,port} from './browser.mjs'
const sdk='node_modules/@earendil-works/pi-roam'
const action=process.argv[2]
const project=join(lab,'plugins','quangthai-project')
const provider=join(lab,'plugins','lab-provider')
function cli(...args){
 const r=spawnSync(process.execPath,[sdk+'/dist/pi-roam.js',...args,'--dir',lab],{encoding:'utf8',timeout:90000})
 console.log((r.stdout+r.stderr).replace(/https?:\S+/g,'[local]').slice(-500))
 if(r.status!==0)throw Error('Lab command failed')
}
if(action==='start')cli('start','--port',port)
else if(action==='stop')cli('stop')
else if(action==='apply')cli('apply')
else if(action==='project'){
 const root=process.argv[3]||'.'
 const pkg=JSON.parse(readFileSync(join(root,'package.json')))
 if(pkg.name!=='pi-roam-project')throw Error('Wrong package')
 mkdirSync(project,{recursive:true})
 for(const file of [...pkg.files,'package.json']){
 if(!/^[a-zA-Z0-9.-]+$/.test(file)||file.startsWith('.'))throw Error('Unexpected file')
 cpSync(join(root,file),join(project,file),{recursive:file==="src"})
 }
}else if(action==='theme'){
 const root='../pi-roam-theme'
 const dest=join(lab,'plugins','quangthai-theme')
 mkdirSync(dest,{recursive:true})
 for(const file of ['conversation','fonts','icons','page','palettes','panes','session-bar','settings','sidebar','styles','terminal','plugin.ts','server.ts','messages.ts','web.tsx','plugin.json','package.json','LICENSE'])cpSync(join(root,file),join(dest,file),{recursive:true})
}else if(action==='provider'){
 if(existsSync(join(lab,'plugins','project-test-provider')))throw Error('Existing provider in primary lab')
 mkdirSync(provider,{recursive:true})
 const source=sdk+'/src/api/v1/testing/faux-model-provider/'
 for(const f of ['contract.ts','worker.ts','server.ts','plugin.json']){
 let text=readFileSync(source+f,'utf8').replaceAll('pi.test-model-provider','lab.project-provider')
 if(f==='plugin.json')text=JSON.stringify({...JSON.parse(text),version:'0.1.0'})
 if(f==='worker.ts')text=text.replace('faux.setResponses([answerOf(script[Math.min(answered, script.length - 1)] ?? "ok")]);',`
 const last=JSON.stringify(context.messages.findLast(m=>m.role==="user"||m.role==="toolResult")??context.messages.at(-1))
 const destination=last.match(/LabTarget[0-9]+/)?.[0]
 const answer=last.includes("Delegate two Cedar checks")?"Suggested work:\\n1. Inspect Cedar colors\\n2. Check Cedar labels":
 last.includes("Repeat the colors check")?"ROUTE: Cedar colors | Verify the colors again":
 last.includes("[Workflow results]")?(last.includes("ORCHID-72")&&last.includes("DELTA-OK")?"Workflow verified end to end.":"Workflow incomplete."):
 last.includes("Report the result")&&last.includes("Verify upstream code")?(last.includes("ORCHID-72")?"DELTA-OK":"No upstream evidence"):
 last.includes("Report the result")&&last.includes("Report catalog code")?"ORCHID-72":
 last.includes("Delegate these checks")?"DELEGATE: "+last.match(/Orchid[0-9]+/)?.[0]+" | Report catalog code\\nDELEGATE: "+last.match(/Delta[0-9]+/)?.[0]+" | [after 1] Verify upstream code":
 last.includes("Start an interruptible example")?"TASK: Wait for interruption":last.includes("[Batch results]")?"Consolidated Harbor evidence received.":
 last.includes("Report the result")&&last.includes("Summarize Harbor")?last.includes("HARBOR-123")&&last.includes("UI-456")?"Both inputs verified.":"Missing inputs":
 last.includes("Report the result")&&last.includes("Check Harbor dependencies")?"Dependency evidence HARBOR-123":
 last.includes("Report the result")&&last.includes("Check Harbor interface")?"Interface evidence UI-456":
 last.includes("Schedule every")?"SCHEDULE: Weekly | 09:00 | Release checks | Read the fixture":
 last.includes("Start Harbor checks")?"TASK: Check Harbor dependencies\\nTASK: Check Harbor interface\\nTASK: [after 1,2] Summarize Harbor":
 last.includes("Review only Harbor")?"TASK: Review release candidates":
 last.includes("Follow up on Check Harbor dependencies")?"ROUTE: Check Harbor dependencies | Verify the release again":
 last.includes("We decided on a release color")?"MEMORY: Release color is blue.":
 last.includes("Project observation")&&last.includes("fixtureCode")?"Found the fixture value 428.":
 destination&&last.includes("Read file example.ts in project")?"Read file | "+destination+" | example.ts":
 destination&&last.includes("Rename thread Original title")?"Rename thread | "+destination+" | Original title | Updated title":
 last.includes("Lab proof alpha")?CALL_PREFIX+'write '+JSON.stringify({path:"project-proof.txt",content:"alpha"}):
 last.includes("Lab proof beta")?CALL_PREFIX+'write '+JSON.stringify({path:"project-proof.txt",content:"beta"}):
 last.includes("Read lab proof")?CALL_PREFIX+'read '+JSON.stringify({path:"project-proof.txt"}):
 last.includes("alpha")?"Proof from tool: alpha":last.includes("beta")?"Proof from tool: beta":
 last.includes("Follow up on release notes")?"ROUTE: Check release notes | Check keyboard focus.":last.includes("Plan the work below")?script[0]:
 last.includes("Report the result")?"Please confirm which viewport to check.":
 last.includes("Worker report for")?"Report received by the coordinator.":
 "Checked the requested viewport. No files changed. Manual review remains."
 faux.setResponses([last.includes("Background delay")?async()=>{await new Promise(resolve=>setTimeout(resolve,3200));return answerOf(answer??"ok")}:last.includes("Wait for interruption")?async()=>{await new Promise(resolve=>setTimeout(resolve,8000));return answerOf("Late answer")}:answerOf(answer??"ok")]);`)
 if(f==="worker.ts"&&process.env.PROJECT_TEST_SESSION){
 const ids=[process.env.PROJECT_TEST_SESSION,process.env.PROJECT_TEST_OTHER]
 if(port!=="8918"||!ids.every(id=>/^[a-f0-9-]{36}$/.test(id)&&existsSync(join(lab,"workers",id))))throw Error("Use two existing disposable release lab sessions only")
 const restricted="console.log(await tools.pi__things__workspace__ask_elevation({workspace:'"+ids[0]+"',why:'Isolated test. Decline this request.'}))"
 const readOther="console.log(await tools.pi__agent_to_agent__messages__answer({session:'"+ids[1]+"',entries:1}))"
 text=text.replace("const answer=last.includes", 'const answer=last.includes("Lab restricted request")?CALL_PREFIX+"codemode "+JSON.stringify({code:'+JSON.stringify(restricted)+'}):last.includes("Lab read boundary")?CALL_PREFIX+"codemode "+JSON.stringify({code:'+JSON.stringify(readOther)+'}):last.includes')
 }
 writeFileSync(join(provider,f),text)
 }
 writeFileSync(join(provider,'package.json'),JSON.stringify({name:'lab-project-provider',version:'0.1.0',type:'module',peerDependencies:{'@earendil-works/pi-roam':'^1.11.0'}}))
 cpSync('scripts/seed.tsx.txt',join(provider,'web.tsx'))
}else if(action==='hide-seed')writeFileSync(join(provider,'web.tsx'),'import {defineFacet} from "@earendil-works/pi-roam/v1";export default defineFacet(()=>{})')
else if(['on','off'].includes(action)&&['quangthai.theme','quangthai.project'].includes(process.argv[3]))cli('plugin',action,process.argv[3])
else throw Error('Unknown lab operation')