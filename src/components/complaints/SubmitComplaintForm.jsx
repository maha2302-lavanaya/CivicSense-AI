import { useState, useRef } from 'react';
import {
  Sparkles,
  UploadCloud,
  X,
  MapPin,
  CheckCircle2,
  Send,
  Crosshair,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CATEGORIES, INDIAN_CITIES, INDIAN_STATES } from '../../utils/constants.js';
import { PriorityBadge } from '../ui/Badge.jsx';
import AiBadge from '../ui/AiBadge.jsx';
import DuplicateWarning from './DuplicateWarning.jsx';

export default function SubmitComplaintForm({ onSuccess }) {
  const { user } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);

  const defaultCity =
    INDIAN_CITIES.find((c) => c.city.toLowerCase() === (user?.city || '').toLowerCase()) ||
    INDIAN_CITIES[0];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState(defaultCity.city);
  const [state, setState] = useState(defaultCity.state);
  const [locality, setLocality] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [lat, setLat] = useState(String(defaultCity.lat));
  const [lng, setLng] = useState(String(defaultCity.lng));
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [aiPreview, setAiPreview] = useState(null);
  const [duplicates, setDuplicates] = useState([]);
  const [selectedDuplicate, setSelectedDuplicate] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCityChange = (selectedCityName) => {
    setCity(selectedCityName);
    const match = INDIAN_CITIES.find((c) => c.city === selectedCityName);
    if (match) {
      setState(match.state);
      setLat(String(match.lat));
      setLng(String(match.lng));
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.info('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(5));
        setLng(pos.coords.longitude.toFixed(5));
        toast.success('GPS coordinates captured!');
      },
      () => {
        toast.info('Could not retrieve GPS location. Please choose city manually.');
      }
    );
  };

  const addFiles = (incoming) => {
    const valid = Array.from(incoming).filter((f) => {
      if (!f.type.startsWith('image/')) {
        toast.error(`${f.name} is not an image file.`);
        return false;
      }
      if (f.size > 5 * 1024 * 1024) {
        toast.error(`${f.name} exceeds the 5 MB limit.`);
        return false;
      }
      return true;
    });
    setFiles((prev) => {
      const merged = [...prev, ...valid].slice(0, 4);
      if (prev.length + valid.length > 4) toast.info('Maximum 4 images per complaint.');
      return merged;
    });
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAnalyze = async () => {
    if (title.trim().length < 4 && description.trim().length < 12) {
      setError('Please enter a brief title and description first so AI can analyze it.');
      return;
    }
    setError('');
    setAnalyzing(true);
    try {
      const res = await api.analyzeDraft({
        title,
        description,
        category,
        city,
        state,
        locality,
        latitude: lat ? Number(lat) : null,
        longitude: lng ? Number(lng) : null,
      });
      setAiPreview(res.analysis);
      setDuplicates(res.duplicates || []);
      if (!category && res.analysis?.suggestedCategory) {
        setCategory(res.analysis.suggestedCategory);
      }
      toast.success(`Analyzed via ${res.analysis.aiMeta.modeLabel}`);
    } catch (err) {
      setError(err.message || 'AI analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 5) {
      setError('Please provide a clear title (at least 5 characters).');
      return;
    }
    if (description.trim().length < 15) {
      setError('Please describe the issue in at least 15 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('description', description.trim());
      if (category) fd.append('category', category);
      fd.append('state', state.trim());
      fd.append('city', city.trim());
      fd.append('locality', locality.trim());
      fd.append('address', address.trim());
      fd.append('pincode', pincode.trim());
      if (lat) fd.append('latitude', lat);
      if (lng) fd.append('longitude', lng);
      if (selectedDuplicate?.id) {
        fd.append('duplicateOfId', String(selectedDuplicate.id));
        fd.append('duplicateScore', String(selectedDuplicate.similarity || 75));
      }
      files.forEach((file) => fd.append('images', file));

      const res = await api.createComplaint(fd);
      toast.success(`Complaint ${res.complaint.ticketCode} submitted!`);
      onSuccess?.(res);
    } catch (err) {
      setError(err.message || 'Submission failed. Please check all fields.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Main Form */}
      <form onSubmit={handleSubmit} className="xl:col-span-2 cs-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div>
            <h2 className="text-base font-bold text-white">Submit Civic Issue Report</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Provide clear location & description — AI auto-classifies priority and checks duplicates.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing}
            className="cs-btn-secondary text-xs py-2 px-3.5 border-teal-400/35 text-teal-200 hover:bg-teal-500/15"
          >
            <Sparkles className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`} />
            {analyzing ? 'Analyzing...' : 'Analyze with AI'}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 flex items-center gap-2.5 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="cs-label">Issue Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Deep potholes and open manhole near Indiranagar metro gate"
            className="cs-input"
          />
        </div>

        <div>
          <label className="cs-label">Detailed Description *</label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened, how long it has persisted, nearby landmarks (school, hospital, junction), and safety risks..."
            className="cs-input resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="cs-label">
              Category <span className="normal-case font-normal text-slate-500">(optional — AI can detect)</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="cs-select"
            >
              <option value="">Auto-detect with AI</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="cs-label">Locality / Ward / Landmark</label>
            <input
              type="text"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="e.g. Koramangala 4th Block"
              className="cs-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="cs-label">City *</label>
            <select
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              className="cs-select"
            >
              {INDIAN_CITIES.map((c) => (
                <option key={c.city} value={c.city}>
                  {c.city}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="cs-label">State / UT *</label>
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="cs-select"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="cs-label">PIN Code</label>
            <input
              type="text"
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
              placeholder="560034"
              className="cs-input font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="sm:col-span-2">
            <label className="cs-label">Street Address / Cross Road</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Near bus shelter, opposite City Hospital"
              className="cs-input"
            />
          </div>
          <button
            type="button"
            onClick={handleUseGps}
            className="cs-btn-secondary py-2.5 text-xs"
          >
            <Crosshair className="w-3.5 h-3.5 text-teal-400" />
            Use My GPS
          </button>
        </div>

        {/* Image Upload Dropzone */}
        <div>
          <label className="cs-label">Supporting Photos (up to 4, max 5 MB each)</label>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              addFiles(e.dataTransfer.files);
            }}
            onClick={() => fileRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
              dragActive
                ? 'border-teal-400 bg-teal-500/10'
                : 'border-slate-700/80 bg-navy-900/50 hover:border-teal-400/50 hover:bg-navy-900/80'
            }`}
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <UploadCloud className="w-8 h-8 text-teal-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-200">
              Drag & drop photos here, or <span className="text-teal-300 underline">browse</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              JPG, PNG, WebP or GIF — clear photos help field crews resolve issues faster
            </p>
          </div>

          {files.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
              {files.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="relative group rounded-xl overflow-hidden border border-slate-700/80 aspect-video bg-navy-950"
                >
                  <img
                    src={URL.createObjectURL(f)}
                    alt={f.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(idx);
                    }}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-navy-950/90 border border-slate-600 text-slate-200 hover:bg-rose-500 hover:border-rose-400 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Duplicate warning inline if found */}
        <DuplicateWarning
          matches={duplicates}
          selectedDuplicateId={selectedDuplicate?.id}
          onSelectDuplicate={setSelectedDuplicate}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <p className="text-[11px] text-slate-400 inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-teal-400" />
            Coords: <span className="font-mono text-slate-300">{lat}, {lng}</span>
          </p>
          <button type="submit" disabled={submitting} className="cs-btn-primary px-6">
            <Send className="w-4 h-4" />
            {submitting ? 'Submitting Report...' : 'Submit Civic Report'}
          </button>
        </div>
      </form>

      {/* Side AI Preview Panel */}
      <aside className="space-y-4">
        <div className="cs-card p-5 border-teal-400/20 space-y-4 sticky top-24">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-300" />
              <h3 className="text-sm font-bold text-white">AI Triage Preview</h3>
            </div>
            {aiPreview?.aiMeta && (
              <AiBadge
                provider={aiPreview.aiMeta.provider}
                modeLabel={aiPreview.aiMeta.modeLabel}
                compact
              />
            )}
          </div>

          {!aiPreview ? (
            <div className="rounded-xl bg-navy-900/70 border border-dashed border-slate-700/70 p-5 text-center space-y-2.5">
              <p className="text-xs text-slate-300 leading-relaxed">
                Click <strong className="text-teal-300">Analyze with AI</strong> to preview:
              </p>
              <ul className="text-[11px] text-slate-400 space-y-1.5 text-left mx-auto max-w-[210px]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  Auto-category & confidence
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  Explainable priority score
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  Concise ticket summary
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  Nearby duplicate detection
                </li>
              </ul>
            </div>
          ) : (
            <div className="space-y-4 animate-fade-in">
              <div className="rounded-xl bg-navy-900/80 border border-slate-800 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Suggested Category</span>
                  <span className="font-mono text-teal-300 font-semibold">
                    {aiPreview.confidence}% conf.
                  </span>
                </div>
                <p className="text-sm font-bold text-white">{aiPreview.suggestedCategory}</p>
                {category !== aiPreview.suggestedCategory && (
                  <button
                    type="button"
                    onClick={() => setCategory(aiPreview.suggestedCategory)}
                    className="text-[11px] font-semibold text-teal-300 hover:underline"
                  >
                    Apply suggested category
                  </button>
                )}
              </div>

              <div className="rounded-xl bg-navy-900/80 border border-slate-800 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Priority Level</span>
                  <PriorityBadge priority={aiPreview.priority} score={aiPreview.priorityScore} />
                </div>
                <div className="h-2 rounded-full bg-navy-950 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      aiPreview.priorityScore >= 76
                        ? 'bg-rose-500'
                        : aiPreview.priorityScore >= 56
                        ? 'bg-amber-400'
                        : 'bg-teal-400'
                    }`}
                    style={{ width: `${aiPreview.priorityScore}%` }}
                  />
                </div>
                <p className="text-[11px] text-teal-200/90 font-medium">{aiPreview.urgencyTone}</p>
                <div className="space-y-1.5 pt-1">
                  {aiPreview.priorityFactors?.map((f, i) => (
                    <div key={i} className="text-[11px] flex justify-between gap-2 text-slate-400">
                      <span className="truncate">{f.label}</span>
                      <span className="font-mono text-teal-300 shrink-0">+{f.impact}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-teal-500/[0.07] border border-teal-400/20 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-teal-300 mb-1">
                  AI Generated Summary
                </p>
                <p className="text-xs text-slate-200 leading-relaxed">{aiPreview.summary}</p>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
