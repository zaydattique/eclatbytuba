"use client";

import { useState } from "react";

interface ImageUploadProps {
  value?: string[];
  single?: boolean;
  onChange: (urls: string[]) => void;
}

export function ImageUpload({ value = [], onChange, single=false }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");const [reuse,setReuse]=useState("");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`/api/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      onChange(single?[data.url]:[...new Set([...value,data.url])]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const remove = (url: string) => {
    onChange(value.filter((u) => u !== url));
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {value.map((url) => (
          <div
            key={url}
            className="relative h-24 w-24 overflow-hidden rounded-[12px] border border-[#F0D6E0]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => remove(url)}
              className="absolute right-1 top-1 rounded-full bg-[#C45C7A]/90 px-1.5 text-xs text-white"
            >
              ×
            </button>
          </div>
        ))}
        <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-[#F0D6E0] text-xs text-[#6B5E62] hover:border-[#C45C7A] hover:text-[#C45C7A]">
          {uploading ? "Uploading..." : single&&value.length?"Replace photo":"+ Image"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleUpload}
            disabled={uploading}
          />
        </label>
      </div>
      <div className="mt-2 flex gap-2"><input aria-label="Existing image URL" placeholder="Paste a media library URL" value={reuse} onChange={e=>setReuse(e.target.value)} className="min-w-0 flex-1 rounded border p-2 text-xs"/><button type="button" className="rounded border p-2 text-xs" onClick={()=>{try{const u=new URL(reuse,"https://eclatbytuba.store");if(u.origin!=="https://eclatbytuba.store"||!/^\x2fmedia\x2f(?:uploads|catalog)\x2f[a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|webp)$/i.test(u.pathname)||u.search||u.hash)throw Error();onChange(single?[u.href]:[...new Set([...value,u.href])]);setReuse("");setError("")}catch{setError("Use a local media library image URL.")}}}>Use image</button></div>
      {error && <p role="alert" className="mt-2 text-sm text-[#C45C5C]">{error}</p>}
    </div>
  );
}
