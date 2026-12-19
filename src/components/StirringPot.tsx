interface Props {
  reducedMotion: boolean;
}

export function StirringPot({ reducedMotion }: Props) {
  return (
    <div className="stirring-pot" role="status" aria-live="polite" aria-atomic="true">
      <svg className="stirring-pot__drawing" viewBox="0 0 260 190" aria-hidden="true">
        <ellipse className="stirring-pot__shadow" cx="130" cy="165" rx="82" ry="11" />
        <path className="stirring-pot__handle" d="M58 96H34c-12 0-12 18 0 18h27M202 96h24c12 0 12 18 0 18h-27" />
        <path className="stirring-pot__body" d="M55 82h150l-12 66c-2 12-12 20-24 20H91c-12 0-22-8-24-20L55 82Z" />
        <ellipse className="stirring-pot__rim" cx="130" cy="82" rx="75" ry="22" />
        <ellipse className="stirring-pot__contents" cx="130" cy="82" rx="64" ry="15" />
        <path className="stirring-pot__swirl" d="M82 82c22-13 74-13 96 0-22 13-74 13-96 0Z" />
        <g className="stirring-pot__spoon">
          <path className="stirring-pot__spoon-handle" d="M188 22 139 91" />
          <ellipse className="stirring-pot__spoon-bowl" cx="132" cy="102" rx="13" ry="20" transform="rotate(35 132 102)" />
        </g>
      </svg>
      <p>{reducedMotion ? "Mixing your recipe…" : "Stirring the pot…"}</p>
      <span>Good things are worth a quick stir.</span>
    </div>
  );
}
