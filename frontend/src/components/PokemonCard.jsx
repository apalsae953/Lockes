import TypeBadge from './TypeBadge';

/** Tarjeta de la Pokédex. `pokemon` sale de toPokemonCard (services/pokeApi.js). */
export default function PokemonCard({ pokemon, onOpen }) {
  return (
    <button type="button" className="pokemon-card" onClick={() => onOpen(pokemon)} style={{ background: `linear-gradient(135deg, var(--type-${pokemon.types[0]}) 0%, var(--bg-dark) 100%)` }}>
      <span className="pokemon-id">#{pokemon.dexNumber}</span>
      <img src={pokemon.image} alt="" className="pokemon-img" loading="lazy" />
      <span className="pokemon-info glass" style={{ background: 'var(--bg-card)', borderRadius: 0, backdropFilter: 'blur(10px)' }}>
        <strong className="pokemon-card-name">{pokemon.name}</strong>
        <span className="types-container">
          {pokemon.types.map(type => <TypeBadge key={type} type={type} />)}
        </span>
      </span>
    </button>
  );
}
