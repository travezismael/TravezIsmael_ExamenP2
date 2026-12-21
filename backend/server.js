'use strict'
const express = require('express')
const { join } = require('node:path')
const catalogo = require('./catalogo')
const { ErrorHttp, identificador, vuelo, busqueda } = require('./validar')
const app = express()
const rutas = express.Router()

rutas.param('id', (req, res, next, id) => {
  req.vueloId = identificador(id)
  next()
})

rutas.get('/estadisticas', async (req, res) => res.json(await catalogo.resumen()))

rutas.get('/vuelos', async (req, res) => {
  res.json(await catalogo.listar(busqueda(req.query)))
})

rutas.get('/vuelos/:id', async (req, res) => {
  res.json(await catalogo.consultar(req.vueloId))
})

rutas.post('/vuelos', async (req, res) => {
  const nuevo = await catalogo.guardar(vuelo(req.body))
  res.status(201).location('/api/vuelos/' + nuevo.id).json(nuevo)
})

rutas.put('/vuelos/:id', async (req, res) => {
  res.json(await catalogo.guardar(vuelo(req.body), req.vueloId))
})

rutas.delete('/vuelos/:id', async (req, res) => {
  await catalogo.eliminar(req.vueloId)
  res.json({ mensaje: 'Vuelo eliminado.' })
})

app.disable('x-powered-by')
app.use('/api', express.json({ limit: '16kb' }), rutas)
app.use(express.static(join(__dirname, '..', 'frontend')))
app.use((req, res) => res.status(404).json({ error: 'Ruta desconocida.' }))
app.use((err, req, res, next) => {
  if (err instanceof ErrorHttp) return res.status(err.status).json({ error: err.message })
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'El número de vuelo ya está registrado.' })
  if ([400, 413, 415].includes(err.status)) return res.status(err.status).json({ error: 'Revisa el contenido JSON de la solicitud.' })
  console.error(err.code || err.name)
  if (['ECONNREFUSED','ENOTFOUND','ETIMEDOUT','PROTOCOL_CONNECTION_LOST','ECONNRESET'].includes(err.code))
    return res.status(503).json({ error: 'MySQL no está disponible.' })
  res.status(500).json({ error: 'Error interno al procesar el vuelo.' })
})
app.listen(3000, () => console.log('API e interfaz disponibles en el puerto 3000'))
