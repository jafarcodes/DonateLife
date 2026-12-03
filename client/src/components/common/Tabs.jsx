import { useState } from 'react';

/** tabs: [[label, element], ...] */
export default function Tabs({ tabs }) {
  const [i, setI] = useState(0);
  return (
    <div>
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-card" role="tablist">
        {tabs.map(([label], idx) => <button key={label} role="tab" aria-selected={i === idx} onClick={() => setI(idx)} className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${i === idx ? 'bg-brand text-white' : 'text-slate-600 hover:text-brand'}`}>{label}</button>)}
      </div>
      <div role="tabpanel">{tabs[i][1]}</div>
    </div>
  );
}
