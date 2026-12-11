'use client';

import { type ReactNode } from 'react';
import { ShoppingBag } from 'lucide-react';

export default function Empty({ icon: Icon = ShoppingBag, title, text, action }: { icon?: typeof ShoppingBag; title: string; text: string; action?: ReactNode }) { return <div className="empty"><div className="empty-art"><span className="empty-orbit" /><Icon size={28} strokeWidth={1.5} /></div><h3>{title}</h3><p>{text}</p>{action}</div>; }
