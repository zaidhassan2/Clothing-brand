import React, { useEffect, useState } from 'react';
import { SHARED_ASSETS } from '../data/catalog.js';
import { SITE_CONFIG } from '../config.js';

export function useToteAssetStatus() {
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    const img = new Image();
    img.onload = () => setStatus('loaded');
    img.onerror = () => setStatus('error');
    img.src = `/images/${SHARED_ASSETS.tote.file}`;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, []);

  return status;
}

export function ToteBackLayer({ status }) {
  const isLoaded = status === 'loaded';

  return (
    <div className="asset-frame asset-frame--tote" aria-hidden="true">
      {isLoaded ? (
        <img
          src={`/images/${SHARED_ASSETS.tote.file}`}
          alt=""
          className="asset-img"
          draggable="false"
        />
      ) : (
        <div className="tote-placeholder-back">
          <div className="tote-placeholder-handle tote-placeholder-handle--back" />
          <div className="tote-placeholder-body-back" />
        </div>
      )}
    </div>
  );
}

export function ToteFrontLayer({ status }) {
  const isLoaded = status === 'loaded';

  return (
    <div className="asset-frame asset-frame--tote" aria-hidden="true">
      {isLoaded ? (
        <div className="tote-front-mask">
          <img
            src={`/images/${SHARED_ASSETS.tote.file}`}
            alt=""
            className="asset-img"
            draggable="false"
          />
        </div>
      ) : (
        <div className="tote-placeholder-front">
          <div className="tote-placeholder-body-front">
            <span className="tote-placeholder-brand">{SITE_CONFIG.brandName}</span>
            <span className="tote-placeholder-file">{SHARED_ASSETS.tote.file}</span>
          </div>
        </div>
      )}

      {isLoaded && (
        <span className="tote-wordmark">{SITE_CONFIG.brandName}</span>
      )}
    </div>
  );
}
