const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../js/app.js'),'utf8');
const getFunction=name=>{
 const start=source.indexOf('function '+name+'(');
 assert.notEqual(start,-1,name);
 const end=source.indexOf('\nfunction ',start+1);
 return source.slice(start,end);
};
for(const name of ['kpiOnAuditFile','kpiOnScalanieFile','kpiOnRozkFile','kpiOnNvFile','kpiOnDecFile','toteOnMpFile','toteOnRsFile','audytOnFile','mdtOnFile','stockOnFile','przestojeOnFile','geekOnFile']){
 assert.match(getFunction(name),/mrLoadSuccess\(e,/);
}
assert.match(source,/h\(\{target:\{files:\[file\]\},__mrRestore:true,__mrSilentRestore:true\}\)/);
assert.match(source,/handler\(\{target:\{files:\[file\]\},__mrRestore:true\}\)/);
assert.doesNotMatch(source,/showToast\(`💾 Przywrócono z przeglądarki/);
assert.match(getFunction('geekOnFile'),/showToast\('AUDYT GEEK: brak wymaganych kolumn','error','COLUMNS'\)/);
// Exercise the actual asynchronous STOCK success/error paths with stub I/O.
const messages=[],workers=[],timeouts=[],stock={progress:{}};
const context=vm.createContext({
 stock,STAGE_LABELS:{read:'read'},FileReader:class{readAsArrayBuffer(){this.onload({target:{result:new ArrayBuffer(4)}})}},
 createStockWorker(){const w={postMessage(){}};workers.push(w);return w},
 markRaw:v=>v,showToast:msg=>messages.push(msg),mrRobotDisposeWorker(){},
 setTimeout:fn=>timeouts.push(fn),console
});
const helper=source.match(/function mrLoadSuccess\(event,msg,report\)\{[^}]*\}/)[0];
vm.runInContext(helper+'\n'+getFunction('stockOnFile'),context);
const restore={target:{files:[{name:'restored.xlsx'}]},__mrRestore:true,__mrSilentRestore:true};
const manual={target:{files:[{name:'manual.xlsx'}]}};
const done={data:{type:'done',records:[{loc:'MP1'}],sheetName:'Report'}};
context.stockOnFile(restore);workers[0].onmessage(done);timeouts.shift()();
assert.equal(stock.fileName,'restored.xlsx');assert.equal(stock.rows.length,1);assert.equal(stock.loading,false);assert.equal(messages.length,0);
context.stockOnFile(manual);workers[1].onmessage(done);timeouts.shift()();
assert.equal(stock.fileName,'manual.xlsx');assert.match(messages.pop(),/^STOCK:/);
context.stockOnFile(restore);workers[2].onmessage({data:{type:'error',message:'bad file'}});
assert.equal(stock.loading,false);assert.equal(messages.pop(),'Błąd: bad file');
context.stockOnFile({...manual,__mrRestore:true});workers[3].onmessage(done);timeouts.shift()();
assert.match(messages.pop(),/^STOCK:/);
console.log('PASS silent automatic STOCK restore, manual/mobile notifications, error visibility, all restore loaders');
