import { describe, it, expect } from 'vitest'
import { isExpectedPayment } from '../../src/modules/payments/paidAmount'
import { rejectionNote } from '../../src/modules/payments/paymentReasons'

describe('isExpectedPayment', () => {
  it('acepta el monto exacto en pesos', () => {
    expect(isExpectedPayment(5000, { amount: 5000, currency: 'ARS' })).toBe(true)
  })

  it('acepta un monto mayor (pagó de más)', () => {
    expect(isExpectedPayment(5000, { amount: 7000, currency: 'ARS' })).toBe(true)
  })

  it('rechaza un monto menor', () => {
    expect(isExpectedPayment(5000, { amount: 4999, currency: 'ARS' })).toBe(false)
  })

  it('tolera una diferencia de menos de medio centavo', () => {
    expect(isExpectedPayment(5000, { amount: 4999.996, currency: 'ARS' })).toBe(true)
  })

  it('rechaza otra moneda aunque el número alcance', () => {
    expect(isExpectedPayment(5000, { amount: 9000, currency: 'USD' })).toBe(false)
  })

  it('rechaza si falta la moneda o el monto, porque no se puede verificar', () => {
    expect(isExpectedPayment(5000, { amount: 5000 })).toBe(false)
    expect(isExpectedPayment(5000, { currency: 'ARS' })).toBe(false)
    expect(isExpectedPayment(5000, { amount: null, currency: 'ARS' })).toBe(false)
  })

  it('rechaza un monto que no es un número finito', () => {
    expect(isExpectedPayment(5000, { amount: Number.NaN, currency: 'ARS' })).toBe(false)
    expect(isExpectedPayment(5000, { amount: Infinity, currency: 'ARS' })).toBe(false)
  })
})

describe('rejectionNote', () => {
  it('explica el motivo cuando Mercado Pago manda un código conocido', () => {
    expect(rejectionNote('rejected', 'cc_rejected_insufficient_amount')).toBe('Pago rechazado: fondos insuficientes')
  })

  it('usa una frase genérica con un código desconocido o sin código', () => {
    expect(rejectionNote('rejected', 'algo_nuevo')).toBe('Pago rechazado')
    expect(rejectionNote('rejected')).toBe('Pago rechazado')
  })

  it('un pago cancelado se dice cancelado', () => {
    expect(rejectionNote('cancelled', 'cc_rejected_other_reason')).toBe('Pago cancelado')
  })
})
