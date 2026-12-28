import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { apiRequest } from '../services/api';
import { DistrictCard } from './DistrictCard';
import { LoadingState, EmptyState, ErrorState } from './common/StateViews';

export function DistrictExplorer() {
  const [districts, setDistricts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSlug, setSelectedSlug] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    setError(null);
    const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    apiRequest(`/cities${query}`)
      .then((res) => setDistricts(res.cities || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [search]);

  function handleSelect(item) {
    setSelectedSlug(item.city_slug);
    navigate(`/city/${item.city_slug}`);
  }

  return (
    <section id="district-explorer" style={{ marginTop: '40px', scrollMarginTop: '140px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', marginBottom: '18px' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>
            Tamil Nadu District Explorer ({districts.length} Districts)
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
            Select any district to inspect verified road safety records, hotspots, and route analysis.
          </p>
        </div>

        <div style={{ position: 'relative', width: '260px' }}>
          <Search size={16} color="var(--color-text-secondary)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
          <input
            type="search"
            className="input"
            placeholder="Filter districts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '36px' }}
            aria-label="Filter districts"
          />
        </div>
      </div>

      {loading && <LoadingState message="Loading registered districts..." />}
      {error && <ErrorState message={error} />}
      {!loading && !error && districts.length === 0 && (
        <EmptyState
          title="No matching districts found"
          description="Try a different search term to locate a registered Tamil Nadu district."
        />
      )}
      {!loading && !error && districts.length > 0 && (
        <div className="grid-4">
          {districts.map((item) => (
            <DistrictCard
              key={item.city_id}
              item={item}
              isSelected={selectedSlug === item.city_slug}
              onSelect={handleSelect}
            />
          ))}
        </div>
      )}
    </section>
  );
}
