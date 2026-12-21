'use strict'
const estados = ['programado', 'en_vuelo', 'aterrizado', 'cancelado']

class ErrorHttp extends Error {
  constructor(status, mensaje) {
    super(mensaje)
    this.status = status
  }
}

function comprobar(ok, mensaje) {
  if (!ok) throw new ErrorHttp(400, mensaje)
}

function cadena(valor) {
  return typeof valor === 'string' ? valor.trim() : ''
}

function aeropuerto(valor) {
  const codigo = cadena(valor)
  comprobar(/^[a-zA-Z]{3}$/.test(codigo), 'El aeropuerto requiere tres letras.')
  return codigo.toUpperCase()
}

function dia(valor) {
  comprobar(typeof valor === 'string' && /^[1-9]\d{3}-\d\d-\d\d$/.test(valor), 'Usa una fecha AAAA-MM-DD.')
  const fecha = new Date(valor + 'T00:00:00Z')
  comprobar(Number.isFinite(fecha.getTime()) && fecha.toISOString().startsWith(valor), 'La fecha no existe.')
  return valor
}

function horario(valor) {
  const partes = /^(\d{4}-\d\d-\d\d)[ T]([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(cadena(valor))
  comprobar(partes, 'Revisa la fecha y la hora del vuelo.')
  const [, fecha, hora, minuto, segundo = '00'] = partes
  return dia(fecha) + ' ' + [hora, minuto, segundo].join(':')
}

function identificador(valor) {
  comprobar(/^[1-9]\d*$/.test(valor) && Number(valor) <= 4294967295, 'ID de vuelo inválido.')
  return Number(valor)
}

function estadoValido(valor) {
  comprobar(estados.includes(valor), 'Estado de vuelo inválido.')
  return valor
}

function vuelo(body) {
  comprobar(body && typeof body === 'object' && !Array.isArray(body), 'Envía los campos del vuelo en JSON.')
  const numero = cadena(body.numero_vuelo)
  comprobar(/^[a-zA-Z]{2}\d{4}$/.test(numero), 'El número debe tener dos letras y cuatro dígitos.')
  const empresa = cadena(body.aerolinea)
  comprobar(empresa && Array.from(empresa).length <= 60, 'La aerolínea requiere de 1 a 60 caracteres.')
  const origen = aeropuerto(body.origen)
  const destino = aeropuerto(body.destino)
  comprobar(origen !== destino, 'Origen y destino deben ser diferentes.')
  const salida = horario(body.fecha_salida)
  const llegada = horario(body.fecha_llegada)
  comprobar(salida < llegada, 'La llegada debe ser posterior a la salida.')
  const plazas = body.capacidad
  comprobar(Number.isInteger(plazas) && plazas > 0 && plazas <= 2147483647, 'La capacidad debe ser un entero positivo.')
  const precio = body.precio_base
  comprobar(typeof precio === 'number' && /^\d{1,8}(\.\d{1,2})?$/.test(String(precio)), 'Precio fuera del rango DECIMAL(10,2) o negativo.')
  return {
    numero_vuelo: numero.toUpperCase(), aerolinea: empresa, origen, destino,
    fecha_salida: salida, fecha_llegada: llegada, estado: estadoValido(body.estado),
    capacidad: plazas, precio_base: precio
  }
}

function busqueda(query) {
  const criterios = {}
  if (query.origen) criterios.origen = aeropuerto(query.origen)
  if (query.destino) criterios.destino = aeropuerto(query.destino)
  if (query.estado) criterios.estado = estadoValido(query.estado)
  if (query.desde) criterios.desde = dia(query.desde)
  if (query.hasta) criterios.hasta = dia(query.hasta)
  comprobar(!(criterios.desde > criterios.hasta), 'La fecha inicial supera a la final.')
  return criterios
}

module.exports = { ErrorHttp, estados, identificador, vuelo, busqueda }
