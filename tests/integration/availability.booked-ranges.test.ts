import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { app } from '../../src/app/app'
import {
  createClientUser, createProfessionalUser, createService, createAppointmentDirect, hoursFromNow, tomorrowStr,
} from '../helpers/factories'
import { cookieFor } from '../helpers/auth'
import { prisma } from '../../src/app/database/prisma'

// R-01 por duración, lado de la disponibilidad: el servidor informa el inicio y la duración de cada turno activo y lo
// que dura el servicio consultado, para que la pantalla no ofrezca un inicio que cae adentro de otro turno.
describe('disponibilidad: bookedRanges y serviceDuration', () => {
  it('trae el rango de cada turno activo, no el de los cancelados, y la duración del servicio', async () => {
    const client = await createClientUser()
    const pro    = await createProfessionalUser()
    const largo  = await createService({ duration: 90 })
    const corto  = await createService({ duration: 30 })
    const fecha  = tomorrowStr(1)

    await createAppointmentDirect({ clientId: client.id, professionalId: pro.id, serviceId: largo.id, date: fecha, time: '16:00' })
    await createAppointmentDirect({ clientId: client.id, professionalId: pro.id, serviceId: corto.id, date: fecha, time: '19:00', status: 'cancelled' })
    await createAppointmentDirect({ clientId: client.id, professionalId: pro.id, serviceId: corto.id, date: fecha, time: '20:00', status: 'cancelled_no_show' })

    const res = await request(app).get(`/api/professional/${pro.id}/availability`).query({ date: fecha, serviceId: corto.id })

    expect(res.status).toBe(200)
    expect(res.body.bookedRanges).toEqual([{ time: '16:00', duration: 90 }])
    expect(res.body.serviceDuration).toBe(30)
    // bookedTimes sigue igual: el inicio de los turnos que ocupan el horario.
    expect(res.body.bookedTimes).toContain('16:00')
  })

  it('sin fecha o sin servicio no inventa datos: rangos vacíos y duración null', async () => {
    const pro = await createProfessionalUser()
    const res = await request(app).get(`/api/professional/${pro.id}/availability`)

    expect(res.status).toBe(200)
    expect(res.body.bookedRanges).toEqual([])
    expect(res.body.serviceDuration).toBeNull()
  })
})

describe('reprogramar no reescribe la seña', () => {
  it('el turno conserva la seña que tenía aunque la configuración haya cambiado', async () => {
    const client = await createClientUser()
    const pro    = await createProfessionalUser()
    const svc    = await createService({ price: 10000 })
    const far    = hoursFromNow(48)
    // 1234 no coincide con lo que calcularía la configuración vigente: si se recalculara, cambiaría.
    const appt   = await createAppointmentDirect({
      clientId: client.id, professionalId: pro.id, serviceId: svc.id, date: far.date, time: far.time, depositAmount: 1234,
    })

    const nuevo = hoursFromNow(72)
    const res = await request(app)
      .patch(`/api/client/appointments/${appt.id}/reschedule`)
      .set('Cookie', cookieFor(client))
      .send({ serviceId: svc.id, professionalId: pro.id, date: nuevo.date, time: nuevo.time })

    expect(res.status).toBe(200)
    const fresh = await prisma.appointment.findUniqueOrThrow({ where: { id: appt.id } })
    expect(Number(fresh.depositAmount)).toBe(1234)
    expect(fresh.date).toBe(nuevo.date)
  })
})
