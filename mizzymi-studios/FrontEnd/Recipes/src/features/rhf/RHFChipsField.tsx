import { Controller, useFormContext } from 'react-hook-form';
import ChipsInput from '../presentational/ChipsInput';

type Props = { name: string; label: string; placeholder?: string };

export default function RHFChipsField({ name, label, placeholder }: Props) {
  const { control } = useFormContext();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <ChipsInput
          value={field.value || []}
          onChange={field.onChange}
          label={label}
          placeholder={placeholder}
        />
      )}
    />
  );
}
