import axios from 'axios';

export const http = axios.create({ baseURL: '/api', timeout: 8000 });

/** Corpo de erro dos contratos REST: mensagem geral e, em 422, os erros por campo. */
export interface ApiErrorBody<Fields = Record<string, string>> {
  message?: string;
  fields?: Fields;
}

/** Resposta HTTP de uma falha; `undefined` para erros de rede, timeout ou fora do Axios. */
export function failedResponse<Fields = Record<string, string>>(error: unknown) {
  return axios.isAxiosError<ApiErrorBody<Fields>>(error) ? error.response : undefined;
}

export function errorStatus(error: unknown) {
  return failedResponse(error)?.status;
}

export function errorMessage(error: unknown, fallback: string) {
  return failedResponse(error)?.data?.message ?? fallback;
}
