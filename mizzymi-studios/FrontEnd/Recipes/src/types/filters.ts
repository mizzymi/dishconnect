export interface FiltersState {
  difficultyFilter: string;
  maxStepsFilter: string;
  searchText: string;
  excludeAllergens: string[];
}

export interface TagOption {
  value: string;
  label: string;
}
