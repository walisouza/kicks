export class RequestBodyError extends Error {readonly status:number;constructor(message:string,status=400){super(message);this.status=status;}}
export async function readJson(request:Request,limit=1000000){
 if(!request.headers.get('content-type')?.startsWith('application/json'))throw new RequestBodyError('Envie JSON.',415);
 const reader=request.body?.getReader();if(!reader)throw new RequestBodyError('Corpo vazio.');
 const chunks:Uint8Array[]=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw new RequestBodyError(`Envio acima do limite de ${limit.toLocaleString('pt-BR')} bytes.`,413);}chunks.push(value);}
 let parsed;try{parsed=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new RequestBodyError('JSON inválido.');}
 if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new RequestBodyError('Envie um objeto JSON válido.');
 return parsed;
}
