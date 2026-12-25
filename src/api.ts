export type Session={role:'guest'|'student'|'teacher',name:string,ai:boolean,aiVersion?:string,code?:string}
export type Submission={id:number,lab:number,name:string,time:string,verified:number,total:number,errors:number,score:number|null,comment:string}
export const apiAvailable=location.protocol.startsWith('http')
export async function call<T=any>(path:string,data?:any,method?:string):Promise<T>{
 if(!apiAvailable)throw new Error('请使用课堂版启动服务。')
 const controller=new AbortController(),t=setTimeout(()=>controller.abort(),35000)
 try{
 const r=await fetch('/api/'+path,{method:method??(data===undefined?'GET':'POST'),headers:{'Content-Type':'application/json','X-FlowLab':'client'},body:data===undefined?undefined:JSON.stringify(data),signal:controller.signal})
 const result=await r.json()
 if(!r.ok)throw Object.assign(new Error(typeof result.detail==='string'?result.detail:'请求未完成，请检查填写内容。'),{status:r.status})
 return result
 } finally{clearTimeout(t)}
}
