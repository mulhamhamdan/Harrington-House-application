import React from 'react';
import { Construction } from 'lucide-react';

export default function ComingSoon({ title = 'قيد الإنشاء', module }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '50vh', gap: '1.5rem', textAlign: 'center', direction: 'rtl', fontFamily: "'Inter','Segoe UI',sans-serif" }}>
      <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'rgba(196,149,42,0.1)', border: '2px solid rgba(196,149,42,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Construction size={36} color="rgba(196,149,42,0.7)" />
      </div>
      <div>
        <h2 style={{ color: '#fff', margin: '0 0 0.5rem', fontSize: '1.4rem', fontWeight: 700 }}>{title}</h2>
        {module && <p style={{ color: 'rgba(255,255,255,0.4)', margin: 0 }}>وحدة <strong style={{ color: '#c4952a' }}>{module}</strong> قيد التطوير — ستكون جاهزة قريباً</p>}
      </div>
    </div>
  );
}
