import { SaveButton } from '../save/';
import { StarRatingEditor } from '../rating';
import { LikeBar } from '../likebar';
import styles from './ActionBar.module.css';

type Props = {
    recipeId: string;
    avgRating: number;
    mineRating: number | null;
};

export default function ActionBar({ recipeId, avgRating, mineRating }: Props) {
    return (
        <div className={styles.bar}>
            <div className={styles.inline}>
                <StarRatingEditor recipeId={recipeId} initialAvg={avgRating} initialMine={mineRating} />
                <LikeBar recipeId={recipeId} />
            </div>
            <SaveButton recipeId={recipeId} />
        </div>
    );
}
