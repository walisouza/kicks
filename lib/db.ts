import {neon} from '@neondatabase/serverless';
export type DatabaseClient={query(sql:string,params:unknown[]):PromiseLike<unknown[]>;transaction(queries:PromiseLike<unknown[]>[]):Promise<unknown[]>};
let override:DatabaseClient|null=null;
/** Troca o banco usado por `database` (testes). `null` volta para a Neon. */
export function setDatabaseClient(next:DatabaseClient|null){override=next;}
function client():DatabaseClient{if(override)return override;if(!process.env.CRM_DATABASE_URL)throw new Error('Banco de dados não configurado.');return neon(process.env.CRM_DATABASE_URL) as unknown as DatabaseClient;}
export class Statement {
  constructor(readonly sql:string,readonly params:unknown[]=[]){ }
  bind(...params:unknown[]){return new Statement(this.sql,params);}
  query(){let i=0;return this.sql.replace(/\?/g,()=>`$${++i}`);}
  async all<T=Record<string,unknown>>(){const rows=await client().query(this.query(),this.params);return {results:rows as T[]};}
  async first<T=Record<string,unknown>>(){return (await this.all<T>()).results[0]??null;}
  async run(){await this.all();return {success:true};}
}
export const database={prepare:(sql:string)=>new Statement(sql),async batch(statements:Statement[]){const c=client();return c.transaction(statements.map(s=>c.query(s.query(),s.params)));}};
