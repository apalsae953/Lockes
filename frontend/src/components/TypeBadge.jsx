import { TYPE_ES } from '../constants/typeData';

export default function TypeBadge({ type, children, style }) {
  return (
    <span className="type-badge" style={{ background: `var(--type-${type})`, color: '#000', ...style }}>
      {TYPE_ES[type] || type}{children}
    </span>
  );
}
