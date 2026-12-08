// A refresh failure must never undo the acknowledgement of a committed write.
export async function commitAndRefresh<T>(save:()=>Promise<T>,refresh:()=>Promise<unknown>){
 const result=await save();
 try{await refresh();return {result,refreshFailed:false};}
 catch{return {result,refreshFailed:true};}
}
