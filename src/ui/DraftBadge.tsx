import type {Review} from '@/content/schema'
import {t} from '@/i18n/ru'
export function DraftBadge({approved, review}: {approved: boolean; review?: Review}) {
  if (!approved) return <p className="draft">{t.draft}</p>
  return review ? <p className="soft small">{t.checked(review.by, review.date)}</p> : null
}
