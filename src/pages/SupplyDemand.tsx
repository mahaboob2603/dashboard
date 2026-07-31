import { useState, useMemo } from 'react';
import { 
  getSupplyDemandEntries, 
  addSupplyDemandEntry, 
  updateSupplyDemandEntry, 
  deleteSupplyDemandEntry,
  getMasterData
} from '../store';
import type { SupplyDemandEntry } from '../store';
import { KpiCard } from '../components/KpiCard';
import { StatusPill } from '../components/StatusPill';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';

export default function SupplyDemand() {
  const [entries, setEntries] = useState<SupplyDemandEntry[]>(getSupplyDemandEntries());
  const masterData = getMasterData();
  
  // Filters
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterSku, setFilterSku] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    sku: '',
    customer: '',
    dc: '',
    cc: '',
    farmerCount: 0,
    totalSupplyKg: 0,
    customerDemandKg: 0,
    remarks: ''
  });

  // Filter Data
  const filteredEntries = useMemo(() => {
    return entries.filter(e => {
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      if (filterCustomer && e.customer !== filterCustomer) return false;
      if (filterSku && e.sku !== filterSku) return false;
      return true;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [entries, dateFrom, dateTo, filterCustomer, filterSku]);

  // KPIs
  const kpis = useMemo(() => {
    let totalSupply = 0;
    let totalDemand = 0;
    let totalFarmers = 0;
    const skus = new Set<string>();
    const statusCounts = { 'Fully Covered': 0, 'Partial': 0, 'Shortfall': 0 };

    filteredEntries.forEach(e => {
      totalSupply += e.totalSupplyKg;
      totalDemand += e.customerDemandKg;
      totalFarmers += e.farmerCount;
      skus.add(e.sku);
      statusCounts[e.status]++;
    });

    const gap = totalSupply - totalDemand;
    const fillRate = totalDemand === 0 ? 0 : (totalSupply / totalDemand) * 100;

    return {
      totalSupply,
      totalDemand,
      overallGap: gap,
      fillRate: fillRate.toFixed(1),
      avgFarmers: filteredEntries.length ? (totalFarmers / filteredEntries.length).toFixed(1) : '0',
      shortfallSkus: statusCounts['Shortfall'],
      fullyCoveredSkus: statusCounts['Fully Covered'],
      partialSkus: statusCounts['Partial']
    };
  }, [filteredEntries]);

  // Chart Data: Supply vs Demand by SKU
  const skuChartData = useMemo(() => {
    const agg: Record<string, { supply: number; demand: number }> = {};
    filteredEntries.forEach(e => {
      if (!agg[e.sku]) agg[e.sku] = { supply: 0, demand: 0 };
      agg[e.sku].supply += e.totalSupplyKg;
      agg[e.sku].demand += e.customerDemandKg;
    });
    return Object.keys(agg).map(sku => ({
      name: sku,
      Supply: agg[sku].supply,
      Demand: agg[sku].demand
    }));
  }, [filteredEntries]);

  // Chart Data: Daily Trend
  const dailyTrendData = useMemo(() => {
    const agg: Record<string, { supply: number; demand: number }> = {};
    filteredEntries.forEach(e => {
      if (!agg[e.date]) agg[e.date] = { supply: 0, demand: 0 };
      agg[e.date].supply += e.totalSupplyKg;
      agg[e.date].demand += e.customerDemandKg;
    });
    return Object.keys(agg).sort().map(date => {
      const d = agg[date];
      const fillRate = d.demand === 0 ? 0 : (d.supply / d.demand) * 100;
      return {
        date,
        Supply: d.supply,
        Demand: d.demand,
        FillRate: parseFloat(fillRate.toFixed(1))
      };
    });
  }, [filteredEntries]);

  // Chart Data: Top Shortages
  const topShortagesData = useMemo(() => {
    const agg: Record<string, number> = {};
    filteredEntries.forEach(e => {
      if (!agg[e.sku]) agg[e.sku] = 0;
      agg[e.sku] += e.supplyGapKg;
    });
    return Object.keys(agg)
      .map(sku => ({ name: sku, Gap: agg[sku] }))
      .filter(x => x.Gap < 0)
      .sort((a, b) => a.Gap - b.Gap) // Most negative first
      .slice(0, 5); // Top 5
  }, [filteredEntries]);

  const openAddModal = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      sku: masterData.skus[0]?.name || '',
      customer: masterData.customers[0] || '',
      dc: masterData.distributionCentres[0] || '',
      cc: masterData.collectionCentres[0] || '',
      farmerCount: 0,
      totalSupplyKg: 0,
      customerDemandKg: 0,
      remarks: ''
    });
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (entry: SupplyDemandEntry) => {
    setFormData({
      date: entry.date,
      sku: entry.sku,
      customer: entry.customer,
      dc: entry.dc,
      cc: entry.cc,
      farmerCount: entry.farmerCount,
      totalSupplyKg: entry.totalSupplyKg,
      customerDemandKg: entry.customerDemandKg,
      remarks: entry.remarks
    });
    setEditingId(entry.id);
    setIsModalOpen(true);
  };

  const handleSave = () => {
    const raw = {
      ...formData,
      farmerCount: Number(formData.farmerCount),
      totalSupplyKg: Number(formData.totalSupplyKg),
      customerDemandKg: Number(formData.customerDemandKg),
      category: masterData.skus.find(s => s.name === formData.sku)?.category || 'Others'
    };
    
    if (editingId) {
      updateSupplyDemandEntry(editingId, raw);
    } else {
      addSupplyDemandEntry(raw);
    }
    
    setEntries(getSupplyDemandEntries());
    setIsModalOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this entry?')) {
      deleteSupplyDemandEntry(id);
      setEntries(getSupplyDemandEntries());
    }
  };

  return (
    <div className="space-y-6">
      <div className="filter-bar">
        <span className="font-semibold text-sm mr-2">Filters</span>
        <input type="date" className="input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        <span className="text-gray-400">to</span>
        <input type="date" className="input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        
        <select className="select ml-4" value={filterCustomer} onChange={e => setFilterCustomer(e.target.value)}>
          <option value="">All Customers</option>
          {masterData.customers.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        
        <select className="select" value={filterSku} onChange={e => setFilterSku(e.target.value)}>
          <option value="">All SKUs</option>
          {masterData.skus.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
        <KpiCard label="Total Supply" value={`${kpis.totalSupply.toLocaleString()} Kg`} />
        <KpiCard label="Total Demand" value={`${kpis.totalDemand.toLocaleString()} Kg`} />
        <KpiCard label="Overall Gap" value={`${kpis.overallGap > 0 ? '+' : ''}${kpis.overallGap.toLocaleString()} Kg`} />
        <KpiCard label="Fill Rate" value={`${kpis.fillRate}%`} />
        <KpiCard label="Fully Covered" value={kpis.fullyCoveredSkus} />
        <KpiCard label="Partial SKUs" value={kpis.partialSkus} />
        <KpiCard label="Shortfall SKUs" value={kpis.shortfallSkus} />
        <KpiCard label="Avg Farmers" value={kpis.avgFarmers} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="card-header">Supply vs Demand by SKU</div>
          <div className="card-body h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skuChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{fontSize: 12}} />
                <YAxis tick={{fontSize: 12}} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Supply" fill="var(--color-chart-blue)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Demand" fill="var(--color-chart-orange)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">Daily Trend</div>
          <div className="card-body h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrendData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{fontSize: 12}} />
                <YAxis yAxisId="left" tick={{fontSize: 12}} />
                <YAxis yAxisId="right" orientation="right" tick={{fontSize: 12}} />
                <Tooltip />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="Supply" stroke="var(--color-chart-blue)" strokeWidth={2} />
                <Line yAxisId="left" type="monotone" dataKey="Demand" stroke="var(--color-chart-orange)" strokeWidth={2} />
                <Line yAxisId="right" type="monotone" dataKey="FillRate" stroke="var(--color-chart-green)" strokeWidth={2} strokeDasharray="5 5" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">Top Shortages (Gap Kg)</div>
          <div className="card-body h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topShortagesData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{fontSize: 12}} />
                <YAxis dataKey="name" type="category" tick={{fontSize: 12}} width={80} />
                <Tooltip />
                <Bar dataKey="Gap" fill="var(--color-chart-red)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header flex justify-between items-center">
          <span>Supply vs Demand Entries</span>
          <button className="btn btn-primary btn-sm" onClick={openAddModal}>+ Add Row</button>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[1200px]">
            <thead>
              <tr>
                <th>Date</th>
                <th>SKU</th>
                <th>Customer</th>
                <th>DC</th>
                <th>CC</th>
                <th className="text-right">Farmers</th>
                <th className="text-right">Supply (Kg)</th>
                <th className="text-right">Demand (Kg)</th>
                <th className="text-right">Gap (Kg)</th>
                <th className="text-right">Gap %</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map(entry => (
                <tr key={entry.id}>
                  <td>{entry.date}</td>
                  <td className="font-medium">{entry.sku}</td>
                  <td>{entry.customer}</td>
                  <td>{entry.dc}</td>
                  <td>{entry.cc}</td>
                  <td className="text-right">{entry.farmerCount}</td>
                  <td className="text-right font-semibold">{entry.totalSupplyKg.toLocaleString()}</td>
                  <td className="text-right font-semibold">{entry.customerDemandKg.toLocaleString()}</td>
                  <td className="text-right">
                    <span className={entry.supplyGapKg >= 0 ? 'text-green-600' : 'text-red-600'}>
                      {entry.supplyGapKg > 0 ? '+' : ''}{entry.supplyGapKg.toLocaleString()}
                    </span>
                  </td>
                  <td className="text-right">
                    <span className={entry.gapPct >= 0 ? 'gap-heatmap-positive' : 'gap-heatmap-negative'}>
                      {(entry.gapPct * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td><StatusPill status={entry.status} /></td>
                  <td className="text-right">
                    <button className="text-blue-600 hover:text-blue-800 mr-3 text-sm font-medium" onClick={() => openEditModal(entry)}>Edit</button>
                    <button className="text-red-600 hover:text-red-800 text-sm font-medium" onClick={() => handleDelete(entry.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {filteredEntries.length === 0 && (
                <tr>
                  <td colSpan={12} className="text-center py-8 text-gray-500">No entries found matching filters.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <span>{editingId ? 'Edit Entry' : 'Add New Entry'}</span>
              <button className="text-gray-400 hover:text-gray-600" onClick={() => setIsModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label">Date</label>
                <input type="date" className="form-input" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">SKU</label>
                <select className="form-input" value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})}>
                  {masterData.skus.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Customer</label>
                <select className="form-input" value={formData.customer} onChange={e => setFormData({...formData, customer: e.target.value})}>
                  {masterData.customers.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Distribution Centre (DC)</label>
                <select className="form-input" value={formData.dc} onChange={e => setFormData({...formData, dc: e.target.value})}>
                  {masterData.distributionCentres.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Collection Centre (CC)</label>
                <select className="form-input" value={formData.cc} onChange={e => setFormData({...formData, cc: e.target.value})}>
                  {masterData.collectionCentres.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Farmer Count</label>
                <input type="number" className="form-input" value={formData.farmerCount} onChange={e => setFormData({...formData, farmerCount: parseInt(e.target.value) || 0})} />
              </div>
              <div className="form-group">
                <label className="form-label">Total Supply (Kg)</label>
                <input type="number" className="form-input" value={formData.totalSupplyKg} onChange={e => setFormData({...formData, totalSupplyKg: parseFloat(e.target.value) || 0})} />
              </div>
              <div className="form-group">
                <label className="form-label">Customer Demand (Kg)</label>
                <input type="number" className="form-input" value={formData.customerDemandKg} onChange={e => setFormData({...formData, customerDemandKg: parseFloat(e.target.value) || 0})} />
              </div>
              <div className="form-group col-span-2">
                <label className="form-label">Remarks (Optional)</label>
                <input type="text" className="form-input" value={formData.remarks} onChange={e => setFormData({...formData, remarks: e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save Entry</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
