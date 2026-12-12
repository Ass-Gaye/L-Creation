import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Plus, Star, Trash2, Upload } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { useStorefront } from '../../context/StorefrontContext.tsx';
import type {
  AdminUserRecord,
  GalleryItem,
  PublicBusinessSettings,
  ServiceItem,
} from '../../types/domain.ts';

const CATEGORIES = [
  'Traditional African',
  'Suits & Formalwear',
  'Wedding & Occasion',
  'Contemporary Fashion',
  'Atelier & Heritage',
];

export function AdminGalleryTab() {
  const { refreshPublicData } = useStorefront();
  const [images, setImages] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [altText, setAltText] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [imageUrl, setImageUrl] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/gallery');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load gallery.');
      setImages(json.gallery ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load gallery.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const res = await authFetch('/api/admin/uploads', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Upload failed.');
      setImageUrl(json.imageUrl);
      setFeedback('Photograph uploaded and ready to publish.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      const res = await authFetch('/api/admin/gallery', {
        method: 'POST',
        body: JSON.stringify({
          title,
          altText: altText || title,
          description,
          category,
          imageUrl,
          isFeatured,
          isPublished: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to add image.');
      setTitle('');
      setAltText('');
      setDescription('');
      setImageUrl('');
      setIsFeatured(false);
      setFeedback(`Added "${json.image.title}" to gallery.`);
      await loadGallery();
      await refreshPublicData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add photograph.');
    }
  };

  const toggleField = async (item: GalleryItem, field: 'isPublished' | 'isFeatured') => {
    try {
      const res = await authFetch(`/api/admin/gallery/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: !item[field] }),
      });
      if (!res.ok) throw new Error('Update failed.');
      await loadGallery();
      await refreshPublicData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update image.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/gallery/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      await loadGallery();
      await refreshPublicData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete image.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-medium text-[#171717]">Gallery Management</h1>
        <p className="text-sm text-[#171717]/65 mt-1">
          Upload new lookbook photographs, organize categories, and control published items.
        </p>
      </div>

      {error && (
        <div className="border border-[#CE1126]/30 bg-[#CE1126]/5 px-4 py-3 text-sm text-[#CE1126]">
          {error}
        </div>
      )}
      {feedback && (
        <div className="border border-[#3A7728]/30 bg-[#3A7728]/5 px-4 py-3 text-sm text-[#3A7728]">
          {feedback}
        </div>
      )}

      <form onSubmit={handleAdd} className="bg-white border border-[#171717]/12 p-6 space-y-4">
        <h2 className="font-serif text-2xl font-medium text-[#171717]">Add New Photograph</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Photograph title *"
            className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Accessible alt text description *"
            className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
        </div>

        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short editorial caption (optional)"
          className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
        />

        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#171717]/25 text-xs uppercase tracking-[0.12em] cursor-pointer hover:border-[#171717]">
            <Upload className="w-4 h-4 text-[#B69A68]" />
            <span>{uploading ? 'Uploading...' : 'Upload Photo File'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          <input
            type="text"
            required
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Uploaded image URL (auto-filled on upload)"
            className="flex-1 min-w-[220px] px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
          <label className="inline-flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
            />
            <span>Feature on Homepage</span>
          </label>
          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
          >
            <Plus className="w-4 h-4" />
            <span>Publish Photo</span>
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-sm text-[#171717]/60">Loading gallery items...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {images.map((item) => (
            <div key={item.id} className="bg-white border border-[#171717]/12 flex flex-col">
              <div className="aspect-[3/4] overflow-hidden bg-[#F5F1E9]">
                <img
                  src={item.imageUrl}
                  alt={item.altText}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#B69A68]">
                    {item.category}
                  </p>
                  <p className="font-serif text-lg font-medium text-[#171717] leading-snug">
                    {item.title}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[#171717]/10 pt-2.5">
                  <button
                    type="button"
                    onClick={() => toggleField(item, 'isPublished')}
                    className="inline-flex items-center gap-1 text-xs text-[#171717]/75 hover:text-[#171717]"
                  >
                    {item.isPublished ? <Eye className="w-3.5 h-3.5 text-[#3A7728]" /> : <EyeOff className="w-3.5 h-3.5 text-[#171717]/40" />}
                    <span>{item.isPublished ? 'Published' : 'Hidden'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleField(item, 'isFeatured')}
                    aria-label="Toggle featured"
                    className={item.isFeatured ? 'text-[#B69A68]' : 'text-[#171717]/30'}
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="text-[#171717]/40 hover:text-[#CE1126]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminServicesTab() {
  const { refreshPublicData } = useStorefront();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newShort, setNewShort] = useState('');
  const [newFull, setNewFull] = useState('');
  const [newImage, setNewImage] = useState('/assets/aistudio/WhatsApp_Image_2026-12-10_at_23.03.43_b6e74455.jpeg');

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/services');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load services.');
      setServices(json.services ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load services.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const handleSaveService = async (svc: ServiceItem) => {
    setError(null);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/services/${svc.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: svc.title,
          shortDescription: svc.shortDescription,
          fullDescription: svc.fullDescription,
          coverImageUrl: svc.coverImageUrl,
          isPublished: svc.isPublished,
        }),
      });
      if (!res.ok) throw new Error('Update failed.');
      setFeedback(`Saved "${svc.title}".`);
      await refreshPublicData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save service.');
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await authFetch('/api/admin/services', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle,
          shortDescription: newShort,
          fullDescription: newFull,
          coverImageUrl: newImage,
          displayOrder: services.length + 1,
          isPublished: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not add service.');
      setNewTitle('');
      setNewShort('');
      setNewFull('');
      setShowAdd(false);
      setFeedback(`Added service "${json.service.title}".`);
      await loadServices();
      await refreshPublicData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create service.');
    }
  };

  const handleDeleteService = async (id: number) => {
    try {
      await authFetch(`/api/admin/services/${id}`, { method: 'DELETE' });
      await loadServices();
      await refreshPublicData();
    } catch {
      setError('Unable to delete service.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#171717]">Services Management</h1>
          <p className="text-sm text-[#171717]/65 mt-1">
            Edit service descriptions, cover photography, and visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9]"
        >
          <Plus className="w-4 h-4" />
          <span>{showAdd ? 'Cancel' : 'Add Service'}</span>
        </button>
      </div>

      {error && (
        <div className="border border-[#CE1126]/30 bg-[#CE1126]/5 px-4 py-3 text-sm text-[#CE1126]">
          {error}
        </div>
      )}
      {feedback && (
        <div className="border border-[#3A7728]/30 bg-[#3A7728]/5 px-4 py-3 text-sm text-[#3A7728]">
          {feedback}
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleCreateService} className="bg-white border border-[#171717]/12 p-6 space-y-4">
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Service title *"
            className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
          <input
            type="text"
            required
            value={newShort}
            onChange={(e) => setNewShort(e.target.value)}
            placeholder="Short summary *"
            className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
          <textarea
            rows={3}
            required
            value={newFull}
            onChange={(e) => setNewFull(e.target.value)}
            placeholder="Full service description *"
            className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
          <input
            type="text"
            required
            value={newImage}
            onChange={(e) => setNewImage(e.target.value)}
            placeholder="Cover image URL *"
            className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
          <button
            type="submit"
            className="px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9]"
          >
            Create Service
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-[#171717]/60">Loading services...</p>
      ) : (
        <div className="space-y-4">
          {services.map((svc) => (
            <div key={svc.id} className="bg-white border border-[#171717]/12 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={svc.title}
                  onChange={(e) =>
                    setServices((prev) =>
                      prev.map((s) => (s.id === svc.id ? { ...s, title: e.target.value } : s)),
                    )
                  }
                  className="font-serif text-2xl font-medium text-[#171717] border-b border-transparent focus:border-[#171717] focus:outline-none flex-1 min-w-[220px]"
                />
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={svc.isPublished}
                      onChange={(e) =>
                        setServices((prev) =>
                          prev.map((s) =>
                            s.id === svc.id ? { ...s, isPublished: e.target.checked } : s,
                          ),
                        )
                      }
                    />
                    <span>Published</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleDeleteService(svc.id)}
                    aria-label={`Remove ${svc.title}`}
                    className="text-[#171717]/40 hover:text-[#CE1126]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={svc.shortDescription}
                onChange={(e) =>
                  setServices((prev) =>
                    prev.map((s) =>
                      s.id === svc.id ? { ...s, shortDescription: e.target.value } : s,
                    ),
                  )
                }
                className="w-full px-3 py-2 border border-[#171717]/15 text-sm"
              />
              <textarea
                rows={2}
                value={svc.fullDescription}
                onChange={(e) =>
                  setServices((prev) =>
                    prev.map((s) =>
                      s.id === svc.id ? { ...s, fullDescription: e.target.value } : s,
                    ),
                  )
                }
                className="w-full px-3 py-2 border border-[#171717]/15 text-sm"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleSaveService(svc)}
                  className="px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
                >
                  Save Service
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminSettingsTab() {
  const { refreshPublicData } = useStorefront();
  const [form, setForm] = useState<PublicBusinessSettings | null>(null);
  const [team, setTeam] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/settings');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load settings.');
      setForm(json.settings);
      setTeam(json.team ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Save failed.');
      setForm(json.settings);
      setFeedback('Studio settings saved.');
      await refreshPublicData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return <p className="text-sm text-[#171717]/60">Loading studio settings...</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-medium text-[#171717]">Business Settings</h1>
        <p className="text-sm text-[#171717]/65 mt-1">
          Configure studio contact details, WhatsApp routing, homepage hero copy, interactive
          location map coordinates, and admin access.
        </p>
      </div>

      {error && (
        <div className="border border-[#CE1126]/30 bg-[#CE1126]/5 px-4 py-3 text-sm text-[#CE1126]">
          {error}
        </div>
      )}
      {feedback && (
        <div className="border border-[#3A7728]/30 bg-[#3A7728]/5 px-4 py-3 text-sm text-[#3A7728]">
          {feedback}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white border border-[#171717]/12 p-6 sm:p-8 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1">
            <label className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60">
              Brand Name
            </label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60">
              Business Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60">
              Telephone (Country Code &amp; Number)
            </label>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={form.phoneCountryCode}
                onChange={(e) => setForm({ ...form, phoneCountryCode: e.target.value })}
                placeholder="+220"
                className="px-3 py-2.5 border border-[#171717]/20 text-sm tabular-nums"
              />
              <input
                type="text"
                value={form.phoneNumber}
                onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                className="col-span-2 px-3 py-2.5 border border-[#171717]/20 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60">
              WhatsApp Order Number (Country Code &amp; Number)
            </label>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={form.whatsappCountryCode}
                onChange={(e) => setForm({ ...form, whatsappCountryCode: e.target.value })}
                placeholder="+220"
                className="px-3 py-2.5 border border-[#171717]/20 text-sm tabular-nums"
              />
              <input
                type="text"
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                className="col-span-2 px-3 py-2.5 border border-[#171717]/20 text-sm tabular-nums"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs pt-1">
              <input
                type="checkbox"
                checked={form.whatsappEnabled}
                onChange={(e) => setForm({ ...form, whatsappEnabled: e.target.checked })}
              />
              <span>Enable WhatsApp order summary links (requires international country code)</span>
            </label>
          </div>
        </div>

        {/* Storefront Hero Copy & Currency */}
        <div className="border-t border-[#171717]/10 pt-6 space-y-4">
          <h2 className="font-serif text-2xl font-medium text-[#171717]">
            Storefront Hero &amp; Currency
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-3 space-y-1">
              <label className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60">
                Homepage Hero Headline
              </label>
              <input
                type="text"
                value={form.heroHeadline}
                onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60">
                Default Currency
              </label>
              <select
                value={form.defaultCurrency}
                onChange={(e) => setForm({ ...form, defaultCurrency: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
              >
                <option value="GMD">GMD</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60">
              Homepage Hero Subheadline
            </label>
            <textarea
              rows={2}
              value={form.heroSubheadline}
              onChange={(e) => setForm({ ...form, heroSubheadline: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
            />
          </div>
        </div>

        {/* Social & Location */}
        <div className="border-t border-[#171717]/10 pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="url"
            value={form.instagramUrl}
            onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
            placeholder="Instagram URL"
            className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
          <input
            type="url"
            value={form.tiktokUrl}
            onChange={(e) => setForm({ ...form, tiktokUrl: e.target.value })}
            placeholder="TikTok URL"
            className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
          <input
            type="url"
            value={form.facebookUrl}
            onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
            placeholder="Facebook URL"
            className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
          <input
            type="url"
            value={form.mapsUrl}
            onChange={(e) => setForm({ ...form, mapsUrl: e.target.value })}
            placeholder="Google Maps External URL"
            className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
          <input
            type="text"
            value={form.locationLabel}
            onChange={(e) => setForm({ ...form, locationLabel: e.target.value })}
            placeholder="Location Label"
            className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
          <input
            type="text"
            value={form.mapQuery}
            onChange={(e) => setForm({ ...form, mapQuery: e.target.value })}
            placeholder="Map Pin Coordinates or Query (e.g. 13.3703571,-16.6022345)"
            className="px-3.5 py-2.5 border border-[#171717]/20 text-sm tabular-nums"
          />
          <textarea
            rows={2}
            value={form.locationNote}
            onChange={(e) => setForm({ ...form, locationNote: e.target.value })}
            placeholder="Location note / disclaimer"
            className="sm:col-span-2 px-3.5 py-2.5 border border-[#171717]/20 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-7 py-3 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
          >
            {saving ? 'Saving...' : 'Save Business Settings'}
          </button>
        </div>
      </form>

      {/* Owner-Only Studio Access */}
      <div className="bg-white border border-[#171717]/12 p-6 space-y-4">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#171717]">
            Owner-Only Studio Access
          </h2>
          <p className="text-sm text-[#171717]/65 mt-1">
            Studio Admin is locked exclusively to verified owner Google accounts. Additional
            accounts cannot be invited from the dashboard.
          </p>
        </div>
        <div className="divide-y divide-[#171717]/10">
          {team.map((member) => (
            <div key={member.id} className="py-3 flex items-center justify-between text-sm">
              <div>
                <span className="font-medium text-[#171717]">{member.email}</span>
                {member.displayName && (
                  <span className="text-xs text-[#171717]/60 ml-2">({member.displayName})</span>
                )}
              </div>
              <span className="text-xs uppercase tracking-[0.1em] text-[#B69A68] font-semibold">
                {member.role}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
