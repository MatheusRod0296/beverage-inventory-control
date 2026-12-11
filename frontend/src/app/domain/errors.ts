interface ErrorLike {
  code?: string | null;
  message?: string | null;
  details?: string | null;
}

const DEFAULT_FALLBACK = 'Não foi possível concluir a operação.';

export function describeError(error: unknown, fallback = DEFAULT_FALLBACK): string {
  const candidate = (error ?? {}) as ErrorLike;
  const code = candidate.code ?? '';
  const message = (candidate.message ?? '').toLowerCase();
  const details = candidate.details?.trim();

  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
    return 'E-mail ou senha inválidos.';
  }

  if (code === '23505') {
    return 'Já existe um registro com esse nome.';
  }

  if (code === 'CT001') {
    return 'Categoria possui produtos ativos.';
  }

  if (code === 'CT002') {
    return 'Categoria não encontrada.';
  }

  if (code === 'CT003') {
    return 'Categoria indisponível para cadastro de produto.';
  }

  if (code === 'QT001') {
    return 'Informe um inteiro positivo.';
  }

  if (code === 'QT002') {
    return 'Produto indisponível para movimentação.';
  }

  if (code === 'QT003') {
    return details ? `Estoque insuficiente. Disponível: ${details}.` : 'Estoque insuficiente.';
  }

  if (code === 'QT004') {
    return 'Produto não encontrado.';
  }

  if (code === '42501') {
    return 'Sessão inválida. Faça login.';
  }

  if (
    message.includes('failed to fetch') ||
    message.includes('networkerror') ||
    message.includes('network request failed')
  ) {
    return 'Falha de conexão. Tente novamente.';
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}
