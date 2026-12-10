import type { Category } from '../../api/types'
import { categoryTitle } from '../../lib/categories'
import styles from './CategoryTag.module.css'

export function CategoryTag({ category }: { category: Category }) {
  return (
    <span className={styles.tag} data-category={category}>
      {categoryTitle(category)}
    </span>
  )
}
