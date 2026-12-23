import React, { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';

interface LogoUploaderProps {
  label: string;
  currentLogoUrl?: string;
  onLogoChange: (dataUrl: string) => void;
  helperText?: string;
}

export const LogoUploader: React.FC<LogoUploaderProps> = ({
  label,
  currentLogoUrl,
  onLogoChange,
  helperText = 'JPG, PNG किंवा WebP प्रतिमा (कमाल 2MB)'
}) => {
  const [preview, setPreview] = useState<string>(currentLogoUrl || '');
  const [error, setError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError('');

    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/jpg'].includes(file.type)) {
      setError('फक्त JPG, PNG किंवा WebP फॉरमॅटमधील लोगो अपलोड करा.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('प्रतिमेचा आकार २ MB पेक्षा जास्त नसावा.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setPreview(result);
      onLogoChange(result);
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreview('');
    onLogoChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-700">
        {label}
      </label>

      <div className="flex items-center gap-4">
        {preview ? (
          <div className="relative group border-2 border-dashed border-indigo-300 rounded-xl p-2 bg-indigo-50/40 w-24 h-24 flex items-center justify-center overflow-hidden shadow-sm">
            <img
              src={preview}
              alt="Logo Preview"
              className="max-h-full max-w-full object-contain"
            />
            <button
              type="button"
              onClick={handleRemove}
              className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 transition shadow"
              title="लोगो काढा"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="w-24 h-24 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50 hover:bg-indigo-50/50 flex flex-col items-center justify-center cursor-pointer text-slate-400 hover:text-indigo-600 transition p-2 text-center"
          >
            <ImageIcon size={26} />
            <span className="text-[11px] font-medium mt-1 leading-tight">लोगो निवडा</span>
          </div>
        )}

        <div className="flex-1">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/png, image/jpeg, image/jpg, image/webp"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition cursor-pointer"
          >
            <Upload size={14} />
            {preview ? 'लोगो बदला' : 'फाइल निवडा'}
          </button>
          <p className="text-xs text-slate-500 mt-1">{helperText}</p>
          {error && <p className="text-xs text-red-600 font-medium mt-1">{error}</p>}
        </div>
      </div>
    </div>
  );
};
