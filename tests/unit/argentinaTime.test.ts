import { describe, it, expect } from 'vitest'
import { argentinaParts, todayArgentinaStr, appointmentInstant, argentinaWallClock } from '../../src/app/utils/argentinaTime'

// El servidor corre en UTC y los turnos están en hora de Argentina (UTC-3, sin horario de verano).
describe('argentinaTime', () => {
  it('a las 23:30 UTC todavía es el mismo día en Argentina (20:30)', () => {
    expect(argentinaParts(new Date('2026-12-06T23:30:00Z'))).toEqual({ date: '2026-12-06', time: '20:30' })
  })

  it('a las 02:00 UTC Argentina sigue en el día anterior (23:00)', () => {
    expect(argentinaParts(new Date('2026-12-07T02:00:00Z'))).toEqual({ date: '2026-12-06', time: '23:00' })
    expect(todayArgentinaStr(new Date('2026-12-07T02:00:00Z'))).toBe('2026-12-06')
  })

  it('el cambio de día de Argentina es a las 03:00 UTC', () => {
    expect(todayArgentinaStr(new Date('2026-12-07T02:59:00Z'))).toBe('2026-12-06')
    expect(todayArgentinaStr(new Date('2026-12-07T03:00:00Z'))).toBe('2026-12-07')
  })

  it('la medianoche de Argentina se muestra como 00:00 y no como 24:00', () => {
    expect(argentinaParts(new Date('2026-12-07T03:00:00Z')).time).toBe('00:00')
  })

  it('appointmentInstant convierte la hora del turno a un instante UTC (suma 3 horas)', () => {
    expect(appointmentInstant('2026-12-06', '16:00').toISOString()).toBe('2026-12-06T19:00:00.000Z')
    expect(appointmentInstant('2026-12-06', '22:30').toISOString()).toBe('2026-12-07T01:30:00.000Z')
  })

  it('appointmentInstant y argentinaParts son inversas', () => {
    expect(argentinaParts(appointmentInstant('2026-03-01', '09:05'))).toEqual({ date: '2026-03-01', time: '09:05' })
  })

  it('argentinaWallClock arma un Date con los campos locales de Argentina', () => {
    const w = argentinaWallClock(new Date('2026-12-07T02:00:00Z'))
    expect([w.getFullYear(), w.getMonth() + 1, w.getDate(), w.getHours(), w.getMinutes()]).toEqual([2026, 12, 6, 23, 0])
  })
})
