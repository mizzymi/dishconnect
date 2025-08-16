import { useFieldArray, useFormContext } from 'react-hook-form';
import StepsList from '../presentational/StepsList';

type Props = { name: string; label?: string };

export default function RHFStepsField({ name, label }: Props) {
  const { control } = useFormContext();
  const { fields, append, remove, update } = useFieldArray({ control, name });

  const steps = fields.map(f => (f as any).text || '');
  const onChange = (next: string[]) => {
    next.forEach((text, i) => {
      if (fields[i]) update(i, { ...(fields[i] as any), text });
    });
    if (next.length > fields.length) {
      for (let i = fields.length; i < next.length; i++) append({ text: next[i] });
    } else if (next.length < fields.length) {
      for (let i = fields.length - 1; i >= next.length; i--) remove(i);
    }
  };

  return <StepsList steps={steps} onChange={onChange} label={label ?? 'Pasos *'} />;
}
