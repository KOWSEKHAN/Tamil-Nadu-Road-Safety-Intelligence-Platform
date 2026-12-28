import { createContext, useContext, useState, useEffect } from 'react';
import { resolveDistrict } from '../services/districtResolver';

const CityContext = createContext(null);

export function CityProvider({ citySlug, children }) {
  const [city, setCity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!citySlug) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setCity(null);

    resolveDistrict(citySlug)
      .then((resolved) => {
        if (!cancelled) setCity(resolved);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [citySlug]);

  return (
    <CityContext.Provider value={{ city, loading, error }}>
      {children}
    </CityContext.Provider>
  );
}

export function useCity() {
  return useContext(CityContext);
}
