import {ref,computed,watch,nextTick} from 'vue'
import {catalog,newRun,actions,measure,verify,requirement,phases,taskCount,checkReport,read,type LabState} from './experiments'
import {contextual,localAnswer,modelFacts,rowAdvice} from './tutor'
import {call,apiAvailable,type Session,type Submission} from './api'
export const labId=ref(0),runs=ref<LabState[]>(catalog.map(newRun)),page=ref('bench'),modal=ref(''),section=ref(0)
export const lab=computed(()=>catalog[labId.value]),s=computed(()=>runs.value[labId.value])
export const preview=ref(''),notice=ref(''),nowBusy=ref(false),model=ref(false),session=ref<Session>({role:'guest',name:'本地体验',ai:false}),connected=ref(false)
export const settling=ref(false),chat=ref(''),chatList=ref<HTMLElement>(),activeRow=ref(-1),bulk=ref(''),pasteError=ref(''),saved=ref(true)
export const submissions=ref<Submission[]>([]),snapshot=ref<any>(),measuring=computed(()=>s.value.phase===4)
export const checkIndex=computed(()=>activeRow.value>=0?s.value.trials[activeRow.value]:undefined)
export const total=computed(()=>labId.value===1?6:5),progress=computed(()=>taskCount(labId.value,s.value))
export const values=computed(()=>measure(labId.value,s.value.opening,s.value.rough))
export const active=computed(()=>s.value.phase===3||measuring.value)
export const rigState=computed(()=>({phase:s.value.phase,opening:s.value.opening,rough:s.value.rough,flow:measuring.value?values.value[0]:0}))
export const assistantText=computed(()=>page.value==='bench'&&s.value.feedback?s.value.feedback:contextual(labId.value,s.value,page.value))
export const modeText=computed(()=>model.value&&session.value.ai?'模型已启用':'本地规则')
let toastId=0,settleId=0
export function toast(t:string){notice.value=t;clearTimeout(toastId);toastId=window.setTimeout(()=>notice.value='',3800)}
function memoryKey(){return 'flowlab.class.v1.'+session.value.role+'.'+session.value.name}
export function persist(){
 try{localStorage.setItem(memoryKey(),JSON.stringify(runs.value));saved.value=true}
 catch{saved.value=false}
}
function restore(){
 clearTimeout(settleId);settling.value=false
 let data:LabState[]=[]
 try{data=JSON.parse(localStorage.getItem(memoryKey())||'[]')}catch{}
 runs.value=catalog.map((_,i)=>{
  const a=data?.[i]
  if(!a||!Array.isArray(a.trials)||!a.notes)return newRun()
  if(a.phase!==5&&a.phase>0){
   a.opening=0;a.phase=0;a.feedback='上次读数已保留。请重新选通回路后继续采集。';a.error=false
  }
  return a
 })
}
restore()
watch(runs,persist,{deep:true,flush:'sync'})
export function activity(text:string,bad=false){
 const v=s.value
 v.log.unshift({time:new Date().toLocaleTimeString('zh-CN',{hour12:false}),text,bad})
 if(v.log.length>150)v.log.pop()
 if(bad)v.attempts++
}
export function warn(text:string){
 s.value.feedback=text;s.value.error=true;activity(text,true);toast(text)
}
function clean(){notice.value='';s.value.feedback='';s.value.error=false}
export function navigate(p:string){
 modal.value='';page.value=p;section.value=0;activeRow.value=-1
 window.scrollTo({top:0})
}
export function switchLab(i:number){
 clearTimeout(settleId);settling.value=false
 if(i!==labId.value&&active.value){
  activity('切换实验，模拟泵自动停止');s.value.phase=5;s.value.opening=0;clean()
 }
 labId.value=i;chat.value='';navigate('bench')
}
export function clearLab(){
 clearTimeout(settleId);settling.value=false;runs.value[labId.value]=newRun()
 chat.value='';navigate('bench');toast('当前实验已重置。')
}
export function setOpening(p:number){
 if(!measuring.value)return warn('请先完成回路准备、启动和排气。')
 if(!Number.isFinite(p))return
 const value=Math.min(100,Math.max(0,Math.round(p)))
 if(value===s.value.opening)return
 clean();s.value.opening=value
 settle()
}
function settle(){
 clearTimeout(settleId);settling.value=true
 settleId=window.setTimeout(()=>{settling.value=false;if(s.value.feedback.includes('仪表正在'))clean()},900)
}
export function pipe(rough:boolean){
 if(rough===s.value.rough)return
 if(s.value.phase!==0&&s.value.phase!==5)return warn('切换管型前请先停泵。')
 clean();s.value.rough=rough;s.value.phase=0;activity('切换到'+(rough?'粗糙管':'光滑管'))
}
export function step(k:number){
 const v=s.value
 if(k===4){
  if(!active.value)return warn('当前泵未运行。')
  clearTimeout(settleId);settling.value=false
  v.phase=5;v.opening=0;clean();activity('关闭调节阀，停泵');return
 }
 if(k!==v.phase&&!(k===0&&v.phase===5)){
  const t=k===2&&v.phase<2?'泵腔尚未确认充水，已拦截启动。':(k<v.phase?'这一步已完成。':'操作顺序有误。')
  return warn(t+contextual(labId.value,v,'bench'))
 }
 clean()
 if(k===5||v.phase===5){v.phase=0;activity('重新准备回路');if(k===5)return}
 activity(actions[k]);v.phase=k+1
 if(v.phase===4){v.opening=100;settle()}
}
export function clickPart(name:string){
 const v=s.value
 if(name==='tank')step(1)
 if(name==='route')step(0)
 if(name==='pump'||name==='panel')step(active.value?4:2)
 if(name==='vent')step(3)
 if(name==='valve'){
  if(!measuring.value)return warn('调节流量前，请先选通回路、灌泵、启动并排气。')
  modal.value='valve'
 }
 if(name==='meter'||name==='gauge'){
  if(measuring.value)modal.value='readings'
  else toast('完成启动和排气后可以读取稳定示值。')
 }
}
export function recorded(open:number){
 return s.value.trials.some(t=>t.rough===s.value.rough&&t.open===open)
}
export function collect(){
 const v=s.value,id=labId.value
 if(!measuring.value)return warn('暂时不能采集。'+contextual(id,v,'bench'))
 if(settling.value)return warn('仪表正在稳定，请稍后采集。')
 const raw=values.value
 if(id!==0&&raw[0]<.5)return warn('该流量太小。请增大开度至 0.5 m³/h 以上，降低读数舍入影响。')
 if(v.trials.some(t=>t.raw[0]===raw[0]&&t.rough===v.rough))return warn('当前流量已记录。请改变开度后再采集，避免重复。')
 if(v.trials.length>=40)return warn('单次实验最多保留 40 组，请先整理已有记录。')
 v.trials.push({raw:[...raw],open:v.opening,rough:v.rough,answers:['','',''],checked:false})
 activity('采集第 '+v.trials.length+' 组，Q = '+raw[0]+' m³/h')
 clean();toast('第 '+v.trials.length+' 组已写入记录表。')
 if(modal.value==='readings')modal.value=''
}
export function editAnswer(i:number,j:number,e:Event){
 const t=s.value.trials[i];t.answers[j]=(e.target as HTMLInputElement).value.slice(0,32);t.checked=false;activeRow.value=-1
}
export function check(i:number){
 const b=s.value.trials[i];b.checked=true;activeRow.value=i
 const msg=rowAdvice(labId.value,s.value,i)
 activity(msg,verify(labId.value,b).some(Boolean))
 return msg
}
export function checkAll(){
 let idx=-1
 s.value.trials.forEach((t,i)=>{t.checked=true;if(idx===-1&&verify(labId.value,t).some(Boolean))idx=i})
 activeRow.value=idx<0?s.value.trials.length-1:idx
 if(idx<0)toast('全部计算结果在容差内。')
 else toast('请从第 '+(idx+1)+' 组开始检查。')
 activity('批量核对计算结果',idx!==-1)
}
export function paste(){
 const m=bulk.value.trim().split(/\r?\n/).map(t=>t.split(/[\t,，]/).map(x=>x.trim()))
 if(m.length!==s.value.trials.length||m.some(r=>r.length!==3||r.some(x=>!Number.isFinite(read(x))||x.length>32))){
  pasteError.value='请按原顺序粘贴 '+s.value.trials.length+' 行，每行三列数值，不含标题。';return
 }
 m.forEach((r,i)=>s.value.trials[i].answers=r)
 modal.value='';checkAll()
}
export function reveal(){
 if(!checkIndex.value||checkIndex.value.answers.some(x=>!Number.isFinite(read(x))))return toast('请先尝试填写三项计算值。')
 s.value.helped++;activity('查看第 '+(activeRow.value+1)+' 组代入过程');modal.value='worked'
}
export async function ask(txt=chat.value){
 const q=txt.trim().slice(0,220);if(!q||nowBusy.value)return
 chat.value=''
 const v=s.value,id=labId.value,reply=localAnswer(id,v,q,page.value)
 let answer=reply,mode='本地规则'
 if(connected.value&&model.value&&session.value.ai){
  nowBusy.value=true
  try{const r=await call('tutor',{q,facts:modelFacts(id,v),rule:reply,aiVersion:session.value.aiVersion});answer=r.answer;mode='模型回答'}
  catch(e:any){
    mode='模型暂不可用，已用本地规则'
    if([409,503,401].includes(e.status)){model.value=false;mode='模型配置或登录状态已变化，已切换到本地规则。点击助教模式重新选择。'}
  }
  finally{nowBusy.value=false}
 }
 v.turns.push({ask:q,answer,mode});if(v.turns.length>12)v.turns.shift()
 await nextTick();if(chatList.value)chatList.value.scrollTop=chatList.value.scrollHeight
}
export const login=ref({role:'student',name:'',pin:'',code:''}),loginError=ref(''),working=ref(false),grade=ref(''),remark=ref('')
export async function loadReports(){
 try{submissions.value=(await call('reports')).reports}
 catch(e:any){toast(e.message)}
}
export async function openMode(){
 if(session.value.role!=='guest'){
  try{
   const info=await call<Session>('me')
   if(info.role!==session.value.role||info.name!==session.value.name){
    model.value=false;toast('登录状态已更改，请刷新课堂页面。');return
   }
   if(info.aiVersion!==session.value.aiVersion)model.value=false
   session.value=info
  }catch{model.value=false;toast('课堂服务不可用，请检查服务。');return}
 }
 modal.value='model'
}
export async function connect(){
 if(!apiAvailable)return
 try{
  const user=await call<Session>('me')
  connected.value=true
  if(user.role!=='guest'){
   session.value=user;restore();await loadReports()
   if(user.role==='teacher')navigate('teacher')
  }
 }catch{connected.value=false}
}
export async function signIn(){
 loginError.value='';working.value=true
 try{
  const user=await call<Session>('login',login.value)
  persist();session.value=user;restore();model.value=false;labId.value=0;chat.value='';snapshot.value=null
  login.value={role:'student',name:'',pin:'',code:''}
  navigate(user.role==='teacher'?'teacher':'bench')
  if(user.role==='teacher'&&location.hash==='#ai-settings'){history.replaceState(null,'',location.pathname+location.search);modal.value='settings'}
  await loadReports()
 }catch(e:any){loginError.value=e.message}
 finally{working.value=false}
}
export async function signOut(){
 try{await call('logout',{})}catch(e:any){toast('未能退出课堂，请确认服务正在运行。');return}
 persist();session.value={role:'guest',name:'本地体验',ai:false};model.value=false;restore();labId.value=0;chat.value=''
 submissions.value=[];snapshot.value=null;navigate('bench')
}
export async function submit(){
 const missing=checkReport(labId.value,s.value);if(missing.length){toast(missing[0]);return}
 working.value=true
 try{
  const {phase,trials,notes,log,helped,attempts,quiz}=s.value
  await call('reports',{lab:labId.value,phase,trials,notes,log,helped,attempts,quiz})
  modal.value='';toast('报告已提交，老师可以在课堂端查看。');await loadReports()
 }catch(e:any){toast(e.message)}
 finally{working.value=false}
}
export async function openReport(id:number){
 try{
  const v=await call('reports/'+id);snapshot.value=v;grade.value=String(v.score??'');remark.value=v.comment||''
  modal.value='snapshot'
 }catch(e:any){toast(e.message)}
}
export async function review(){
 const score=read(grade.value)
 if(!Number.isFinite(score)||score<0||score>100)return toast('请填写 0 至 100 分。')
 try{
  await call('reports/'+snapshot.value.id+'/review',{score,comment:remark.value})
  modal.value='';toast('评分与评语已保存。');await loadReports()
 }catch(e:any){toast(e.message)}
}
