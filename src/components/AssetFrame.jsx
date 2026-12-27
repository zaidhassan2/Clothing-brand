import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

function WoodenHangerSvg({ isClip }) {
  if (isClip) {
    return (
      <svg
        viewBox="0 0 180 86"
        className="hanger-svg"
        aria-hidden="true"
      >
        {/* Hook */}
        <path
          d="M90 36 V22 C90 12 102 10 102 20 C102 25 97 28 93 29"
          fill="none"
          stroke="#5B554F"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Straight wooden bar */}
        <rect
          x="18"
          y="36"
          width="144"
          height="10"
          rx="2"
          fill="#C9A882"
          stroke="#9B7956"
          strokeWidth="1.2"
        />
        {/* Left and right trouser clips */}
        <rect x="30" y="45" width="12" height="17" rx="1.5" fill="#9E9892" stroke="#5B554F" strokeWidth="1" />
        <rect x="138" y="45" width="12" height="17" rx="1.5" fill="#9E9892" stroke="#5B554F" strokeWidth="1" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 180 86"
      className="hanger-svg"
      aria-hidden="true"
    >
      {/* Hook */}
      <path
        d="M90 33 V20 C90 10 102 8 102 18 C102 23 97 26 93 27"
        fill="none"
        stroke="#5B554F"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Wooden shoulder body */}
      <path
        d="M90 33 L18 65 C14 67 14 72 19 73 L28 73 L85 47 C88 45.5 92 45.5 95 47 L152 73 L161 73 C166 72 166 67 162 65 Z"
        fill="#C9A882"
        stroke="#9B7956"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function AssetFrame({
  file,
  alt,
  variant = 'garment',
  label,
  swatchHint,
  className = '',
  showHook = false,
  onStatusChange,
  children,
}) {
  const imgRef = useRef(null);
  const [status, setStatus] = useState('loading');

  useLayoutEffect(() => {
    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth > 0) {
        setStatus('loaded');
        if (onStatusChange) onStatusChange('loaded');
      } else {
        setStatus('error');
        if (onStatusChange) onStatusChange('error');
      }
      return;
    }
    setStatus('loading');
  }, [file]);

  const handleLoad = () => {
    setStatus('loaded');
    if (onStatusChange) onStatusChange('loaded');
  };

  const handleError = () => {
    setStatus('error');
    if (onStatusChange) onStatusChange('error');
  };

  const isLoaded = status === 'loaded';
  const isClipHanger = file.includes('clip');

  return (
    <div
      className={`asset-frame asset-frame--${variant}${isLoaded ? ' is-loaded' : ''} ${className}`.trim()}
    >
      <img
        ref={imgRef}
        src={`/images/${file}`}
        alt={alt}
        className="asset-img"
        draggable="false"
        onLoad={handleLoad}
        onError={handleError}
        style={{
          opacity: isLoaded ? 1 : 0,
          position: isLoaded ? 'relative' : 'absolute',
          inset: isLoaded ? undefined : 0,
          pointerEvents: 'none',
        }}
      />

      {!isLoaded && variant === 'hanger' && (
        <div className="hanger-svg-wrap" aria-hidden="true">
          <WoodenHangerSvg isClip={isClipHanger} />
        </div>
      )}

      {!isLoaded && variant !== 'hanger' && (
        <div
          className={`asset-placeholder asset-placeholder--${variant}`}
          aria-hidden="true"
        >
          {showHook && <span className="asset-placeholder-hook" />}
          {swatchHint && (
            <span
              className="asset-placeholder-swatch"
              style={{ backgroundColor: swatchHint }}
            />
          )}
          <span className="asset-placeholder-file">{file}</span>
          {label && <span className="asset-placeholder-label">{label}</span>}
        </div>
      )}

      {children}
    </div>
  );
}
