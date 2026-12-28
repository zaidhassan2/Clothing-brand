import React from 'react';
import './showcase.css';

const PEOPLE = [
  { file: 'model-women.webp', slot: 'women' },
  { file: 'model-boys.webp', slot: 'boy' },
  { file: 'model-men.webp', slot: 'men' },
  { file: 'model-girls.webp', slot: 'girl' },
];

export default function Banner({ reducedMotion }) {
  const goTo = (id) =>
    document.getElementById(id)?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });

  return (
    <section id="home" className="banner" aria-labelledby="banner-heading">
      <div className="banner-copy">
        <p className="eyebrow banner-eyebrow">New season collection</p>
        <h2 id="banner-heading" className="banner-title">
          Everyday wear for the whole family
        </h2>
        <p className="banner-text">Men, women and kids. Easy fits in cotton, knit and denim.</p>
        <div className="banner-actions">
          <button type="button" className="btn-flat btn-primary" onClick={() => goTo('collection')}>
            Shop the collection
          </button>
          <button type="button" className="btn-flat btn-secondary" onClick={() => goTo('top')}>
            Browse the rail
          </button>
        </div>
      </div>

      <div className="banner-people" aria-hidden="true">
        {PEOPLE.map((person) => (
          <img
            key={person.file}
            className={`banner-person banner-person--${person.slot}`}
            src={`/images/${person.file}`}
            alt=""
            onError={(event) => {
              event.currentTarget.style.display = 'none';
            }}
          />
        ))}
      </div>
    </section>
  );
}
