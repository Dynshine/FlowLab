<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount,watch,computed,nextTick} from 'vue'
import {Maximize2,Minimize2,Tags,RotateCcw,Orbit,Box,Move3d} from 'lucide-vue-next'
import {createRig,type Operating} from './rig'
const props=defineProps<{id:number,op:Operating}>(),emit=defineEmits<{part:[key:string]}>()
const mount=ref<HTMLElement>(),expanded=ref(false),show=ref(true),points=ref<Record<string,[number,number,number]>>({}),fallback=ref(false)
let rig:ReturnType<typeof createRig>|undefined
const active=computed(()=>['route','tank','pump','vent','valve',''][props.op.phase])
const lbs=computed(()=>{
 const dict:Record<string,[string,number,number]>={
 tank:['循环水箱',-15,43],pump:['离心泵',-28,53],valve:['调节阀',48,-24],meter:['流量计',-65,-23],
 route:['选通阀',-57,-24],vent:['排气阀',10,-34],gauge:[props.id===1?(props.op.rough?'粗糙管':'光滑管'):'被测球阀',43,-26]}
 const visible=['tank','pump','valve',active.value==='vent'?'vent':'meter']
 if(active.value!=='vent')visible.push('route')
 if(props.id>0)visible.push('gauge')
 return visible.map(key=>{
   const [name,dx,dy]=dict[key],pt=points.value[key]||[0,0,0]
   return {name,dx,dy,key,x:pt[0],y:pt[1],live:key===active.value}
 }).filter(({x,y})=>x>0&&y>0)
})
function esc(ev:KeyboardEvent){if(ev.key==='Escape')expanded.value=false}
function alt(){fallback.value=true;rig?.dispose();rig=undefined}
onMounted(()=>{
 try{rig=createRig(mount.value!,props.id,key=>emit('part',key),p=>points.value=p);rig.update(props.op)
 mount.value?.querySelector('canvas')?.addEventListener('webglcontextlost',alt,{once:true})}
 catch(e){console.warn('WebGL unavailable',e);fallback.value=true}
 document.addEventListener('keydown',esc)
})
onBeforeUnmount(()=>{document.removeEventListener('keydown',esc);mount.value?.querySelector('canvas')?.removeEventListener('webglcontextlost',alt);rig?.dispose()})
watch(()=>props.op,v=>rig?.update(v),{deep:true})
</script>
<template>
<div class="viewport" :class="{expanded}">
 <div ref="mount" class="webgl" v-show="!fallback"></div>
 <div class="fallback" v-if="fallback">
  <svg viewBox="0 0 800 310"><path d="M130 185V80H674V218H130" fill="none" stroke="#8aa7c7" stroke-width="16" stroke-linejoin="round"/><path d="M130 185V80H674V218H130" fill="none" stroke="#135ede" stroke-width="6" stroke-dasharray="16 10" v-if="op.flow>0"><animate attributeName="stroke-dashoffset" from="0" to="26" dur=".7s" repeatCount="indefinite"/></path>
  <g @click="emit('part','tank')"><rect x="66" y="136" width="130" height="118" rx="18" fill="#aae5f3" stroke="#3c8fd1" stroke-width="4"/><text x="130" y="203">循环水箱</text></g>
  <g @click="emit('part','route')"><rect x="172" y="55" width="110" height="50" rx="9" fill="#fff"/><text x="227" y="87">选通阀</text></g>
  <g @click="emit('part','vent')"><rect x="334" y="55" width="112" height="50" rx="9" fill="#fff"/><text x="390" y="87">排气阀</text></g>
  <g @click="emit('part','valve')"><circle cx="582" cy="80" r="34" fill="#fff" stroke="#ec7c55" stroke-width="6"/><text x="582" y="87">调节阀</text></g>
  <g @click="emit('part','pump')"><circle cx="334" cy="218" r="49" fill="#fff" stroke="#2766cf" stroke-width="7"/><text x="334" y="225">离心泵</text></g>
  <g @click="emit('part','meter')"><rect x="478" y="192" width="122" height="52" rx="8" fill="#fff"/><text x="539" y="226">{{['流量计','直管测段','球阀测段'][id]}}</text></g></svg>
 </div>
 <template v-if="show&&!fallback">
  <button v-for="lb in lbs" class="pin" :key="lb.key" :class="{live:lb.live}" :style="{left:lb.x+'px',top:lb.y+'px','--x':lb.dx+'px','--y':lb.dy+'px'}" @click="emit('part',lb.key)">
    <i></i><svg><path :d="'M0 0 L'+lb.dx+' '+lb.dy" /></svg><span>{{lb.name}}</span>
  </button>
 </template>
 <div class="view-tools">
 <button :class="{lit:show}" :disabled="fallback" aria-label="部件标注" title="部件标注" @click="show=!show"><Tags/></button>
 <button :disabled="fallback" aria-label="还原视角" title="还原视角" @click="rig?.reset()"><RotateCcw/></button>
 <button aria-label="放大实验台" title="放大或退出" @click="expanded=!expanded"><Minimize2 v-if="expanded"/><Maximize2 v-else/></button>
 </div>
 <div class="view-name"><i :class="{on:op.phase===4||op.phase===3}"></i>{{['待准备','回路已选通','已灌泵','待排气','运行中','已停泵'][op.phase]}}</div>
 <div class="view-foot"><Orbit/> {{fallback?'当前浏览器未启用 WebGL，已切换到可操作的二维模式':'拖动旋转 · 滚轮缩放'}}</div>
</div>
</template>
