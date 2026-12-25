<script setup lang="ts">
import {computed,onMounted,reactive,ref} from 'vue'
import {BadgeCheck, CircleAlert, KeyRound, ListRestart, Plug, RotateCcw, ShieldCheck, Trash2} from 'lucide-vue-next'
import {call} from './api'
import {session,modal,model,toast} from './lab'

const presets=[
 {id:'custom',name:'自定义',url:'',model:'',hint:'可接入学校部署的模型或第三方中转，需兼容 Chat Completions。'},
 {id:'deepseek',name:'DeepSeek',url:'https://api.deepseek.com',model:'deepseek-flash',hint:'请使用 DeepSeek 开放平台的 API Key。'},
 {id:'qwen',name:'通义千问',url:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen-plus',hint:'预填北京地域地址。使用其他地域或业务空间时，请换成对应的兼容接口。'},
 {id:'openai',name:'OpenAI',url:'https://api.openai.com/v1',model:'',hint:'请使用 API 平台密钥，选择支持 Chat Completions 的模型。'},
 {id:'ollama',name:'本机 Ollama',url:'http://127.0.0.1:11434/v1',model:'',hint:'本机指运行课堂服务的电脑。请先启动 Ollama 并安装模型，默认可不填密钥。'}
]
type Info={ai:boolean,aiVersion:string,provider:string,url:string,model:string,prompt:string,defaultPrompt:string,storage:string,hasKey:boolean,warning:string}
const form=reactive({provider:'custom',url:'',key:'',model:'',prompt:'',keepKey:false,revision:''})
const saved=ref<Info>(),models=ref<string[]>([]),error=ref(''),success=ref(''),busy=ref(''),tested=ref(false)
const preset=computed(()=>presets.find(p=>p.id===form.provider)??presets[0])
const endpoint=computed(()=>{
 const base=form.url.trim().replace(/\/+$/,'')
 if(!base)return ''
 try{
  const url=new URL(base)
  if(url.search||url.hash||url.username||url.password)return '请勿在地址中放入密钥或查询参数'
  return base.endsWith('/chat/completions')?base:base+(url.pathname==='/'&&url.hostname!=='api.deepseek.com'?'/v1':'')+'/chat/completions'
 }catch{return '请包含 https:// 或本机 http:// 前缀'}
})
const same=computed(()=>Boolean(saved.value?.hasKey&&endpoint.value===saved.value.url))
const canPause=computed(()=>!!saved.value?.url&&!!saved.value.model)
function resetMsg(){success.value='';error.value='';tested.value=false}
function changePreset(p:typeof presets[number]){
 if(p.id===form.provider)return
 resetMsg()
 form.provider=p.id;form.url=p.url;form.model=p.model;form.key=''
 form.keepKey=same.value;models.value=[]
}
function changeUrl(){resetMsg();form.key='';form.keepKey=same.value;models.value=[]}
function receive(info:Info){
 saved.value=info
 Object.assign(form,{url:info.url,key:'',provider:info.provider,model:info.model,prompt:info.prompt,keepKey:info.hasKey,revision:info.aiVersion})
 if(info.aiVersion!==session.value.aiVersion)model.value=false
 session.value.ai=info.ai;session.value.aiVersion=info.aiVersion
 models.value=[];error.value=info.warning||''
}
async function run(action:string){
 if(busy.value)return
 if(action==='clear'&&!confirm('删除此课堂保存的接口、密钥与提示词，并关闭模型助教？操作不会修改实验数据。'))return
 resetMsg()
 busy.value=action
 const data={...form,keepKey:form.keepKey&&same.value&&!form.key.trim()}
 try{
  if(action==='load')receive(await call<Info>('ai/settings'))
  if(action==='models'){
   const r=await call<{models:string[]}>('ai/models',data)
   models.value=r.models
   if(!models.value.includes(form.model)&&models.value.length===1)form.model=models.value[0]
   success.value='已获取 '+models.value.length+' 个模型。请从列表选择支持对话的模型，也可手填。'
  }
  if(action==='test'){
   const r=await call('ai/test',data)
   tested.value=true;success.value='连接成功，模型已返回文本。耗时 '+r.ms+' ms。保存后应用到课堂。'
  }
  if(action==='save'){
   receive(await call<Info>('ai/settings',data))
   toast('配置已保存。回到实验台，点击「本地规则」即可启用模型。');modal.value=''
  }
  if(['enable','disable','clear'].includes(action)){
   receive(await call<Info>('ai/settings/'+action,{revision:form.revision}))
   success.value=action==='enable'?'已重新启用上次保存的配置。':action==='disable'?'已暂停模型。所有提问将使用本地规则。':'已清除配置。'
  }
 }catch(e:any){
  error.value=(e.name==='AbortError'?'请求超时，请检查服务地址。':e.message||'无法连接课堂服务。')+(action==='models'?' 也可以手动填写模型 ID。':'')
 }finally{busy.value=''}
}
onMounted(()=>run('load'))
</script>
<template>
<div class="config">
 <div v-if="!saved" class="empty"><template v-if="busy">正在读取配置…</template><template v-else>{{error}}<button @click="run('load')">重试</button></template></div>
 <template v-else>
  <div class="between status">
   <span class="row"><i :class="{online:saved.ai}"></i>{{saved.ai?'课堂已启用模型':canPause?'模型已暂停':'课堂使用本地规则'}}<span class="model-name" v-if="saved.model">{{saved.model}}</span></span>
   <button v-if="canPause" class="link" :disabled="!!busy" @click="run(saved.ai?'disable':'enable')">{{saved.ai?'暂停服务':'恢复已存配置'}}</button>
  </div>
  <fieldset :disabled="!!busy">
   <div class="providers"><button v-for="p in presets" :key="p.id" :aria-pressed="p.id===form.provider" @click="changePreset(p)">{{p.name}}</button></div>
   <small>{{preset.hint}}</small>
   <label for="endpoint">接口地址 · Base URL 或完整地址</label>
   <input id="endpoint" type="url" v-model.trim="form.url" @input="changeUrl" placeholder="https://example.com/v1" autocomplete="off" spellcheck="false" maxlength="1000">
   <small v-if="endpoint" class="address">请求地址　{{endpoint}}</small>
   <div class="between"><label for="secret">API Key</label>
    <button class="link" v-if="same" @click="form.keepKey=!form.keepKey;form.key='';resetMsg()">{{form.keepKey?'更换或移除':'沿用已存密钥'}}</button>
   </div>
   <div class="secret"><KeyRound/>
    <input id="secret" type="password" autocomplete="new-password" v-model="form.key" @input="resetMsg();models=[]" :placeholder="same&&form.keepKey?'已配置 · 留空沿用原密钥':same?'输入新密钥，留空则移除':'仅输入密钥，无需填写 Bearer'" maxlength="4096" spellcheck="false">
   </div>
   <small v-if="saved.hasKey&&!same">接口地址已更改，原密钥不会发往新地址。</small>
   <label for="model-id">模型 ID</label>
   <div class="model-row"><input id="model-id" v-model.trim="form.model" @input="resetMsg" autocomplete="off" spellcheck="false" maxlength="180" placeholder="手动填写或从列表选择">
    <button @click="run('models')" :disabled="!form.url"><ListRestart/>{{busy==='models'?'获取中…':'获取模型'}}</button></div>
   <select v-if="models.length" aria-label="选择模型" :value="models.includes(form.model)?form.model:''" @change="form.model=($event.target as HTMLSelectElement).value;resetMsg()">
    <option value="" disabled>从 {{models.length}} 个模型中选择</option><option v-for="m in models" :key="m">{{m}}</option>
   </select>
   <div class="between"><label for="system-prompt">助教提示词</label><button class="link" @click="form.prompt=saved.defaultPrompt;resetMsg()"><RotateCcw/>恢复默认</button></div>
   <textarea id="system-prompt" rows="3" maxlength="2000" v-model="form.prompt" @input="resetMsg" placeholder="留空使用默认提示词"></textarea>
  </fieldset>
  <div class="storage"><ShieldCheck/><span>密钥仅由课堂服务器保管，保存后不可回显。{{saved.storage}}。测试会向上方地址发送一条短消息，可能计费，不附带学生数据。</span></div>
  <div role="status" class="msg" v-if="error||success" :class="{failed:error}"><CircleAlert v-if="error"/><BadgeCheck v-else/>{{error||success}}</div>
  <div class="between config-footer">
   <button v-if="canPause" :disabled="!!busy" class="plain remove" @click="run('clear')"><Trash2/>清除</button>
   <div class="row">
    <button @click="run('test')" :disabled="!!busy||!form.url||!form.model"><Plug/>{{busy==='test'?'正在测试…':tested?'重新测试':'测试连接'}}</button>
    <button class="primary" @click="run('save')" :disabled="!!busy||!form.url||!form.model">{{busy==='save'?'保存中…':'保存并启用'}}</button>
   </div>
  </div>
 </template>
</div>
</template>
<style>
.dialog.settingsDialog{width:min(635px,100%);max-height:94vh}
.settingsDialog .dlgbody{padding-top:16px}
.config fieldset{padding:0;border:0;margin:0;min-width:0}
.config .status{font-size:13px;color:#324f70;background:#f2f6fb;padding:10px 13px;border-radius:9px;margin-bottom:15px}
.config .status i{background:#8d9eb5;width:8px;height:8px;border-radius:50%}
.config .status .online{background:#0dae87}
.config .model-name{font-weight:600;font-size:12px;overflow-wrap:anywhere;max-width:230px}
.config .providers{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:7px}
.config .providers button{flex:1;font-size:13px;padding:7px 9px;border-radius:8px}
.config .providers button[aria-pressed=true]{border-color:#86acff;background:#edf4ff;color:#1457d9;font-weight:600}
.config label{display:block;font-weight:600;margin:13px 0 5px;font-size:13px}
.config .link{font-size:12px}.config .between:not(.status) .link{margin-top:8px}
.config small{font-size:12px;display:block;line-height:1.6}
.config .address{overflow-wrap:anywhere;margin-top:4px}
.config .secret{position:relative}
.config .secret svg{position:absolute;top:12px;left:12px;color:#7187a2}
.config .secret input{padding-left:38px}
.config .model-row{display:flex;gap:9px}
.config select{margin-top:7px}
.config textarea{font-size:13px;line-height:1.7}
.config .storage,.config .msg{display:flex;align-items:start;gap:7px;font-size:12px;line-height:1.7;margin-top:12px;color:#566d8a}
.config .msg{color:#007b64;background:#ebfaf6;padding:9px 12px;border-radius:8px}
.config .failed{color:#9b3d19;background:#fff2ea}
.config .config-footer{margin-top:17px;gap:6px}
.config .config-footer .row{margin-left:auto}
.config .remove{font-size:13px;color:#bd4a37}
@media(max-width:520px){.config button{padding:7px;font-size:12px}.config .config-footer .row{gap:5px}.config .config-footer .remove{padding:0}.config label{font-size:12px}.config .model-name{max-width:132px}.config .config-footer button svg{display:none}}
</style>
