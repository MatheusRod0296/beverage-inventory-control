import { describe, expect, it } from 'vitest';
import {
  DESCRIPTION_MAX_LENGTH,
  NAME_MAX_LENGTH,
  isDescriptionValid,
  isNameValid,
  isPositiveInteger,
  normalizeName,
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
