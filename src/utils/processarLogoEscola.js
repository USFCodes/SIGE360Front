import { API_BASE } from '@/utils/api-base';
const API_URL = `${API_BASE}/api/v1/accounts`;
const TIPOS_IMAGEM_SUPORTADOS = ['image/jpeg', 'image/png', 'image/webp'];
const LIMITE_IMAGEM_BYTES = 5 * 1024 * 1024;

export async function processarLogoEscola(file) {
  if (!TIPOS_IMAGEM_SUPORTADOS.includes(file?.type)) {
    throw new Error('Selecione uma imagem JPEG, PNG ou WebP.');
  }
  if (file.size > LIMITE_IMAGEM_BYTES) {
    throw new Error('A imagem excede o limite de envio de 5 MB.');
  }

  const formData = new FormData();
  formData.append('logo', file);

  const response = await fetch(`${API_URL}/escolas/logo`, {
    method: 'POST',
    credentials: 'include',
    body: formData
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success !== true || typeof data.data?.logo_url !== 'string') {
    throw new Error(data.message || `Não foi possível preparar o logótipo (HTTP ${response.status}).`);
  }
  return data.data.logo_url;
}
