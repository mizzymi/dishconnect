import React from "react";
import { Typography } from "@mui/material";
import RestaurantMenuIcon from "@mui/icons-material/RestaurantMenu";
import s from "./BrandTitle.module.css";

type Props = {
  onClick: () => void;
  mobile?: boolean;
};

const BrandTitle: React.FC<Props> = ({ onClick, mobile }) => {
  return (
    <Typography
      component="div"
      className={`${s.brand} ${mobile ? s.mobile : s.desktop}`}
      onClick={onClick}
      aria-label="Ir a recetas"
    >
      <RestaurantMenuIcon className={s.icon} />
      DishConnect
    </Typography>
  );
};

export default BrandTitle;
