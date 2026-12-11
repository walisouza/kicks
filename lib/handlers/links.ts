import {z} from 'zod';
import {noStore,sameOrigin} from '@/lib/crm-server';
import {readJson,RequestBodyError} from '@/lib/request-json';
import {affiliateLinkFor,ConnectionError,type ConnectionDeps} from '@/lib/connections';

const json=(value:unknown,status=200)=>Response.json(value,{status,headers:noStore});
const generateInput=z.object({action:z.literal('generate'),url:z.string().trim().min(8).max(2000)});

export async function handleLinksPost(owner:string,request:Request,deps:ConnectionDeps={}):Promise<Response>{
  if(!sameOrigin(request))return json({error:'Origem da solicitação inválida.'},403);
  try{
    const body=generateInput.parse(await readJson(request,5000));
    return json(await affiliateLinkFor(owner,body.url,deps));
  }catch(error){
    if(error instanceof ConnectionError)return json({error:error.message},error.status);
    if(error instanceof RequestBodyError)return json({error:error.message},error.status);
    if(error instanceof z.ZodError)return json({error:'Cole o endereço do produto.'},400);
    if(error instanceof Error&&/endereço|produto|Tag/.test(error.message))return json({error:error.message},400);
    console.error('Link generation failed',error);
    return json({error:'Não foi possível gerar o link. Tente de novo.'},502);
  }
}
