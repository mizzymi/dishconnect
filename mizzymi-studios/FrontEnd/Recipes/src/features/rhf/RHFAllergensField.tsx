import { Controller, useFormContext } from 'react-hook-form';
import AllergensGrid, { type AllergenOption } from '../presentational/AllergensGrid';

type Props = {
  name: string;
  options: AllergenOption[];
  label?: string;
};

export default function RHFAllergensField({ name, options, label }: Props) {
  const { control } = useFormContext();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <AllergensGrid
          options={options}
          value={field.value || []}
          onChange={field.onChange}
          label={label}
        />
      )}
    />
  );
}
