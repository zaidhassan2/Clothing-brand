import React, { useEffect, useState } from 'react';
import { getWornImages } from '../data/wornLooks.js';
import './WornPreview.css';

export default function WornPreview({ garment, isBack, busy }) {
  const [showGarment, setShowGarment] = useState(false);
  const [missing, setMissing] = useState(false);
  const [front, back] = getWornImages(garment.id);
  const file = isBack ? back : front;

  useEffect(() => {
    setShowGarment(false);
  }, [garment.id]);

  useEffect(() => {
    setMissing(false);
  }, [file]);

  if (busy || missing) return null;

  return (
    <>
      {!showGarment && (
        <div className="worn-preview">
          <img
            key={file}
            src={`/images/${file}`}
            alt={`Model wearing ${garment.name}`}
            onError={() => setMissing(true)}
          />
        </div>
      )}
      <button
        type="button"
        className="worn-toggle"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => setShowGarment((value) => !value)}
      >
        {showGarment ? 'See it worn' : 'See the garment'}
      </button>
    </>
  );
}
