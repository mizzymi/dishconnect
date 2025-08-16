import { useState } from 'react';
import styles from './ChipsInput.module.css';

type Props = {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  label?: string;
};

export default function ChipsInput({ value, onChange, placeholder, label }: Props) {
  const [input, setInput] = useState('');

  const addMany = (raw: string) => {
    const parts = raw.split(',').map(p => p.trim()).filter(Boolean);
    if (!parts.length) return;
    const set = new Set(value.map(v => v.toLowerCase()));
    const merged = [...value, ...parts.filter(p => !set.has(p.toLowerCase()))];
    onChange(merged);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addMany(input);
      setInput('');
    }
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (v.includes(',')) {
      addMany(v);
      setInput('');
    } else {
      setInput(v);
    }
  };

  const remove = (chip: string) => onChange(value.filter(v => v !== chip));

  return (
    <section className={styles.section}>
      {label && <h3 className={styles.heading}>{label}</h3>}
      <input
        className={styles.input}
        value={input}
        onChange={onInputChange}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
      />
      <div className={styles.chips}>
        {value.map((chip, i) => (
          <span key={`${chip}-${i}`} className={styles.chip}>
            {chip}
            <button type="button" onClick={() => remove(chip)} className={styles.del} aria-label={`Eliminar ${chip}`}>
              &times;
            </button>
          </span>
        ))}
      </div>
    </section>
  );
}
