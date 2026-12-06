import { describe, it, expect } from 'vitest'
import { decideRefund, isDepositPaid, noticeHoursBetween } from '../../src/modules/appointments/cancellationRules'

const full12 = { cancellationHours: 12, refundPolicy: 'full' }
const none12 = { cancellationHours: 12, refundPolicy: 'none' }

describe('isDepositPaid', () => {
  it('la seña está paga con partial o paid, y no con el resto', () => {
    expect(isDepositPaid({ paymentStatus: 'partial' })).toBe(true)
    expect(isDepositPaid({ paymentStatus: 'paid' })).toBe(true)
    for (const s of ['pending', 'rejected', 'refunded', 'cancelled']) expect(isDepositPaid({ paymentStatus: s })).toBe(false)
  })
})

describe('noticeHoursBetween', () => {
  it('cuenta las horas de aviso y da negativo si el aviso es posterior al inicio', () => {
    const start = new Date('2026-12-06T15:00:00Z')
    expect(noticeHoursBetween(start, new Date('2026-12-06T03:00:00Z'))).toBe(12)
    expect(noticeHoursBetween(start, new Date('2026-12-06T16:30:00Z'))).toBe(-1.5)
  })
})

describe('decideRefund', () => {
  it('sin seña paga no se devuelve nada', () => {
    expect(decideRefund({ settings: full12, cancelledBy: 'studio', paid: false })).toBe(false)
    expect(decideRefund({ settings: full12, cancelledBy: 'client', paid: false, noticeHours: 48 })).toBe(false)
  })

  it('si cancela el estudio se devuelve siempre, sin mirar la hora ni la política', () => {
    expect(decideRefund({ settings: none12, cancelledBy: 'studio', paid: true })).toBe(true)
  })

  it('la clienta con 12 horas exactas o más recupera la seña; con menos, no', () => {
    expect(decideRefund({ settings: full12, cancelledBy: 'client', paid: true, noticeHours: 12 })).toBe(true)
    expect(decideRefund({ settings: full12, cancelledBy: 'client', paid: true, noticeHours: 11.99 })).toBe(false)
  })

  it('con la política «none» la clienta nunca recupera la seña', () => {
    expect(decideRefund({ settings: none12, cancelledBy: 'client', paid: true, noticeHours: 100 })).toBe(false)
  })

  it('sin horas de aviso informadas no se devuelve', () => {
    expect(decideRefund({ settings: full12, cancelledBy: 'client', paid: true })).toBe(false)
  })

  it('un aviso posterior al inicio no devuelve', () => {
    expect(decideRefund({ settings: full12, cancelledBy: 'client', paid: true, noticeHours: -2 })).toBe(false)
  })
})
