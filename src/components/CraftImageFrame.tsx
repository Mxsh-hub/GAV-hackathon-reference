import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface CraftImageFrameProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}

export const CraftImageFrame: React.FC<CraftImageFrameProps> = ({
  src,
  alt,
  className = '',
  style,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#111827] border border-white/10 text-[#94A3B8] p-4 text-center ${className}`}
        style={style}
      >
        <ImageOff className="w-6 h-6 mb-2 text-[#E05A47]" />
        <span className="text-xs font-medium text-[#F8FAFC]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      style={style}
    />
  );
};
