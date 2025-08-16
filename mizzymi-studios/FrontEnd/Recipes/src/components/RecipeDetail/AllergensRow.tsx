import { ALLERGENS } from '../../constants/allergens';
import { toCamelCaseFileName } from '../../utils/strings';
import styles from './AllergensRow.module.css';

type Props = { allergens: string[] };

export default function AllergensRow({ allergens }: Props) {
  if (!Array.isArray(allergens) || allergens.length === 0) return null;

  return (
    <div className={styles.row} aria-label="Alérgenos presentes">
      {allergens.map((id) => {
        const a = ALLERGENS.find((x) => x.id === id);
        if (!a) return null;
        return (
          <img
            key={id}
            src={`/allergy/${toCamelCaseFileName(a.es)}.png`}
            alt={a.es}
            title={a.es}
            className={styles.icon}
          />
        );
      })}
    </div>
  );
}
