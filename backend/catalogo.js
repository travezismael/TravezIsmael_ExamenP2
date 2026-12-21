'use strict'
const mysql = require('mysql2/promise')
const { ErrorHttp, estados } = require('./validar')

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dateStrings: true,
  decimalNumbers: true,
  connectionLimit: 10,
  queueLimit: 80
})

async function listar(filtros) {
  const columnas = { origen: 'origen = ?', destino: 'destino = ?', estado: 'estado = ?',
    desde: 'fecha_salida >= ?', hasta: 'fecha_salida <= ?' }
  const reglas = []
  const valores = []
  for (const [campo, valor] of Object.entries(filtros)) {
    reglas.push(columnas[campo])
    valores.push(campo === 'hasta' ? valor + ' 23:59:59' : valor)
  }
  const condicion = reglas.length ? ' WHERE ' + reglas.join(' AND ') : ''
  const [filas] = await db.execute('SELECT * FROM vuelos' + condicion + ' ORDER BY fecha_salida, id', valores)
  return filas
}

function verificar(cantidad) {
  if (!cantidad) throw new ErrorHttp(404, 'Vuelo no encontrado.')
}

async function consultar(id) {
  const [filas] = await db.execute('SELECT * FROM vuelos WHERE id = ?', [id])
  verificar(filas.length)
  return filas[0]
}

// Solo se reciben campos que el validador del servidor construye explícitamente.
async function guardar(datos, id) {
  const asignaciones = Object.keys(datos).map(campo => campo + ' = ?').join(', ')
  const valores = Object.values(datos)
  if (id === undefined) {
    const [alta] = await db.execute('INSERT INTO vuelos SET ' + asignaciones, valores)
    return { id: alta.insertId, ...datos }
  }
  const [edicion] = await db.execute('UPDATE vuelos SET ' + asignaciones + ' WHERE id = ?', [...valores, id])
  verificar(edicion.affectedRows)
  return { id, ...datos }
}

async function eliminar(id) {
  const [baja] = await db.execute('DELETE FROM vuelos WHERE id = ?', [id])
  verificar(baja.affectedRows)
}

async function resumen() {
  const [grupos] = await db.execute('SELECT estado, COUNT(*) AS cantidad FROM vuelos GROUP BY estado')
  const conteos = Object.fromEntries(estados.map(estado => [estado, 0]))
  let total = 0
  for (const grupo of grupos) {
    conteos[grupo.estado] = grupo.cantidad
    total += grupo.cantidad
  }
  return { total, ...conteos }
}

module.exports = { listar, consultar, guardar, eliminar, resumen }
