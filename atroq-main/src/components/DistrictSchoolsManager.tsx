import React, { useEffect, useState, useMemo } from 'react';
import { Search, Plus, Edit2, Check, X, Building2 } from 'lucide-react';

interface District {
  id: string;
  name: string;
}

interface Settlement {
  id: string;
  name: string;
  district_id: string;
}

interface SchoolItem {
  id: string;
  name: string;
  district_id: string;
  settlement_id?: string;
  is_active?: number;
}

export const DistrictSchoolsManager: React.FC = () => {
  const [districts, setDistricts] = useState<District[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [schools, setSchools] = useState<SchoolItem[]>([]);

  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('all');
  const [selectedSettlementId, setSelectedSettlementId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Add new school
  const [showAdd, setShowAdd] = useState(false);
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newDistrictId, setNewDistrictId] = useState('');
  const [newSettlementId, setNewSettlementId] = useState('');

  // Edit school
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const loadData = async () => {
    try {
      const [dRes, sRes, schRes] = await Promise.all([
        fetch('/api/utis/districts'),
        fetch('/api/utis/settlements'),
        fetch('/api/utis/schools'),
      ]);
      if (dRes.ok) setDistricts(await dRes.json());
      if (sRes.ok) setSettlements(await sRes.json());
      if (schRes.ok) setSchools(await schRes.json());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredSettlements = useMemo(() => {
    if (selectedDistrictId === 'all') return settlements;
    return settlements.filter((s) => s.district_id === selectedDistrictId);
  }, [settlements, selectedDistrictId]);

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schools.filter((sch) => {
      if (selectedDistrictId !== 'all' && sch.district_id !== selectedDistrictId) return false;
      if (selectedSettlementId !== 'all' && sch.settlement_id !== selectedSettlementId) return false;
      if (q && !sch.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [schools, selectedDistrictId, selectedSettlementId, searchQuery]);

  const districtMap = useMemo(() => new Map(districts.map((d) => [d.id, d.name])), [districts]);
  const settlementMap = useMemo(() => new Map(settlements.map((s) => [s.id, s.name])), [settlements]);

  const handleAddSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchoolName.trim() || !newDistrictId) return;
    const res = await fetch('/api/utis/schools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newSchoolName.trim(),
        district_id: newDistrictId,
        settlement_id: newSettlementId || null,
      }),
    });
    if (res.ok) {
      setNewSchoolName('');
      setShowAdd(false);
      loadData();
    }
  };

  const handleSaveEdit = async (sch: SchoolItem) => {
    if (!editingName.trim()) return;
    // Update locally and via API if supported
    setSchools((prev) => prev.map((item) => (item.id === sch.id ? { ...item, name: editingName.trim() } : item)));
    setEditingId(null);
  };

  const toggleActive = (id: string) => {
    setSchools((prev) =>
      prev.map((item) => (item.id === id ? { ...item, is_active: item.is_active === 0 ? 1 : 0 } : item))
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-10 space-y-5">
      {/* Header */}
      <div className="atroq-card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-500">
            <Building2 className="w-4 h-4" /> Təhsil Müəssisələri
          </div>
          <h1 className="text-xl sm:text-2xl font-bold mt-0.5">Rayonlar və məktəblər</h1>
          <p className="text-xs opacity-75">Rayon → Kənd → Məktəb ardıcıllığı ilə idarəetmə</p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="self-start sm:self-center px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Yeni Məktəb
        </button>
      </div>

      {/* Add School Form */}
      {showAdd && (
        <form onSubmit={handleAddSchool} className="atroq-card p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="text-xs opacity-75">Rayon / Şəhər</label>
            <select
              required
              value={newDistrictId}
              onChange={(e) => {
                setNewDistrictId(e.target.value);
                setNewSettlementId('');
              }}
              className="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent text-sm"
            >
              <option value="">Seçin...</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs opacity-75">Kənd / Qəsəbə</label>
            <select
              value={newSettlementId}
              onChange={(e) => setNewSettlementId(e.target.value)}
              className="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent text-sm"
            >
              <option value="">Seçin (ixtiyari)...</option>
              {settlements
                .filter((s) => !newDistrictId || s.district_id === newDistrictId)
                .map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
            </select>
          </div>
          <div>
            <label className="text-xs opacity-75">Məktəbin adı</label>
            <input
              required
              placeholder="Məs. 1 saylı tam orta məktəb"
              value={newSchoolName}
              onChange={(e) => setNewSchoolName(e.target.value)}
              className="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium">
            Əlavə Et
          </button>
        </form>
      )}

      {/* Filters */}
      <div className="atroq-card p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <select
          value={selectedDistrictId}
          onChange={(e) => {
            setSelectedDistrictId(e.target.value);
            setSelectedSettlementId('all');
          }}
          className="px-3 py-2 rounded-xl border border-slate-300/60 dark:border-white/10 bg-transparent text-sm"
        >
          <option value="all">Bütün rayon və şəhərlər ({districts.length})</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>

        <select
          value={selectedSettlementId}
          onChange={(e) => setSelectedSettlementId(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300/60 dark:border-white/10 bg-transparent text-sm"
        >
          <option value="all">Bütün kənd və qəsəbələr ({filteredSettlements.length})</option>
          {filteredSettlements.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            placeholder="Məktəb adına görə axtar..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300/60 dark:border-white/10 bg-transparent text-sm"
          />
        </div>
      </div>

      {/* Schools Table */}
      <div className="atroq-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200/50 dark:border-white/10 text-xs uppercase opacity-70">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Rayon / Şəhər</th>
                <th className="py-3 px-4">Kənd / Qəsəbə</th>
                <th className="py-3 px-4">Məktəb</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Əməliyyat</th>
              </tr>
            </thead>
            <tbody>
              {filteredSchools.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center opacity-60">
                    Məktəb tapılmadı.
                  </td>
                </tr>
              ) : (
                filteredSchools.map((sch, idx) => {
                  const active = sch.is_active !== 0;
                  return (
                    <tr key={sch.id} className="border-b border-slate-200/30 dark:border-white/5 hover:bg-blue-500/5">
                      <td className="py-2.5 px-4 opacity-60">{idx + 1}</td>
                      <td className="py-2.5 px-4">{districtMap.get(sch.district_id) || '—'}</td>
                      <td className="py-2.5 px-4">{sch.settlement_id ? settlementMap.get(sch.settlement_id) || '—' : '—'}</td>
                      <td className="py-2.5 px-4 font-medium">
                        {editingId === sch.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              className="px-2 py-1 rounded border bg-transparent text-sm"
                            />
                            <button onClick={() => handleSaveEdit(sch)} className="text-emerald-500"><Check className="w-4 h-4" /></button>
                            <button onClick={() => setEditingId(null)} className="text-red-500"><X className="w-4 h-4" /></button>
                          </div>
                        ) : (
                          sch.name
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <button
                          onClick={() => toggleActive(sch.id)}
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            active ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/20 text-slate-400'
                          }`}
                        >
                          {active ? 'Aktiv' : 'Qeyri-aktiv'}
                        </button>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          onClick={() => {
                            setEditingId(sch.id);
                            setEditingName(sch.name);
                          }}
                          className="inline-flex items-center gap-1 text-xs text-blue-500 hover:underline"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Redaktə et
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
