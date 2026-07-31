import { useState, useMemo } from 'react';
import { getSupplyDemandEntries, getIndentFulfilmentEntries } from '../store';
import { KpiCard } from '../components/KpiCard';


export default function Dashboard() {
  const [supplyEntries] = useState(getSupplyDemandEntries());
  const [indentEntries] = useState(getIndentFulfilmentEntries());
  
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Filter Data
  const filteredSupply = useMemo(() => {
    return supplyEntries.filter(e => {
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      return true;
    });
  }, [supplyEntries, dateFrom, dateTo]);

  const filteredIndent = useMemo(() => {
    return indentEntries.filter(e => {
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      return true;
    });
  }, [indentEntries, dateFrom, dateTo]);

  // Aggregate KPIs
  const kpis = useMemo(() => {
    let totalDemand = 0;
    let totalSupply = 0;
    const supplyStatusCounts = { 'Fully Covered': 0, 'Partial': 0, 'Shortfall': 0 };

    filteredSupply.forEach(e => {
      totalDemand += e.customerDemandKg;
      totalSupply += e.totalSupplyKg;
      supplyStatusCounts[e.status]++;
    });

    let totalDispatch = 0;
    let totalPending = 0;
    let totalRejected = 0;
    let totalIndent = 0;
    const indentStatusCounts = { 'Completed': 0, 'Minor Shortfall': 0, 'Critical': 0 };

    filteredIndent.forEach(e => {
      totalDispatch += e.dispatchedQty;
      totalPending += e.pendingQty;
      totalRejected += e.rejectedQty;
      totalIndent += e.indentQty;
      indentStatusCounts[e.status]++;
    });

    const fillRate = totalDemand === 0 ? 0 : (totalSupply / totalDemand) * 100;
    const fulfilmentPct = totalIndent === 0 ? 0 : (totalDispatch / totalIndent) * 100;
    const shortfallPct = totalDemand === 0 ? 0 : (Math.max(0, totalDemand - totalSupply) / totalDemand) * 100;

    return {
      // Row 1
      totalDemand,
      totalSupply,
      totalDispatch,
      totalPending,
      // Row 2
      fillRate: fillRate.toFixed(1),
      fulfilmentPct: fulfilmentPct.toFixed(1),
      criticalOrders: indentStatusCounts['Critical'],
      totalRejected,
      // Row 3
      shortfallPct: shortfallPct.toFixed(1),
      shortfallSkus: supplyStatusCounts['Shortfall'],
      fullyCoveredSkus: supplyStatusCounts['Fully Covered'],
      completedOrders: indentStatusCounts['Completed']
    };
  }, [filteredSupply, filteredIndent]);

  return (
    <div className="space-y-8">
      <div className="filter-bar bg-white p-6 shadow-sm border border-slate-200">
        <h2 className="text-lg font-semibold text-slate-800 mr-6">Executive Summary</h2>
        <span className="font-semibold text-sm mr-2 text-slate-500 uppercase tracking-wider">Global Date Filter</span>
        <input type="date" className="input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        <span className="text-gray-400">to</span>
        <input type="date" className="input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
      </div>
      
      <div>
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 px-1">Volume & Throughput</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KpiCard label="Total Demand (Kg)" value={kpis.totalDemand.toLocaleString()} />
          <KpiCard label="Total Supply (Kg)" value={kpis.totalSupply.toLocaleString()} />
          <KpiCard label="Total Dispatch (Qty)" value={kpis.totalDispatch.toLocaleString()} />
          <KpiCard label="Total Pending (Qty)" value={kpis.totalPending.toLocaleString()} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 px-1">Performance & Issues</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KpiCard label="Fill Rate %" value={`${kpis.fillRate}%`} />
          <KpiCard label="Fulfilment %" value={`${kpis.fulfilmentPct}%`} />
          <KpiCard label="Critical Orders" value={kpis.criticalOrders} />
          <KpiCard label="Rejected Qty" value={kpis.totalRejected.toLocaleString()} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 px-1">Coverage & Completion</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KpiCard label="Shortfall %" value={`${kpis.shortfallPct}%`} />
          <KpiCard label="Shortfall SKUs" value={kpis.shortfallSkus} />
          <KpiCard label="Fully Covered SKUs" value={kpis.fullyCoveredSkus} />
          <KpiCard label="Completed Orders" value={kpis.completedOrders} />
        </div>
      </div>
    </div>
  );
}
