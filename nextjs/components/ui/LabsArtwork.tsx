import s from './labs-artwork.module.css';

export default function LabsArtwork({ active = false, embedded = false }: { active?: boolean; embedded?: boolean }) {
  return <div className={s.artwork} data-active={active} data-embedded={embedded} aria-hidden="true">
    <div className={s.orbit}><span /></div>
    <div className={s.orbit}><span /></div>
    <div className={s.sphere} />
    <div className={s.scan} />
  </div>;
}
