export interface Todo {
  id: number;
  text: string;
  finished: boolean;
  important: boolean;
  createdAt: number;
  editing?: boolean;
  list: number; // 0 = all, 1,2,3 = other specific lists
}
