import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Sparkles,
  X,
} from 'lucide-react';
import type { IOpeningHour, ProviderItem, GymItem } from '../types';
import { adminApi } from '../api/adminApi';
import { OperatingScheduleManager } from '../components/common/OperatingScheduleManager';
import { LocationPickerMap } from '../components/common/LocationPickerMap';
import { calculateNearbyAveragePrices } from '../utils/geoUtils';
import { formatProviderId } from '../utils/idUtils';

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

  const [latitude, setLatitude] = useState<string>('12.9716');
  const [longitude, setLongitude] = useState<string>('77.5946');
  const [platformGyms, setPlatformGyms] = useState<GymItem[]>([]);

  // Compute nearby 3km average prices dynamically
  const avgPrices = useMemo(() => {
    return calculateNearbyAveragePrices(platformGyms, latitude, longitude, 3);
  }, [platformGyms, latitude, longitude]);

  const handleApplyAllAverages = () => {
    if (!avgPrices) return;
    setMonthlyPrice(String(avgPrices.monthly));
    setDayPassPrice(String(avgPrices.dayPass));
    setThreeMonthPrice(String(avgPrices.threeMonth));
  };

  // Description & Template
  const [templateIndex, setTemplateIndex] = useState<number>(0);
  const [description, setDescription] = useState<string>('');
  const [gymRules, setGymRules] = useState<string>('');
  const [isDescriptionEdited, setIsDescriptionEdited] = useState<boolean>(false);

  // Master data options
  const [availableCities, setAvailableCities] = useState<string[]>([
    'Kochi', 'Bangalore', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad', 'Trivandrum', 'Calicut', 'Goa'
  ]);
  const [availableGymTypes, setAvailableGymTypes] = useState<string[]>([
    'Unisex', 'Men Only', 'Women Only', 'CrossFit & Functional', 'Powerlifting Gym', '24/7 Access Club', 'Premium Fitness Center'
  ]);
  const [popularFacilities, setPopularFacilities] = useState<string[]>(POPULAR_FACILITIES);

  // Facilities
  const [facilities, setFacilities] = useState<string[]>([
    'Cardio Equipment',
    'Free Weights',
    'Locker Rooms',
    'Air Conditioning',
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

  // Load gyms & providers & master data
  useEffect(() => {
    adminApi.getGyms().then((res) => {
      const list = Array.isArray(res) ? res : (res as any)?.gyms || [];
      setPlatformGyms(list);
    }).catch(() => {});

    Promise.all([
      adminApi.getCities(),
      adminApi.getGymTypes(),
      adminApi.getFacilities(),
    ]).then(([citiesData, typesData, facsData]) => {
      if (Array.isArray(citiesData) && citiesData.length > 0) {
        const cityNames = citiesData.filter((c) => c.status === 'Active').map((c) => c.name);
        setAvailableCities((prev) => Array.from(new Set([...cityNames, ...prev])));
      }
      if (Array.isArray(typesData) && typesData.length > 0) {
        const typeNames = typesData.filter((t) => t.status === 'Active').map((t) => t.name);
        setAvailableGymTypes((prev) => Array.from(new Set([...typeNames, ...prev])));
      }
      if (Array.isArray(facsData) && facsData.length > 0) {
        const facNames = facsData.filter((f) => f.status === 'Active').map((f) => f.name);
        setPopularFacilities((prev) => Array.from(new Set([...prev, ...facNames])));
      }
    }).catch(() => {});

    adminApi.getProviders().then((res) => {
      const list = Array.isArray(res) ? res : (res as any)?.providers || [];
      setProviders(list);

      if (passedProviderId) {
        const found = list.find(
          (p: any) =>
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

  const submitWithStatus = async (chosenStatus: 'Live' | 'Draft') => {
    setFeedback(null);

    if (!gymName.trim()) {
      toast.error('Please enter a valid gym name.');
      setFeedback({ type: 'error', text: 'Please enter a valid gym name.' });
      return;
    }
    if (!address.trim()) {
      toast.error('Please enter the street address.');
      setFeedback({ type: 'error', text: 'Please enter the street address.' });
      return;
    }
    if (!dayPassPrice || Number(dayPassPrice) <= 0) {
      toast.error('Please enter a valid day pass price.');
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
        status: chosenStatus === 'Live' ? 'Live' : 'Draft',
        isApproved: chosenStatus === 'Live',
        isActive: chosenStatus === 'Live',
        description: description.trim(),
        gymRules: gymRules.trim(),
        facilities,
        photos: photos.length > 0 ? photos : [PHOTO_PRESETS[0].url],
        openingHours,
        gpsLocation: {
          latitude: parseFloat(latitude) || 12.9716,
          longitude: parseFloat(longitude) || 77.5946,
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

      toast.success(`Gym "${created.gymName}" created successfully!`);
      setFeedback({
        type: 'success',
        text: `Gym "${created.gymName}" (${created.gymId || 'registered'}) created successfully under ${providerToUse.name}! Redirecting...`,
      });

      setTimeout(() => {
        if (passedProviderId) {
          navigate(`/providers/${passedProviderId}`);
        } else {
          navigate('/gyms');
        }
      }, 1200);
    } catch (err: any) {
      const msg = err?.message || 'Failed to create gym facility.';
      toast.error(msg);
      setFeedback({
        type: 'error',
        text: msg,
      });
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitWithStatus(status);
  };

  const wordCount = description.trim() ? description.trim().split(/\s+/).length : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-24 font-sans text-slate-800">
      {/* 1. TOP HEADER & NAVIGATION */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => {
            if (passedProviderId) {
              navigate(`/providers/${passedProviderId}`);
            } else {
              navigate('/gyms');
            }
          }}
          className="inline-flex items-center space-x-1.5 text-xs text-slate-500 hover:text-[#00A389] transition-colors font-medium cursor-pointer group"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#00A389] group-hover:-translate-x-0.5 transition-transform" />
          <span>Back to {selectedProvider?.name || passedProviderName || 'Gyms'}</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Register new fitness center
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Provider: {selectedProvider?.name || passedProviderName || 'Select provider'}
            </p>
          </div>

          {/* Live / Draft Status Pill Toggle */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setStatus('Live')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                status === 'Live'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Live
            </button>
            <button
              type="button"
              onClick={() => setStatus('Draft')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                status === 'Draft'
                  ? 'bg-white text-slate-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Draft
            </button>
          </div>
        </div>
      </div>

      {/* Global Feedback Alert */}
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
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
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

      {/* Green Banner: Pre-approved No Verification */}
      <div className="p-3.5 bg-[#EAFBF5] border border-[#B7EFDF] rounded-xl flex items-center space-x-2.5 text-xs text-[#007D69] font-medium">
        <CheckCircle2 className="h-4 w-4 text-[#00A389] shrink-0" />
        <span>No verification needed. Gyms added from the admin portal are pre-approved and go live immediately.</span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ============================================================== */}
        {/* CARD 1: BASIC DETAILS                                          */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Basic details</h2>

          {/* Provider Summary Pill Box */}
          {selectedProvider && (
            <div className="bg-slate-50/80 border border-slate-200/70 rounded-xl p-3 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center uppercase">
                  {(selectedProvider.name || 'P').charAt(0)}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">{selectedProvider.name}</div>
                  <div className="text-[10px] text-slate-400 font-medium">Existing provider</div>
                </div>
              </div>
              <div className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-mono font-bold">
                {formatProviderId(selectedProvider.providerId || selectedProvider.id)}
              </div>
            </div>
          )}

          <div className="space-y-4 pt-1">
            {/* Gym name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Gym name *</label>
              <input
                type="text"
                value={gymName}
                onChange={(e) => setGymName(e.target.value)}
                placeholder="e.g. Iron Forge Elite Fitness"
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389]"
              />
            </div>

            {/* 3-Column Row: Contact Phone, City, Facility Type */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Contact phone *</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+919745118290"
                  required
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">City *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389] cursor-pointer"
                >
                  {availableCities.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Facility type</label>
                <select
                  value={gymType}
                  onChange={(e) => setGymType(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389] cursor-pointer"
                >
                  {availableGymTypes.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Street address */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Street address *</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. 104, 12th Main Road, Koramangala"
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389]"
              />
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* CARD 2: PRICING (₹ INR)                                        */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">Pricing (₹ INR)</h2>
            {avgPrices && (
              <button
                type="button"
                onClick={handleApplyAllAverages}
                className="text-xs font-bold text-[#00A389] hover:text-[#008f78] bg-teal-50/80 hover:bg-teal-100/80 px-3.5 py-1.5 rounded-xl border border-teal-200 transition-all cursor-pointer self-start sm:self-auto"
              >
                Apply suggested prices
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {/* Monthly Card */}
            <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-3">
              <h3 className="text-xs font-bold text-slate-900">Monthly</h3>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                <input
                  type="number"
                  value={monthlyPrice}
                  onChange={(e) => setMonthlyPrice(e.target.value)}
                  placeholder="1999"
                  className="w-full pl-7 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389]"
                />
              </div>
              {avgPrices && (
                <button
                  type="button"
                  onClick={() => setMonthlyPrice(String(avgPrices.monthly))}
                  className="text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer w-full text-center"
                >
                  Use ₹{avgPrices.monthly}
                </button>
              )}
            </div>

            {/* Day pass Card */}
            <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-3">
              <h3 className="text-xs font-bold text-slate-900">Day pass</h3>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                <input
                  type="number"
                  value={dayPassPrice}
                  onChange={(e) => setDayPassPrice(e.target.value)}
                  placeholder="150"
                  required
                  className="w-full pl-7 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389]"
                />
              </div>
              {avgPrices && (
                <button
                  type="button"
                  onClick={() => setDayPassPrice(String(avgPrices.dayPass))}
                  className="text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer w-full text-center"
                >
                  Use ₹{avgPrices.dayPass}
                </button>
              )}
            </div>

            {/* Quarterly Card */}
            <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-3">
              <h3 className="text-xs font-bold text-slate-900">Quarterly</h3>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                <input
                  type="number"
                  value={threeMonthPrice}
                  onChange={(e) => setThreeMonthPrice(e.target.value)}
                  placeholder="4999"
                  className="w-full pl-7 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389]"
                />
              </div>
              {avgPrices && (
                <button
                  type="button"
                  onClick={() => setThreeMonthPrice(String(avgPrices.threeMonth))}
                  className="text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer w-full text-center"
                >
                  Use ₹{avgPrices.threeMonth}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* CARD 3: LOCATION                                               */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
          <LocationPickerMap
            latitude={latitude}
            longitude={longitude}
            address={address}
            city={city}
            label="Location"
            onLocationChange={(coords) => {
              setLatitude(coords.latitude);
              setLongitude(coords.longitude);
              if (coords.address && !address) setAddress(coords.address);
              if (coords.city) setCity(coords.city);
            }}
          />
        </div>

        {/* ============================================================== */}
        {/* CARD 4: ABOUT THE GYM                                          */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">About the gym</h2>
            <button
              type="button"
              onClick={handleNextTemplate}
              className="text-xs font-bold text-[#00A389] hover:text-[#008f78] bg-teal-50/80 hover:bg-teal-100/80 px-3.5 py-1.5 rounded-xl border border-teal-200 transition-all cursor-pointer flex items-center space-x-1.5 self-start sm:self-auto"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Suggest another template</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <textarea
              rows={4}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setIsDescriptionEdited(true);
              }}
              placeholder="Describe your gym, coaching style, and what makes it different..."
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389] leading-relaxed"
            />
            <div className="text-right text-[11px] text-slate-400 font-medium">
              {wordCount} / 250 words
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* CARD 4B: GYM RULES                                             */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Gym rules</h2>
          <textarea
            rows={3}
            value={gymRules}
            onChange={(e) => setGymRules(e.target.value)}
            placeholder="e.g. Carry clean indoor shoes, wipe equipment after use, bring a workout towel..."
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389] leading-relaxed"
          />
        </div>

        {/* ============================================================== */}
        {/* CARD 5: FACILITIES & AMENITIES                                 */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Facilities & amenities</h2>
            <p className="text-xs text-slate-500">{facilities.length} selected</p>
          </div>

          {/* Amenities Pills */}
          <div className="flex flex-wrap gap-2 pt-1">
            {popularFacilities.map((facility) => {
              const isSelected = facilities.includes(facility);
              return (
                <button
                  key={facility}
                  type="button"
                  onClick={() => toggleFacility(facility)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center space-x-1.5 border ${
                    isSelected
                      ? 'bg-[#00A389] text-white border-[#00A389]'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <span>{isSelected ? '✓' : '+'}</span>
                  <span>{facility}</span>
                </button>
              );
            })}

            {/* Custom Amenities rendered as active pills with remove button */}
            {facilities
              .filter((f) => !POPULAR_FACILITIES.includes(f))
              .map((custom) => (
                <span
                  key={custom}
                  className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#00A389] text-white flex items-center space-x-1.5"
                >
                  <span>✓</span>
                  <span>{custom}</span>
                  <button
                    type="button"
                    onClick={() => toggleFacility(custom)}
                    className="hover:bg-white/20 rounded-full p-0.5 ml-1 transition-colors cursor-pointer"
                    title="Remove custom amenity"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
          </div>

          {/* Add Custom Facility Input Row */}
          <div className="flex items-center gap-2 pt-2">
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
              placeholder="Add your own, e.g. Olympic lifting platform"
              className="flex-1 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389]"
            />
            <button
              type="button"
              onClick={handleAddCustomFacility}
              className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              Add
            </button>
          </div>
        </div>

        {/* ============================================================== */}
        {/* CARD 6: OPENING HOURS                                          */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Opening hours</h2>

          <OperatingScheduleManager
            value={openingHours}
            onChange={setOpeningHours}
            layout="rows"
          />
        </div>

        {/* ============================================================== */}
        {/* CARD 7: PHOTOS                                                 */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Photos</h2>
            <span className="text-xs font-bold text-slate-400">
              {photos.length} added
            </span>
          </div>

          {/* Quick presets 4 dark tiles */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500">Quick presets</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PHOTO_PRESETS.map((preset) => {
                const isSelected = photos.includes(preset.url);
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => togglePhotoPreset(preset.url)}
                    className={`relative h-20 rounded-xl overflow-hidden text-left p-3 flex flex-col justify-end transition-all cursor-pointer group border ${
                      isSelected
                        ? 'border-[#00A389] ring-2 ring-[#00A389]/30'
                        : 'border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.name}
                      className="absolute inset-0 w-full h-full object-cover brightness-50 group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="relative z-10 flex items-center justify-between w-full">
                      <span className="text-[11px] font-bold text-white drop-shadow">
                        {preset.name}
                      </span>
                      {isSelected && (
                        <span className="h-4 w-4 rounded-full bg-[#00A389] text-white flex items-center justify-center text-[10px]">
                          ✓
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* File Upload Box */}
          <div className="border border-dashed border-slate-200 rounded-2xl p-6 text-center bg-slate-50/50">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2.5 bg-[#00A389] hover:bg-[#008f78] text-white text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isUploading ? (
                <span className="flex items-center space-x-1.5">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing...</span>
                </span>
              ) : (
                'Choose photos'
              )}
            </button>
          </div>

          {/* Manual URL Input */}
          <div className="flex items-center gap-2">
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
              placeholder="Or paste a photo URL"
              className="flex-1 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00A389] focus:ring-1 focus:ring-[#00A389]"
            />
            <button
              type="button"
              onClick={handleAddPhotoUrl}
              className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              Add URL
            </button>
          </div>

          {/* Thumbnails Gallery */}
          {photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 pt-2">
              {photos.map((url, idx) => (
                <div
                  key={idx}
                  className="relative group rounded-xl overflow-hidden aspect-video border border-slate-200 bg-slate-100 shadow-2xs"
                >
                  <img src={url} alt={`Gym photo ${idx + 1}`} className="w-full h-full object-cover" />
                  {idx === 0 && (
                    <span className="absolute top-1.5 left-1.5 bg-[#00A389] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md shadow">
                      Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(idx)}
                    className="absolute top-1.5 right-1.5 bg-slate-900/80 hover:bg-rose-600 text-white rounded-md p-1 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                    title="Delete photo"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ============================================================== */}
        {/* BOTTOM ACTION BAR                                              */}
        {/* ============================================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-4 pt-4 border-t border-slate-200/80">
          <div className="flex items-center space-x-3 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => {
                if (passedProviderId) {
                  navigate(`/providers/${passedProviderId}`);
                } else {
                  navigate('/gyms');
                }
              }}
              className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => submitWithStatus('Draft')}
              className="px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              Save as draft
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-[#00A389] hover:bg-[#008f78] text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50 flex items-center space-x-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Registering...</span>
                </>
              ) : (
                <span>Register gym</span>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
