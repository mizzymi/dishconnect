import styles from './TitleAuthor.module.css';

type Props = {
  title: string;
  authorId?: string;
  authorUsername?: string;
  onAuthorClick: (id?: string) => void;
};

export default function TitleAuthor({ title, authorId, authorUsername, onAuthorClick }: Props) {
  return (
    <header className={styles.header}>
      <h2 className={styles.title}>{title}</h2>
      {authorUsername && (
        <p className={styles.byline}>
          Por: {' '}
          <button type="button" className={styles.link} onClick={() => onAuthorClick(authorId)}>
            @{authorUsername}
          </button>
        </p>
      )}
    </header>
  );
}
