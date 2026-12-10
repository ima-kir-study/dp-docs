import type { Category } from '../api/types'

export const categoryTitles: Record<Category, string> = {
  email: 'Email',
  phone: 'Телефон',
  person: 'ФИО',
  password: 'Пароль',
  token: 'Токен / ключ',
  confidential: 'Коммерческая информация',
}

export const categoryOrder: Category[] = ['email', 'phone', 'person', 'password', 'token', 'confidential']

export function categoryTitle(category: string): string {
  return categoryTitles[category as Category] ?? category
}
