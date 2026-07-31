import { useState } from 'react';
import { getMasterData, saveMasterData } from '../store';
import type { MasterDataStore } from '../store';

export default function MasterData() {
  const [data, setData] = useState<MasterDataStore>(getMasterData());
  const [activeTab, setActiveTab] = useState<keyof MasterDataStore>('skus');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('Others');



  const handleDelete = (index: number) => {
    if (!confirm('Delete this item? It might be referenced in existing records.')) return;
    
    const newData = { ...data };
    if (activeTab === 'skus') {
      newData.skus.splice(index, 1);
    } else {
      (newData[activeTab] as string[]).splice(index, 1);
    }
    setData(newData);
    saveMasterData(newData);
  };

  const handleAdd = () => {
    if (!newItemName.trim()) return;
    
    const newData = { ...data };
    if (activeTab === 'skus') {
      newData.skus.push({ name: newItemName, category: newItemCategory });
    } else {
      (newData[activeTab] as string[]).push(newItemName);
    }
    setData(newData);
    saveMasterData(newData);
    setIsModalOpen(false);
    setNewItemName('');
  };

  const tabs: { key: keyof MasterDataStore; label: string }[] = [
    { key: 'customers', label: 'Customers' },
    { key: 'skus', label: 'SKUs' },
    { key: 'collectionCentres', label: 'Collection Centres' },
    { key: 'distributionCentres', label: 'Distribution Centres' },
    { key: 'platforms', label: 'Platforms' },
  ];

  return (
    <div className="space-y-6">
      <div className="tab-nav bg-white rounded-t-xl overflow-hidden border border-slate-200">
        {tabs.map(tab => (
          <div 
            key={tab.key}
            className={`tab-item ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header flex justify-between items-center">
          <span>Manage {tabs.find(t => t.key === activeTab)?.label}</span>
          <button className="btn btn-primary btn-sm" onClick={() => setIsModalOpen(true)}>
            + Add New
          </button>
        </div>
        <div className="p-0">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                {activeTab === 'skus' && <th>Category</th>}
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data[activeTab] as any[]).map((item, idx) => (
                <tr key={idx}>
                  <td>{activeTab === 'skus' ? item.name : item}</td>
                  {activeTab === 'skus' && <td>{item.category}</td>}
                  <td className="text-right">
                    <button className="btn btn-ghost btn-sm text-red-500 hover:bg-red-50 border-transparent" onClick={() => handleDelete(idx)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {data[activeTab].length === 0 && (
                <tr>
                  <td colSpan={3} className="text-center py-8 text-gray-400">No items found.</td>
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
              <span>Add New {tabs.find(t => t.key === activeTab)?.label}</span>
              <button className="text-gray-400 hover:text-gray-600" onClick={() => setIsModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={newItemName}
                  onChange={e => setNewItemName(e.target.value)}
                  autoFocus
                />
              </div>
              {activeTab === 'skus' && (
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select 
                    className="form-input"
                    value={newItemCategory}
                    onChange={e => setNewItemCategory(e.target.value)}
                  >
                    <option>Fruit Vegetable</option>
                    <option>Root Vegetable</option>
                    <option>Bulb Vegetable</option>
                    <option>Others</option>
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd}>Save Item</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
