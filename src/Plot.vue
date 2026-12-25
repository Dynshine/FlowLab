<script setup lang="ts">
import {ref,watch,onMounted,onBeforeUnmount} from 'vue'
import {init,use,type ECharts} from 'echarts/core'
import {GridComponent,TooltipComponent,LegendComponent} from 'echarts/components'
import {LineChart} from 'echarts/charts'
import {SVGRenderer} from 'echarts/renderers'
import {Download} from 'lucide-vue-next'
import {read,catalog,type Trial} from './experiments'
import {download} from './export'
use([LineChart,GridComponent,TooltipComponent,LegendComponent,SVGRenderer])
const props=defineProps<{trials:Trial[],id:number,index:number,print?:boolean}>()
const mount=ref<HTMLElement>(),count=ref(0)
let chart:ECharts|undefined,obs:ResizeObserver
function draw(){
 if(!chart)return
 const {trials,id,index}=props,l=catalog[id],j=id===0?index:id===1?2:1
 const types=id===1?[false,true]:[false],data=types.map(rough=>trials.filter(t=>t.rough===rough).map(t=>[
  id===0?t.raw[0]:read(t.answers[id===1?1:2]),read(t.answers[j])
 ]).filter(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&(!id||x>0&&y>0)).sort((a,b)=>a[0]-b[0]))
 count.value=data.flat().length
 const a={type:id?'log':'value',scale:true,nameTextStyle:{color:'#4f6077',fontSize:11},axisLabel:{color:'#536783',hideOverlap:true,fontSize:11},splitLine:{lineStyle:{color:'#e3eaf3'}},minorSplitLine:{show:!!id,lineStyle:{color:'#f1f5fa'}}}
 chart.setOption({animation:false,color:[['#2468ee','#02a683','#f6932f'][index],'#e98423'],grid:{left:63,right:25,top:50,bottom:52},
  legend:{show:id===1,top:2,right:12},tooltip:{trigger:'item',renderMode:'richText'},
  xAxis:{...a,name:id?'雷诺数 Re':'体积流量 Q (m³/h)',nameLocation:'middle',nameGap:29},
  yAxis:{...a,name:l.out[j]+(l.outUnits[j]?' ('+l.outUnits[j]+')':'')},
  series:data.map((points,i)=>({type:'line',data:points,name:id===1?(i?'粗糙管':'光滑管'):l.out[j],symbol:'circle',symbolSize:8,showAllSymbol:true,lineStyle:{width:2.4},itemStyle:{borderColor:'#fff',borderWidth:1.5}}))},true)
}
function save(){
 if(!chart)return
 download(catalog[props.id].title+'-'+(props.id?'阻力系数':catalog[0].out[props.index])+'.svg',chart.renderToSVGString({useViewBox:true}),'image/svg+xml')
}
function resize(){chart?.resize()}
onMounted(()=>{
 chart=init(mount.value!,undefined,{renderer:'svg'});draw();obs=new ResizeObserver(resize);obs.observe(mount.value!)
 window.addEventListener('beforeprint',resize);window.addEventListener('afterprint',resize)
})
watch(()=>[props.trials,props.id,props.index],draw,{deep:true})
onBeforeUnmount(()=>{window.removeEventListener('beforeprint',resize);window.removeEventListener('afterprint',resize);obs.disconnect();chart?.dispose()})
</script>
<template>
 <div class="plot">
 <div class="plot-inner" v-show="count>0"><div class="plot-canvas" ref="mount"></div></div>
 <div v-if="count===0" class="empty">{{id?'请填写正的 Re 和阻力系数，双对数坐标仅显示正值。':'填写「'+catalog[0].out[index]+'」后，这里会根据你的数值绘图。'}}</div>
 <div class="between small" v-if="!print&&count>0"><span>已绘制 {{count}} / {{trials.length}} 组 · {{id?'双对数坐标':'线性坐标'}} · 使用你的作答</span><button class="link" @click="save"><Download/>下载 SVG</button></div>
 </div>
</template>
