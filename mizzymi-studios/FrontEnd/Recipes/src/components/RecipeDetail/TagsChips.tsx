import styles from './TagsChips.module.css';

type Tag = string | { name: string };

type Props = { tags: Tag[] };

export default function TagsChips({ tags }: Props) {
  if (!Array.isArray(tags) || tags.length === 0) return null;
  const items = tags.map((t) => (typeof t === 'string' ? t : t?.name)).filter(Boolean) as string[];
  if (!items.length) return null;

  return (
    <div className={styles.container}>
      {items.map((tag, i) => (
        <span key={`${tag}-${i}`} className={styles.tag}>{tag}</span>
      ))}
    </div>
  );
}
