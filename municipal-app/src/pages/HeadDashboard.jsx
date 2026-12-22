import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import DeptStatsTable from '../components/DeptStatsTable';
import ComplaintRow from '../components/ComplaintRow';
import { useRealtime } from '../context/SocketContext';
import Toast from '../components/Toast';
import HeatMap from '../components/HeatMap';

const OFFICE_CITY_MAP = {
  'KA-BNG-BNG': 'Bangalore', 'KA-MYS-MYS': 'Mysore', 'KA-MYS-HUN': 'Hunsur', 'KA-DK-MNG': 'Mangalore',
  'KA-DWD-HBL': 'Hubli', 'KA-DWD-DWD': 'Dharwad', 'KA-BGM-BGM': 'Belagavi', 'KA-GBG-GBG': 'Kalaburagi',
  'KA-BLR-BLR': 'Ballari', 'KA-SMG-SMG': 'Shivamogga', 'KA-TMK-TMK': 'Tumkur', 'KA-RCH-RCH': 'Raichur',
  'KA-BJP-BJP': 'Vijayapura', 'KA-DVG-DVG': 'Davanagere', 'KA-UDP-UDP': 'Udupi', 'KA-HSN-HSN': 'Hassan',
  'KA-MDY-MDY': 'Mandya', 'KA-CKM-CKM': 'Chikmagalur', 'KA-CTD-CTD': 'Chitradurga', 'KA-KLR-KLR': 'Kolar',
  'KA-BDR-BDR': 'Bidar', 'KA-GDG-GDG': 'Gadag', 'KA-HSP-HSP': 'Hospet', 'KA-BGK-BGK': 'Bagalkot'
};

const DEPARTMENTS = [
  { value: 'water', label: 'Water Supply', icon: '💧' },
  { value: 'roads', label: 'Roads & Potholes', icon: '🛣️' },
  { value: 'electricity', label: 'Electricity', icon: '⚡' },
  { value: 'sanitation', label: 'Sanitation', icon: '🧹' },
  { value: 'parks', label: 'Parks & Gardens', icon: '🌳' }
];

const HeadDashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [activeView, setActiveView] = useState('overview');

  // Staff management state
  const [staffList, setStaffList] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', email: '', department: '', password: '' });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createdStaff, setCreatedStaff] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [copied, setCopied] = useState(false);

  // Realtime toast and heatmap/filter state
  const [toast, setToast] = useState('');
  const [heatPoints, setHeatPoints] = useState([]);
  const [heatLoading, setHeatLoading] = useState(false);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!isAuthenticated) { navigate('/'); return; }
    if (user?.role !== 'head') { navigate('/officer-dashboard'); return; }
  }, [isAuthenticated, user, navigate]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const city = user?.city || OFFICE_CITY_MAP[String(user?.officeCode || '').split('-').slice(0, 3).join('-')] || 'Hunsur';
      const [complaintsRes, statsRes] = await Promise.all([
        API.get('/api/complaints/assigned', { params: { status: filterStatus !== 'all' ? filterStatus : undefined } }),
        API.get(`/api/stats/${encodeURIComponent(city)}`)
      ]);
      setComplaints(complaintsRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    }
    setLoading(false);
  }, [filterStatus, user]);

  const fetchStaff = useCallback(async () => {
    setStaffLoading(true);
    try {
      const { data } = await API.get('/api/staff/list');
      setStaffList(data);
    } catch (err) {
      console.error('Failed to fetch staff:', err);
    }
    setStaffLoading(false);
  }, []);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'head') fetchData();
  }, [fetchData, isAuthenticated, user]);

  useEffect(() => {
    if (activeView === 'staff' && isAuthenticated) fetchStaff();
  }, [activeView, fetchStaff, isAuthenticated]);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreatedStaff(null);

    if (!createForm.name || !createForm.email || !createForm.department || !createForm.password) {
      setCreateError('All fields are required.');
      return;
    }

    setCreateLoading(true);
    try {
      const { data } = await API.post('/api/staff/create', createForm);
      setCreatedStaff(data);
      setCreateForm({ name: '', email: '', department: '', password: '' });
      fetchStaff();
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Failed to create staff.');
    }
    setCreateLoading(false);
  };

  const handleDeleteStaff = async (id) => {
    try {
      await API.delete(`/api/staff/${id}`);
      setDeleteConfirm(null);
      fetchStaff();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete staff.');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const statusCounts = {
    all: complaints.length,
    open: complaints.filter(c => c.status === 'open').length,
    'in-progress': complaints.filter(c => c.status === 'in-progress').length,
    resolved: complaints.filter(c => c.status === 'resolved').length,
    closed: complaints.filter(c => c.status === 'closed').length
  };

  const statuses = ['all', 'open', 'in-progress', 'resolved', 'closed'];
  const statusLabels = { all: 'All', open: 'Open', 'in-progress': 'In Progress', resolved: 'Resolved', closed: 'Closed' };

  const inputStyle = {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '10px',
    border: '1.5px solid #E5E7EB',
    fontSize: '14px',
    fontFamily: "'DM Sans', sans-serif",
    color: '#1A1A1A',
    backgroundColor: '#FAFAFA',
    outline: 'none',
    transition: 'all 0.2s ease',
    boxSizing: 'border-box'
  };

  const headCity = user?.city || OFFICE_CITY_MAP[String(user?.officeCode || '').split('-').slice(0, 3).join('-')] || 'Hunsur';

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'head') return undefined;
    const timer = setTimeout(async () => {
      setHeatLoading(true);
      try {
        const { data } = await API.get('/api/stats/heatmap', { params: { city: headCity, category: category || undefined, status: status || undefined } });
        setHeatPoints(data.points || []);
      } catch (_) { setHeatPoints([]); }
      setHeatLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [headCity, category, status, isAuthenticated, user]);

  useRealtime('complaint:created', payload => {
    setComplaints(prev => prev.some(c => c._id === payload._id) ? prev : [payload, ...prev]);
    setToast(`New complaint: ${payload.title}`);
    setTimeout(fetchData, 300);
  });
  useRealtime('complaint:status', payload => {
    setComplaints(prev => prev.map(c => c._id === payload._id ? { ...c, status: payload.status, severity: payload.severity || c.severity } : c));
    setTimeout(fetchData, 300);
  });

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', backgroundColor: '#FAFAFA' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '28px', fontWeight: 700, color: '#1A1A1A', margin: '0 0 4px' }}>
            Head Dashboard
          </h1>
          <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0, fontFamily: "'DM Sans', sans-serif" }}>
            Office: {user?.officeCode} — Overview of all departments
          </p>
        </div>

        {/* View Tabs */}
        <div style={{
          display: 'flex',
          gap: '4px',
          backgroundColor: '#F3F4F6',
          borderRadius: '14px',
          padding: '4px',
          marginBottom: '24px',
          maxWidth: '560px'
        }}>
          {[
            { key: 'overview', label: '📊 Overview' },
            { key: 'complaints', label: '📋 Complaints' },
            { key: 'staff', label: '👥 Manage Staff' }
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setActiveView(t.key)}
              style={{
                flex: 1,
                padding: '10px 16px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: activeView === t.key ? '#FFFFFF' : 'transparent',
                color: activeView === t.key ? '#1A1A1A' : '#9CA3AF',
                fontSize: '14px',
                fontWeight: 600,
                fontFamily: "'DM Sans', sans-serif",
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: activeView === t.key ? '0 1px 4px rgba(0,0,0,0.06)' : 'none'
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeView === 'overview' && (
          loading ? (
            <Spinner />
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', marginBottom: '24px' }}>
                {[
                  { label: 'Total', value: stats?.overall?.total || 0, color: '#1A1A1A', bg: '#FFFFFF' },
                  { label: 'Open', value: statusCounts.open, color: '#DC2626', bg: '#FEF2F2' },
                  { label: 'In Progress', value: statusCounts['in-progress'], color: '#D97706', bg: '#FFFBEB' },
                  { label: 'Resolved', value: statusCounts.resolved + statusCounts.closed, color: '#059669', bg: '#ECFDF5' }
                ].map((s, i) => (
                  <div key={i} style={{ backgroundColor: s.bg, borderRadius: '14px', padding: '20px', border: '1px solid #F0F0F0', textAlign: 'center' }}>
                    <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '32px', fontWeight: 700, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: '13px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif" }}>{s.label}</div>
                  </div>
                ))}
              </div>
              <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '20px', fontWeight: 700, color: '#1A1A1A', margin: '0 0 14px' }}>
                Department Performance
              </h2>
              <DeptStatsTable stats={stats} />

              {/* Hotspot Map Section */}
              <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '20px', fontWeight: 700, color: '#1A1A1A', margin: '28px 0 14px' }}>Hotspot Map</h2>
              <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #F0F0F0', padding: '16px', marginBottom: '24px' }}>
                <HeatMap points={heatPoints} loading={heatLoading} category={category} status={status} onCategoryChange={setCategory} onStatusChange={setStatus} />
              </div>
            </>
          )
        )}

        {/* COMPLAINTS TAB */}
        {activeView === 'complaints' && (
          loading ? (
            <Spinner />
          ) : (
            <>
              <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', flexWrap: 'wrap' }}>
                {statuses.map(s => (
                  <button
                    key={s}
                    onClick={() => setFilterStatus(s)}
                    style={{
                      padding: '8px 16px', borderRadius: '10px',
                      border: filterStatus === s ? '2px solid #FF6B1A' : '1.5px solid #E5E7EB',
                      backgroundColor: filterStatus === s ? '#FFF7ED' : '#FFFFFF',
                      color: filterStatus === s ? '#FF6B1A' : '#6B7280',
                      fontSize: '13px', fontWeight: 600, fontFamily: "'DM Sans', sans-serif",
                      cursor: 'pointer', transition: 'all 0.2s ease'
                    }}
                  >
                    {statusLabels[s]} ({statusCounts[s]})
                  </button>
                ))}
              </div>
              {complaints.length === 0 ? (
                <EmptyState icon="📋" title="No complaints found" subtitle="No complaints match the current filter" />
              ) : (
                complaints.map(c => (
                  <ComplaintRow key={c._id} complaint={c} onStatusUpdated={fetchData} />
                ))
              )}
            </>
          )
        )}

        {/* STAFF MANAGEMENT TAB */}
        {activeView === 'staff' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '20px', fontWeight: 700, color: '#1A1A1A', margin: 0 }}>
                Staff Members
              </h2>
              <button
                onClick={() => { setShowCreateForm(!showCreateForm); setCreatedStaff(null); setCreateError(''); }}
                style={{
                  padding: '10px 20px', borderRadius: '10px', border: 'none',
                  backgroundColor: showCreateForm ? '#E5E7EB' : '#FF6B1A',
                  color: showCreateForm ? '#6B7280' : '#FFF',
                  fontSize: '14px', fontWeight: 700, fontFamily: "'Rajdhani', sans-serif",
                  cursor: 'pointer', transition: 'all 0.2s ease', letterSpacing: '0.3px'
                }}
              >
                {showCreateForm ? '✕ Close' : '+ Add Staff'}
              </button>
            </div>

            {/* Create Staff Form */}
            {showCreateForm && (
              <div style={{
                backgroundColor: '#FFFFFF', borderRadius: '16px', padding: '24px',
                border: '1px solid #F0F0F0', marginBottom: '20px'
              }}>
                <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '18px', fontWeight: 700, color: '#1A1A1A', margin: '0 0 16px' }}>
                  Create New Staff Member
                </h3>

                {createError && (
                  <div style={{
                    padding: '12px 16px', borderRadius: '10px', backgroundColor: '#FEF2F2',
                    color: '#DC2626', fontSize: '14px', marginBottom: '14px', border: '1px solid #FECACA',
                    fontFamily: "'DM Sans', sans-serif"
                  }}>
                    {createError}
                  </div>
                )}

                {/* Success: show created staff + password */}
                {createdStaff && (
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{
                      padding: '14px 18px', borderRadius: '12px', backgroundColor: '#ECFDF5',
                      border: '1px solid #A7F3D0', marginBottom: '12px', fontFamily: "'DM Sans', sans-serif", fontSize: '14px', color: '#059669'
                    }}>
                      ✅ Staff member <strong>{createdStaff.staff.name}</strong> created successfully!
                    </div>
                    <div style={{
                      padding: '16px 20px', borderRadius: '12px', backgroundColor: '#FFFBEB',
                      border: '2px dashed #F59E0B'
                    }}>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: '#92400E', marginBottom: '8px', letterSpacing: '1px', textTransform: 'uppercase', fontFamily: "'DM Sans', sans-serif" }}>
                        ⚠️ Share this with the staff member
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '13px', color: '#6B7280', fontFamily: "'DM Sans', sans-serif" }}>
                            Email: <strong style={{ color: '#1A1A1A' }}>{createdStaff.staff.email}</strong>
                          </div>
                          <div style={{ fontSize: '13px', color: '#6B7280', fontFamily: "'DM Sans', sans-serif", marginTop: '4px' }}>
                            Temp Password: <strong style={{ color: '#1A1A1A', fontSize: '16px', fontFamily: "'Rajdhani', sans-serif", letterSpacing: '1px' }}>{createdStaff.tempPassword}</strong>
                          </div>
                          <div style={{ fontSize: '12px', color: '#9CA3AF', fontFamily: "'DM Sans', sans-serif", marginTop: '4px' }}>
                            Login URL: http://localhost:3001
                          </div>
                        </div>
                        <button
                          onClick={() => copyToClipboard(`Email: ${createdStaff.staff.email}\nPassword: ${createdStaff.tempPassword}\nLogin: http://localhost:3001`)}
                          style={{
                            padding: '8px 16px', borderRadius: '8px',
                            border: '1px solid #F59E0B',
                            backgroundColor: copied ? '#059669' : '#FFFFFF', color: copied ? '#FFF' : '#92400E',
                            fontSize: '12px', fontWeight: 600, fontFamily: "'DM Sans', sans-serif",
                            cursor: 'pointer', transition: 'all 0.2s ease', whiteSpace: 'nowrap'
                          }}
                        >
                          {copied ? '✓ Copied!' : '📋 Copy'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <form onSubmit={handleCreateStaff}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px', fontFamily: "'DM Sans', sans-serif" }}>Name *</label>
                      <input type="text" value={createForm.name} onChange={(e) => setCreateForm({...createForm, name: e.target.value})}
                        placeholder="Staff member name" style={inputStyle}
                        onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px', fontFamily: "'DM Sans', sans-serif" }}>Email *</label>
                      <input type="email" value={createForm.email} onChange={(e) => setCreateForm({...createForm, email: e.target.value})}
                        placeholder="officer@hunsurmun.in" style={inputStyle}
                        onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px', fontFamily: "'DM Sans', sans-serif" }}>Department *</label>
                      <select value={createForm.department} onChange={(e) => setCreateForm({...createForm, department: e.target.value})}
                        style={{ ...inputStyle, cursor: 'pointer', appearance: 'auto' }}
                      >
                        <option value="">Select department</option>
                        {DEPARTMENTS.map(d => (
                          <option key={d.value} value={d.value}>{d.icon} {d.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px', fontFamily: "'DM Sans', sans-serif" }}>Temporary Password *</label>
                      <input type="text" value={createForm.password} onChange={(e) => setCreateForm({...createForm, password: e.target.value})}
                        placeholder="Set a temp password" style={inputStyle}
                        onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
                      />
                    </div>
                  </div>
                  <button type="submit" disabled={createLoading}
                    style={{
                      padding: '12px 28px', borderRadius: '10px', border: 'none',
                      backgroundColor: '#FF6B1A', color: '#FFF',
                      fontSize: '15px', fontWeight: 700, fontFamily: "'Rajdhani', sans-serif",
                      cursor: createLoading ? 'wait' : 'pointer', opacity: createLoading ? 0.7 : 1,
                      transition: 'all 0.2s ease', display: 'flex', alignItems: 'center', gap: '8px'
                    }}
                  >
                    {createLoading && <SpinnerInline />}
                    {createLoading ? 'Creating...' : 'Create Staff Member'}
                  </button>
                </form>
              </div>
            )}

            {/* Staff List */}
            {staffLoading ? (
              <Spinner />
            ) : staffList.length === 0 ? (
              <EmptyState icon="👥" title="No staff members" subtitle="Create your first staff member above" />
            ) : (
              <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #F0F0F0', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: "'DM Sans', sans-serif", fontSize: '14px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#FAFAFA', borderBottom: '1px solid #F0F0F0' }}>
                      <th style={thStyle}>Name</th>
                      <th style={thStyle}>Email</th>
                      <th style={thStyle}>Role</th>
                      <th style={thStyle}>Office Code</th>
                      <th style={thStyle}>Last Login</th>
                      <th style={thStyle}>Status</th>
                      <th style={thStyle}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffList.map(s => (
                      <tr key={s._id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={tdStyle}>
                          <span style={{ fontWeight: 600, color: '#1A1A1A' }}>{s.name}</span>
                        </td>
                        <td style={tdStyle}>
                          <span style={{ color: '#6B7280' }}>{s.email}</span>
                        </td>
                        <td style={tdStyle}>
                          <span style={{
                            padding: '3px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: 600,
                            backgroundColor: s.role === 'head' ? '#FFF7ED' : '#F0F0F0',
                            color: s.role === 'head' ? '#FF6B1A' : '#6B7280',
                            textTransform: 'capitalize'
                          }}>
                            {s.role}
                          </span>
                        </td>
                        <td style={tdStyle}>
                          <span style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: '13px', color: '#374151' }}>{s.officeCode}</span>
                        </td>
                        <td style={tdStyle}>
                          <span style={{ fontSize: '12px', color: '#9CA3AF' }}>
                            {s.lastLogin ? new Date(s.lastLogin).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Never'}
                          </span>
                        </td>
                        <td style={tdStyle}>
                          {s.mustResetPassword ? (
                            <span style={{ padding: '3px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: 600, backgroundColor: '#FFFBEB', color: '#D97706' }}>
                              Pending Reset
                            </span>
                          ) : (
                            <span style={{ padding: '3px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: 600, backgroundColor: '#ECFDF5', color: '#059669' }}>
                              Active
                            </span>
                          )}
                        </td>
                        <td style={tdStyle}>
                          {s.role !== 'head' && (
                            deleteConfirm === s._id ? (
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button onClick={() => handleDeleteStaff(s._id)}
                                  style={{ padding: '4px 12px', borderRadius: '6px', border: 'none', backgroundColor: '#DC2626', color: '#FFF', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif" }}>
                                  Confirm
                                </button>
                                <button onClick={() => setDeleteConfirm(null)}
                                  style={{ padding: '4px 12px', borderRadius: '6px', border: '1px solid #E5E7EB', backgroundColor: '#FFF', color: '#6B7280', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif" }}>
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button onClick={() => setDeleteConfirm(s._id)}
                                style={{ padding: '4px 12px', borderRadius: '6px', border: '1px solid #E5E7EB', backgroundColor: '#FFF', color: '#DC2626', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", transition: 'all 0.15s ease' }}
                                onMouseEnter={(e) => { e.target.style.backgroundColor = '#FEF2F2'; }}
                                onMouseLeave={(e) => { e.target.style.backgroundColor = '#FFF'; }}
                              >
                                Delete
                              </button>
                            )
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {toast && <Toast message={toast} onClose={() => setToast('')} />}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

const thStyle = {
  padding: '14px 16px', textAlign: 'left', fontSize: '11px', fontWeight: 600,
  color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.5px', fontFamily: "'DM Sans', sans-serif"
};
const tdStyle = { padding: '14px 16px', textAlign: 'left', color: '#1A1A1A' };

const Spinner = () => (
  <div style={{ textAlign: 'center', padding: '60px' }}>
    <div style={{
      width: '32px', height: '32px', border: '3px solid #F3F4F6',
      borderTopColor: '#FF6B1A', borderRadius: '50%',
      animation: 'spin 0.7s linear infinite', margin: '0 auto 12px'
    }} />
    <div style={{ color: '#9CA3AF', fontSize: '14px', fontFamily: "'DM Sans', sans-serif" }}>Loading...</div>
  </div>
);

const SpinnerInline = () => (
  <span style={{
    width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)',
    borderTopColor: '#FFF', borderRadius: '50%',
    animation: 'spin 0.6s linear infinite', display: 'inline-block'
  }} />
);

const EmptyState = ({ icon, title, subtitle }) => (
  <div style={{
    textAlign: 'center', padding: '60px 24px',
    backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #F0F0F0'
  }}>
    <span style={{ fontSize: '48px', display: 'block', marginBottom: '16px' }}>{icon}</span>
    <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: '20px', fontWeight: 700, color: '#1A1A1A', margin: '0 0 8px' }}>{title}</h3>
    <p style={{ fontSize: '14px', color: '#9CA3AF', margin: 0, fontFamily: "'DM Sans', sans-serif" }}>{subtitle}</p>
  </div>
);

export default HeadDashboard;
