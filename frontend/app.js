'use strict'
const $ = selector => document.querySelector(selector)
const buscar = $('#buscar'), editar = $('#editar'), modal = $('#modal')
const nombres = { total:'Total de vuelos', programado:'Programados', en_vuelo:'En vuelo',
  aterrizado:'Aterrizados', cancelado:'Cancelados' }
const etiquetas = ['Programado','En vuelo','Aterrizado','Cancelado']
let actual, consulta = '', turno = 0, reloj
for (const select of document.querySelectorAll('select')) {
  estados.forEach((e,i) => select.add(new Option(etiquetas[i],e)))
}

function avisar(mensaje, error = false) {
  clearTimeout(reloj)
  $('#aviso').textContent = mensaje
  $('#aviso').className = error ? 'bad' : ''
  if (!error) reloj = setTimeout(() => $('#aviso').textContent = '', 4000)
}

async function api(url, method = 'GET', datos) {
  let respuesta
  try {
    respuesta = await fetch('/api/' + url, {
      method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(datos)
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor.')
  }
  const resultado = await respuesta.json()
  if (!respuesta.ok) throw new Error(resultado.error || 'Error en la solicitud.')
  return resultado
}

function resumen(datos) {
  $('#stats').replaceChildren()
  for (const [clave,nombre] of Object.entries(nombres)) {
    const tarjeta = document.createElement('article')
    tarjeta.className = 'dot ' + clave
    tarjeta.textContent = nombre
    const cantidad = document.createElement('b')
    cantidad.textContent = datos[clave] ?? '—'
    tarjeta.append(cantidad)
    $('#stats').append(tarjeta)
  }
}

function horario(valor) {
  return valor.slice(0,10).split('-').reverse().join('/') + ' · ' + valor.slice(11,16)
}

function accion(celda, titulo, evento) {
  const boton = document.createElement('button')
  boton.title = titulo
  boton.setAttribute('aria-label', titulo)
  boton.textContent = titulo.split(' ')[0]
  boton.onclick = evento
  celda.append(boton)
}

function fila(v) {
  const tr = $('tbody').insertRow()
  for (const valor of [v.numero_vuelo,v.aerolinea,v.origen + ' → ' + v.destino,
    horario(v.fecha_salida),horario(v.fecha_llegada)]) tr.insertCell().textContent = valor
  const estado = document.createElement('span')
  estado.className = 'dot ' + v.estado
  estado.textContent = etiquetas[estados.indexOf(v.estado)]
  tr.insertCell().append(estado)
  tr.insertCell().textContent = v.capacidad
  tr.insertCell().textContent = '$' + Number(v.precio_base).toFixed(2)
  const acciones = tr.insertCell()
  accion(acciones,'Editar ' + v.numero_vuelo,() => abrir(v))
  accion(acciones,'Eliminar ' + v.numero_vuelo,async e => {
    if (!confirm('¿Eliminar el vuelo ' + v.numero_vuelo + '? Esta acción es permanente.')) return
    const boton = e.currentTarget
    boton.disabled = true
    try {
      await api('vuelos/' + v.id,'DELETE')
      await cargar('Vuelo eliminado.')
    } catch (err) { avisar(err.message,true) }
    finally { boton.disabled = false }
  })
}

async function cargar(mensaje = '') {
  const token = ++turno
  avisar('')
  $('.panel').setAttribute('aria-busy','true')
  $('#cuenta').textContent = 'Cargando vuelos…'
  $('#vacio').hidden = true
  $('tbody').replaceChildren()
  try {
    const [lista,datos] = await Promise.all([api('vuelos' + consulta),api('estadisticas')])
    if (token !== turno) return
    resumen(datos)
    lista.forEach(fila)
    $('#cuenta').textContent = lista.length === 1 ? '1 vuelo' : lista.length + ' vuelos'
    $('#vacio').textContent = 'No hay vuelos para mostrar.'
    $('#vacio').hidden = lista.length > 0
    $('.scroll').scrollTop = 0
    if (mensaje) avisar(mensaje)
  } catch (err) {
    if (token !== turno) return
    resumen({})
    $('#cuenta').textContent = 'Sin conexión al catálogo'
    $('#vacio').textContent = 'Pulsa Filtrar para volver a intentar.'
    $('#vacio').hidden = false
    avisar(mensaje + ' ' + err.message,true)
  } finally {
    if (token === turno) $('.panel').setAttribute('aria-busy','false')
  }
}

buscar.onsubmit = e => {
  e.preventDefault()
  const params = new URLSearchParams(new FormData(buscar))
  try { filtros(Object.fromEntries(params)) }
  catch (err) { return avisar(err.message,true) }
  consulta = '?' + params
  cargar()
}
buscar.onreset = () => { consulta = ''; cargar() }

function abrir(v) {
  actual = v?.id
  editar.reset()
  $('#titulo').textContent = v ? 'Editar vuelo' : 'Nuevo vuelo'
  $('#error').textContent = ''
  if (v) for (const input of editar.elements) {
    if (input.name) input.value = input.name.startsWith('fecha_') ?
      v[input.name].replace(' ','T') : v[input.name]
  }
  modal.showModal()
  editar.elements.numero_vuelo.focus()
}
$('#nuevo').onclick = () => abrir()
document.querySelectorAll('.cerrar').forEach(b => b.onclick = () => modal.close())
modal.oncancel = e => { if ($('#guardar').disabled) e.preventDefault() }
editar.onsubmit = async e => {
  e.preventDefault()
  if ($('#guardar').disabled) return
  try {
    const vuelo = validar(Object.fromEntries(new FormData(editar)))
    editar.querySelectorAll('button').forEach(b => b.disabled = true)
    $('#guardar').textContent = 'Guardando…'
    await api(actual ? 'vuelos/' + actual : 'vuelos',actual ? 'PUT' : 'POST',vuelo)
    modal.close()
    cargar(actual ? 'Vuelo actualizado.' : 'Vuelo registrado.')
  } catch (err) { $('#error').textContent = err.message }
  finally {
    editar.querySelectorAll('button').forEach(b => b.disabled = false)
    $('#guardar').textContent = 'Guardar vuelo'
  }
}
resumen({})
cargar()
