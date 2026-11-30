import { registerSearch, type SearchItem } from '@/lib/search'
import { FinanceScreen } from './FinanceScreen'
import { PaymentScreen } from './PaymentScreen'
import { PaymentProofScreen } from './PaymentProofScreen'
import { ProofSheet, ReceiptSheet } from './parts'

export const financeScreens = {
  finance: FinanceScreen,
  payment: PaymentScreen,
  paymentProof: PaymentProofScreen,
  // bottom sheets (nav.openSheet)
  finReceipt: ReceiptSheet,
  finProof: ProofSheet,
}

/* ------------------------------- Smart search ----------------------------- */
registerSearch((): SearchItem[] => [
  {
    id: 'fin:page:finance',
    kind: 'page',
    title: 'الرسوم الدراسية',
    subtitle: 'المتبقي، الأقساط، الإيصالات والمنحة الجزئية',
    keywords: ['رسوم', 'الرسوم', 'رسومي', 'قسط', 'أقساط', 'اقساط', 'منحة', 'المنحة الجزئية', 'المتبقي', 'رصيد', 'إيصال', 'كم باقي علي', 'fees', 'tuition', 'balance', 'installment'],
    action: { tab: 'profile', screen: 'finance' },
    weight: 9,
  },
  {
    id: 'fin:page:payment',
    kind: 'page',
    title: 'طريقة السداد',
    subtitle: 'السداد في الصندوق وبيانات التحويل البنكي',
    keywords: ['سداد', 'دفع', 'ادفع', 'كيف أسدد', 'الصندوق', 'تحويل', 'آيبان', 'ايبان', 'حساب بنكي', 'سداد فاتورة', 'apple pay', 'mada', 'مدى', 'iban', 'pay'],
    action: { tab: 'profile', screen: 'payment' },
    weight: 7,
  },
  {
    id: 'fin:page:proof',
    kind: 'page',
    title: 'إرفاق إثبات السداد',
    subtitle: 'ارفع صورة إيصال الصندوق وتتبّع اعتماده',
    keywords: ['إثبات', 'اثبات سداد', 'إيصال', 'ايصال', 'إرفاق', 'رفع إيصال', 'receipt', 'proof'],
    action: { tab: 'profile', screen: 'paymentProof' },
    weight: 6,
  },
])
