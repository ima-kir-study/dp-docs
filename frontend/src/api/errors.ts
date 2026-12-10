export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const NETWORK_ERROR = 'Не удалось связаться с сервером. Проверьте, что backend запущен.'
export const EXPIRED_ERROR = 'Документ не найден или срок его хранения истёк. Загрузите файл заново.'
export const ANALYZE_UNAVAILABLE = 'Сервис анализа недоступен. Попробуйте позже.'

const messagesByStatus: Record<number, string> = {
  400: 'Не удалось прочитать документ',
  404: EXPIRED_ERROR,
  410: EXPIRED_ERROR,
  413: 'Файл превышает допустимый размер',
  415: 'Формат не поддерживается',
  422: 'Не удалось прочитать документ',
}

export function messageForStatus(status: number): string {
  if (messagesByStatus[status]) return messagesByStatus[status]
  if (status >= 500) return 'Ошибка на сервере. Попробуйте ещё раз позже.'
  return 'Что-то пошло не так. Попробуйте ещё раз.'
}

export async function errorFromResponse(response: Response): Promise<ApiError> {
  let detail: unknown
  try {
    detail = (await response.json())?.detail
  } catch {
    detail = undefined
  }

  if (typeof detail === 'string' && /[а-яё]/i.test(detail)) {
    return new ApiError(response.status, detail)
  }
  return new ApiError(response.status, messageForStatus(response.status))
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Что-то пошло не так. Попробуйте ещё раз.'
}
