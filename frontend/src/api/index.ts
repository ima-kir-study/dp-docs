import { httpApi } from './client'
import { mockApi } from './mock'
import type { Api } from './types'

export const api: Api = import.meta.env.VITE_API_MOCK === 'true' ? mockApi : httpApi

export { ApiError, errorMessage } from './errors'
export type * from './types'
