'use strict'
const estados = ['programado', 'en_vuelo', 'aterrizado', 'cancelado']

function exigir(condicion, mensaje, status = 400) {
  if (!condicion) throw Object.assign(new Error(mensaje), { status, publico: true })
}

function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : ''
}

function codigo(valor) {
  const v = texto(valor).toUpperCase()
  exigir(/^[A-Z]{3}$/.test(v), 'Usa códigos IATA de tres letras.')
  return v
}

function fecha(valor, soloDia = false) {
  const v = texto(valor).replace(' ', 'T')
  const formato = soloDia ? /^\d{4}-\d{2}-\d{2}$/ : /^\d{4}-\d{2}-\d{2}T[0-2]\d:[0-5]\d(:[0-5]\d)?$/
  exigir(formato.test(v) && v[0] !== '0', 'Formato de fecha incorrecto.')
  const normal = soloDia ? v + 'T00:00:00' : v.length === 16 ? v + ':00' : v
  const d = new Date(normal + 'Z')
  exigir(!isNaN(d) && d.toISOString().slice(0,19) === normal, 'Fecha u hora inexistente.')
  return soloDia ? v : normal.replace('T',' ')
}

function validar(datos) {
  exigir(datos && typeof datos === 'object' && !Array.isArray(datos), 'Se requiere un objeto JSON.')
  const numero_vuelo = texto(datos.numero_vuelo).toUpperCase()
  exigir(/^[A-Z]{2}\d{4}$/.test(numero_vuelo), 'El número de vuelo debe tener el formato AA1234.')
  const aerolinea = texto(datos.aerolinea)
  exigir(aerolinea && [...aerolinea].length <= 60, 'Escribe una aerolínea de hasta 60 caracteres.')
  const origen = codigo(datos.origen), destino = codigo(datos.destino)
  exigir(origen !== destino, 'El destino debe ser distinto del origen.')
  const fecha_salida = fecha(datos.fecha_salida), fecha_llegada = fecha(datos.fecha_llegada)
  exigir(fecha_llegada > fecha_salida, 'La llegada debe ser posterior a la salida.')
  const { estado, capacidad, precio_base } = datos
  exigir(estados.includes(estado), 'Selecciona un estado válido.')
  exigir(['number','string'].includes(typeof capacidad) && /^\d+$/.test(capacidad) &&
    +capacidad > 0 && +capacidad <= 2147483647, 'La capacidad debe ser un entero positivo válido.')
  exigir(['number','string'].includes(typeof precio_base) && /^\d{1,8}(\.\d{1,2})?$/.test(precio_base),
    'El precio debe estar entre 0 y 99999999.99 con hasta dos decimales.')
  return { numero_vuelo, aerolinea, origen, destino, fecha_salida, fecha_llegada,
    estado, capacidad: +capacidad, precio_base: +precio_base }
}

function filtros(q) {
  if (q.origen) codigo(q.origen)
  if (q.destino) codigo(q.destino)
  if (q.estado) exigir(estados.includes(q.estado), 'Estado incorrecto.')
  if (q.desde) fecha(q.desde,true)
  if (q.hasta) fecha(q.hasta,true)
  exigir(!q.desde || !q.hasta || q.desde <= q.hasta, 'Rango de fechas incorrecto.')
}
