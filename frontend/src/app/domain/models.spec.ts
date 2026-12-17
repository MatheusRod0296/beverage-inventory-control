import { describe, expect, it } from 'vitest';
import {
  DESCRIPTION_MAX_LENGTH,
  NAME_MAX_LENGTH,
  formatPrice,
  isDescriptionValid,
  isNameValid,
  isPositiveInteger,
  isPriceValid,
  normalizeName,
  normalizePrice,
} from './models';

describe('normalizeName', () => {
  it('remove espaços nas pontas e colapsa espaços internos', () => {
    expect(normalizeName('  Água   mineral  ')).toBe('Água mineral');
  });

  it('mantém string vazia quando só há espaços', () => {
    expect(normalizeName('   ')).toBe('');
  });
});

describe('isPositiveInteger', () => {
  it('aceita inteiros positivos', () => {
    expect(isPositiveInteger(1)).toBe(true);
    expect(isPositiveInteger(42)).toBe(true);
  });

  it('rejeita zero, negativos, decimais e tipos não numéricos', () => {
    expect(isPositiveInteger(0)).toBe(false);
    expect(isPositiveInteger(-3)).toBe(false);
    expect(isPositiveInteger(1.5)).toBe(false);
    expect(isPositiveInteger('2')).toBe(false);
    expect(isPositiveInteger(Number.NaN)).toBe(false);
    expect(isPositiveInteger(Number.POSITIVE_INFINITY)).toBe(false);
  });
});

describe('isNameValid', () => {
  it('rejeita nome vazio ou só com espaços', () => {
    expect(isNameValid('')).toBe(false);
    expect(isNameValid('   ')).toBe(false);
  });

  it('respeita o limite de 120 caracteres após normalização', () => {
    expect(isNameValid('a'.repeat(NAME_MAX_LENGTH))).toBe(true);
    expect(isNameValid('a'.repeat(NAME_MAX_LENGTH + 1))).toBe(false);
    expect(isNameValid('a  '.repeat(60))).toBe(true);
  });
});

describe('isDescriptionValid', () => {
  it('aceita descrição ausente', () => {
    expect(isDescriptionValid(null)).toBe(true);
    expect(isDescriptionValid(undefined)).toBe(true);
  });

  it('respeita o limite de 500 caracteres', () => {
    expect(isDescriptionValid('x'.repeat(DESCRIPTION_MAX_LENGTH))).toBe(true);
    expect(isDescriptionValid('x'.repeat(DESCRIPTION_MAX_LENGTH + 1))).toBe(false);
  });
});

describe('isPriceValid', () => {
  it('aceita preços maiores ou iguais a zero', () => {
    expect(isPriceValid(0)).toBe(true);
    expect(isPriceValid(12.5)).toBe(true);
  });

  it('rejeita negativos, NaN, infinitos e tipos não numéricos', () => {
    expect(isPriceValid(-0.01)).toBe(false);
    expect(isPriceValid(Number.NaN)).toBe(false);
    expect(isPriceValid(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isPriceValid('10')).toBe(false);
  });
});

describe('normalizePrice', () => {
  it('arredonda para duas casas decimais', () => {
    expect(normalizePrice(12.345)).toBe(12.35);
    expect(normalizePrice(0.1 + 0.2)).toBe(0.3);
  });

  it('retorna NaN para valores não numéricos', () => {
    expect(normalizePrice(null)).toBeNaN();
  });
});

describe('formatPrice', () => {
  it('formata em reais', () => {
    expect(formatPrice(12.5)).toContain('12,50');
    expect(formatPrice(12.5)).toContain('R$');
  });
});
