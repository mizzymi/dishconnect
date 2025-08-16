import styles from './RecipeHeroImage.module.css';

type Props = { src?: string; alt: string };

export default function RecipeHeroImage({ src, alt }: Props) {
  if (!src) return null;
  return <img src={src} alt={alt} className={styles.img} />;
}
