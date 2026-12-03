import { describe, it, expect, afterAll, beforeAll } from 'vitest'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { app } from '../../src/app/app'
import { prisma } from '../../src/app/database/prisma'
import { createClientUser, createProfessionalUser, createService, tomorrowStr } from '../helpers/factories'
import { cookieFor } from '../helpers/auth'

// R-01 ampliada: restricción EXCLUDE appointments_professional_no_overlap (rango inicio–fin por profesional).
let server: http.Server
let baseUrl: string

beforeAll(async () => {
  server = http.createServer(app)
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterAll(async () => {
  await new Promise<void>(resolve => server.close(() => resolve()))
})

function reservar(cookie: string, body: Record<string, unknown>) {
  return fetch(`${baseUrl}/api/client/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(body),
  }).then(async r => ({ status: r.status, body: (await r.json().catch(() => ({}))) as any }))
}

describe('R-01 ampliada: superposición por duración', () => {
  it('10:00–12:00 y 10:30–11:00 con la misma profesional: la segunda da 409, y 12:00 y otra profesional sí entran', async () => {
    const pro = await createProfessionalUser()
    const otra = await createProfessionalUser()
    const largo = await createService({ price: 12000, duration: 120 })
    const corto = await createService({ price: 8000, duration: 30 })
    const ana = await createClientUser({ email: 'ana.ov@test.local' })
    const bea = await createClientUser({ email: 'bea.ov@test.local' })
    const fecha = tomorrowStr(1)

    const a = await reservar(cookieFor(ana), { serviceId: largo.id, professionalId: pro.id, date: fecha, time: '10:00', termsAccepted: true })
    expect(a.status).toBe(201)

    const b = await reservar(cookieFor(bea), { serviceId: corto.id, professionalId: pro.id, date: fecha, time: '10:30', termsAccepted: true })
    expect(b.status).toBe(409)
    expect(b.body.code).toBe('PROFESSIONAL_SLOT_TAKEN')

    const pegado = await reservar(cookieFor(bea), { serviceId: corto.id, professionalId: pro.id, date: fecha, time: '12:00', termsAccepted: true })
    expect(pegado.status).toBe(201)

    const otraPro = await reservar(cookieFor(bea), { serviceId: corto.id, professionalId: otra.id, date: fecha, time: '10:30', termsAccepted: true })
    expect(otraPro.status).toBe(201)
  })

  it('dos pedidos simultáneos con inicios distintos que se pisan: 20 rondas, un 201 y un 409, sin 500', async () => {
    const pro = await createProfessionalUser()
    const largo = await createService({ price: 12000, duration: 120 })
    const corto = await createService({ price: 8000, duration: 30 })
    const ana = await createClientUser({ email: 'ana.ov2@test.local' })
    const bea = await createClientUser({ email: 'bea.ov2@test.local' })

    for (let i = 1; i <= 20; i++) {
      const fecha = tomorrowStr(i)
      const [a, b] = await Promise.all([
        reservar(cookieFor(ana), { serviceId: largo.id, professionalId: pro.id, date: fecha, time: '10:00', termsAccepted: true }),
        reservar(cookieFor(bea), { serviceId: corto.id, professionalId: pro.id, date: fecha, time: '10:30', termsAccepted: true }),
      ])
      expect([a.status, b.status].sort()).toEqual([201, 409])
      const perdedora = a.status === 409 ? a : b
      expect(perdedora.body.code).toBe('PROFESSIONAL_SLOT_TAKEN')
      expect(await prisma.appointment.count({ where: { professionalId: pro.id, date: fecha } })).toBe(1)
    }
  })

  it('un turno cancelado libera su rango', async () => {
    const pro = await createProfessionalUser()
    const largo = await createService({ price: 12000, duration: 120 })
    const corto = await createService({ price: 8000, duration: 30 })
    const ana = await createClientUser({ email: 'ana.ov3@test.local' })
    const fecha = tomorrowStr(2)
    const a = await reservar(cookieFor(ana), { serviceId: largo.id, professionalId: pro.id, date: fecha, time: '10:00', termsAccepted: true })
    await prisma.appointment.update({ where: { id: a.body.id ?? a.body.appointment?.id }, data: { status: 'cancelled' } })
    const b = await reservar(cookieFor(ana), { serviceId: corto.id, professionalId: pro.id, date: fecha, time: '10:30', termsAccepted: true })
    expect(b.status).toBe(201)
  })
})
