import { useMemo, useState } from 'react';
import { Play, Server } from 'lucide-react';

const ENDPOINTS = {
  health: {
    method: 'GET',
    path: '/health',
    status: 'HTTP 200 OK · PostgreSQL (GORM)',
    body: { status: 'ok', service: 'envyz-mock-api', db: 'postgres_connected', port: 8600 },
  },
  login: {
    method: 'POST',
    path: '/auth/loginenvy',
    status: 'HTTP 200 OK · bcrypt verified',
    body: { access_token: 'mock_jwt_eyJhbGciOi...', user: { id: 101, name: 'QA Tester', member_tier: 'gold' } },
  },
  pay: {
    method: 'POST',
    path: '/_mock/orders/:refno/pay',
    status: 'HTTP 200 OK · Order Paid & Points Synced',
    body: { refno: 'ORD-20261209-01', status: 'paid', points_deducted: 500, booking_created: true },
  },
  reset: {
    method: 'POST',
    path: '/_mock/reset',
    status: 'HTTP 200 OK · Store Reset',
    body: { reset: true, seeded_clinics: 6, seeded_services: 24, message: 'Database restored to initial QA seed' },
  },
};

export default function MockApiRunnerDemo() {
  const [ep, setEp] = useState('health');
  const [lastRunMs, setLastRunMs] = useState('12ms');

  const current = ENDPOINTS[ep];
  const jsonText = useMemo(() => JSON.stringify(current.body, null, 2), [current]);

  function execute() {
    setLastRunMs(`${10 + Math.floor(Math.random() * 18)}ms`);
  }

  return (
    <div className="flex h-full flex-col justify-between rounded-[18px] border border-slate-200 bg-white p-4 shadow-[0_12px_30px_-14px_rgba(17,28,45,0.16)]">
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-purple-700">
              <Server className="h-4 w-4" />
            </span>
            <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-ink-900 border border-slate-200">
              feat/mock-api-v1
            </code>
          </div>
          <span className="rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700">
            จำลองระบบหลังบ้าน
          </span>
        </div>

        <p className="mb-2.5 text-xs text-ink-500">
          จำลองระบบรับ-ส่งข้อมูลและฐานข้อมูลด้วย Go (Gin) + Docker + PostgreSQL + Swagger (<code className="font-mono text-ink-700">/docs</code>) บนเครื่อง
        </p>

        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {Object.entries(ENDPOINTS).map(([key, info]) => (
            <button
              key={key}
              type="button"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition ${
                ep === key ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 bg-surface text-ink-700 hover:border-brand-300'
              }`}
              onClick={() => setEp(key)}
            >
              <span
                className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold text-white ${
                  info.method === 'GET' ? 'bg-blue-600' : 'bg-emerald-600'
                }`}
              >
                {info.method}
              </span>
              <span className="font-mono">{info.path}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between rounded-xl bg-ink-900 p-3.5 font-mono text-xs text-slate-200 min-h-0">
        <div className="mb-2 flex items-center justify-between border-b border-slate-700 pb-2">
          <span className="text-[11.5px] font-bold text-emerald-400">
            {current.status} · {lastRunMs}
          </span>
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-3 py-1 font-sans text-[11.5px] font-semibold text-white hover:bg-brand-600 cursor-pointer"
            onClick={execute}
          >
            <Play className="h-3 w-3" /> Execute
          </button>
        </div>
        <pre className="flex-1 overflow-auto leading-relaxed whitespace-pre-wrap">{jsonText}</pre>
      </div>
    </div>
  );
}
