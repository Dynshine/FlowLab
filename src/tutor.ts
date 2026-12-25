import {catalog,common,phases,verify,requirement,checkReport,tips,taskCount,type LabState} from './experiments'
export function next(id:number,s:LabState){
 const lab=catalog[id],target=id===1?6:5
 return [
  `先点击装置上的「选通阀」，接入${id===1?(s.rough?'粗糙管':'光滑管'):lab.route}。也可以在操作面板选择「选通回路」。`,
  '回路已接通。点击循环水箱完成灌泵，确保泵腔内充满水，避免发生气缚。',
  '已完成灌泵。点击离心泵启动装置，观察压力和电机功率的变化。',
  '模拟泵已启动。点击上方的排气阀，排除测压管中的气泡，然后再采集数据。',
  taskCount(id,s)>=target?'建议测点已采齐。停泵后进入「数据处理」，独立完成计算并核对。':
  id===1&&s.trials.filter(t=>t.rough===s.rough).length>=3?'当前管型已采集至少 3 组。请先停泵，再切换管型继续测量。':
  '调整阀门开度，等仪表示稳后点击「采集数据」。'+requirement(id)+'。'+(id?'请避开零流量。':'可以记录零流量下的扬程。'),
  taskCount(id,s)<target?'已停泵。'+requirement(id)+'，还需补采。点击「继续实验」可保留已有读数。':'已停泵，点击「数据处理」填写计算值，或导出 Excel 自行处理。'
 ][s.phase]
}
export function rowAdvice(id:number,s:LabState,n:number){
 const r=s.trials[n];if(!r)return '没有这一组记录，请先在实验台采集读数。'
 const flags=verify(id,r).map((msg,i)=>msg?catalog[id].out[i]+'　'+msg:'').filter(Boolean)
 return '第 '+(n+1)+' 组'+(flags.length?'请复核\n'+flags.join('\n'):'三项均在允许误差内。可以继续分析相邻测点。')
}
export function contextual(id:number,s:LabState,page:string){
 if(page==='report')return [...checkReport(id,s),...tips(id,s)].slice(0,3).join('\n')||'报告要素已齐全。请复查曲线和分析能否相互印证，再打印或提交。'
 if(page==='data'){
  const i=s.trials.findIndex(t=>t.checked&&verify(id,t).some(Boolean))
  if(i!==-1)return rowAdvice(id,s,i)
  if(!s.trials.length)return '还没有采集读数。先到实验台进行测量。'
  if(s.trials.every(t=>t.checked))return catalog[id].reflection
  return '浅蓝色计算栏留给你填写。每行写完后可点击「核对」。也可以从 Excel 一次粘贴三列结果。'
 }
 return next(id,s)
}
export function localAnswer(id:number,s:LabState,q:string,page:string){
 const lab=catalog[id],r=q.match(/第?\s*(\d+)\s*(组|行)/)
 if(r)return rowAdvice(id,s,+r[1]-1)
 if(/下一步|然后|开始|现在|怎么做|操作|卡住/.test(q))return contextual(id,s,page)
 if(/气缚|灌泵|气泡|排气/.test(q))return '泵腔中的空气会使叶轮产生的压差不足以吸水，这就是气缚。灌泵解决泵腔充水问题，排气则是为了避免测压管内的气泡影响压差。'
 if(/错|检查|核对|不对/.test(q)&&!/报告/.test(q)){
  let i=s.trials.findIndex(t=>verify(id,t).some(Boolean))
  return rowAdvice(id,s,i<0?s.trials.length-1:i)
 }
 if(/记录|采集|读数|重复|稳定|多少组/.test(q))return '你已经记录 '+s.trials.length+' 组。'+requirement(id)+'。每次换开度后等待示值稳定，同一管型下的相同流量只需记录一次。'
 if(/报告|提交/.test(q))return contextual(id,s,'report')
 if(/误差|精度/.test(q))return '这里是教学仿真。可以讨论仪表示值舍入、采样间距和模型假设的影响。'+lab.assumption
 if(/曲线|绘图|作图|横轴|纵轴|趋势/.test(q))return ['以 Q 为横轴，分别观察扬程、轴功率和效率。','以 Re 为横轴，λ 为纵轴，按管型在双对数坐标上比较。','以 Re 为横轴，ξ 为纵轴，采用双对数坐标。'][id]+lab.reflection
 if(/流量|开度|阀门|改变|调节/.test(q)&&!/公式|计算|单位|求/.test(q))return '开度越小，调节阀引入的阻力越大。泵的工作点由泵特性与管路阻力共同决定，流量和阀门开度通常不成正比。'+(id===2?'被测球阀保持全开，红色手轮属于独立的流量调节阀。':'')
 if(/压力|负号|入口/.test(q)&&id===0)return '入口表压低于大气压时为负值，计算压差请用出口压力减去带符号的入口压力。'+lab.formulas[0]
 if(/单位|温度|密度|参数|水温|粘度|黏度/.test(q))return common+'\n'+lab.params
 if(/原理|为什么|模型|粗糙/.test(q))return lab.assumption
 if(/公式|计算|求|怎么算|效率|泵|扬程|摩擦|压差|雷诺|阻力|流速|换算|功率|[ξλη]/.test(q))return lab.formulas.join('\n')+'\n'+common
 return '本地助教可以检查操作、公式和具体测点。试试「为什么要灌泵」「检查第 1 组」或「报告还缺什么」。\n'+contextual(id,s,page)
}
export function modelFacts(id:number,s:LabState){
 const lab=catalog[id]
 return {lab:lab.title,aim:lab.aim,stage:phases[s.phase],next:next(id,s),opening:s.opening,
  theory:lab.formulas,context:[lab.assumption,common,lab.params],fields:lab.names.map((n,j)=>n+' ('+lab.units[j]+')'),questions:lab.out,
  rows:s.trials.map(t=>({raw:t.raw,student:t.answers.map(x=>Number.isFinite(parseFloat(x))?parseFloat(x):null),errors:verify(id,t)}))}
}
