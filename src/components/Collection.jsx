import React, { useRef, useState } from 'react';
import { GARMENTS } from '../data/catalog.js';
import { formatPrice } from '../config.js';
import { tossIntoTote } from '../effects/flyToTote.js';
import './showcase.css';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'men', label: 'Men' },
  { id: 'women', label: 'Women' },
  { id: 'kids', label: 'Kids' },
];
const FIRST_COUNT = 8;

function ProductCard({ garment, added, onAdd }) {
  const [size, setSize] = useState(garment.defaultSize);
  const [adding, setAdding] = useState(false);
  const pictureRef = useRef(null);

  const handleAdd = () => {
    setAdding(true);
    tossIntoTote(pictureRef.current, () => {
      setAdding(false);
      onAdd(garment.id, size);
    });
  };

  return (
    <li className="product-card">
      <div className="product-media">
        <img ref={pictureRef} src={`/images/${garment.frontImage}`} alt={garment.name} loading="lazy" />
        <img className="product-media-back" src={`/images/${garment.backImage}`} alt="" loading="lazy" />
      </div>
      <p className="product-category">{garment.category}</p>
      <h3 className="product-name">{garment.name}</h3>
      <p className="product-price">{formatPrice(garment.price)}</p>
      <div className="product-buy">
        <select
          className="product-size"
          value={size}
          onChange={(event) => setSize(event.target.value)}
          disabled={added}
          aria-label={`Size for ${garment.name}`}
        >
          {garment.sizes.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`btn-flat btn-primary product-add${added ? ' is-added' : ''}`}
          disabled={added || adding}
          onClick={handleAdd}
        >
          {added ? 'Added' : adding ? 'Adding' : 'Add to tote'}
        </button>
      </div>
    </li>
  );
}

export default function Collection({ addedIds, onGarmentAdded }) {
  const [filter, setFilter] = useState('all');
  const [showAll, setShowAll] = useState(false);
  const matches = GARMENTS.filter((g) => filter === 'all' || g.department === filter);
  const visible = showAll ? matches : matches.slice(0, FIRST_COUNT);

  return (
    <section id="collection" className="collection" aria-labelledby="collection-heading">
      <div className="section-header-row">
        <div>
          <p className="eyebrow muted">Shop</p>
          <h2 id="collection-heading" className="section-heading">
            The collection
          </h2>
        </div>
        <div className="collection-filters" role="group" aria-label="Filter products">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`collection-filter${filter === item.id ? ' is-selected' : ''}`}
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="product-grid">
        {visible.map((garment) => (
          <ProductCard
            key={garment.id}
            garment={garment}
            added={addedIds.has(garment.id)}
            onAdd={onGarmentAdded}
          />
        ))}
      </ul>

      {matches.length > FIRST_COUNT && (
        <button
          type="button"
          className="btn-flat btn-secondary collection-more"
          onClick={() => setShowAll((value) => !value)}
        >
          {showAll ? 'Show fewer' : `Show all ${matches.length}`}
        </button>
      )}
    </section>
  );
}
