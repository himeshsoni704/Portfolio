import InteractiveGrass from './InteractiveGrass';

// LIMINAL GRASS — pale, foggy variant of the interactive meadow,
// used along the hero's base. Same engine as the World 2 desktop
// wallpaper (wind, cursor parting, spring-back), liminal palette.
export default function LiminalGrass({ className = '' }: { className?: string }) {
  return <InteractiveGrass className={className} palette="liminal" testId="liminal-grass" />;
}

export { InteractiveGrass };
