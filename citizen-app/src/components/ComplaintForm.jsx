import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import API from '../api/axios';
import VoiceInput from './VoiceInput';
import usePreview from './usePreview';
import './ComplaintForm.css';

const CITIES = [
  'Bangalore', 'Mysore', 'Hunsur', 'Mangalore', 'Hubli', 'Dharwad',
  'Belagavi', 'Kalaburagi', 'Ballari', 'Shivamogga', 'Tumkur', 'Raichur',
  'Vijayapura', 'Davanagere', 'Udupi', 'Hassan', 'Mandya', 'Chikmagalur',
  'Chitradurga', 'Kolar', 'Bidar', 'Gadag', 'Hospet', 'Bagalkot'
];
const CATEGORIES = ['water', 'roads', 'electricity', 'sanitation', 'parks', 'other'];
const EMPTY = { title: '', description: '', state: 'Karnataka', district: '', city: '', lat: '', lng: '' };

function ComplaintForm({ onSuccess, onUpvoted }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(EMPTY);
  const [override, setOverride] = useState('');
  const [image, setImage] = useState(null);
  const fileInput = useRef(null);
  const [preview, setPreview] = useState('');
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [voting, setVoting] = useState('');
  const [error, setError] = useState('');
  const [locationError, setLocationError] = useState('');
  const { title, description, city, lat, lng } = form;
  const draft = useMemo(() => description.trim() ? { title, description, city } : null, [title, description, city]);
  const search = useMemo(() => draft?.city ? { ...draft, lat, lng } : null, [draft, lat, lng]);
  const photo = useMemo(() => {
    if (!image) return null;
    const data = new FormData();
    data.append('image', image);
    return data;
  }, [image]);

  const routing = usePreview('/api/ai/classify', draft);
  const similar = usePreview('/api/complaints/similar', search);
  const vision = usePreview('/api/ai/analyze-image', photo, 0);
  const matches = similar.data?.matches || [];
  const category = override || routing.data?.category;
  const analysis = vision.data;
  const checking = routing.pending || similar.pending || vision.pending;
  const busy = saving || !!voting;

  useEffect(() => {
    if (!image) return undefined;
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const change = ({ target: { name, value } }) => {
    setError('');
    setForm(prev => ({
      ...prev, [name]: value,
      ...(name === 'city' && prev.city && prev.city !== value && { lat: '', lng: '' })
    }));
  };

  const dictate = key => text => {
    setError('');
    setForm(prev => ({ ...prev, [key]: [prev[key], text].filter(Boolean).join(' ') }));
  };

  const selectImage = e => {
    const file = e.target.files[0];
    setImage(null);
    if (!file) return;
    setError('');
    const tooLarge = file.size > 5 * 1024 * 1024;
    if (tooLarge || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      e.target.value = '';
      setError(tooLarge ? 'form.imageTooLarge' : 'form.invalidImage');
      return;
    }
    setImage(file);
  };

  const detectLocation = () => {
    if (!navigator.geolocation) return setLocationError('form.geolocationUnsupported');
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const position = { lat: coords.latitude.toFixed(6), lng: coords.longitude.toFixed(6) };
      setForm(prev => ({ ...prev, ...position }));
      try {
        const query = new URLSearchParams({ format: 'json', lat: position.lat, lon: position.lng,
          zoom: 10, addressdetails: 1, 'accept-language': 'en' });
        const response = await fetch('https://nominatim.openstreetmap.org/reverse?' + query, {
          signal: AbortSignal.timeout(8000)
        });
        const { address } = await response.json();
        const place = address.city || address.town || address.village || '';
        const aliases = { Bengaluru: 'Bangalore', Mysuru: 'Mysore', Mangaluru: 'Mangalore', Hubballi: 'Hubli' };
        const detected = CITIES.find(c => c.toLowerCase() === (aliases[place] || place).toLowerCase());
        setForm(prev => ({ ...prev, state: address.state || prev.state,
          district: address.state_district || address.county || prev.district, city: detected || prev.city }));
        if (!detected) setLocationError('form.geocodeFailed');
      } catch {
        setLocationError('form.geocodeFailed');
      } finally {
        setLocating(false);
      }
    }, () => {
      setLocationError('form.geolocationDenied');
      setLocating(false);
    }, { enableHighAccuracy: true, timeout: 10000 });
  };

  const upvoteInstead = async id => {
    setVoting(id);
    setError('');
    try {
      await API.put('/api/complaints/' + id + '/upvote');
      onUpvoted(id);
    } catch {
      setError('duplicates.failed');
    } finally {
      setVoting('');
    }
  };

  const submit = async e => {
    e.preventDefault();
    if (busy || checking || locating || vision.status === 400) return;
    if (![description, form.state, form.district, city].every(value => value.trim())) return setError('form.required');
    setSaving(true);
    setError('');
    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    if (override) data.append('category', override);
    if (image) data.append('image', image);
    try {
      const result = await API.post('/api/complaints', data);
      onSuccess(result.data.assignedOfficeCode);
    } catch (err) {
      setError(err.response?.status === 429 ? 'form.rateLimit' : 'form.failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="complaint-form" onSubmit={submit}>
      <fieldset disabled={busy}>
        <div>
          <div className="field-heading">
            <label htmlFor="description">{t('form.description')} *</label>
            <VoiceInput field={t('form.description')} onText={dictate('description')} disabled={busy} />
          </div>
          <textarea required rows={4} id="description" name="description" value={description}
            placeholder={t('form.descriptionPlaceholder')} onChange={change} />
          <small>{t('form.aiNotice')}</small>
        </div>
        <div>
          <div className="field-heading">
            <label htmlFor="title">{t('form.title')} ({t('form.optional')})</label>
            <VoiceInput field={t('form.title')} onText={dictate('title')} disabled={busy} />
          </div>
          <input id="title" name="title" value={title} onChange={change} placeholder={t('form.titlePlaceholder')} />
        </div>

        <section className="form-panel" aria-live="polite">
          <div className="field-heading">
            <strong>{t('routing.department')}</strong>
            {routing.data && <small>{t('stats.severity')} · {t('severity.' + routing.data.severity)}</small>}
          </div>
          {category && <div className="route-name">{t('category.' + category)}
            {!override && routing.data && <span> · {routing.data.assignedOfficeCode || routing.data.department}</span>}
          </div>}
          <small>{override ? t('routing.manual') : routing.pending ? t('routing.checking') :
            routing.failed ? t('routing.failed') : routing.data ? t('routing.' + routing.data.source) : t('routing.hint')}</small>
          <details>
            <summary>{t('routing.change')}</summary>
            <div className="category-options">
              {['', ...CATEGORIES].map(value => (
                <button type="button" key={value} onClick={() => setOverride(value)} aria-pressed={value === override}>
                  {value ? t('category.' + value) : t('routing.auto')}
                </button>
              ))}
            </div>
          </details>
        </section>

        <div>
          <div className="field-heading">
            <strong>{t('form.location')}</strong>
            <button type="button" onClick={detectLocation} disabled={locating}>
              {t(locating ? 'form.detecting' : 'form.detect')}
            </button>
          </div>
          {lat && <small>{lat}, {lng} <button type="button" onClick={() => setForm({ ...form, lat: '', lng: '' })}>
            {t('form.removeLocation')}</button></small>}
          {locationError && <small role="status">{t(locationError)}</small>}
          <div className="location-fields">
            {['state', 'district'].map(key => (
              <label key={key}>{t('form.' + key)} *
                <input required name={key} value={form[key]} onChange={change} />
              </label>
            ))}
            <label>{t('form.city')} *
              <select required name="city" value={city} onChange={change}>
                <option value="">{t('form.selectCity')}</option>
                {CITIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="image">{t('form.image')} ({t('form.optional')}) · JPEG, PNG, WebP · 5 MB</label>
          <input id="image" ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={selectImage} />
          {image && <div className="form-panel photo-check" aria-live="polite">
            {preview && <img src={preview} alt={image.name} />}
            <div>
              {vision.pending && <p>{t('photo.checking')}</p>}
              {vision.failed && <p role="alert">{t(vision.status === 400 ? 'form.invalidImage' : 'photo.unavailable')}</p>}
              {analysis && (!analysis.isCivicIssue ? <p>{t('photo.unclear')}</p> : <>
                <strong>{t('photo.shows', { label: analysis.label, category: t('category.' + analysis.category) })}</strong>
                {category && (category === analysis.category ? <p>{t('photo.match')}</p> :
                  <p>{t('photo.mismatch')} <button type="button" onClick={() => setOverride(analysis.category)}>
                    {t('photo.switch', { category: t('category.' + analysis.category) })}
                  </button></p>)}
              </>)}
              <button type="button" onClick={() => { fileInput.current.value = ''; setImage(null); }}>{t('form.removeImage')}</button>
            </div>
          </div>}
        </div>

        <div aria-live="polite">
          {similar.pending && <small>{t('duplicates.checking')}</small>}
          {similar.failed && <small>{t('duplicates.unavailable')}</small>}
          {matches.length > 0 && <section className="form-panel similar-reports">
            <strong>{t('duplicates.title')}</strong>
            <p>{t('duplicates.help')}</p>
            {matches.map(match => <article key={match._id}>
              <strong>{match.title}</strong>
              {match.description !== match.title && <p>{match.description}</p>}
              <small>{t('status.' + match.status)} · {match.distanceMeters == null ? t('duplicates.city', { city: match.city }) :
                t('duplicates.distance', { meters: match.distanceMeters })} · ▲ {match.upvoteCount}</small>
              <button type="button" disabled={match.hasUpvoted} onClick={() => upvoteInstead(match._id)}>
                {voting === match._id ? t('common.loading') : t(match.hasUpvoted ? 'duplicates.already' : 'duplicates.upvote')}
              </button>
            </article>)}
          </section>}
        </div>

        {error && <p role="alert">{t(error)}</p>}
        <button className="submit-report" type="submit" disabled={busy || locating || checking || vision.status === 400}>
          {t(saving ? 'form.submitting' : checking ? 'form.checking' : matches.length ? 'duplicates.separate' : 'form.submit')}
        </button>
      </fieldset>
    </form>
  );
}

export default ComplaintForm;
