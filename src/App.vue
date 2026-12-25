<script setup lang="ts">
import {computed,ref,onMounted,onUnmounted} from 'vue'
import {Waves,LayoutGrid,FlaskConical,FileText,Table2,ChevronDown,BookOpen,BookOpenCheck,UserRound,ChevronRight,RotateCcw,Activity,Wind,Gauge,Zap,Check,Plus,ArrowRight,ArrowUp,ClipboardList,Timer,GraduationCap,Power,Play,Settings2,FileSpreadsheet,X,Info,ArrowLeft,History,ChartSpline,Copy,Printer,CloudUpload,LogOut,RefreshCw,Beaker,Sparkles,SlidersHorizontal,Database,MousePointer2,CheckCheck,CircleHelp,ArrowDownToLine,FileCheck2,ChevronLeft,Scale,ArrowUpRight } from 'lucide-vue-next'
import {Github} from 'lucide-vue-next'
import Rig from './Rig.vue'
import Plot from './Plot.vue'
import ModelSettings from './ModelSettings.vue'
import {openMode} from './lab'
import {water,common,actions,catalog,sectionNames,phases,verify,worked,read,checkReport,tips,trialLabel,requirement,type Trial} from './experiments'
import {saveExcel} from './export'
import {labId,runs,page,modal,section,lab,s,preview,notice,nowBusy,model,session,connected,settling,chat,chatList,activeRow,bulk,pasteError,saved,submissions,snapshot,measuring,checkIndex,total,progress,values,active,rigState,assistantText,modeText,toast,navigate,switchLab,clearLab,setOpening,pipe,step,clickPart,recorded,collect,editAnswer,check,checkAll,paste,reveal,ask,login,loginError,working,grade,remark,loadReports,connect,signIn,signOut,submit,openReport,review} from './lab'
const nav=[{p:'hall',t:'实验中心',icon:LayoutGrid},{p:'bench',t:'实验台',icon:FlaskConical},{p:'data',t:'数据处理',icon:Table2},{p:'report',t:'实验报告',icon:FileText}]
const sensorIcons=[Activity,Gauge,Wind,Zap]
const stages=['选通实验回路','灌泵与启动','测压管排气','调节流量与采集','停泵与计算']
const stage=computed(()=>[0,1,1,2,3,4][s.value.phase])
const smallText=computed(()=>[labId.value===1?(s.value.rough?'接通粗糙管':'接通光滑管'):'接通'+lab.value.route,s.value.phase===2?'灌泵完成，启动离心泵':'先灌满泵腔，再启动泵','排出引压管中的气泡',requirement(labId.value),progress.value>=total.value?'处理数据并分析曲线':'可继续实验，保留已采数据'][stage.value])
const questions=computed(()=>page.value==='report'?['报告还缺什么？','误差怎么分析？']:page.value==='data'?['计算公式','检查我的结果','怎么绘图？']:stage.value<2?['为什么要灌泵？','实验参数']:['如何采集？','计算公式','下一步'])
const checkCount=computed(()=>s.value.trials.filter(t=>t.checked&&!verify(labId.value,t).some(Boolean)).length)
const fields=['说明本次测量目的，概述装置和操作。','选一组读数，写出公式、代入过程和单位。','结合至少两个具体测点解释趋势。','分析读数精度、采样和模型假设的影响。']
const recordPage=computed(()=>['data','report'].includes(page.value))
const titles:Record<string,string>={settings:'AI 模型配置',guide:'实验指南',history:'操作记录',reset:'重新开始本实验？',valve:'调节流量',readings:'查看仪表示值',worked:'代入过程',paste:'粘贴 Excel 结果',profile:'课堂与账户',submit:'提交实验报告',snapshot:'已提交的报告',model:'启用模型助教',clear:'清空当前浏览器记录？',switch:'切换实验',quiz:'课前自测'}
const chooser=ref(false),reportCheck=ref(false),filter=ref(-1),student=ref('')
const reportRows=computed(()=>submissions.value.filter(x=>(filter.value<0||x.lab===filter.value)&&x.name.includes(student.value.trim())))
const graded=computed(()=>submissions.value.filter(t=>t.score!==null).length)
function showReport(){reportCheck.value=true;ask('报告还缺什么？')}
function getRowLabel(t:Trial){return labId.value===1?(t.rough?'粗糙':'光滑'):''}
function clearLocal(){runs.value.forEach((_,i)=>{labId.value=i;clearLab()});switchLab(0);toast('此身份的本地草稿已清空。')}
function close(){modal.value='';chooser.value=false}
function keys(e:KeyboardEvent){if(e.key==='Escape')close()}
function print(){window.print()}
function viewProfile(){loginError.value='';modal.value='profile';if(session.value.role!=='guest')loadReports()}
function settingsLink(){
 if(location.hash!=='#ai-settings'||!connected.value)return
 if(session.value.role==='teacher'){navigate('teacher');modal.value='settings';history.replaceState(null,'',location.pathname+location.search)}
 else if(session.value.role==='guest'){login.value.role='teacher';viewProfile()}
 else toast('请使用教师身份登录后配置模型。')
}
onMounted(()=>{connect().then(settingsLink);window.addEventListener('hashchange',settingsLink);window.addEventListener('keydown',keys)})
onUnmounted(()=>{window.removeEventListener('hashchange',settingsLink);window.removeEventListener('keydown',keys)})
</script>
<template>
<header class="topbar">
 <div class="shell topflex">
  <button class="brand plain" @click="navigate('hall')"><svg width="38" height="38" viewBox="0 0 40 40" fill="none"><defs><linearGradient id="brand" x1="5" x2="36" y1="0" y2="40" gradientUnits="userSpaceOnUse"><stop stop-color="#2184ff"/><stop offset="1" stop-color="#1748da"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#brand)"/><path d="M7 16Q13 8 21 15Q28 21 34 13M7 23Q13 15 21 22Q28 28 34 20M9 29Q14 23 21 29Q27 34 32 28" stroke="white" stroke-width="2.75" stroke-linecap="round"/></svg>FlowLab</button>
  <nav><button class="plain" v-for="n in nav" :key="n.p" :class="{active:page===n.p}" @click="navigate(n.p)"><component :is="n.icon"/>{{n.t}}</button><button v-if="session.role==='teacher'" class="plain" :class="{active:page==='teacher'}" @click="navigate('teacher');loadReports()"><GraduationCap/>教师端</button></nav>
  <div class="topright"><button class="plain" @click="modal='guide'"><BookOpen/><span>实验指南</span></button><i></i><button class="plain" @click="viewProfile"><span class="avatar"><UserRound/></span><span class="user">{{session.role==='guest'?(connected?'进入课堂':'体验模式'):session.name}}</span><ChevronDown/></button></div>
 </div>
</header>
<main class="shell" v-if="page==='hall'">
 <div class="pagehead"><div><div class="kicker">FLOWLAB　/　实验中心</div><h1>流体综合实验</h1><p class="sub">选择一个实验，在三维装置中采集读数，完成计算与报告。</p></div><button @click="viewProfile"><GraduationCap/>{{connected?'课堂与账户':'课堂版说明'}}</button></div>
 <div class="hall-list">
  <article v-for="(l,i) in catalog" :key="l.id" class="card lesson">
   <div class="hall-art"><span>0{{i+1}}</span>
    <svg viewBox="0 0 320 160" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
     <path d="M40 123H280" opacity=".3"/><g v-if="!i"><rect x="144" y="67" width="95" height="49" rx="12"/><path d="M160 78h66M160 89h66M160 100h66M61 91h28M111 59V31h37v15h-20v16"/><circle cx="112" cy="89" r="32"/><circle cx="112" cy="89" r="12"/><path d="M124 89l14 7m-28-20l-1-13m-5 34l-13 10"/></g>
     <g v-if="i===1"><rect x="45" y="71" width="230" height="26" rx="5"/><path d="M76 71V42h49m70 0h49v29M72 62v44m12-44v44m152-44v44m12-44v44M122 84h76m-9-8l10 8-10 8"/><circle cx="160" cy="42" r="22"/><path d="M160 42l9-7"/></g>
     <g v-if="i===2"><path d="M60 76h60v32H60m200-32h-60v32h60M120 76l80 32V76l-80 32ZM160 91V49"/><ellipse cx="160" cy="43" rx="45" ry="10"/><path d="M110 66v52m100-52v52"/></g>
    </svg>
   </div>
   <div class="pad"><h2>{{l.title}}</h2><p>{{l.aim}}</p><div class="between"><span class="small">{{runs[i].trials.length?'已记录 '+runs[i].trials.length+' 组':'尚未采集'}}</span><button class="primary" @click="switchLab(i)">{{runs[i].trials.length?'继续实验':'进入实验'}}<ArrowRight/></button></div></div>
  </article>
 </div>
 <div class="card pad info-line"><Info/>读数来自教学仿真。实验指南中列出了参数来源与模型假设，记录仅用于学习。</div>
</main>
<main class="shell" v-else-if="page==='teacher'">
 <div class="pagehead"><div><h1>课堂报告</h1><div class="sub">课堂邀请码　<b>{{session.code}}</b>　·　仅提供给本班学生</div></div><div class="row"><a class="repo-link" href="https://github.com/Dynshine/FlowLab" target="_blank" rel="noopener noreferrer"><Github/>GitHub 项目</a><button @click="loadReports"><RefreshCw/>刷新</button><button class="primary" @click="modal='settings'"><Settings2/>AI 模型配置</button></div></div>
 <div class="stats"><article class="card" v-for="(a,i) in [new Set(submissions.map(r=>r.name)).size,submissions.length,submissions.length-graded,graded]"><span>{{['已提交学生','提交次数','待批阅','已批阅'][i]}}</span><b>{{a}}</b></article></div>
 <div class="card pad"><div class="between"><h2>提交记录</h2><div class="row"><input placeholder="按课堂昵称查找" v-model="student"/><select v-model="filter"><option :value="-1">全部实验</option><option v-for="(l,i) in catalog" :value="i">{{l.title}}</option></select></div></div>
 <div class="scroll" v-if="reportRows.length"><table><thead><tr><th>学生</th><th>实验</th><th>提交时间</th><th>复算通过 / 总组数</th><th>操作与计算提醒</th><th>成绩</th><th></th></tr></thead><tbody><tr v-for="r in reportRows"><td>{{r.name}}</td><td>{{catalog[r.lab].title}}</td><td>{{new Date(r.time).toLocaleString()}}</td><td>{{r.verified}} / {{r.total}}</td><td>{{r.errors}} 次</td><td>{{r.score??'待批阅'}}</td><td><button class="link" @click="openReport(r.id)">查看与批阅 <ChevronRight/></button></td></tr></tbody></table></div>
 <div v-else class="empty">还没有符合条件的报告。学生提交后，点击刷新查看。</div></div>
</main>
<main v-else class="shell workspace">
 <div class="pagehead">
  <div class="row title-row">
   <button class="plain lab-title" @click="modal='switch'"><h1>{{lab.title}}</h1><ChevronDown/></button>
   <span class="mini-chip">实验 0{{labId+1}}</span>
  </div>
  <div class="row actions">
   <span class="small nosave" v-if="!saved">无法本地保存</span>
   <button class="plain" @click="modal='history'"><History/>操作记录</button>
   <button class="plain" @click="modal='reset'"><RotateCcw/>重新实验</button>
   <button v-if="page==='bench'" class="softbtn" @click="navigate('data')"><ClipboardList/>实验记录 <b>{{s.trials.length}}</b></button>
   <button v-if="page==='data'" class="primary" @click="saveExcel(labId,s)"><FileSpreadsheet/>导出 Excel</button>
   <button v-if="page==='report'" @click="print"><Printer/>打印 / PDF</button>
   <button v-if="page==='report'&&session.role==='student'" class="primary" @click="modal='submit'"><CloudUpload/>提交报告</button>
  </div>
 </div>
 <div class="layout">
  <section class="main">
   <template v-if="page==='bench'">
    <article class="card instrument">
     <Rig :key="labId" :id="labId" :op="rigState" @part="clickPart"/>
     <div class="meters" :style="{'--n':lab.names.length}">
      <div class="meter" v-for="(label,i) in lab.names" :key="label">
       <div class="meter-head"><component :is="sensorIcons[i]"/>{{label}}</div>
       <div class="digits"><b :class="{blank:!active}">{{active ? values[i].toFixed(lab.digits[i]) : '– –'}}</b><span>{{lab.units[i]}}</span></div>
      </div>
     </div>
    </article>
    <article class="card console">
     <div class="between">
      <h2><SlidersHorizontal/>操作面板</h2>
      <div class="row small">
       <div class="seg" v-if="labId===1"><button :class="{on:!s.rough}" @click="pipe(false)">光滑管</button><button :class="{on:s.rough}" @click="pipe(true)">粗糙管</button></div>
       <span v-if="measuring" :class="settling?'waiting':'green'">●　{{settling?'示值变化中':'示值已稳定'}}</span>
       <span v-else-if="labId===0">转速 2850 r/min</span><span>水温 28 ℃</span>
      </div>
     </div>
     <div class="stage-controls" v-if="s.phase<4">
      <button v-for="(a,i) in actions.slice(0,4)" :key="a" :class="{primary:s.phase===i,done:s.phase>i}" @click="step(i)">
       <Check v-if="s.phase>i"/><span v-else class="seq">{{i+1}}</span>{{a}}
      </button>
      <button v-if="active" class="danger" @click="step(4)"><Power/>停泵</button>
     </div>
     <div v-else-if="s.phase===5" class="stopped between">
      <div>{{s.trials.length}} 组读数已保留</div><div class="row"><button @click="step(5)">继续实验</button><button class="primary" @click="navigate('data')">处理数据 <ArrowRight/></button></div>
     </div>
     <div v-else class="row presets">
       <span>参考开度</span><button v-for="p in lab.recommendations" :key="p" :class="{curr:s.opening===p,done:recorded(p)}" @click="setOpening(p)"><Check v-if="recorded(p)"/>{{p}}%</button>
       <button @click="step(4)" class="danger"><Power/>停泵</button>
     </div>
     <div v-if="s.phase!==5" class="adjust">
      <label for="range">调节阀开度</label><input id="range" class="range" type="range" min="0" max="100" :value="s.opening" :style="{'--pos':s.opening+'%'}" :disabled="!measuring" @input="setOpening(+($event.target as HTMLInputElement).value)"><b>{{s.opening}}%</b>
      <button class="primary" id="collect" :disabled="!measuring" @click="collect"><Plus/>采集数据</button>
     </div>
     <div v-if="s.trials.length" class="last between"><span>已采集 {{s.trials.length}} 组 · 最新流量 {{s.trials[s.trials.length-1]?.raw?.[0]}} m³/h</span><button class="link" @click="saveExcel(labId,s)"><FileSpreadsheet/>导出 Excel</button></div>
    </article>
   </template>
   <template v-if="page==='data'">
    <article class="card pad">
     <div class="between"><h2><Table2/>实验数据与计算</h2><span class="small">核对通过 {{checkCount}} / {{s.trials.length}} 组</span></div>
     <p class="sub">{{lab.params}}</p>
     <div class="empty" v-if="!s.trials.length"><Database/>还没有实验读数，先回到实验台采集。<button class="primary" @click="navigate('bench')">前往实验台 <ArrowRight/></button></div>
     <template v-else>
      <p class="small">浅蓝色格填写计算值，建议保留 4 位有效数字。温度 28 ℃，ρ = 996.23 kg/m³。</p>
      <div class="scroll data-scroll"><table>
       <thead><tr><th>组</th><th v-if="labId===1">管型</th><th>开度</th><th v-for="(a,j) in lab.names">{{a}}<small>{{lab.units[j]}}</small></th><th v-for="(a,j) in lab.out" class="blue">{{a}}<small>{{lab.outUnits[j]}}</small></th><th></th></tr></thead>
       <tbody><tr v-for="(r,i) in s.trials" :class="{current:activeRow===i}" :key="i">
        <td>{{i+1}}</td><td v-if="labId===1">{{getRowLabel(r)}}</td><td>{{r.open}}%</td>
        <td v-for="a in r.raw">{{a}}</td><td v-for="(a,j) in lab.out"><input :class="r.checked?(verify(labId,r)[j]?'bad':'correct'):''" :aria-label="'第'+(i+1)+'组'+a" :value="r.answers[j]" @input="editAnswer(i,j,$event)" @keyup.enter="check(i)" maxlength="32" placeholder="待填" inputmode="decimal"/></td>
        <td><button class="link" @click="check(i)">{{r.checked&&!verify(labId,r).some(Boolean)?'通过':'核对'}}</button></td>
       </tr></tbody>
      </table></div>
      <div class="between data-actions"><div class="row"><button @click="modal='paste';pasteError='';bulk=''"><Copy/>粘贴 Excel 结果</button><button class="primary" @click="checkAll"><CheckCheck/>全部核对</button></div><button class="link" @click="modal='guide'">公式与单位 <ArrowUpRight/></button></div>
      <div class="callout" v-if="checkIndex?.checked">
       <div class="between"><b>第 {{activeRow+1}} 组核对</b><button class="link" @click="reveal">查看代入过程</button></div>
       <div v-for="(msg,j) in verify(labId,checkIndex)" :class="msg?'amber':'green'">{{lab.out[j]}}　{{msg||'✓ 在允许误差内'}}</div>
      </div>
     </template>
    </article>
    <article class="card pad" v-if="s.trials.length">
     <div class="between"><h2><ChartSpline/>{{labId===0?'泵特性曲线':labId===1?'λ–Re 关系':'ξ–Re 关系'}}</h2>
      <div v-if="labId===0" class="seg"><button v-for="(a,i) in lab.out" :class="{on:i===section}" @click="section=i">{{a}}</button></div>
     </div>
     <Plot :id="labId" :trials="s.trials" :index="section"/>
     <p class="small">{{lab.reflection}}</p>
    </article>
    <div class="between"><button @click="navigate('bench')"><ArrowLeft/>返回实验台</button><button class="primary" @click="navigate('report')">撰写实验报告 <ArrowRight/></button></div>
   </template>
   <template v-if="page==='report'">
    <article class="card pad report">
     <div class="between"><h2><FileText/>仿真实验报告</h2><span class="small">FlowLab　/　{{session.name}}</span></div>
     <p>{{lab.params}}</p><p class="small">{{common}}</p>
     <p class="small">数据来自教学仿真。{{lab.assumption}}</p>
     <div class="scroll"><table class="summary">
     <thead><tr><th>组</th><th>开度</th><th v-if="labId===1">管型</th><th v-for="(n,i) in lab.names">{{n}}<small>{{lab.units[i]}}</small></th><th v-for="(n,i) in lab.out">{{n}}<small>{{lab.outUnits[i]}}</small></th></tr></thead>
     <tbody><tr v-for="(r,i) in s.trials"><td>{{i+1}}</td><td>{{r.open}}%</td><td v-if="labId===1">{{getRowLabel(r)}}</td><td v-for="n in r.raw">{{n}}</td><td v-for="a in r.answers">{{a||'—'}}</td></tr></tbody>
     </table></div>
     <div v-for="(t,i) in sectionNames" :key="i" class="report-section">
      <h3>{{i+1}}. {{t}}</h3>
      <textarea rows="4" v-model="s.notes[i]" :placeholder="fields[i]" maxlength="3500"></textarea>
      <p class="print-text">{{s.notes[i]}}</p>
     </div>
     <div class="between no-print"><button @click="showReport"><Sparkles/>检查完整性</button><span class="small">{{saved?'本机已保存':'未保存，请打印留档'}}</span></div>
     <div v-if="reportCheck" class="callout no-print"><b>报告自查 · 仅检查记录和文字要素</b>
      <p v-for="a in [...checkReport(labId,s),...tips(labId,s)]">{{a}}</p><p v-if="!checkReport(labId,s).length&&!tips(labId,s).length">基础要素齐全，请再核对结论。</p>
     </div>
    </article>
    <article class="card pad figure" v-for="n in (labId===0?3:1)" v-if="s.trials.length"><h3>图 {{n}}　{{labId===0?lab.out[n-1]+' 与流量':labId===1?'λ 与 Re':'ξ 与 Re'}}</h3><Plot :trials="s.trials" :id="labId" :index="n-1" print/></article>
    <div class="between no-print"><button @click="navigate('data')">回到数据处理</button><button class="primary" @click="session.role==='student'?modal='submit':print()">{{session.role==='student'?'提交报告':'打印 / 保存 PDF'}}</button></div>
   </template>
  </section>
  <aside class="card aside">
   <div class="progress-area" v-if="page==='bench'">
    <div class="between"><h2><ClipboardList/>实验步骤</h2><span class="blue count">{{s.phase===5?'5':stage+1}} <small>/ 5</small></span></div>
    <div class="timeline">
     <div v-for="(t,i) in stages" :key="t" class="step" :class="{passed:stage>i,here:stage===i}">
      <span><Check v-if="stage>i"/><template v-else>{{i+1}}</template></span>
      <div><b>{{t}}</b><small v-if="stage===i">{{smallText}}</small></div>
     </div>
    </div>
   </div>
   <div v-else class="progress-area"><div class="between"><h2><ClipboardList/>完成情况</h2><span class="small">实验 0{{labId+1}}</span></div>
    <div class="summary-line"><span>采集目标</span><strong>{{progress}} / {{total}}</strong></div>
    <div class="summary-line"><span>计算通过</span><strong>{{checkCount}} / {{s.trials.length}}</strong></div>
    <div class="summary-line"><span>报告段落</span><strong>{{s.notes.filter(t=>t.trim()).length}} / 4</strong></div>
   </div>
   <div class="mentor">
    <div class="between"><h2><span class="star"><Sparkles/></span>实验助教</h2><button class="mode plain" @click="openMode"><span class="dot good"></span>{{modeText}}<ChevronDown/></button></div>
    <div class="prompt" :class="{alert:s.error&&page==='bench'}"><b v-if="s.error&&page==='bench'">操作提醒</b>{{assistantText}}</div>
    <div class="chats" ref="chatList" v-if="s.turns.length||nowBusy">
     <div v-for="t in s.turns"><div class="request">{{t.ask}}</div><div class="reply"><small>{{t.mode}}</small>{{t.answer}}</div></div>
     <div v-if="nowBusy">正在结合实验记录回答…</div>
    </div>
    <div class="quick"><button v-for="t in questions" @click="ask(t)">{{t}}</button></div>
    <form class="ask" @submit.prevent="ask()"><input maxlength="220" v-model="chat" placeholder="向助教提问…" aria-label="向助教提问"/><button :disabled="nowBusy" class="primary" aria-label="发送"><ArrowUp/></button></form>
   </div>
  </aside>
 </div>
 <footer><span>FlowLab　·　流体综合虚拟实验室</span><span>教学仿真　/　{{saved?'草稿保存在本机':'请及时导出'}}</span></footer>
</main>
<div class="overlay" v-if="modal" @click.self="close">
 <section class="dialog" role="dialog" aria-modal="true" :aria-label="titles[modal]" :class="{wide:modal==='snapshot',settingsDialog:modal==='settings'}">
  <div class="between dlghead"><h2>{{titles[modal]}}</h2><button class="plain" aria-label="关闭" @click="close"><X/></button></div>
  <div class="dlgbody">
   <ModelSettings v-if="modal==='settings'&&session.role==='teacher'"/>
   <template v-if="modal==='switch'">
    <p class="small">切换会停止当前运行的模拟泵，已采集数据将保留。</p>
    <button v-for="(l,i) in catalog" class="switcher" :class="{chosen:i===labId}" @click="switchLab(i)"><b>0{{i+1}}</b>{{l.title}}<Check v-if="labId===i"/><ChevronRight v-else/></button>
   </template>
   <template v-if="modal==='guide'">
    <h3>{{lab.title}}</h3><p>{{lab.aim}}</p>
    <div class="callout">先选通回路、灌泵、启动并排气，再调节阀门，等示值稳定后采集。{{requirement(labId)}}。{{labId===1?'停泵后再切换管型，建议寻找相似流量对照。':''}}完成采集后停泵，进入数据处理。</div>
    <h3>计算依据</h3><p>{{common}}</p><p>{{lab.params}}</p>
    <div class="formula"><div v-for="a in lab.formulas">{{a}}</div></div>
    <p class="small">按仪表示值计算，保留中间过程精度。演示核对采用 1% 相对容差，另设最小舍入容差。仅在尝试填写计算栏后开放代入过程。</p>
    <h3>模型边界</h3><p>{{lab.assumption}}</p>
    <p class="small">以表 1 的泵压差曲线和二次管阻求解流量，调节阀附加阻力按相对开度的平方倒数变化。超过 6.3 m³/h 的部分按末段外推。演示模型不含瞬态、水击与气蚀。动画和稳定等待不代表设备响应时间。仅供学习，请勿用于真实设备操作。</p>
    <div class="row"><button @click="modal='quiz'"><BookOpenCheck/>课前自测</button><button class="primary" @click="navigate('bench')">前往实验台</button></div>
   </template>
   <template v-if="modal==='quiz'">
    <h3>{{lab.question}}</h3><button class="switcher" v-for="(opt,i) in lab.options" :class="{chosen:s.quiz[0]===i}" @click="s.quiz[0]=i">{{opt}}</button>
    <div v-if="s.quiz.length" class="callout">{{s.quiz[0]===lab.correct?'正确。':'再想一想。'}}{{lab.explain}}</div>
    <button class="link" @click="modal='guide'">返回指南</button>
   </template>
   <template v-if="modal==='history'">
    <p class="sub">当前实验最近 150 条操作 · 触发提醒 {{s.attempts}} 次 · 查看代入过程 {{s.helped}} 次</p>
    <div v-if="!s.log.length" class="empty">操作后会在这里留下记录。</div>
    <div class="log" v-for="r in s.log"><time>{{r.time}}</time><span :class="{amber:r.bad}">{{r.text}}</span></div>
   </template>
   <template v-if="modal==='reset'||modal==='clear'">
    <p>{{modal==='reset'?'当前实验的模拟数据、作答和报告草稿将被清空，其他实验不受影响。':'该身份在本机上的所有实验记录、助教对话和报告草稿将被清除。'}}服务器上已提交的报告会保留。</p>
    <div class="row"><button @click="close">取消</button><button class="danger" @click="modal==='reset'?clearLab():clearLocal()">确认清空</button></div>
   </template>
   <template v-if="modal==='valve'||modal==='readings'">
    <div class="between"><h3>调节阀开度</h3><b>{{s.opening}}%</b></div>
    <input type="range" class="range" min="0" max="100" :value="s.opening" :style="{'--pos':s.opening+'%'}" @input="setOpening(+($event.target as HTMLInputElement).value)"/>
    <div class="summary-line" v-for="(t,j) in lab.names">{{t}}<b>{{values[j].toFixed(lab.digits[j])}} {{lab.units[j]}}</b></div>
    <button class="primary" @click="collect" :disabled="settling">{{settling?'示值变化中':'采集数据'}}</button>
   </template>
   <template v-if="modal==='paste'">
    <p>复制 Excel 里的三列计算值，共 {{s.trials.length}} 行，不带表头。导入会替换现有作答。</p>
    <b>{{lab.out.join('　·　')}}</b><textarea class="bulk" v-model="bulk" rows="7" placeholder="在此粘贴，列之间用制表符或逗号分隔"></textarea><p class="amber">{{pasteError}}</p><button class="primary" @click="paste">导入并核对</button>
   </template>
   <template v-if="modal==='worked'&&checkIndex">
    <p>第 {{activeRow+1}} 组 · {{trialLabel(labId,checkIndex)}}</p>
    <p class="formula" v-for="a in worked(labId,checkIndex)">{{a}}</p><p class="small">结果用未舍入的中间值计算。请在计算表里自行修正。</p>
   </template>
   <template v-if="modal==='model'">
    <p>本地助教根据实验步骤、公式、测量记录及你填写的结果给出提示，无需联网。</p>
    <div v-if="session.ai"><p>开启后，发送提问时会把你的问题、当前实验步骤、参数、测量值及数值作答发送到课堂管理员配置的模型服务。报告正文和账户信息不会随问题发送。请勿输入个人信息。</p>
     <button class="primary" @click="model=!model;close()">{{model?'切回本地规则':'同意并启用模型'}}</button></div>
    <div v-else class="callout">模型助教需要登录已配置模型服务的课堂版。当前仍可提问、查看步骤提示和核对计算。</div>
   </template>
   <button v-if="session.role==='teacher'&&modal==='model'" class="link" @click="modal='settings'"><Settings2/>AI 模型配置</button>
   <template v-if="modal==='profile'">
    <template v-if="connected&&session.role==='guest'">
     <div class="seg"><button v-for="(t,k) in ['学生','教师']" @click="login.role=k?'teacher':'student'" :class="{on:login.role===(k?'teacher':'student')}">{{t}}</button></div>
     <form class="login" @submit.prevent="signIn">
      <template v-if="login.role==='student'">
       <p class="small">首次登录将创建课堂身份。建议用昵称，后续使用相同昵称与口令登录。课堂草稿与体验草稿分开保存。</p>
       <label>课堂昵称<input v-model.trim="login.name" required maxlength="24" autocomplete="username"/></label>
       <label>个人口令（至少 6 位）<input v-model="login.pin" minlength="6" maxlength="80" required type="password" autocomplete="current-password"/></label>
      </template>
      <label>{{login.role==='student'?'课堂邀请码':'教师管理码'}}<input v-model.trim="login.code" :type="login.role==='teacher'?'password':'text'" required maxlength="128" autocomplete="off"/></label>
      <p v-if="loginError" class="amber">{{loginError}}</p><button type="submit" class="primary" :disabled="working">进入课堂 <ArrowRight/></button>
     </form>
    </template>
    <template v-else-if="!connected">
      <h3>单机体验</h3><p>当前文件可以离线完成操作、计算、绘图和报告打印。草稿保存在本浏览器。共用电脑上使用后请清空记录。</p>
      <div class="callout">要提交报告或批阅，请从课堂版启动服务，使用服务地址进入课堂。体验记录不会自动上传。</div>
    </template>
    <template v-else>
     <div class="between"><h3>{{session.name}}</h3><button @click="signOut"><LogOut/>退出课堂</button></div>
     <p>已提交的报告保存在课堂服务中。草稿只在当前浏览器保存，公共电脑上请在退出前清空本机记录。</p>
     <div class="row" v-if="session.role==='teacher'"><button class="primary" @click="navigate('teacher')">进入教师端</button><button @click="modal='settings'"><Settings2/>AI 模型配置</button></div>
     <template v-else><h3>我的提交</h3>
     <p v-if="!submissions.length" class="small">暂无提交。请在实验报告页面提交。</p>
     <button v-for="r in submissions" class="switcher" @click="openReport(r.id)">{{catalog[r.lab].short}} · {{new Date(r.time).toLocaleString()}}<span>{{r.score===null?'待批阅':r.score+' 分'}}</span></button></template>
    </template>
    <hr><button class="link" @click="modal='clear'">清空当前身份在本机的记录</button>
   </template>
   <template v-if="modal==='submit'">
    <p>提交后，教师可查看本次仿真记录、计算结果、操作记录和报告。草稿仍可修改，再次提交会形成新的记录。</p>
    <div v-if="checkReport(labId,s).length" class="callout"><b>请先完成以下事项</b><div v-for="t in checkReport(labId,s)">{{t}}</div></div>
    <button :disabled="checkReport(labId,s).length>0||working" class="primary" @click="submit">确认提交</button>
   </template>
   <template v-if="modal==='snapshot'&&snapshot">
    <h3>{{snapshot.name}} · {{catalog[snapshot.lab].title}}</h3>
    <p class="small">{{new Date(snapshot.time).toLocaleString()}}　服务器复算通过 {{snapshot.verified}} / {{snapshot.total}} 组　查看代入过程 {{snapshot.body.helped}} 次</p>
    <div class="scroll"><table><thead><tr><th>组</th><th>工况</th><th v-for="(l,i) in catalog[snapshot.lab].names">{{l}}<small>{{catalog[snapshot.lab].units[i]}}</small></th><th v-for="t in catalog[snapshot.lab].out">{{t}}</th></tr></thead>
     <tbody><tr v-for="(t,i) in (snapshot.body.trials as Trial[])"><td>{{i+1}}</td><td>{{trialLabel(snapshot.lab,t)}}</td><td v-for="x in t.raw">{{x}}</td><td v-for="(x,j) in t.answers" :class="verify(snapshot.lab,t)[j]?'amber':'green'">{{x}}</td></tr></tbody>
    </table></div>
    <Plot :id="snapshot.lab" :trials="snapshot.body.trials" v-for="n in (snapshot.lab===0?3:1)" :index="n-1" print/>
    <div v-for="(a,j) in sectionNames"><h3>{{a}}</h3><p class="pre">{{snapshot.body.notes[j]}}</p></div>
    <details><summary>查看操作记录</summary><div class="log" v-for="r in snapshot.body.log"><time>{{r.time}}</time><span :class="{amber:r.bad}">{{r.text}}</span></div></details>
    <template v-if="session.role==='teacher'">
     <div class="login"><label>成绩（满分 100）<input type="number" min="0" max="100" v-model="grade"/></label><label>教师评语<textarea rows="4" v-model="remark" maxlength="1600"></textarea></label><button class="primary" @click="review">保存批阅</button></div>
    </template>
    <div class="callout" v-else>成绩　{{snapshot.score??'待批阅'}}<p class="pre">{{snapshot.comment}}</p></div>
   </template>
  </div>
 </section>
</div>
<div v-if="notice" class="toast" role="status">{{notice}}</div>
</template>

