'use client';

import { Users } from 'lucide-react';

export default function Metric({ label, value, icon: Icon, note }: { label: string; value: string; icon: typeof Users; note: string }) { return <section className="metric-card"><div className="metric-top"><span>{label}</span><Icon size={18} strokeWidth={1.6} /></div><strong>{value}</strong><p>{note}</p></section>; }
