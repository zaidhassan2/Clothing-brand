import React, { useEffect, useState } from 'react';
import { getWornImages } from '../data/wornLooks.js';
import Turntable from './Turntable.jsx';
import './WornPreview.css';

export default function WornPreview({ garment, isBack, busy, onFace }) {
  const [showGarment, setShowGarment] = useState(false);
  const [missing, setMissing] = useState(false);
  const [front, back] = getWornImages(garment.id);

  useEffect(() => {
    setShowGarment(false);
    setMissing(false);
  }, [garment.id]);

  if (busy || missing) return null;

  return (
    <>
      {!showGarment && (
        <div className="worn-preview">
          <Turntable
            key={garment.id}
            front={front}
            back={back}
            isBack={isBack}
            onFace={onFace}
            onError={() => setMissing(true)}
            alt={`Model wearing ${garment.name}`}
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
