import { Search } from 'lucide-react';

export default function SearchInput({ value, onChange, label, ...props }) {
  return (
    <div className="search-input">
      <Search size={18} aria-hidden="true" />
      <input type="search" className="input" aria-label={label} placeholder={label} value={value} onChange={e => onChange(e.target.value)} {...props} />
    </div>
  );
}
