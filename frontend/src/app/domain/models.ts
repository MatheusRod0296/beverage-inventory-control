export const NAME_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 500;
export const PRICE_MAX = 9999999999.99;

export interface Category {
  id: string;
  name: string;
  description: string | null;
  deleted_at: string | null;
  created_at: string;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  deleted_at: string | null;
  created_at: string;
}

export interface ProductStock extends Product {
  category_name: string;
  quantity_total: number;
}

export type ProductSort = 'category' | 'name' | 'quantity';

export interface ProductQuery {
  page: number;
  pageSize?: number;
  categoryId?: string | null;
  name?: string | null;
  sort?: ProductSort;
}

export interface ProductPage {
  items: ProductStock[];
  total: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  category_id: string;
  category_name: string;
  quantity_total: number;
  last_exit_date: string | null;
}

export interface InventoryItem {
  id: string;
  product_id: string;
  entry_date: string;
  active: boolean;
  exit_date: string | null;
}

export interface CategoryInput {
  name: string;
  description: string | null;
}

export interface ProductInput {
  category_id: string;
  name: string;
  description: string | null;
  price: number;
}

export interface PublicMenuItem {
  product_id: string;
  name: string;
  description: string | null;
  price: number;
  category_id: string;
  category_name: string;
}

export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

export function isNameValid(raw: string): boolean {
  const name = normalizeName(raw);
  return name.length >= 1 && name.length <= NAME_MAX_LENGTH;
}

export function isDescriptionValid(raw: string | null | undefined): boolean {
  return raw == null || raw.length <= DESCRIPTION_MAX_LENGTH;
}

export function normalizePrice(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.round(raw * 100) / 100 : Number.NaN;
}

export function isPriceValid(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= PRICE_MAX;
}

export function formatPrice(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}
