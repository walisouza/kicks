import type {Metadata} from 'next';
import './globals.css';
import './redesign.css';
import './layout-cv.css';
export const metadata:Metadata={title:'Kicks — Seu CRM de grupos',description:'Organize seus grupos, publique ofertas e acompanhe seus links em um só lugar.',robots:{index:false,follow:false},icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="pt-BR"><body>{children}</body></html>;}
