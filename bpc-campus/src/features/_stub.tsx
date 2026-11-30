import { Hammer } from '@phosphor-icons/react'
import { Screen, EmptyState } from '@/ui'

/** Temporary placeholder used until a feature screen is implemented. */
export function stub(title: string) {
  return function Stub() {
    return (
      <Screen title={title}>
        <EmptyState icon={Hammer} title={title} message="قيد الإنشاء" />
      </Screen>
    )
  }
}
