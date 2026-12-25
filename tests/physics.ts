import assert from 'node:assert/strict'
import {measure,solve,flow,verify,catalog,newRun,checkReport,taskCount} from '../src/experiments'
import {localAnswer,modelFacts} from '../src/tutor'
import {workbook} from '../src/export'
import {unzipSync,strFromU8} from 'fflate'
import {writeFileSync} from 'node:fs'

for (let lab=0;lab<3;lab++){
 const state=newRun()
 for (let rough of lab===1?[false,true]:[false]){
  let prev=-1
  for(let open=0;open<=100;open++){
    const q=flow(lab,open,rough)
    assert(q>=prev && q<=catalog[lab].qmax)
    prev=q
    if(lab&&q<.5) continue
    const raw=measure(lab,open,rough),r=solve(lab,raw)
    assert(r.every(x=>Number.isFinite(x)&&x>=0))
    if(lab===0)assert(r[2]<=100)
    if(lab===2)assert(raw[1]<raw[2]&&2*raw[1]>raw[2])
    const trial={open,rough,raw,answers:r.map(x=>x.toPrecision(5)),checked:true}
    assert(verify(lab,trial).every(x=>!x))
    if(catalog[lab].recommendations.includes(open))state.trials.push(trial)
  }
 }
 assert.equal(taskCount(lab,state),lab===1?6:5)
 state.phase=5;state.notes=['目的','计算','结果','误差']
 assert.deepEqual(checkReport(lab,state),[])
 assert.match(localAnswer(lab,state,'检查第 1 组','data'),/允许误差/)
 state.trials[0].answers=['','','']
 assert.equal(verify(lab,state.trials[0]).filter(Boolean).length,3)
 assert(!JSON.stringify(modelFacts(lab,state)).includes('notes'))
 const bytes=workbook(lab,state),contents=unzipSync(bytes)
 const xml=strFromU8(contents['xl/worksheets/sheet1.xml'])
 assert(xml.includes('r="A6"'))
 assert(!xml.includes('NaN'))
 if(process.env.FLOWLAB_TEST_ARTIFACTS)writeFileSync(process.env.FLOWLAB_TEST_ARTIFACTS+'/lab'+lab+'.xlsx',bytes)
 console.log(catalog[lab].title, state.trials.length,'points, verified')
}
assert.deepEqual(measure(0,100),[6.3,-13.7,129,.712])
assert.deepEqual(measure(2,100),[6.5,8.24,14.25])
assert.equal(solve(0,measure(0,0))[2],0)
assert(flow(1,80,true)<flow(1,80,false))
console.log('Physics, grading, report and workbook checks passed.')
