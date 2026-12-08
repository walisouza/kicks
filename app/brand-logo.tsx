export type Brand = 'mercadolivre' | 'shopee' | 'amazon' | 'whatsapp' | 'facebook';
export const brandNames: Record<Brand, string> = {mercadolivre:'Mercado Livre', shopee:'Shopee', amazon:'Amazon', whatsapp:'WhatsApp', facebook:'Facebook'};
export default function BrandLogo({brand, small=false, decorative=false}:{brand:Brand; small?:boolean; decorative?:boolean}) {
  return <span className={`brand-logo brand-logo-${brand}${small?' small':''}`}><img src={`/brands/${brand}.svg`} alt={decorative?'':brandNames[brand]} width={brand==='amazon'?76:40} height={40} /></span>;
}
