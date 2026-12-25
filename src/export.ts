import {zipSync,strToU8} from 'fflate'
import {catalog,common,read,type LabState} from './experiments'
export function download(name:string,data:BlobPart,type:string){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a')
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),8000)
}
const schema='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const pkg='http://schemas.openxmlformats.org/package/2006/relationships'
const ct='application/vnd.openxmlformats-officedocument.spreadsheetml.'
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
function escapeXml(x:string){return x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
const font=(color:string,size:number,bold=false)=>'<font><name val="Microsoft YaHei"/><sz val="'+size+'"/>'+(bold?'<b/>':'')+'<color rgb="FF'+color+'"/></font>'
const fill=(c:string)=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>'
const style=(font:number,fill:number,align:string)=>'<xf numFmtId="0" fontId="'+font+'" fillId="'+fill+'" borderId="0" xfId="0" applyFill="1" applyFont="1" applyAlignment="1"><alignment vertical="center" horizontal="'+align+'" wrapText="1"/></xf>'
const styles=`<styleSheet xmlns="${schema}">
<fonts count="4">${font('203452',11)}${font('FFFFFF',15,true)}${font('FFFFFF',10,true)}${font('1154CB',11)}</fonts>
<fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${['153C77','315A8A','E1EEFF','F0F6FC','1762D1'].map(fill).join('')}</fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8">${style(0,0,'left')+style(1,2,'left')+style(2,3,'center')+style(0,0,'right')+style(3,4,'right')+style(0,5,'right')+style(2,6,'center')+style(0,5,'left')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
const col=(j:number)=>String.fromCharCode(65+j)
function cell(i:number,j:number,d:string|number|undefined,style:number){
 const addr=col(j)+i,v=`<c r="${addr}" s="${style}"`
 return d===undefined?v+'/>':typeof d==='number'?v+'><v>'+d+'</v></c>':v+' t="inlineStr"><is><t>'+escapeXml(d)+'</t></is></c>'
}
function row(i:number,h:number,cells:string){return `<row r="${i}" ht="${h}" customHeight="1">${cells}</row>`}
export function workbook(id:number,s:LabState){
 const lab=catalog[id],u=(t:string,k:string)=>t+(k?' ('+k+')':'')
 const headers=['组号','阀门开度 (%)',...(id===1?['管型']:[]),...lab.names.map((n,j)=>u(n,lab.units[j])),...lab.out.map((n,j)=>u(n,lab.outUnits[j]))]
 const n=headers.length,end=col(n-1)
 const widths=headers.map((t,j)=>`<col min="${j+1}" max="${j+1}" width="${j===0?9:j===1?16:Math.max(16,t.length+10)}" customWidth="1"/>`).join('')
 const title=(i:number,text:string,style:number,height=26)=>row(i,height,cell(i,0,text,style))
 const rows=s.trials.map((r,i)=>{
  const data=[i+1,r.open,...(id===1?[r.rough?'粗糙管':'光滑管']:[]),...r.raw,...r.answers.map(x=>Number.isFinite(read(x))?read(x):undefined)]
  return row(i+6,23,data.map((x,j)=>cell(i+6,j,x,j>=n-3?4:i%2?5:3)).join(''))
 })
 const sheet=`<worksheet xmlns="${schema}"><sheetViews><sheetView showGridLines="1" workbookViewId="0"><pane ySplit="5" topLeftCell="A6" state="frozen"/></sheetView></sheetViews><cols>${widths}</cols><sheetData>
 ${title(1,lab.title+'    /    FlowLab 教学仿真记录',1,34)}
 ${title(2,common,7,38)}${title(3,lab.params,0)}
 ${title(4,'浅蓝区为学生计算栏。将三列结果按原顺序复制回网页核对。仿真读数不代表真实测量。',7)}
 ${row(5,36,headers.map((x,i)=>cell(5,i,x,i<n-3?2:6)).join(''))}
 ${rows.join('')}</sheetData><mergeCells count="4">${[1,2,3,4].map(i=>'<mergeCell ref="A'+i+':'+end+i+'"/>').join('')}</mergeCells>
 <pageMargins left=".3" right=".3" top=".4" bottom=".4" header=".2" footer=".2"/><pageSetup orientation="landscape" paperSize="9" fitToWidth="1"/></worksheet>`
 const files:Record<string,string>={
  '[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${ct}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${ct}styles+xml"/></Types>`,
  '_rels/.rels':`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  'xl/workbook.xml':`<workbook xmlns="${schema}" xmlns:r="${rel}"><sheets><sheet name="实验记录" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  'xl/_rels/workbook.xml.rels':`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
  'xl/styles.xml':styles,'xl/worksheets/sheet1.xml':sheet}
 return zipSync(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,strToU8(xml+v)])))
}
export function saveExcel(id:number,s:LabState){
 download(catalog[id].title+'-仿真实验记录.xlsx',workbook(id,s) as BlobPart,ct+'sheet')
}
