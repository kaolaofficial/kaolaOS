/// <reference types="vite/client" />

declare module 'virtual:kaola-recipes' {
  import type { StoreRecipe } from './types';
  const recipes: StoreRecipe[];
  export default recipes;
}
