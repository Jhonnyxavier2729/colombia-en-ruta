import { findTour, regions, tours, type Tour } from '../data/catalog';
import { useI18n } from '../i18n/I18n';

export default function TourSelect({ id, label, value, onSelect, className = 'field' }: {
  id: string;
  label: string;
  value: Tour;
  onSelect: (tour: Tour) => void;
  className?: string;
}) {
  const i18n = useI18n();
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value.id} onChange={(event) => {
        const next = findTour(event.target.value);
        if (next) onSelect(next);
      }}>
        {regions.map((region) => (
          <optgroup key={region.id} label={i18n.region(region).name}>
            {tours.filter((tour) => tour.regionId === region.id).map((item) => (
              <option key={item.id} value={item.id}>{i18n.tour(item).title}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
