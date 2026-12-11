import type {Platform} from './crm-types';
export type SaleStatus='pending'|'confirmed'|'paid'|'cancelled';
export type SaleInput={platform:Platform;reference:string;date:string;amount:number|null;commission:number;status:SaleStatus};
export type Sale=SaleInput & {id:string;source:'manual'|'csv'|'api';updatedAt:string};
export type Connection={platform:Platform;account?:string;identifier?:string;portalUrl?:string;mattWord?:string;mattTool?:string;tag?:string;appId?:string;secretHint?:string;status:'none'|'saved'|'tested';testedAt?:string|null};
export type FinanceData={sales:Sale[];connections:Connection[];imports:{id:string;source:string;count:number;createdAt:string}[];api:{enabled:boolean;createdAt:string|null;lastUsedAt:string|null}};
export const saleStatuses:Record<SaleStatus,string>={pending:'Pendente',confirmed:'Confirmada',paid:'Paga',cancelled:'Cancelada'};
export function moneyCents(value:string):number{
 let text=value.trim().replace(/^R\$\s*/, '');
 if(text.includes(',')){if(!/^(\d{1,3}(\.\d{3})*|\d+)(,\d{1,2})?$/.test(text))throw new Error('Valor inválido. Use 1234,56.');text=text.replaceAll('.','').replace(',','.');}
 if(!/^\d+(\.\d{1,2})?$/.test(text))throw new Error('Valor inválido. Use 1234,56.');
 const result=Math.round(Number(text)*100);if(!Number.isSafeInteger(result)||result>1000000000)throw new Error('Valor acima do limite.');return result;
}
export function saleDate(value:string):string{
 const input=value.trim();const match=input.match(/^(\d{4})-(\d{2})-(\d{2})$/)||input.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)?.map((v,i,a)=>i===1?a[3]:i===3?a[1]:v);
 if(!match)throw new Error('Data inválida. Use dd/mm/aaaa ou aaaa-mm-dd.');
 const [,y,m,d]=match;const iso=`${y}-${m}-${d}`;const parsed=new Date(iso+'T12:00:00Z');if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==iso||Number(y)<2000||Number(y)>2100)throw new Error('Data inválida no calendário.');return iso;
}
export function parseCsv(input:string):string[][]{
 if(new TextEncoder().encode(input).length>1000000)throw new Error('CSV deve ter até 1 MB.');
 const text=input.replace(/^\uFEFF/,'');let quoted=false;let first='';for(const char of text){if(char==='"')quoted=!quoted;if((char==='\n'||char==='\r')&&!quoted)break;first+=char;}
 const outside=(separator:string)=>{let q=false;let n=0;for(const c of first){if(c==='"')q=!q;if(c===separator&&!q)n++;}return n;};const delimiter=outside(';')>outside(',')?';':',';
 const rows:string[][]=[];let row:string[]=[];let field='';let inQuotes=false;let ended=false;
 const push=()=>{row.push(field);field='';ended=false;};
 for(let i=0;i<text.length;i++){const c=text[i];if(inQuotes){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{inQuotes=false;ended=true;}}else field+=c;continue;}
 if(c==='"'){if(field||ended)throw new Error('Aspas inválidas no CSV.');inQuotes=true;}
 else if(c===delimiter)push();else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;push();if(row.some(v=>v.trim()))rows.push(row);row=[];if(rows.length>1001)throw new Error('Importe até 1.000 vendas por vez.');}
 else {if(ended)throw new Error('Conteúdo após aspas no CSV.');field+=c;}
 }
 if(inQuotes)throw new Error('Aspas não fechadas no CSV.');push();if(row.some(v=>v.trim()))rows.push(row);
 if(rows.length<2)throw new Error('CSV precisa de cabeçalho e pelo menos uma venda.');if(rows.length>1001)throw new Error('Importe até 1.000 vendas por vez.');if(rows[0].length>100||rows.some(r=>r.length!==rows[0].length))throw new Error('Todas as linhas devem ter o mesmo número de colunas.');return rows;
}
export type CsvMapping={reference:number;date:number;commission:number;amount:number;status:number};
export function mapCsvSales(rows:string[][],mapping:CsvMapping,platform:Platform,defaultStatus:SaleStatus):SaleInput[]{
 const required=[mapping.reference,mapping.date,mapping.commission];if(required.some(i=>!Number.isInteger(i)||i<0||i>=rows[0].length)||new Set(required).size!==3)throw new Error('Selecione colunas diferentes para referência, data e comissão.');
 const statusMap:Record<string,SaleStatus>={pending:'pending',pendente:'pending',confirmed:'confirmed',confirmada:'confirmed',confirmado:'confirmed',paid:'paid',paga:'paid',pago:'paid',cancelled:'cancelled',cancelada:'cancelled',cancelado:'cancelled'};
 return rows.slice(1).map((row,index)=>{try{const reference=row[mapping.reference].trim();if(!reference||reference.length>160)throw new Error('Referência obrigatória (até 160 caracteres).');const rawStatus=mapping.status>=0?row[mapping.status]?.trim().toLowerCase():'';const status=rawStatus?statusMap[rawStatus]:defaultStatus;if(!status)throw new Error('Status desconhecido. Use pendente, confirmada, paga ou cancelada.');return {platform,reference,date:saleDate(row[mapping.date]),commission:moneyCents(row[mapping.commission]),amount:mapping.amount>=0&&row[mapping.amount]?.trim()?moneyCents(row[mapping.amount]):null,status};}catch(error){throw new Error(`Linha ${index+2}: ${error instanceof Error?error.message:'Dados inválidos.'}`);}});
}
export function salesTotals(sales:Pick<SaleInput,'status'|'amount'|'commission'>[]){return sales.reduce((total,sale)=>{if(sale.status==='cancelled')return total;total.count++;total.amount+=sale.amount??0;if(sale.status==='paid')total.paid+=sale.commission;else total.expected+=sale.commission;return total;},{count:0,amount:0,expected:0,paid:0});}
