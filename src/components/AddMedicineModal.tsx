import React, { useState } from 'react';
import { PackagePlus, Upload, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { ASSETS } from '../data/seedData';

interface AddMedicineModalProps {
  sourceRole: 'admin' | 'store' | 'distributor';
  onClose: () => void;
}

const PRESET_IMAGES = [
  { id: 'tablets', label: 'Tablets / Strip', src: ASSETS.tablets },
  { id: 'syrup', label: 'Syrup / Bottle', src: ASSETS.syrup },
  { id: 'wellness', label: 'Wellness / Pack', src: ASSETS.wellness },
];

const DOSAGE_FORMS = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Injection',
  'Drops',
  'Ointment',
  'Cream / Gel',
  'Inhaler',
  'Powder',
  'Device / Surgical',
];

export function AddMedicineModal({ sourceRole, onClose }: AddMedicineModalProps) {
  const { categories, addMedicine, activeStoreStaff, activeDistributorStaff } = usePlatform();
  const activeCategories = categories.filter((c) => c.active);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [genericName, setGenericName] = useState('');
  const [composition, setComposition] = useState('');
  const [category, setCategory] = useState(activeCategories[0]?.name || 'Tablets');
  const [dosageForm, setDosageForm] = useState('Tablet');
  const [strength, setStrength] = useState('500 mg');
  const [packSize, setPackSize] = useState('Strip of 10 Tablets');
  const [manufacturer, setManufacturer] = useState('');
  const [hsnCode, setHsnCode] = useState('30049099');
  const [sku, setSku] = useState(`MB-${Math.floor(1000 + Math.random() * 9000)}`);
  const [mrp, setMrp] = useState('120');
  const [sellingPrice, setSellingPrice] = useState('108');
  const [wholesalePrice, setWholesalePrice] = useState('84');
  const [gstPercent, setGstPercent] = useState('12');
  const [rxRequired, setRxRequired] = useState(false);
  const [moq, setMoq] = useState('10');
  const [distributorStock, setDistributorStock] = useState(
    sourceRole === 'distributor' ? '300' : sourceRole === 'admin' ? '250' : '0'
  );
  const [openingStock, setOpeningStock] = useState(
    sourceRole === 'store' ? '40' : sourceRole === 'admin' ? '25' : '0'
  );
  const [openingBatchNumber, setOpeningBatchNumber] = useState(
    `BT${new Date().getFullYear().toString().slice(-2)}${Math.floor(100 + Math.random() * 900)}`
  );
  const [expiryDate, setExpiryDate] = useState('2028-06-30');
  const [rackLocation, setRackLocation] = useState('Rack B-2');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<string>(ASSETS.tablets);
  const [customImgName, setCustomImgName] = useState('');
  const [error, setError] = useState('');

  const actorLabel =
    sourceRole === 'store'
      ? activeStoreStaff
        ? `${activeStoreStaff.name} · ${activeStoreStaff.role}`
        : 'Medical Store'
      : sourceRole === 'distributor'
        ? activeDistributorStaff
          ? `${activeDistributorStaff.name} · ${activeDistributorStaff.role}`
          : 'Distributor'
        : 'Super Admin';

  const subtitleByRole =
    sourceRole === 'store'
      ? 'Adds this medicine to your Store Inventory immediately (and live on Customer Store if opening stock > 0).'
      : sourceRole === 'distributor'
        ? 'Adds this medicine to your Wholesale Catalogue so Medical Stores can place purchase orders immediately.'
        : 'Adds this medicine to the platform Master Catalogue across Customer, Store & Distributor portals.';

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImage(reader.result);
        setCustomImgName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Medicine / Product name is required.');
      return;
    }
    const mrpNum = Number(mrp);
    const sellNum = Number(sellingPrice);
    const wholeNum = Number(wholesalePrice);
    if (isNaN(mrpNum) || mrpNum <= 0) {
      setError('Enter a valid MRP amount.');
      return;
    }

    addMedicine({
      sourceRole,
      name,
      brand,
      genericName,
      composition,
      category,
      dosageForm,
      strength,
      packSize,
      manufacturer,
      hsnCode,
      sku,
      mrp: mrpNum,
      sellingPrice: isNaN(sellNum) || sellNum <= 0 ? mrpNum : sellNum,
      wholesalePrice: isNaN(wholeNum) || wholeNum <= 0 ? Math.round(mrpNum * 0.72) : wholeNum,
      gstPercent: Number(gstPercent) || 12,
      rxRequired,
      moq: Number(moq) || 10,
      distributorStock: Number(distributorStock) || 0,
      image,
      description,
      openingStock: sourceRole === 'distributor' ? 0 : Number(openingStock) || 0,
      openingBatchNumber,
      expiryDate,
      rackLocation,
    });
    onClose();
  };

  return (
    <div className="absolute inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-full bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-display font-bold text-slate-900 flex items-center gap-2">
              <PackagePlus className="w-4 h-4 text-brand shrink-0" />
              <span>Add New Medicine / Product</span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{subtitleByRole}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Added by: <span className="font-medium text-slate-700">{actorLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto frame-scroll p-4 sm:p-5 space-y-4">
            {error && (
              <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            {/* Core Identity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Medicine / Product Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dolo 650 Tablet"
                  className="w-full h-9 px-3 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Brand / Manufacturer
                </label>
                <input
                  type="text"
                  value={manufacturer}
                  onChange={(e) => {
                    setManufacturer(e.target.value);
                    if (!brand) setBrand(e.target.value);
                  }}
                  placeholder="e.g. Micro Labs Ltd"
                  className="w-full h-9 px-3 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Generic Name
                </label>
                <input
                  type="text"
                  value={genericName}
                  onChange={(e) => setGenericName(e.target.value)}
                  placeholder="e.g. Paracetamol"
                  className="w-full h-9 px-3 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Composition
                </label>
                <input
                  type="text"
                  value={composition}
                  onChange={(e) => setComposition(e.target.value)}
                  placeholder="e.g. Paracetamol IP 650mg"
                  className="w-full h-9 px-3 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            {/* Category & Pack */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                >
                  {activeCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Dosage Form
                </label>
                <select
                  value={dosageForm}
                  onChange={(e) => setDosageForm(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                >
                  {DOSAGE_FORMS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Pack Size
                </label>
                <input
                  type="text"
                  value={packSize}
                  onChange={(e) => setPackSize(e.target.value)}
                  placeholder="Strip of 10"
                  className="w-full h-9 px-3 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            {/* Codes & Strength */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Strength
                </label>
                <input
                  type="text"
                  value={strength}
                  onChange={(e) => setStrength(e.target.value)}
                  placeholder="500 mg"
                  className="w-full h-9 px-2.5 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  SKU
                </label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  HSN Code
                </label>
                <input
                  type="text"
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            {/* Pricing & GST */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  MRP (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={mrp}
                  onChange={(e) => {
                    const v = e.target.value;
                    setMrp(v);
                    const n = Number(v);
                    if (!isNaN(n) && n > 0) {
                      setSellingPrice(String(Math.round(n * 0.9)));
                      setWholesalePrice(String(Math.round(n * 0.72)));
                    }
                  }}
                  className="w-full h-9 px-2.5 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Selling Price (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Wholesale / Buy (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={wholesalePrice}
                  onChange={(e) => setWholesalePrice(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  GST %
                </label>
                <select
                  value={gstPercent}
                  onChange={(e) => setGstPercent(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                >
                  <option value="0">0%</option>
                  <option value="5">5%</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                </select>
              </div>
            </div>

            {/* Store Opening Batch Stock (Store & Admin) */}
            {(sourceRole === 'store' || sourceRole === 'admin') && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <p className="text-[11px] font-semibold text-slate-800">
                  Store Opening Batch & Stock {sourceRole === 'admin' ? '(Optional)' : ''}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-medium text-slate-600 mb-1">
                      Opening Qty
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={openingStock}
                      onChange={(e) => setOpeningStock(e.target.value)}
                      className="w-full h-8 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-slate-600 mb-1">
                      Batch Number
                    </label>
                    <input
                      type="text"
                      value={openingBatchNumber}
                      onChange={(e) => setOpeningBatchNumber(e.target.value)}
                      className="w-full h-8 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-slate-600 mb-1">
                      Expiry Date
                    </label>
                    <input
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full h-8 px-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-slate-600 mb-1">
                      Rack / Shelf
                    </label>
                    <input
                      type="text"
                      value={rackLocation}
                      onChange={(e) => setRackLocation(e.target.value)}
                      className="w-full h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Distributor Warehouse Stock (Distributor & Admin) */}
            {(sourceRole === 'distributor' || sourceRole === 'admin') && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <p className="text-[11px] font-semibold text-slate-800">
                  Distributor Wholesale Stock & MOQ
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-medium text-slate-600 mb-1">
                      Warehouse Stock (Packs)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={distributorStock}
                      onChange={(e) => setDistributorStock(e.target.value)}
                      className="w-full h-8 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-slate-600 mb-1">
                      Min Order Qty (MOQ)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={moq}
                      onChange={(e) => setMoq(e.target.value)}
                      className="w-full h-8 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Prescription Toggle & Product Image */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rxRequired}
                  onChange={(e) => setRxRequired(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span>Prescription (Rx) Required</span>
              </label>

              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 hover:border-brand text-[11px] font-medium text-slate-700 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-brand" />
                <span>{customImgName ? customImgName : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </label>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {PRESET_IMAGES.map((p) => {
                const active = image === p.src;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setImage(p.src);
                      setCustomImgName('');
                    }}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium shrink-0 cursor-pointer transition-colors ${
                      active ? 'border-brand bg-brand-soft text-brand-text' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <img
                      src={p.src}
                      alt={p.label}
                      className="w-7 h-7 rounded object-cover bg-slate-100"
                    />
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">
                Short Description (Optional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Usage notes, storage instructions, or key indications..."
                className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand resize-none"
              />
            </div>
          </div>

          {/* Sticky Footer Submit Bar */}
          <div className="shrink-0 px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 h-9 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <PackagePlus className="w-3.5 h-3.5" />
              <span>Save & Add Medicine</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
