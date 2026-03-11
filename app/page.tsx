'use client';

/**
 * Performance Targets:
 * - LCP < 1.2s
 * - CLS < 0.1
 * - Hydration Time < 200ms
 */
import dynamic from 'next/dynamic';

const OmniFitDashboard = dynamic(() => import('@/components/OmniFitDashboard'), { 
  ssr: false,
  loading: () => (
    <div className="w-screen h-screen bg-[#05050a] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-full border-4 border-violet-500/20 border-t-violet-500 animate-spin" />
        <p className="text-violet-300 font-bold text-sm animate-pulse uppercase tracking-widest">Iniciando OmniFit...</p>
      </div>
    </div>
  )
});

export default function Home() {
  return <OmniFitDashboard />;
}
