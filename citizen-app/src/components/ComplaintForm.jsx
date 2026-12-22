import React, { useEffect, useState } from 'react';
import API from '../api/axios';
import { useTranslation } from 'react-i18next';
import VoiceInput from './VoiceInput';

const KARNATAKA_CITIES = [
  "Bangalore","Mysore","Hunsur","Mangalore","Hubli","Dharwad",
  "Belagavi","Kalaburagi","Ballari","Shivamogga","Tumkur","Raichur",
  "Vijayapura","Davanagere","Udupi","Hassan","Mandya","Chikmagalur",
  "Chitradurga","Kolar","Bidar","Gadag","Hospet","Bagalkot"
];

const CATEGORIES = [
  { value: 'water', label: 'Water Supply', icon: '💧' },
  { value: 'roads', label: 'Roads & Potholes', icon: '🛣️' },
  { value: 'electricity', label: 'Electricity', icon: '⚡' },
  { value: 'sanitation', label: 'Sanitation', icon: '🧹' },
  { value: 'parks', label: 'Parks & Gardens', icon: '🌳' },
  { value: 'other', label: 'Other', icon: '📋' }
];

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
  transition: 'border-color 0.2s ease, background-color 0.2s ease',
  boxSizing: 'border-box'
};

const labelStyle = {
  display: 'block',
  fontSize: '13px',
  fontWeight: 600,
  color: '#374151',
  marginBottom: '6px',
  fontFamily: "'DM Sans', sans-serif"
};

const ComplaintForm = ({ onSuccess }) => {
  const { t } = useTranslation();
  
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    state: '',
    district: '',
    city: '',
    lat: '',
    lng: ''
  });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [imageAnalysis, setImageAnalysis] = useState(null);
  const [severity, setSeverity] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Image must be less than 5MB');
        return;
      }
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
      setImageAnalysis(null);
      const imageData = new FormData();
      imageData.append('image', file);
      API.post('/api/ai/analyze-image', imageData, { headers: { 'Content-Type': 'multipart/form-data' } })
        .then(({ data }) => setImageAnalysis(data))
        .catch(() => setImageAnalysis(null));
    }
  };

  const detectLocation = async () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setLocLoading(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`
          );
          const data = await resp.json();
          const addr = data.address || {};

          // Try to match Nominatim result to our supported city list
          const detectedCity = addr.city || addr.town || addr.village || addr.suburb || '';
          const matchedCity = KARNATAKA_CITIES.find(
            c => c.toLowerCase() === detectedCity.toLowerCase()
          ) || '';

          setForm(prev => ({
            ...prev,
            lat: latitude.toFixed(6),
            lng: longitude.toFixed(6),
            state: addr.state || '',
            district: addr.county || addr.state_district || '',
            city: matchedCity
          }));

          if (!matchedCity && detectedCity) {
            setError(`Detected "${detectedCity}" — not in supported city list. Please select your city manually.`);
          }
        } catch {
          setForm(prev => ({
            ...prev,
            lat: latitude.toFixed(6),
            lng: longitude.toFixed(6)
          }));
          setError('Could not reverse-geocode location. Please fill in manually.');
        }
        setLocLoading(false);
      },
      (err) => {
        setError('Location access denied. Please fill in manually.');
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.title || !form.description || !form.category || !form.state || !form.district || !form.city) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      Object.keys(form).forEach(key => formData.append(key, form[key]));
      if (image) formData.append('image', image);
      if (severity) formData.append('severity', severity);
      if (imageAnalysis?.label) formData.append('imageLabel', imageAnalysis.label);
      if (imageAnalysis?.category) formData.append('imageMatch', String(form.category === imageAnalysis.category));

      const { data } = await API.post('/api/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSuccess(`Complaint filed! Assigned to: ${data.assignedOfficeCode}`);
      setForm({ title: '', description: '', category: '', state: '', district: '', city: '', lat: '', lng: '' });
      setImage(null);
      setImagePreview(null);
      setSeverity('');
      setAiSuggestion(null);
      setImageAnalysis(null);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit complaint.');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (form.description.trim().length < 15) {
      setAiSuggestion(null);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const { data } = await API.post('/api/ai/classify', { title: form.title, description: form.description });
        setAiSuggestion(data);
      } catch (_) {
        setAiSuggestion(null);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [form.description, form.title]);

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div style={{
          padding: '12px 16px', borderRadius: '10px', backgroundColor: '#FEF2F2',
          color: '#DC2626', fontSize: '14px', fontFamily: "'DM Sans', sans-serif",
          marginBottom: '16px', border: '1px solid #FECACA'
        }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{
          padding: '14px 16px', borderRadius: '10px', backgroundColor: '#ECFDF5',
          color: '#059669', fontSize: '14px', fontFamily: "'DM Sans', sans-serif",
          marginBottom: '16px', border: '1px solid #A7F3D0', fontWeight: 600
        }}>
          ✅ {success}
        </div>
      )}

      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label style={labelStyle}>{t('form.title')} *</label>
          <VoiceInput onText={text => setForm(prev => ({ ...prev, title: `${prev.title}${prev.title ? ' ' : ''}${text}` }))} />
        </div>
        <input
          type="text"
          name="title"
          value={form.title}
          onChange={handleChange}
          placeholder={t('form.titlePlaceholder')}
          style={inputStyle}
          onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
          onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={labelStyle}>📍 {t('form.location')}</label>
        <button
          type="button"
          onClick={detectLocation}
          disabled={locLoading}
          style={{
            padding: '10px 20px',
            borderRadius: '10px',
            border: '1.5px solid #FF6B1A',
            backgroundColor: '#FFF7ED',
            color: '#FF6B1A',
            fontSize: '13px',
            fontWeight: 600,
            fontFamily: "'DM Sans', sans-serif",
            cursor: locLoading ? 'wait' : 'pointer',
            marginBottom: '12px',
            transition: 'all 0.2s ease'
          }}
        >
          {locLoading ? '⏳ Detecting...' : '📍 Auto-detect Location'}
        </button>

        {form.lat && form.lng && (
          <div style={{ fontSize: '12px', color: '#9CA3AF', marginBottom: '10px', fontFamily: "'DM Sans', sans-serif" }}>
            Coordinates: {form.lat}, {form.lng}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
          <div>
            <label style={{ ...labelStyle, fontSize: '12px' }}>{t('form.state')} *</label>
            <input type="text" name="state" value={form.state} onChange={handleChange} placeholder="Karnataka" style={inputStyle}
              onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
              onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
            />
          </div>
          <div>
            <label style={{ ...labelStyle, fontSize: '12px' }}>{t('form.district')} *</label>
            <input type="text" name="district" value={form.district} onChange={handleChange} placeholder="Mysuru" style={inputStyle}
              onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
              onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
            />
          </div>
          <div>
            <label style={{ ...labelStyle, fontSize: '12px' }}>{t('form.city')} *</label>
            <select
              name="city"
              value={form.city}
              onChange={handleChange}
              style={{
                ...inputStyle,
                color: form.city ? '#1A1A1A' : '#9CA3AF',
                cursor: 'pointer',
                appearance: 'none',
                WebkitAppearance: 'none',
                MozAppearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%239CA3AF' d='M6 8.825a.7.7 0 0 1-.5-.2L1.675 4.8a.7.7 0 0 1 .988-.988L6 7.15l3.337-3.338a.7.7 0 0 1 .988.988L6.5 8.625a.7.7 0 0 1-.5.2Z'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 12px center',
                paddingRight: '32px'
              }}
              onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
              onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
            >
              <option value="" disabled>{t('form.selectCity')}</option>
              {KARNATAKA_CITIES.map(c => (
                <option key={c} value={c} style={{ color: '#1A1A1A' }}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={labelStyle}>{t('form.category')} *</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
          {CATEGORIES.map(cat => (
            <button
              key={cat.value}
              type="button"
              onClick={() => { setForm({ ...form, category: cat.value }); setError(''); }}
              style={{
                padding: '12px',
                borderRadius: '10px',
                border: form.category === cat.value ? '2px solid #FF6B1A' : '1.5px solid #E5E7EB',
                backgroundColor: form.category === cat.value ? '#FFF7ED' : '#FAFAFA',
                color: form.category === cat.value ? '#FF6B1A' : '#6B7280',
                fontSize: '13px',
                fontFamily: "'DM Sans', sans-serif",
                fontWeight: form.category === cat.value ? 600 : 400,
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'all 0.2s ease'
              }}
            >
              <span style={{ fontSize: '20px', display: 'block', marginBottom: '4px' }}>{cat.icon}</span>
              {t(`category.${cat.value}`)}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={labelStyle}>{t('form.image')} ({t('form.optional')})</label>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleImageChange}
          style={{
            ...inputStyle,
            padding: '10px',
            cursor: 'pointer'
          }}
        />
        {imagePreview && (
          <div style={{ marginTop: '10px' }}>
            <img src={imagePreview} alt="Preview" style={{
              maxWidth: '200px',
              maxHeight: '150px',
              borderRadius: '10px',
              border: '1px solid #E5E7EB'
            }} />
            <button
              type="button"
              onClick={() => { setImage(null); setImagePreview(null); setImageAnalysis(null); }}
              style={{
                display: 'block',
                marginTop: '6px',
                background: 'none',
                border: 'none',
                color: '#DC2626',
                fontSize: '12px',
                cursor: 'pointer',
                fontFamily: "'DM Sans', sans-serif"
              }}
            >
              ✕ {t('form.removeImage')}
            </button>
          </div>
        )}
      </div>

      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label style={labelStyle}>{t('form.description')} *</label>
          <VoiceInput onText={text => setForm(prev => ({ ...prev, description: `${prev.description}${prev.description ? ' ' : ''}${text}` }))} />
        </div>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          placeholder={t('form.descriptionPlaceholder')}
          rows={4}
          style={{
            ...inputStyle,
            resize: 'vertical',
            minHeight: '100px'
          }}
          onFocus={(e) => { e.target.style.borderColor = '#FF6B1A'; e.target.style.backgroundColor = '#FFF'; }}
          onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.backgroundColor = '#FAFAFA'; }}
        />
      </div>

      {aiSuggestion && (
        <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#6B7280', fontFamily: "'DM Sans', sans-serif" }}>
          <span>AI suggests: {CATEGORIES.find(c => c.value === aiSuggestion.category)?.label || aiSuggestion.category}, {aiSuggestion.severity} severity</span>
          <button type="button" onClick={() => { setForm(prev => ({ ...prev, category: aiSuggestion.category })); setSeverity(aiSuggestion.severity); }} style={{ border: '1px solid #FF6B1A', background: '#FFF7ED', color: '#FF6B1A', borderRadius: '8px', padding: '4px 8px', cursor: 'pointer', fontWeight: 700 }}>Apply</button>
        </div>
      )}

      {imageAnalysis && (
        <div style={{ marginTop: '8px', fontSize: '12px', color: '#6B7280', fontFamily: "'DM Sans', sans-serif" }}>
          Photo looks like: {imageAnalysis.label} ({CATEGORIES.find(c => c.value === imageAnalysis.category)?.label || imageAnalysis.category})
          {form.category && form.category !== imageAnalysis.category && (
            <div style={{ marginTop: '4px', color: '#D97706' }}>
              Photo suggests {CATEGORIES.find(c => c.value === imageAnalysis.category)?.label || imageAnalysis.category}. Switch?
              {' '}<button type="button" onClick={() => setForm(prev => ({ ...prev, category: imageAnalysis.category }))} style={{ border: 'none', background: 'none', color: '#FF6B1A', fontWeight: 700, cursor: 'pointer', padding: 0 }}>Switch</button>
            </div>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        style={{
          width: '100%',
          padding: '14px',
          borderRadius: '12px',
          border: 'none',
          backgroundColor: '#FF6B1A',
          color: '#FFFFFF',
          fontSize: '16px',
          fontWeight: 700,
          fontFamily: "'Rajdhani', sans-serif",
          cursor: loading ? 'wait' : 'pointer',
          transition: 'all 0.2s ease',
          opacity: loading ? 0.7 : 1,
          letterSpacing: '0.5px'
        }}
        onMouseEnter={(e) => { if (!loading) e.target.style.backgroundColor = '#E85D10'; }}
        onMouseLeave={(e) => { e.target.style.backgroundColor = '#FF6B1A'; }}
      >
        {loading ? t('form.submitting') : t('form.submit')}
      </button>
    </form>
  );
};

export default ComplaintForm;
