/* Parse and validate a received shared Obsada workbook off the UI thread.
   Same SheetJS and planner parser as the synchronous fallback; no network or data writes. */
'use strict';
importScripts('xlsx.js','obsada-planner.js?v=4.2.1');
self.onmessage=({data:bytes})=>{
 try{
  const model=self.MRObsadaPlanner.readDatabase(self.XLSX,self.XLSX.read(bytes,{type:'array',cellDates:false}));
  self.postMessage({ok:true,model});
 }catch(error){self.postMessage({ok:false,error:String(error?.message||error)});}
};
