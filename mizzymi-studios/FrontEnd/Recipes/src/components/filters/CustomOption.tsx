import { type FC } from "react";
import { components, type OptionProps } from "react-select";
import type { TagOption } from "../../types/filters";

const CustomOption: FC<OptionProps<TagOption, true>> = (props) => {
  return (
    <components.Option {...props}>
      <div>{props.data.label}</div>
    </components.Option>
  );
};

export default CustomOption;
