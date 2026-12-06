import { describe, it, expect } from 'vitest'
import { isArgentineMobile, phoneSchema, assertValidPhone } from '../../src/app/validators/phone'
import { formatDateDMY } from '../../src/app/utils/dateFormat'
import { makePlaceholderEmail, isPlaceholderEmail, visibleEmail } from '../../src/app/utils/placeholderEmail'

describe('isArgentineMobile (RF-02)', () => {
  it.each([
    '11 2345-6789', '1123456789', '+54 9 11 2345-6789', '5491123456789', '011 15 2345-6789', '(376) 412-3456', '3764123456',
  ])('acepta %s', value => {
    expect(isArgentineMobile(value)).toBe(true)
  })

  it.each([
    '', '12345', '0000000000', 'abcdefghij', '+1 415 555 2671', '999999999999999', '11 2345-678',
  ])('rechaza %j', value => {
    expect(isArgentineMobile(value)).toBe(false)
  })
})

describe('phoneSchema y assertValidPhone', () => {
  it('el esquema recorta los espacios de los bordes y no cambia el resto', () => {
    expect(phoneSchema.parse('  11 2345-6789  ')).toBe('11 2345-6789')
  })

  it('el esquema rechaza más de 20 caracteres (VarChar(20))', () => {
    expect(phoneSchema.safeParse('11 2345-6789 11 2345-6789').success).toBe(false)
  })

  it('assertValidPhone deja pasar el vacío y lo no informado, y lanza con un número malo', () => {
    expect(() => assertValidPhone(undefined)).not.toThrow()
    expect(() => assertValidPhone('')).not.toThrow()
    expect(() => assertValidPhone('123')).toThrow()
  })
})

describe('formatDateDMY', () => {
  it('pasa AAAA-MM-DD a DD/MM/AAAA', () => {
    expect(formatDateDMY('2026-11-21')).toBe('21/11/2026')
  })

  it('si no tiene forma de fecha, lo devuelve como vino', () => {
    expect(formatDateDMY('21/11/2026')).toBe('21/11/2026')
    expect(formatDateDMY('mañana')).toBe('mañana')
  })
})

describe('correo interno de las clientas sin correo', () => {
  it('se reconoce y se muestra siempre en blanco', () => {
    const placeholder = makePlaceholderEmail()
    expect(isPlaceholderEmail(placeholder)).toBe(true)
    expect(visibleEmail(placeholder)).toBe('')
  })

  it('un correo real se muestra tal cual', () => {
    expect(isPlaceholderEmail('ana@example.com')).toBe(false)
    expect(visibleEmail('ana@example.com')).toBe('ana@example.com')
  })

  it('no explota con null o undefined', () => {
    expect(isPlaceholderEmail(null)).toBe(false)
    expect(visibleEmail(undefined)).toBe('')
  })
})
