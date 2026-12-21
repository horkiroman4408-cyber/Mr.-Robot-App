const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const root=path.resolve(__dirname,'..');
const ctx=vm.createContext({console,Uint8Array,ArrayBuffer,TextDecoder,TextEncoder});
const evalFile=p=>vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),ctx);
evalFile('js/cptable.js');evalFile('js/xlsx.js');evalFile('js/data/shifts.js');evalFile('js/workers/kpi.js');
const code=vm.runInContext('KPI_WORKER_CODE',ctx);
let messages=[];const work=vm.createContext({console,Uint8Array,ArrayBuffer,XLSX:ctx.XLSX,self:{postMessage:m=>messages.push(m)}});vm.runInContext(code,work);
function parse(buffer,kind){messages=[];work.self.onmessage({data:{buffer:new Uint8Array(buffer),kind,pracownicyMap:{}}});const result=messages.at(-1);assert.equal(result.type,'done',JSON.stringify(result));return result.records;}
const synthetic=(rows)=>{const wb=ctx.XLSX.utils.book_new();ctx.XLSX.utils.book_append_sheet(wb,ctx.XLSX.utils.aoa_to_sheet(rows),'Report');return ctx.XLSX.write(wb,{type:'array',bookType:'xlsx'});};
const records=parse(synthetic([
 ['Date From:','2026-12-18 16:00:00','Date To:','2026-12-19 01:59:59'],
 ['USER LOGIN','NUMBER OF ITEMS','TOTAL TIME IN PROCESS (H)','NUMBER OF TSU','PROCESS'],
 ['PDTEST1',500,2,7,'DecScal'],
 ['pdtest1','',1,3,'DecScal'],
 ['PDTEST1',10000,1,100,'DecOther'],
 ['PDTEST2',250,1,4,' DecScal '],
 ['PDTEST3',0,0,1,'DecScal']
]),'DEC_OVERSELL');
assert.equal(records.length,3);
const operator=records.find(r=>r.login==='PDTEST1');
assert.equal(operator.items,500);
assert.equal(operator.time,3);
assert(!('tsu' in operator));assert(!('tsu' in operator.sourceRows[0]));
assert.equal(operator.perHour,166.67);
assert.equal(operator.sourceRows.length,2);
assert.equal(operator.period.from,'2026-12-18 16:00:00');
assert.equal(records.find(r=>r.login==='PDTEST3').perHour,null);
assert.equal(parse(synthetic([['USER LOGIN','NUMBER OF ITEMS','TOTAL TIME IN PROCESS (H)','PROCESS'],['PDTEST1',250,1,'DecScal']]),'DEC_OVERSELL')[0].perHour,250);
console.log('PASS DecScal only; blank items retain hours; case-insensitive aggregation; zero time');
let nv=parse(synthetic([['USER LOGIN','NADWE','VAS','NADWE TIME','VAS TIME','','','','','','NADWE RATE','VAS RATE'],['PDTEST1',100,200,1,1,'','','','','',100,200]]),'NADWE_VAS');assert.equal(nv.length,2);assert.equal(nv[0].rodzaj,'NADWE');assert.equal(nv[1].rodzaj,'VAS');console.log('PASS shared NADWE/VAS parser');
try{parse(synthetic([['USER LOGIN','NUMBER OF ITEMS'],['PDTEST1',20]]),'DEC_OVERSELL');throw new Error('invalid header wrongly accepted');}catch(e){assert.match(String(e),/invalid Decanting_ECM_KPI headers/)}console.log('PASS wrong report rejected');
