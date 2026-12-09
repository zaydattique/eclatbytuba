"use client";

import { useEffect,useState } from "react";
import {responsiveImage} from "@/lib/responsive-image";

export function ProductGallery({
  images,
  name,
}: {
  images: string[];
  name: string;
}) {
  const list = images?.length ? images : [];
  const [active, setActive] = useState(0);
  const [failed,setFailed]=useState<string[]>([]);
  const src = list[active];
  useEffect(()=>{const listener=(event:Event)=>{const image=(event as CustomEvent).detail;const i=list.indexOf(image);if(i>=0)setActive(i)};window.addEventListener("eclat-shade-image",listener);return()=>window.removeEventListener("eclat-shade-image",listener)},[list]);

  return (
    <div className="space-y-2">
      <div
        className="relative aspect-square overflow-hidden rounded-[24px] bg-[#FFE8F0]"
        style={{
          boxShadow:
            "0 4px 20px rgba(196, 92, 122, 0.08), 0 1px 3px rgba(196, 92, 122, 0.04)",
        }}
      >
        {src && !failed.includes(src) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={responsiveImage(src,800)}
            srcSet={responsiveImage(src,800)!==src?[400,640,800,1200].map(w=>responsiveImage(src,w)+" "+w+"w").join(", "):undefined} sizes="(max-width: 767px) 94vw, 420px"
            onError={()=>setFailed(v=>[...v,src])}
            alt={`${name} Pakistan — product photo ${active + 1}`}
            width={900}
            height={900}
            fetchPriority={active === 0 ? "high" : "auto"}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#6B5E62]">
            <svg aria-hidden="true" viewBox="0 0 80 80" className="h-24 w-24" fill="none" stroke="#A23C61" strokeWidth="1.8"><path d="M16 27h48l-5 43H21Z" fill="#F8DCE4"/><path d="M29 27v-7a11 11 0 0 1 22 0v7"/><path d="M40 42c-10-9-18 3 0 15 18-12 10-24 0-15Z" fill="#C45C7A" stroke="none"/></svg>
          </div>
        )}
        {list.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-2 text-sm text-[#2D2A2B] shadow"
              onClick={() =>
                setActive((i) => (i - 1 + list.length) % list.length)
              }
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next image"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-2 text-sm text-[#2D2A2B] shadow"
              onClick={() => setActive((i) => (i + 1) % list.length)}
            >
              ›
            </button>
          </>
        )}
      </div>
      {list.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {list.map((url, i) => (
            <button
              key={url + i}
              type="button"
              onClick={() => setActive(i)}
              className={`h-16 w-16 flex-shrink-0 overflow-hidden rounded-[12px] border-2 ${
                i === active ? "border-[#C45C7A]" : "border-transparent"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={responsiveImage(url,160)}
                loading="lazy"
                alt={`${name} thumbnail ${i + 1}`}
                width={64}
                height={64}
                className="h-full w-full object-contain"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
