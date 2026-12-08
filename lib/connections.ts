import {z} from 'zod';
import {database as db} from './db';
import type {Platform} from './crm-types';
import {detectPlatform,parseMlAffiliate,mlAffiliateLink,amazonAffiliateLink,validAmazonTag,titleFromMlUrl} from './affiliate-links.mjs';
import {encryptSecret,decryptSecret,maskSecret} from './secrets.mjs';
import {generateShopeeShortLink} from './shopee-affiliate.mjs';

export type ConnectionStatus='none'|'saved'|'tested';
type Stored={platform:Platform;account?:string;identifier?:string;portalUrl?:string;mattWord?:string;mattTool?:string;tag?:string;appId?:string;secretBox?:string;secretHint?:string;status?:'saved'|'tested';testedAt?:string|null;savedAt?:string};
export type PublicConnection=Omit<Stored,'secretBox'|'status'>&{status:ConnectionStatus};
export type ConnectionDeps={fetchImpl?:typeof fetch;resolveShortLink?:(url:string)=>Promise<string>};
export class ConnectionError extends Error{constructor(message:string,readonly status=400){super(message);}}

const https=(v:string)=>{if(!v)return true;try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
export const connectionSaveInput=z.object({
  platform:z.enum(['mercadolivre','shopee','amazon']),
  account:z.string().trim().max(120).default(''),
  identifier:z.string().trim().max(160).optional(),
  portalUrl:z.string().trim().max(1000).default('').refine(https,'Use um link HTTPS válido.'),
  affiliateLink:z.string().trim().max(2000).optional(),
  tag:z.string().trim().max(80).optional(),
  appId:z.string().trim().max(40).optional(),
  secret:z.string().max(200).optional(),
});

/** Segue redirecionamentos de encurtadores (meli.la, amzn.to, s.shopee) sem baixar a página. */
export async function followShortLink(url:string,fetchImpl:typeof fetch=fetch):Promise<string>{
  let current=new URL(url);
  for(let hop=0;hop<6;hop++){
    const response=await fetchImpl(current,{redirect:'manual',signal:AbortSignal.timeout(8000)});
    await response.body?.cancel().catch(()=>{});
    const location=response.headers.get('location');
    if(response.status<300||response.status>=400||!location)return current.href;
    current=new URL(location,current);
  }
  return current.href;
}

function statusOf(c:Stored|undefined):ConnectionStatus{
  if(!c)return 'none';
  const ready=c.platform==='mercadolivre'?!!(c.mattWord&&c.mattTool):c.platform==='amazon'?validAmazonTag(c.tag??''):!!(c.appId&&c.secretBox);
  if(!ready)return 'none';
  return c.status==='tested'?'tested':'saved';
}

export function publicConnection(c:Stored):PublicConnection{
  const {secretBox:_secret,...rest}=c;
  const tag=c.platform==='amazon'?(c.tag??(validAmazonTag(c.identifier??'')?c.identifier:undefined)):c.tag;
  const withTag={...rest,...(tag?{tag}:{})};
  return {...withTag,status:statusOf({...c,...(tag?{tag}:{})})};
}

export async function loadConnection(owner:string,platform:Platform):Promise<Stored|undefined>{
  const r=await db.prepare('SELECT data FROM affiliate_connections WHERE owner_id=? AND platform=?').bind(owner,platform).first<{data:string}>();
  if(!r)return undefined;
  const c=JSON.parse(r.data) as Stored;
  if(platform==='amazon'&&!c.tag&&validAmazonTag(c.identifier??''))c.tag=c.identifier;
  return c;
}

async function store(owner:string,c:Stored){
  await db.prepare('INSERT INTO affiliate_connections(owner_id,platform,data) VALUES(?,?,?) ON CONFLICT(owner_id,platform) DO UPDATE SET data=EXCLUDED.data').bind(owner,c.platform,JSON.stringify(c)).run();
}

export async function saveConnection(owner:string,raw:unknown,deps:ConnectionDeps={}):Promise<PublicConnection>{
  const input=connectionSaveInput.parse(raw);
  const previous=await loadConnection(owner,input.platform);
  const next:Stored={...(previous??{platform:input.platform}),platform:input.platform,account:input.account,portalUrl:input.portalUrl,status:'saved',testedAt:null,savedAt:new Date().toISOString()};
  if(input.identifier!==undefined)next.identifier=input.identifier;
  if(input.platform==='mercadolivre'&&input.affiliateLink!==undefined&&input.affiliateLink!==''){
    let link=input.affiliateLink;
    if(detectPlatform(link)!=='mercadolivre')throw new ConnectionError('Cole um link de afiliado do Mercado Livre.');
    if(new URL(link).hostname==='meli.la'){
      try{link=await (deps.resolveShortLink??((u:string)=>followShortLink(u,deps.fetchImpl)))(link);}catch{throw new ConnectionError('Não consegui abrir o link curto. Cole o link completo do Gerador de links do Mercado Livre.');}
    }
    const ids=parseMlAffiliate(link);
    if(!ids)throw new ConnectionError('Não achei a etiqueta (matt_word) e o ID (matt_tool) nesse link. Gere um link no painel de afiliados do Mercado Livre e cole aqui.');
    next.mattWord=ids.mattWord;next.mattTool=ids.mattTool;
  }
  if(input.platform==='amazon'&&input.tag!==undefined){
    if(input.tag&&!validAmazonTag(input.tag))throw new ConnectionError('Tag da Amazon inválida. Use só letras, números, - e _ (ex.: suatag-20).');
    next.tag=input.tag||undefined;
  }
  if(input.platform==='shopee'){
    if(input.appId!==undefined){if(input.appId&&!/^\d{3,20}$/.test(input.appId))throw new ConnectionError('O AppID da Shopee tem só números.');next.appId=input.appId||undefined;}
    if(input.secret){next.secretBox=encryptSecret(input.secret);next.secretHint=maskSecret(input.secret);}
  }
  await store(owner,next);
  return publicConnection(next);
}

const SAMPLE={mercadolivre:'https://www.mercadolivre.com.br/p/MLB19698359',amazon:'https://www.amazon.com.br/dp/B0BZYCJK89',shopee:'https://shopee.com.br/'};

/** Gera o link de afiliado da conta para uma URL de produto. */
export async function affiliateLinkFor(owner:string,url:string,deps:ConnectionDeps={}):Promise<{platform:Platform;link:string;title:string}>{
  const platform=detectPlatform(url);
  if(!platform)throw new ConnectionError('Cole o endereço de um produto do Mercado Livre, da Shopee ou da Amazon.');
  const c=await loadConnection(owner,platform);
  if(statusOf(c)==='none')throw new ConnectionError('Conecte sua conta dessa loja na aba Conexões para gerar o link.',409);
  let product=url;
  if(platform!=='shopee'&&/^(meli\.la|amzn\.to|a\.co)$/.test(new URL(url).hostname)){
    try{product=await (deps.resolveShortLink??((u:string)=>followShortLink(u,deps.fetchImpl)))(url);}catch{throw new ConnectionError('Não consegui abrir o link curto. Cole o endereço completo do produto.');}
  }
  if(platform==='mercadolivre')return {platform,link:mlAffiliateLink(product,{mattWord:c!.mattWord!,mattTool:c!.mattTool!}),title:titleFromMlUrl(product)};
  if(platform==='amazon')return {platform,link:amazonAffiliateLink(product,c!.tag!),title:''};
  const link=await generateShopeeShortLink({appId:c!.appId!,secret:decryptSecret(c!.secretBox!),originUrl:product,fetchImpl:deps.fetchImpl});
  return {platform,link,title:''};
}

export async function testConnection(owner:string,platform:Platform,deps:ConnectionDeps={}):Promise<{link:string}>{
  const c=await loadConnection(owner,platform);
  if(statusOf(c)==='none')throw new ConnectionError('Salve os dados da conta antes de testar.',409);
  try{
    const {link}=await affiliateLinkFor(owner,SAMPLE[platform],deps);
    await store(owner,{...c!,status:'tested',testedAt:new Date().toISOString()});
    return {link};
  }catch(error){
    await store(owner,{...c!,status:'saved',testedAt:null});
    if(error instanceof ConnectionError)throw error;
    throw new ConnectionError(error instanceof Error?error.message:'Não foi possível testar.');
  }
}
