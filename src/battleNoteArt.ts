// Decorative pictures for the existing recap lines; the words remain the label.
import { COMBAT_ART } from './combatArtAssets';
import heart from './art/ui/combat-heart.png';

export function battleNoteSource(kind: string): string {
  if (kind === 'heart' || kind === 'risen') return heart;
  if (kind === 'horn') return 'eidolons/horn-ready.webp';
  const motifs: Record<string, string> = {
    level: 'star', ult: 'star', drop: 'bag', found: 'bag', bag: 'bag', fell: 'skull', quest: 'banner',
    bench: 'helmet', learned: 'book', skill: 'star', study: 'book', guest: 'helmet',
    nemesis: 'skull', army: 'banner', king: 'star',
  };
  return COMBAT_ART[motifs[kind] ?? 'star'];
}
