import { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Plus,
  Star,
  Check,
  Clock,
  DollarSign,
  Upload,
  ShieldCheck,
  MapPin,
  Phone,
  FileText,
  Sparkles,
  User,
} from 'lucide-react';
import type { IOpeningHour, ProviderItem } from '../types';
import { adminApi } from '../api/adminApi';

const POPULAR_FACILITIES = [
  'Cardio Equipment',
  'Free Weights',
  'CrossFit Zone',
  'Personal Training',
  'Locker Rooms',
  'Showers',
  'Steam & Sauna',
  'Air Conditioning',
  'Wi-Fi',
  'Parking',
  'Yoga Studio',
  'Juice Bar & Café',
];

const DEFAULT_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const PHOTO_PRESETS = [
  {
    name: 'Cardio Deck',
    url: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80',
  },
  {
    name: 'Strength & Weights',
    url: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1200&q=80',
  },
  {
    name: 'CrossFit Floor',
    url: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1200&q=80',
  },
  {
    name: 'Lockers & Spa',
    url: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=1200&q=80',
  },
];

const DESCRIPTION_TEMPLATES = [
  '{{gym_name}} is a premier fitness center in {{area}}, {{city}}, featuring world-class resistance machinery, certified trainers, and spacious cardio zones designed for peak athletic performance.',
  'Welcome to {{gym_name}} in {{area}}, {{city}}! Experience our modern workout facility with top-tier strength equipment, personalized training programs, and a welcoming community for all fitness levels.',
  'Achieve your fitness goals at {{gym_name}}, located in the heart of {{area}}, {{city}}. Equipped with Olympic free weights, functional training turf, and premium amenities for your ultimate workout session.',
  'Discover the ultimate fitness destination at {{gym_name}}, {{city}}. Offering state-of-the-art cardiovascular decks, dynamic group classes, and steam sauna facilities in {{area}}.',
];

const interpolateDescription = (
  template: string,
  name: string,
  addr: string,
  cityName: string
): string => {
  if (!template) return '';
  const gym = name.trim() || 'our fitness club';
  const area = addr.trim() || 'your neighborhood';
  const city = cityName.trim() || 'your city';

  return template
    .replace(/\{\{\s*gym_name\s*\}\}/gi, gym)
    .replace(/\{\{\s*area\s*\}\}/gi, area)
    .replace(/\{\{\s*city\s*\}\}/gi, city);
};

export default function CreateGym() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const passedProviderId = searchParams.get('providerId') || '';
  const passedProviderName = searchParams.get('providerName') || '';

  const [providers, setProviders] = useState<ProviderItem[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState<string>(passedProviderId);
  const [selectedProvider, setSelectedProvider] = useState<ProviderItem | null>(null);

  // Form State
  const [gymName, setGymName] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [city, setCity] = useState<string>('Kochi');
  const [gymType, setGymType] = useState<string>('Unisex');
  const [status, setStatus] = useState<'Live' | 'Draft'>('Live');
  const [dayPassPrice, setDayPassPrice] = useState<string>('150');
  const [monthlyPrice, setMonthlyPrice] = useState<string>('1999');
  const [threeMonthPrice, setThreeMonthPrice] = useState<string>('4999');

  const [latitude, setLatitude] = useState<string>('9.9312');
  const [longitude, setLongitude] = useState<string>('76.2673');

  // Description & Template
  const [templateIndex, setTemplateIndex] = useState<number>(0);
  const [description, setDescription] = useState<string>('');
  const [isDescriptionEdited, setIsDescriptionEdited] = useState<boolean>(false);

  // Facilities
  const [facilities, setFacilities] = useState<string[]>([
    'Air Conditioning',
    'Free Weights',
    'Cardio Equipment',
    'Locker Rooms',
    'Wi-Fi',
  ]);
  const [customFacility, setCustomFacility] = useState<string>('');

  // Operating Hours
  const [openingHours, setOpeningHours] = useState<IOpeningHour[]>(
    DEFAULT_DAYS.map((day) => ({
      day,
      open: '06:00 AM',
      close: '10:00 PM',
      isClosed: day === 'Sunday',
    }))
  );

  // Photos
  const [photos, setPhotos] = useState<string[]>([
    PHOTO_PRESETS[0].url,
    PHOTO_PRESETS[1].url,
  ]);
  const [newPhotoUrl, setNewPhotoUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // Submitting
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Load providers for attribution
  useEffect(() => {
    adminApi.getProviders().then((res) => {
      const list = Array.isArray(res) ? res : (res as any)?.providers || [];
      setProviders(list);

      if (passedProviderId) {
        const found = list.find(
          (p) =>
            p.id === passedProviderId ||
            p._id === passedProviderId ||
            p.providerId === passedProviderId
        );
        if (found) {
          setSelectedProvider(found);
          setSelectedProviderId(found.id || found._id || '');
          if (found.phone) setPhoneNumber(found.phone);
        }
      } else if (list.length > 0) {
        setSelectedProvider(list[0]);
        setSelectedProviderId(list[0].id || list[0]._id || '');
        if (list[0].phone) setPhoneNumber(list[0].phone);
      }
    });
  }, [passedProviderId]);

  // When provider selection changes
  useEffect(() => {
    if (selectedProviderId && providers.length > 0) {
      const found = providers.find(
        (p) => p.id === selectedProviderId || p._id === selectedProviderId
      );
      if (found) {
        setSelectedProvider(found);
      }
    }
  }, [selectedProviderId, providers]);

  // Interpolate initial description
  useEffect(() => {
    if (!isDescriptionEdited) {
      setDescription(
        interpolateDescription(
          DESCRIPTION_TEMPLATES[templateIndex] || DESCRIPTION_TEMPLATES[0],
          gymName,
          address,
          city
        )
      );
    }
  }, [gymName, address, city, templateIndex, isDescriptionEdited]);

  const handleNextTemplate = () => {
    const nextIdx = (templateIndex + 1) % DESCRIPTION_TEMPLATES.length;
    setTemplateIndex(nextIdx);
    setIsDescriptionEdited(false);
    setDescription(
      interpolateDescription(
        DESCRIPTION_TEMPLATES[nextIdx],
        gymName,
        address,
        city
      )
    );
  };

  const toggleFacility = (facility: string) => {
    setFacilities((prev) =>
      prev.includes(facility)
        ? prev.filter((f) => f !== facility)
        : [...prev, facility]
    );
  };

  const handleAddCustomFacility = () => {
    const trimmed = customFacility.trim();
    if (!trimmed) return;
    if (!facilities.includes(trimmed)) {
      setFacilities((prev) => [...prev, trimmed]);
    }
    setCustomFacility('');
  };

  const togglePhotoPreset = (url: string) => {
    if (photos.includes(url)) {
      setPhotos((prev) => prev.filter((p) => p !== url));
    } else {
      setPhotos((prev) => [...prev, url]);
    }
  };

  const handleAddPhotoUrl = () => {
    const trimmed = newPhotoUrl.trim();
    if (!trimmed) return;
    if (photos.includes(trimmed)) return;
    setPhotos((prev) => [...prev, trimmed]);
    setNewPhotoUrl('');
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMakeCover = (index: number) => {
    if (index === 0) return;
    setPhotos((prev) => {
      const target = prev[index];
      const rest = prev.filter((_, i) => i !== index);
      return [target, ...rest];
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const readPromises = Array.from(files).map((file) => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          resolve(event.target?.result as string);
        };
        reader.readAsDataURL(file);
      });
    });

    Promise.all(readPromises).then((results) => {
      setPhotos((prev) => [...prev, ...results]);
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    });
  };

  const handleHourChange = (
    index: number,
    field: keyof IOpeningHour,
    val: any
  ) => {
    setOpeningHours((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  const handleApplyWeekdays = () => {
    setOpeningHours((prev) =>
      prev.map((h) => {
        if (h.day === 'Saturday' || h.day === 'Sunday') return h;
        return { ...h, open: '06:00 AM', close: '10:00 PM', isClosed: false };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!gymName.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a valid gym name.' });
      return;
    }
    if (!address.trim()) {
      setFeedback({ type: 'error', text: 'Please enter the street address.' });
      return;
    }
    if (!dayPassPrice || Number(dayPassPrice) <= 0) {
      setFeedback({ type: 'error', text: 'Please enter a valid day pass price.' });
      return;
    }

    const providerToUse = selectedProvider || {
      id: selectedProviderId,
      name: passedProviderName || 'Provider',
      email: 'provider@gymon.in',
      phone: phoneNumber,
    };

    try {
      setIsSubmitting(true);
      const created = await adminApi.createGym({
        gymName: gymName.trim(),
        city: city.trim(),
        address: address.trim(),
        phoneNumber: phoneNumber.trim() || providerToUse.phone,
        gymType,
        dayPassPrice: Number(dayPassPrice) || 150,
        monthlyMembershipPrice: Number(monthlyPrice) || 1999,
        threeMonthMembershipPrice: Number(threeMonthPrice) || 4999,
        status: status === 'Live' ? 'Live' : 'Draft',
        isApproved: status === 'Live',
        isActive: status === 'Live',
        description: description.trim(),
        facilities,
        photos: photos.length > 0 ? photos : [PHOTO_PRESETS[0].url],
        openingHours,
        gpsLocation: {
          latitude: parseFloat(latitude) || 9.9312,
          longitude: parseFloat(longitude) || 76.2673,
        },
        providerId: providerToUse.id || (providerToUse as any)._id,
        providerName: providerToUse.name,
        providerEmail: providerToUse.email,
        providerPhone: providerToUse.phone,
      });

      adminApi.addActivityLog(
        'Created Gym',
        `Registered gym ${created.gymName} under provider ${providerToUse.name}`
      );

      setFeedback({
        type: 'success',
        text: `Gym "${created.gymName}" created successfully under ${providerToUse.name}! Redirecting...`,
      });

      setTimeout(() => {
        if (passedProviderId) {
          navigate(`/providers/${passedProviderId}`);
        } else {
          navigate('/gyms');
        }
      }, 1200);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to create gym facility.',
      });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 font-sans">
      {/* 1. TOP BREADCRUMB & HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (passedProviderId) {
                navigate(`/providers/${passedProviderId}`);
              } else {
                navigate('/gyms');
              }
            }}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer shadow-xs shrink-0"
            title="Return to Previous Page"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center space-x-2 text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase tracking-wider truncate">
              <span>{passedProviderName ? `Provider: ${passedProviderName}` : 'Gyms'}</span>
              <span>/</span>
              <span className="text-slate-700 truncate">Create New Gym</span>
            </div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center space-x-2 truncate">
              <span className="truncate">Register New Fitness Center</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6F9F2] text-[#00A389] shrink-0">
                New Listing
              </span>
            </h1>
          </div>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              if (passedProviderId) {
                navigate(`/providers/${passedProviderId}`);
              } else {
                navigate('/gyms');
              }
            }}
            className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>

      {/* Global Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center space-x-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-700 font-bold p-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Admin Verification Notice */}
      <div className="bg-amber-50/90 border border-amber-200/90 rounded-2xl p-4 flex items-start space-x-3 text-xs text-amber-900 shadow-2xs">
        <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold text-amber-900">Admin Registration Mode</p>
          <p className="text-amber-800 leading-relaxed text-xs">
            Adding a verified fitness center under{' '}
            <strong className="text-amber-950 font-bold">
              {selectedProvider?.name || passedProviderName || 'Selected Provider'}
            </strong>
            . Facilities saved as &quot;Live&quot; are instantly discoverable by customers on the GYMON platform.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ============================================================== */}
        {/* SECTION 1: BASIC DETAILS & PRICING                             */}
        {/* ============================================================== */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          {/* Card Header Bar */}
          <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-gradient-to-r from-white via-white to-slate-50/60">
            <div className="flex items-center space-x-3.5">
              <div className="h-10 w-10 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-sm font-bold text-slate-900">1. Basic Information & Pricing</h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                    Step 1
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  Provide primary identification, location, membership rates, and public status.
                </p>
              </div>
            </div>

            {/* Status Selector */}
            <div className="flex items-center space-x-2 self-start sm:self-auto">
              <span className="text-xs font-bold text-slate-500">Listing Status:</span>
              <div className="inline-flex p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setStatus('Live')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    status === 'Live'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Live (Active)
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('Draft')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    status === 'Draft'
                      ? 'bg-white text-amber-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Draft (Offline)
                </button>
              </div>
            </div>
          </div>

          {/* Form Body */}
          <div className="p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">
            {/* Provider Selection */}
            <div className="p-4 bg-slate-50 border border-slate-200/90 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="h-9 w-9 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs shrink-0">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    Operating Provider
                  </span>
                  <span className="font-black text-slate-900 text-sm">
                    {selectedProvider?.name || passedProviderName || 'Select Provider'}
                  </span>
                  {selectedProvider?.providerId && (
                    <span className="ml-2 font-mono text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      {selectedProvider.providerId}
                    </span>
                  )}
                </div>
              </div>

              {!passedProviderId && providers.length > 0 && (
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-slate-500 font-semibold">Change:</span>
                  <select
                    value={selectedProviderId}
                    onChange={(e) => setSelectedProviderId(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#00A389]"
                  >
                    {providers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.providerId || 'Provider'})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Grid 1: Name, Phone, City, Address */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Gym / Center Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Building2 className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={gymName}
                    onChange={(e) => setGymName(e.target.value)}
                    placeholder="e.g. Iron Forge Elite Fitness"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A389]/20 focus:border-[#00A389]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Contact Phone <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A389]/20 focus:border-[#00A389]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  City <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" />
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A389]/20 focus:border-[#00A389]"
                  >
                    <option value="Kochi">Kochi</option>
                    <option value="Bangalore">Bangalore</option>
                    <option value="Thrissur">Thrissur</option>
                    <option value="Calicut">Calicut</option>
                    <option value="Trivandrum">Trivandrum</option>
                    <option value="Mumbai">Mumbai</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-3 space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Physical Street Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. 104, 12th Main Road, 4th Block, Koramangala"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A389]/20 focus:border-[#00A389]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Facility Type
                </label>
                <select
                  value={gymType}
                  onChange={(e) => setGymType(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A389]/20 focus:border-[#00A389]"
                >
                  <option value="Unisex">Unisex</option>
                  <option value="Men Only">Men Only</option>
                  <option value="Women Only">Women Only</option>
                  <option value="CrossFit">CrossFit & Functional</option>
                </select>
              </div>
            </div>

            {/* Pricing Section (Day Pass, 1 Month, 3 Months) */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <label className="text-xs font-bold text-slate-900 flex items-center space-x-1.5">
                  <DollarSign className="h-4 w-4 text-[#00A389]" />
                  <span>Pricing Plans (₹ INR)</span>
                </label>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDayPassPrice('150');
                      setMonthlyPrice('1999');
                      setThreeMonthPrice('4999');
                    }}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100/80 border border-teal-200 text-[#00A389] text-[11px] font-bold transition-all cursor-pointer shadow-2xs"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Apply Standard Rates</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Day Pass */}
                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Day Pass Price</span>
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                      Required
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      required
                      min="0"
                      step="1"
                      value={dayPassPrice}
                      onChange={(e) => setDayPassPrice(e.target.value)}
                      placeholder="150"
                      className="w-full pl-7 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00A389]/20 focus:border-[#00A389]"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">Single entry walk-in rate.</p>
                </div>

                {/* 1 Month Membership */}
                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">1 Month Price</span>
                    <span className="text-[10px] font-medium text-slate-400">Monthly</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={monthlyPrice}
                      onChange={(e) => setMonthlyPrice(e.target.value)}
                      placeholder="1999"
                      className="w-full pl-7 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00A389]/20 focus:border-[#00A389]"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">Regular 1-month plan.</p>
                </div>

                {/* 3 Months Membership */}
                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">3 Months Price</span>
                    <span className="text-[10px] font-bold text-teal-600 bg-teal-50 px-2 py-0.5 rounded">
                      Quarterly
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={threeMonthPrice}
                      onChange={(e) => setThreeMonthPrice(e.target.value)}
                      placeholder="4999"
                      className="w-full pl-7 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00A389]/20 focus:border-[#00A389]"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">3-month discounted bundle.</p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-900 flex items-center space-x-1.5">
                  <FileText className="h-4 w-4 text-[#00A389]" />
                  <span>Gym Description & About Us</span>
                </label>
                <button
                  type="button"
                  onClick={handleNextTemplate}
                  className="inline-flex items-center space-x-1 text-[11px] font-semibold text-[#00A389] hover:text-[#008770] transition-colors px-2.5 py-1 rounded-lg hover:bg-[#00A389]/10 cursor-pointer"
                  title="Generate another template"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Suggest Another Template</span>
                </button>
              </div>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setIsDescriptionEdited(true);
                }}
                placeholder="Highlight state-of-the-art machinery, specialized training zones, certified coaches, and member atmosphere..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A389]/20 focus:border-[#00A389] leading-relaxed transition-all"
              />
              <p className="text-[11px] text-slate-400">
                ✨ Pre-filled with an intelligent template personalized to the gym name and location. You can freely edit or cycle templates.
              </p>
            </div>

            {/* Facilities Chips */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-900">
                  Facilities & Amenities ({facilities.length} selected)
                </label>
                <span className="text-[11px] text-slate-400">Click to toggle amenities</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {POPULAR_FACILITIES.map((facility) => {
                  const isSelected = facilities.includes(facility);
                  return (
                    <button
                      key={facility}
                      type="button"
                      onClick={() => toggleFacility(facility)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#00A389] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {isSelected ? (
                        <Check className="h-3 w-3 stroke-[3]" />
                      ) : (
                        <Plus className="h-3 w-3 text-slate-400" />
                      )}
                      <span>{facility}</span>
                    </button>
                  );
                })}
              </div>

              {/* Add Custom Facility */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <input
                  type="text"
                  value={customFacility}
                  onChange={(e) => setCustomFacility(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomFacility();
                    }
                  }}
                  placeholder="Add custom facility (e.g. Olympic Lifting Platform)"
                  className="flex-1 sm:max-w-xs px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#00A389]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomFacility}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer text-center"
                >
                  Add Custom
                </button>
              </div>
            </div>

            {/* Operating Schedule */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-900 flex items-center space-x-1.5">
                    <Clock className="h-4 w-4 text-[#00A389]" />
                    <span>Operating Hours & Schedule</span>
                  </label>
                  <p className="text-[11px] text-slate-400">
                    Set weekly facility timings for customer check-ins and day pass bookings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleApplyWeekdays}
                  className="text-xs font-bold text-[#00A389] hover:underline cursor-pointer"
                >
                  Set Weekdays 06:00 AM - 10:00 PM
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {openingHours.map((hour, idx) => (
                  <div
                    key={hour.day}
                    className={`p-2.5 rounded-xl border text-xs flex items-center justify-between ${
                      hour.isClosed
                        ? 'bg-slate-50 border-slate-200 text-slate-400'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    <span className="font-bold w-24 shrink-0">{hour.day}</span>
                    {hour.isClosed ? (
                      <span className="text-[11px] font-semibold text-rose-500">
                        Closed
                      </span>
                    ) : (
                      <div className="flex items-center space-x-1 font-mono text-[11px]">
                        <input
                          type="text"
                          value={hour.open}
                          onChange={(e) =>
                            handleHourChange(idx, 'open', e.target.value)
                          }
                          className="w-16 px-1.5 py-0.5 rounded border border-slate-200 text-center"
                        />
                        <span>-</span>
                        <input
                          type="text"
                          value={hour.close}
                          onChange={(e) =>
                            handleHourChange(idx, 'close', e.target.value)
                          }
                          className="w-16 px-1.5 py-0.5 rounded border border-slate-200 text-center"
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleHourChange(idx, 'isClosed', !hour.isClosed)
                      }
                      className="ml-2 text-[10px] font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                    >
                      {hour.isClosed ? 'Open' : 'Close'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* SECTION 2: PHOTOS & MEDIA (PRESETS & UPLOAD)                   */}
        {/* ============================================================== */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-gradient-to-r from-white via-white to-slate-50/60">
            <div className="flex items-center space-x-3.5">
              <div className="h-10 w-10 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center shrink-0">
                <ImageIcon className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-sm font-bold text-slate-900">2. Photos & Media Showcase</h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                    Step 2
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  Add gym photos to showcase equipment, facilities, and studios. The first photo is your primary cover.
                </p>
              </div>
            </div>

            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full self-start sm:self-auto">
              {photos.length} Photos Selected
            </span>
          </div>

          <div className="p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">
            {/* Quick Showcase Photo Presets */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">
                  Quick Showcase Photo Presets
                </label>
                <span className="text-[11px] text-slate-400">
                  Click preset to toggle in gallery
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {PHOTO_PRESETS.map((preset) => {
                  const isSelected = photos.includes(preset.url);
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => togglePhotoPreset(preset.url)}
                      className={`relative rounded-xl overflow-hidden aspect-video border text-left group transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#00A389] ring-2 ring-[#00A389]/40 shadow-md'
                          : 'border-slate-200 hover:border-slate-300 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-between p-2">
                        <div className="flex justify-end">
                          {isSelected && (
                            <div className="h-4 w-4 rounded-full bg-[#00A389] text-white flex items-center justify-center shadow-xs">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </div>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-white leading-tight drop-shadow-xs">
                          {preset.name}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Direct Upload Dropzone */}
            <div className="p-6 border-2 border-dashed border-teal-200 rounded-2xl bg-teal-50/30 hover:bg-teal-50/60 transition-colors flex flex-col items-center justify-center text-center space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileUpload}
                className="hidden"
                id="admin-gym-upload"
              />
              <div className="h-12 w-12 rounded-2xl bg-[#00A389]/10 text-[#00A389] flex items-center justify-center">
                {isUploading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-[#00A389]" />
                ) : (
                  <Upload className="h-6 w-6" />
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  {isUploading
                    ? 'Processing images...'
                    : 'Upload photos directly from your device'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  High-speed upload (PNG, JPG, WEBP up to 10MB each)
                </p>
              </div>

              <label
                htmlFor="admin-gym-upload"
                className={`px-5 py-2.5 bg-[#00A389] hover:bg-[#00917a] text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center space-x-2 cursor-pointer ${
                  isUploading ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <Upload className="h-4 w-4" />
                <span>{isUploading ? 'Processing...' : 'Choose Photos to Upload'}</span>
              </label>
            </div>

            {/* Direct Photo URL Input */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Or Add Direct Photo URL
              </label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  type="url"
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPhotoUrl();
                    }
                  }}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A389]/20 focus:border-[#00A389]"
                />
                <button
                  type="button"
                  onClick={handleAddPhotoUrl}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center space-x-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add URL</span>
                </button>
              </div>
            </div>

            {/* Photos Preview Grid */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Gallery Showcase ({photos.length})
                </span>
                <span className="text-[11px] text-slate-400">
                  The first photo is the primary listing thumbnail
                </span>
              </div>

              {photos.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-slate-200 rounded-2xl space-y-1">
                  <ImageIcon className="h-8 w-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-600">No photos uploaded yet</p>
                  <p className="text-[11px] text-slate-400">
                    Upload gym equipment, facility and studio pictures above.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {photos.map((url, idx) => {
                    const isCover = idx === 0;
                    return (
                      <div
                        key={idx}
                        className={`group relative rounded-2xl overflow-hidden border bg-slate-900 aspect-video flex flex-col justify-between transition-all ${
                          isCover
                            ? 'border-[#00A389] ring-2 ring-[#00A389]/30 shadow-md'
                            : 'border-slate-200 hover:shadow-md'
                        }`}
                      >
                        <img
                          src={url}
                          alt={`Gym Photo ${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />

                        {/* Cover / Remove Controls */}
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between">
                          {isCover ? (
                            <span className="px-2 py-0.5 rounded-full bg-[#00A389] text-white text-[10px] font-bold flex items-center space-x-1 shadow-md">
                              <Star className="h-3 w-3 fill-white" />
                              <span>Cover</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleMakeCover(idx)}
                              className="px-2 py-0.5 rounded-full bg-black/60 hover:bg-black/80 text-white text-[10px] font-bold backdrop-blur-xs transition-colors cursor-pointer"
                            >
                              Make Cover
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            className="p-1.5 rounded-full bg-black/60 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                            title="Remove photo"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/60 text-white text-[9px] font-mono">
                          #{idx + 1}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* BOTTOM ACTION BAR                                              */}
        {/* ============================================================== */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3.5 sm:gap-4">
          <div className="flex items-center space-x-2 text-slate-500 text-xs w-full sm:w-auto">
            <ShieldCheck className="h-4 w-4 text-[#00A389] shrink-0" />
            <span className="truncate">
              Status:{' '}
              <strong className="text-slate-900">
                {status === 'Live' ? 'Live on GYMON' : 'Draft Mode'}
              </strong>
            </span>
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                if (passedProviderId) {
                  navigate(`/providers/${passedProviderId}`);
                } else {
                  navigate('/gyms');
                }
              }}
              className="flex-1 sm:flex-initial px-5 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="flex-1 sm:flex-initial px-6 sm:px-8 py-2.5 bg-gradient-to-r from-[#00A389] to-[#00C49F] hover:opacity-95 text-white text-xs font-bold rounded-xl shadow-md shadow-[#00A389]/20 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  <span>Registering Gym Facility...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-white" />
                  <span>Submit Gym for Approval</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
