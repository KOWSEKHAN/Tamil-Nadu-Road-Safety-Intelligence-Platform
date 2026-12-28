import { Ambulance, Clock, Hospital, Radio } from 'lucide-react';
import { useCity } from '../contexts/CityContext';

export function AmbulancePage() {
  const { city } = useCity();

  const plannedFeatures = [
    {
      icon: Radio,
      title: 'Live Ambulance Tracking',
      desc: 'Integration with state emergency medical dispatch feeds (108 / municipal services) when authorised.',
    },
    {
      icon: Hospital,
      title: 'Nearest Trauma & Hospital Routing',
      desc: 'Identification of nearby emergency hospitals and trauma care centres.',
    },
    {
      icon: Clock,
      title: 'Response Time Analytics',
      desc: 'Historical emergency response time analysis across high-risk corridors.',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card" style={{ borderLeft: '4px solid var(--color-primary)' }}>
        <div className="badge badge-primary" style={{ marginBottom: '10px' }}>
          Future Upgrade — Coming Soon
        </div>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Ambulance size={24} color="var(--color-primary)" />
          {city.city_name} — Emergency & Ambulance Integration
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', marginTop: '8px', maxWidth: '720px' }}>
          This module is reserved for future integration with authorised emergency medical and ambulance dispatch
          systems. Live ambulance locations and emergency dispatch are not currently active.
        </p>
      </div>

      <div className="grid-3">
        {plannedFeatures.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="card">
              <Icon size={22} color="var(--color-primary)" style={{ marginBottom: '10px' }} />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '6px' }}>{f.title}</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>{f.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
