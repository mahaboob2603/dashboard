import { useState, useMemo } from 'react';
import { 
  getIndentFulfilmentEntries, 
  addIndentFulfilmentEntry, 
  updateIndentFulfilmentEntry, 
  deleteIndentFulfilmentEntry,
  getMasterData
} from '../store';
import type { IndentFulfilmentEntry } from '../store';
import { KpiCard } from '../components/KpiCard';
import { StatusPill } from '../components/StatusPill';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8b5cf6', '#ef4444'];

export default function IndentFulfilment() {
  const [entries, setEntries] = useState<IndentFulfilmentEntry[]>(getIndentFulfilmentEntries());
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
    customer: '',
    platform: '',
    sku: '',
    indentQty: 0,
    acceptedQty: 0,
    dispatchedQty: 0,
    reasonForPending: '',
    vehicleNo: '',
    dispatchTime: '',
    arrivalTime: '',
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
    let totalIndent = 0;
    let totalDispatch = 0;
    let totalPending = 0;
    let totalRejected = 0;
    const statusCounts = { 'Completed': 0, 'Minor Shortfall': 0, 'Critical': 0 };

    filteredEntries.forEach(e => {
      totalIndent += e.indentQty;
      totalDispatch += e.dispatchedQty;
      totalPending += e.pendingQty;
      totalRejected += e.rejectedQty;
      statusCounts[e.status]++;
    });

    const fulfilmentPct = totalIndent === 0 ? 0 : (totalDispatch / totalIndent) * 100;

    return {
      totalIndent,
      totalDispatch,
      totalPending,
      fulfilmentPct: fulfilmentPct.toFixed(1),
      totalRejected,
      criticalOrders: statusCounts['Critical'],
      completedOrders: statusCounts['Completed'],
      minorShortfallOrders: statusCounts['Minor Shortfall']
    };
  }, [filteredEntries]);

  // Chart Data: Indent vs Dispatched by Customer
  const customerChartData = useMemo(() => {
    const agg: Record<string, { indent: number; dispatched: number }> = {};
    filteredEntries.forEach(e => {
      if (!agg[e.customer]) agg[e.customer] = { indent: 0, dispatched: 0 };
      agg[e.customer].indent += e.indentQty;
      agg[e.customer].dispatched += e.dispatchedQty;
    });
    return Object.keys(agg).map(customer => ({
      name: customer,
      Indent: agg[customer].indent,
      Dispatched: agg[customer].dispatched
    }));
  }, [filteredEntries]);

  // Chart Data: Daily Fulfilment Trend (%)
  const dailyTrendData = useMemo(() => {
    const agg: Record<string, { indent: number; dispatched: number }> = {};
    filteredEntries.forEach(e => {
      if (!agg[e.date]) agg[e.date] = { indent: 0, dispatched: 0 };
      agg[e.date].indent += e.indentQty;
      agg[e.date].dispatched += e.dispatchedQty;
    });
    return Object.keys(agg).sort().map(date => {
      const d = agg[date];
      const pct = d.indent === 0 ? 0 : (d.dispatched / d.indent) * 100;
      return {
        date,
        'Fulfilment %': parseFloat(pct.toFixed(1))
      };
    });
  }, [filteredEntries]);

  // Chart Data: SKU-wise Dispatch
  const skuChartData = useMemo(() => {
    const agg: Record<string, { indent: number; dispatched: number }> = {};
    filteredEntries.forEach(e => {
      if (!agg[e.sku]) agg[e.sku] = { indent: 0, dispatched: 0 };
      agg[e.sku].indent += e.indentQty;
      agg[e.sku].dispatched += e.dispatchedQty;
    });
    return Object.keys(agg).map(sku => ({
      name: sku,
      Indent: agg[sku].indent,
      Dispatched: agg[sku].dispatched
    })).sort((a, b) => b.Indent - a.Indent).slice(0, 10);
  }, [filteredEntries]);

  // Chart Data: Customer Fulfilment Pie
  const customerPieData = useMemo(() => {
    const agg: Record<string, number> = {};
    filteredEntries.forEach(e => {
      if (!agg[e.customer]) agg[e.customer] = 0;
      agg[e.customer] += e.dispatchedQty;
    });
    return Object.keys(agg).map(customer => ({
      name: customer,
      value: agg[customer]
    }));
  }, [filteredEntries]);

  const openAddModal = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      customer: masterData.customers[0] || '',
      platform: masterData.platforms[0] || '',
      sku: masterData.skus[0]?.name || '',
      indentQty: 0,
      acceptedQty: 0,
      dispatchedQty: 0,
      reasonForPending: '',
      vehicleNo: '',
      dispatchTime: '',
      arrivalTime: '',
      remarks: ''
    });
    setEditingId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (entry: IndentFulfilmentEntry) => {
    setFormData({
      date: entry.date,
      customer: entry.customer,
      platform: entry.platform,
      sku: entry.sku,
      indentQty: entry.indentQty,
      acceptedQty: entry.acceptedQty,
      dispatchedQty: entry.dispatchedQty,
      reasonForPending: entry.reasonForPending,
      vehicleNo: entry.vehicleNo,
      dispatchTime: entry.dispatchTime,
      arrivalTime: entry.arrivalTime,
      remarks: entry.remarks
    });
    setEditingId(entry.id);
    setIsModalOpen(true);
  };

  const handleSave = () => {
    const raw = {
      ...formData,
      indentQty: Number(formData.indentQty),
      acceptedQty: Number(formData.acceptedQty),
      dispatchedQty: Number(formData.dispatchedQty)
    };
    
    if (editingId) {
      updateIndentFulfilmentEntry(editingId, raw);
    } else {
      addIndentFulfilmentEntry(raw);
    }
    
    setEntries(getIndentFulfilmentEntries());
    setIsModalOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this entry?')) {
      deleteIndentFulfilmentEntry(id);
      setEntries(getIndentFulfilmentEntries());
    }
  };

  const pendingQty = Number(formData.indentQty) - Number(formData.dispatchedQty);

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
        <KpiCard label="Today's Indent" value={`${kpis.totalIndent.toLocaleString()}`} />
        <KpiCard label="Today's Dispatch" value={`${kpis.totalDispatch.toLocaleString()}`} />
        <KpiCard label="Pending Qty" value={kpis.totalPending.toLocaleString()} />
        <KpiCard label="Fulfilment %" value={`${kpis.fulfilmentPct}%`} />
        <KpiCard label="Rejected Qty" value={kpis.totalRejected.toLocaleString()} />
        <KpiCard label="Completed Orders" value={kpis.completedOrders} />
        <KpiCard label="Minor Shortfall" value={kpis.minorShortfallOrders} />
        <KpiCard label="Critical Orders" value={kpis.criticalOrders} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">Indent vs Dispatched by Customer</div>
          <div className="card-body h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={customerChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{fontSize: 12}} />
                <YAxis tick={{fontSize: 12}} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Indent" fill="var(--color-chart-blue)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Dispatched" fill="var(--color-chart-orange)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">Daily Fulfilment Trend (%)</div>
          <div className="card-body h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrendData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{fontSize: 12}} />
                <YAxis tick={{fontSize: 12}} domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="Fulfilment %" stroke="var(--color-chart-green)" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">Top 10 SKUs (Indent vs Dispatched)</div>
          <div className="card-body h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skuChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{fontSize: 12}} />
                <YAxis tick={{fontSize: 12}} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Indent" fill="var(--color-chart-blue)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Dispatched" fill="var(--color-chart-orange)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">Customer-wise Fulfilment Share (Qty)</div>
          <div className="card-body h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={customerPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                >
                  {customerPieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header flex justify-between items-center">
          <span>Indent vs Fulfilment Entries</span>
          <button className="btn btn-primary btn-sm" onClick={openAddModal}>+ Add Row</button>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[1400px]">
            <thead>
              <tr>
                <th>Date</th>
                <th>Customer</th>
                <th>Platform</th>
                <th>SKU</th>
                <th className="text-right">Indent Qty</th>
                <th className="text-right">Accepted</th>
                <th className="text-right">Rejected</th>
                <th className="text-right">Dispatched</th>
                <th className="text-right">Pending</th>
                <th className="text-right">Fulfilment %</th>
                <th>Status</th>
                <th>Vehicle No</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map(entry => (
                <tr key={entry.id}>
                  <td>{entry.date}</td>
                  <td>{entry.customer}</td>
                  <td>{entry.platform}</td>
                  <td className="font-medium">{entry.sku}</td>
                  <td className="text-right font-semibold">{entry.indentQty.toLocaleString()}</td>
                  <td className="text-right text-gray-600">{entry.acceptedQty.toLocaleString()}</td>
                  <td className="text-right">
                    <span className={entry.rejectedQty > 0 ? 'text-red-600 font-medium' : 'text-gray-400'}>
                      {entry.rejectedQty.toLocaleString()}
                    </span>
                  </td>
                  <td className="text-right font-semibold text-blue-700">{entry.dispatchedQty.toLocaleString()}</td>
                  <td className="text-right">
                    <span className={entry.pendingQty > 0 ? 'text-amber-600 font-medium' : 'text-gray-400'}>
                      {entry.pendingQty.toLocaleString()}
                    </span>
                  </td>
                  <td className="text-right">
                    <span className={entry.fulfilmentPct >= 1 ? 'gap-heatmap-positive' : 'gap-heatmap-negative'}>
                      {(entry.fulfilmentPct * 100).toFixed(1)}%
                    </span>
                  </td>
                  <td><StatusPill status={entry.status} /></td>
                  <td className="text-gray-500 text-xs">{entry.vehicleNo || '-'}</td>
                  <td className="text-right">
                    <button className="text-blue-600 hover:text-blue-800 mr-3 text-sm font-medium" onClick={() => openEditModal(entry)}>Edit</button>
                    <button className="text-red-600 hover:text-red-800 text-sm font-medium" onClick={() => handleDelete(entry.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {filteredEntries.length === 0 && (
                <tr>
                  <td colSpan={13} className="text-center py-8 text-gray-500">No entries found matching filters.</td>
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
                <label className="form-label">Customer</label>
                <select className="form-input" value={formData.customer} onChange={e => {
                  setFormData({...formData, customer: e.target.value, platform: e.target.value});
                }}>
                  {masterData.customers.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Platform</label>
                <select className="form-input" value={formData.platform} onChange={e => setFormData({...formData, platform: e.target.value})}>
                  {masterData.platforms.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">SKU</label>
                <select className="form-input" value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})}>
                  {masterData.skus.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Indent Qty</label>
                <input type="number" className="form-input" value={formData.indentQty} onChange={e => setFormData({...formData, indentQty: parseFloat(e.target.value) || 0})} />
              </div>
              <div className="form-group">
                <label className="form-label">Accepted Qty</label>
                <input type="number" className="form-input" value={formData.acceptedQty} onChange={e => setFormData({...formData, acceptedQty: parseFloat(e.target.value) || 0})} />
              </div>
              <div className="form-group">
                <label className="form-label">Dispatched Qty</label>
                <input type="number" className="form-input" value={formData.dispatchedQty} onChange={e => setFormData({...formData, dispatchedQty: parseFloat(e.target.value) || 0})} />
              </div>
              <div className="form-group">
                <label className="form-label">Vehicle No (Optional)</label>
                <input type="text" className="form-input" value={formData.vehicleNo} onChange={e => setFormData({...formData, vehicleNo: e.target.value})} />
              </div>
              
              {pendingQty > 0 && (
                <div className="form-group col-span-2">
                  <label className="form-label text-amber-600">Reason for Pending ({pendingQty} Qty)</label>
                  <input type="text" className="form-input border-amber-300" value={formData.reasonForPending} onChange={e => setFormData({...formData, reasonForPending: e.target.value})} placeholder="Required since pending > 0" required />
                </div>
              )}

              <div className="form-group col-span-2">
                <label className="form-label">Remarks (Optional)</label>
                <input type="text" className="form-input" value={formData.remarks} onChange={e => setFormData({...formData, remarks: e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={pendingQty > 0 && !formData.reasonForPending.trim()}>Save Entry</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
