// 实验定义、测量模型和基于仪表示值的复算相互独立。SI 为内部单位。
export type Readout = number[]
export type Trial = {raw:Readout, open:number, rough:boolean, answers:string[], checked:boolean}
export type LabState = {
  phase:number, opening:number, rough:boolean, trials:Trial[], notes:string[], 
  log:{time:string,text:string,bad:boolean}[], turns:{ask:string,answer:string,mode:string}[],
  quiz:number[], feedback:string, error:boolean, attempts:number, helped:number, elapsed:number
}
export function newRun():LabState {
 return {phase:0,opening:0,rough:false,trials:[],notes:['','','',''],log:[],turns:[],quiz:[],
  feedback:'',error:false,attempts:0,helped:0,elapsed:0}
}
export const water={rho:996.23,mu:0.000839,T:28,g:9.81}
const {rho,mu,g}=water
export const f=(v:number,n=4)=>Number.isFinite(v)?String(+v.toFixed(n)):'—'
export const read=(x:string|number)=>{
 const text=String(x??'').trim().replace(/[％%]$/u,'').trim()
 return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)?Number(text):NaN
}
const round=(v:number,n:number)=>+v.toFixed(n)
export const phases=['选通回路','灌泵','启动泵','测压管排气','调节与采集','实验结束']
export const actions=['选通回路','完成灌泵','启动泵','完成排气','停止泵','继续实验']
export const sectionNames=['实验目的与方法','示例计算','曲线分析','误差与改进']
export const common='水温 28 ℃，密度 996.23 kg/m³，动力黏度 0.000839 Pa·s。流量从 m³/h 换算为 m³/s 时除以 3600，压差从 kPa 换算为 Pa 时乘 1000。'
export const catalog=[
 {id:'pump',title:'离心泵性能测定',aim:'测定恒定转速下的扬程、轴功率和效率，寻找测点中的最佳效率工况。',
  route:'泵性能回路',params:'转速 2850 r/min　电机效率 75%　高差 0 m',short:'离心泵',qmax:6.3,
  names:['体积流量','入口压力','出口压力','电机功率'],units:['m³/h','kPa','kPa','kW'],digits:[2,2,2,4],
  out:['扬程 H','轴功率 N','泵效率 η'],outUnits:['m','kW','%'],abs:[.005,.00005,.01],
  recommendations:[100,85,70,55,40,25,10,0],
  formulas:['H = (p出 − p入) × 1000 / (ρg)','N轴 = 0.75 × N电','η = ρg (Q/3600) H / (N轴 × 1000) × 100%'],
  hints:['出口表压减去入口表压。入口表压可能为负，记得保留符号。','电机输入功率乘传动效率 0.75，轴功率应小于电机功率。','先核对前两项。流量换成 m³/s，轴功率换成 W，最后写成百分数。'],
  question:'入口表压为 −10 kPa，出口表压为 140 kPa。泵的压差是多少？',options:['130 kPa','150 kPa','140 kPa'],correct:1,explain:'Δp = p出 − p入，减去负数相当于加上它的绝对值。',
  reflection:'从已测各点选出效率最高的一组。怎样调整采样间距来更准确地确定高效区？',
  assumption:'用课程表 1 的十组进出口表压和电机功率做分段线性插值，统一视作 2850 r/min 的示范工况。取 g = 9.81 m/s²，忽略进出口速度头差。原表缺逐点转速，故不套用报告内的转速折算值。'},
 {id:'pipe',title:'直管流动阻力测定',aim:'比较相同流量下光滑管与粗糙管的沿程压降，分析摩擦系数与雷诺数的关系。',
  route:'直管回路',params:'内径 20 mm　测段长 1.2 m　黏度 0.000839 Pa·s',short:'直管',qmax:6.8,
  names:['体积流量','测段压差'],units:['m³/h','kPa'],digits:[2,4],
  out:['流速 u','雷诺数 Re','摩擦系数 λ'],outUnits:['m/s','',''],abs:[.0005,1,.000005],
  recommendations:[100,85,70,55,40,25],
  formulas:['u = 4 (Q/3600) / (π d²)','Re = ρ u d / μ','λ = 2 (Δp × 1000) d / (ρ u² L)'],
  hints:['先将 20 mm 换为 0.020 m，圆截面积是 πd²/4。','Re 是无量纲数。请确认使用动力黏度 0.000839 Pa·s。','用测段长度 1.2 m 和流速的平方，压差要换成 Pa。'],
  question:'保持流量、管径和水温相同，只换管壁粗糙度，哪个量不变？',options:['测段压差','雷诺数','摩擦系数'],correct:1,explain:'Re 由密度、动力黏度、平均流速和内径决定，不含粗糙度。',
  reflection:'在相同流量下比较两种管型，哪种压差更大？双对数图上两组数据的斜率有什么差别？',
  assumption:'按 Darcy–Weisbach 式计算压降。层流 λ = 64/Re，湍流用 Swamee–Jain 近似，2300 至 4000 之间作教学插值。绝对粗糙度分别假设为 0.0015 和 0.20 mm，未经装置标定。'},
 {id:'valve',title:'球阀局部阻力测定',aim:'测量近、远两组压差，扣除沿程损失，计算同径球阀的局部阻力系数。',
  route:'球阀测量回路',params:'内径 21 mm　全开球阀　近、远测段长度比 1∶2',short:'球阀',qmax:6.5,
  names:['体积流量','近点压差','远点压差'],units:['m³/h','kPa','kPa'],digits:[2,4,4],
  out:['流速 u','局部阻力系数 ξ','雷诺数 Re'],outUnits:['m/s','',''],abs:[.0005,.00005,1],
  recommendations:[100,85,70,55,40,25,15],
  formulas:['u = 4 (Q/3600) / (π d²)','ξ = 2 (2Δp近 − Δp远) × 1000 / (ρ u²)','Re = ρ u d / μ'],
  hints:['球阀回路内径为 0.021 m。先计算流通面积。','近段与远段各包含一次球阀损失。用两倍近段压差减远段压差，抵消沿程损失。','使用球阀回路内径 0.021 m，核对动力黏度。'],
  question:'近段和远段的直管长度比为 1∶2，两段都含同一个阀门。局部压降如何得到？',options:['远 − 近','近 + 远','2 × 近 − 远'],correct:2,explain:'近段压差乘二减去远段压差，恰好消去直管损失。',
  reflection:'ξ 是否随流量保持不变？当流量较小时，两表的读数误差如何影响相减结果？',
  assumption:'参考课程表 3 的七组不同流量及对应压差，按流量平方插值，低流量按平方外推至零。被测球阀全开，通过独立的调节阀改变流量。只适用于课程给出的测点间距比。'}
]
const pump=[[0,-2.8,235.2,.297],[.7,-2.9,228.2,.368],[1.4,-3.3,223.9,.439],[2.1,-3.9,216.6,.501],[2.8,-4.9,206.5,.562],[3.5,-6,195.1,.606],[4.2,-7.5,181.7,.642],[4.9,-9.3,167.9,.677],[5.6,-11,153,.703],[6.3,-13.7,129,.712]]
const valve=[[0,0,0],[1,.265,.48],[2,.985,1.67],[3,2.08,3.5],[4,3.61,5.98],[5,5.405,8.89],[6,7.91,12.67],[6.5,8.24,14.25]]
function interp(data:number[][],q:number,j:number,squared=false){
 const i=data.findIndex(p=>p[0]>=q)
 if(i===0)return data[0][j]
 const b=i<0?data.length-1:i
 const lo=data[b-1],hi=data[b],pow=(x:number)=>squared?x*x:x
 return lo[j]+(hi[j]-lo[j])*(pow(q)-pow(lo[0]))/(pow(hi[0])-pow(lo[0]))
}
function pipeDrop(q:number,rough:boolean) {
 if(q<=0)return 0
 const d=.020,u=q/900/Math.PI/d**2,re=rho*u*d/mu,rel=(rough?.0002:.0000015)/d
 const turb=(r:number)=>.25/Math.log10(rel/3.7+5.74/r**.9)**2
 const lam=re<=2300?64/re:re>=4000?turb(re):64/2300+(turb(4000)-64/2300)*(re-2300)/1700
 return lam*1.2/d*rho*u*u/2000
}
// 用阀门相对开度映射附加阻力，二分求泵与回路压差交点。额定全开流量用各表上限标定。
export function flow(id:number,pct:number,rough=false) {
 if(pct<=0)return 0
 const max=catalog[id].qmax
 const head=(q:number)=>interp(pump,q,2)-interp(pump,q,1)
 const loss=(q:number,wall:boolean)=>id===1?pipeDrop(q,wall):id===2?interp(valve,q,2,true):0
 const fixed=(head(max)-loss(max,false))/max**2
 const resistance=fixed+.55*fixed*((100/pct)**2-1)
 let lo=0,hi=max
 for(let j=0;j<36;j++){
  let q=(lo+hi)/2
  if(head(q)>loss(q,rough)+resistance*q*q)lo=q;else hi=q
 }
 return round((lo+hi)/2,2)
}
export function measure(id:number,pct:number,rough=false):number[]{
 const q=flow(id,pct,rough)
 return id===0?[q,round(interp(pump,q,1),2),round(interp(pump,q,2),2),round(interp(pump,q,3),4)]
    :id===1?[q,round(pipeDrop(q,rough),4)]:[q,round(interp(valve,q,1,true),4),round(interp(valve,q,2,true),4)]
}
export function solve(id:number,[q,x,y,p]:number[]){
 if(id===0){
  const h=(y-x)*1000/(rho*g),n=p*.75
  return [h,n,(q/3600)*h*rho*g/(1000*n)*100]
 }
 const d=id===1?.02:.021,u=q/900/Math.PI/d**2,re=rho*u*d/mu
 return id===1?[u,re,2*x*1000*d/(rho*u*u*1.2)]:[u,2*(2*x-y)*1000/(rho*u*u),re]
}
export function verify(id:number,r:Trial){
 const info=catalog[id]
 return solve(id,r.raw).map((correct,j)=>{
  const v=read(r.answers[j]),k=v/correct
  const delta=Math.max(info.abs[j],Math.abs(correct)*.01)
  if(!r.answers[j].trim())return '尚未填写'
  if(!Number.isFinite(v))return '请输入数值'
  if(Math.abs(v-correct)<=delta)return ''
  if(k<0)return '符号相反，检查压力表读数的正负号与测点顺序。'
  if(Math.abs(k-1000)<22||Math.abs(k-.001)<.000022)return '相差约 1000 倍，检查 kPa 与 Pa、kW 与 W、mm 与 m。'
  if(Math.abs(k-3600)<60||Math.abs(k*3600-1)<.02)return '相差约 3600 倍。检查 m³/h 到 m³/s 的转换。'
  if(id===0&&j===0&&Math.abs(v-(r.raw[2]+r.raw[1])*1000/(rho*g))<.05)return '入口压力本身为负。请用出口压力减去带符号的入口压力。'
  if(id===0&&j===2&&Math.abs(k-.01)<.0002)return '这里应填百分数。请将小数形式的效率乘 100。'
  if(id===0&&j===2&&v>100)return '泵效率不应高于 100%，请核对功率单位。'
  return info.hints[j]
 })
}
export function worked(id:number,r:Trial){
 const [q,x,y,p]=r.raw,[a,b,c]=solve(id,r.raw),A=f(a,6)
 return id===0?[
  `H = (${y} − (${x})) × 1000 / (996.23 × 9.81) ≈ ${A} m`,
  `N轴 = 0.75 × ${p} = ${f(b,6)} kW`,
  `η = 996.23 × 9.81 × (${q}/3600) × ${A} / (${f(b,6)} × 1000) × 100% ≈ ${f(c)}%`]:
  [`u = 4 × (${q}/3600) / (π × ${id===1?'0.020':'0.021'}²) ≈ ${A} m/s`,
  ...(id===1?[`Re = 996.23 × ${A} × 0.02 / 0.000839 ≈ ${f(b,1)}`,
  `λ = 2 × ${x} × 1000 × 0.02 / (996.23 × ${A}² × 1.2) ≈ ${f(c,7)}`]
  :[`ξ = 2 × (2 × ${x} − ${y}) × 1000 / (996.23 × ${A}²) ≈ ${f(b,6)}`,
  `Re = 996.23 × ${A} × 0.021 / 0.000839 ≈ ${f(c,1)}`])]
}
export function trialLabel(id:number,r:Trial){return (id===1?(r.rough?'粗糙管':'光滑管'):catalog[id].short)+' · '+r.open+'%'}
export function taskCount(id:number,s:LabState){
 return id===1? [false,true].reduce((a,rough)=>a+Math.min(3,s.trials.filter(r=>r.rough===rough).length),0):Math.min(5,s.trials.length)
}
export function requirement(id:number){return id===1?'两种管型各采集至少 3 组':'采集至少 5 个不同流量点'}
export function checkReport(id:number,s:LabState){
 const missing:string[]=[]
 if(s.phase!==5)missing.push('回到实验台停泵。')
 if(taskCount(id,s)<(id===1?6:5))missing.push(requirement(id)+'。')
 const incomplete=s.trials.filter(r=>r.answers.some(a=>!Number.isFinite(read(a)))).length
 if(incomplete)missing.push('有 '+incomplete+' 组计算未填完。')
 s.notes.forEach((t,i)=>{if(!t.trim())missing.push('填写「'+sectionNames[i]+'」。')})
 return missing
}
export function tips(id:number,s:LabState){
 const [aim,example,curve,error]=s.notes, suggestions=[]
 if(aim&&!/(测|验证|分析|计算)/.test(aim))suggestions.push('开头说明测量对象和实验目的。')
 if(example&&(!/\d/.test(example)||!/[=≈＝]/.test(example)))suggestions.push('示例计算加一组实测读数、公式代入与单位。')
 if(curve&&(curve.match(/\d+(?:\.\d+)?/g)||[]).length<2)suggestions.push('引用至少两个测点的具体数据来支持结论。')
 if(error&&!/仿真|模拟|模型|插值|精度|分辨率|舍入/.test(error))suggestions.push('说明模拟读数的精度或模型假设带来的影响。')
 const n=s.trials.filter(t=>verify(id,t).some(Boolean)).length
 if(n)suggestions.push(n+' 组结果仍需复核。可以在「数据处理」逐组查看提示。')
 return suggestions
}
