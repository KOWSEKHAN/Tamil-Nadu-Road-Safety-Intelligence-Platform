import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const BANNER_SLIDES = [
  {
    src: '/images/tamil-nadu-vision.png',
    alt: 'Tamil Nadu Road Safety Vision',
    clipRightArtifact: true,
  },
  {
    src: '/images/accident-risk.png',
    alt: 'Accident Risk Intelligence',
  },
  {
    src: '/images/predictive-ai.png',
    alt: 'Predictive AI Analytics',
  },
  {
    src: '/images/geospatial-intelligence.png',
    alt: 'Geospatial Intelligence',
  },
];

const AUTO_ROTATE_MS = 5000;

export function LandingImageBanner() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % BANNER_SLIDES.length);
    }, AUTO_ROTATE_MS);
    return () => clearInterval(timer);
  }, [paused]);

  function handlePrev() {
    setActiveIndex((prev) => (prev - 1 + BANNER_SLIDES.length) % BANNER_SLIDES.length);
  }

  function handleNext() {
    setActiveIndex((prev) => (prev + 1) % BANNER_SLIDES.length);
  }

  return (
    <section
      aria-label="Road Safety Intelligence Banner Carousel"
      className="landing-carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {BANNER_SLIDES.map((slide, idx) => (
        <img
          key={slide.src}
          src={slide.src}
          alt={slide.alt}
          className="landing-carousel-slide"
          style={{
            opacity: idx === activeIndex ? 1 : 0,
            zIndex: idx === activeIndex ? 1 : 0,
            clipPath: slide.clipRightArtifact ? 'inset(0 6px 0 0)' : undefined,
          }}
        />
      ))}

      <button
        type="button"
        onClick={handlePrev}
        aria-label="Previous slide"
        className="landing-carousel-arrow landing-carousel-arrow-left"
      >
        <ChevronLeft size={20} />
      </button>

      <button
        type="button"
        onClick={handleNext}
        aria-label="Next slide"
        className="landing-carousel-arrow landing-carousel-arrow-right"
      >
        <ChevronRight size={20} />
      </button>

      <div className="landing-carousel-dots" role="tablist" aria-label="Slide indicators">
        {BANNER_SLIDES.map((slide, idx) => (
          <button
            key={slide.src}
            type="button"
            role="tab"
            aria-selected={idx === activeIndex}
            aria-label={`Go to slide ${idx + 1}`}
            onClick={() => setActiveIndex(idx)}
            className={`landing-carousel-dot ${idx === activeIndex ? 'is-active' : ''}`}
          />
        ))}
      </div>
    </section>
  );
}
