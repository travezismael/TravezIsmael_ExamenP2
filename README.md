# Registro de vuelos

## Estructura

- `frontend/`: interfaz web.
- `backend/`: servidor y lógica de la API.
- `database/`: esquema de MySQL.
- `compose.yaml` y `Dockerfile`: configuración para ejecutar la aplicación con Docker.

## 1. Docker Desktop

Ejecuta en PowerShell desde la carpeta del proyecto:

```powershell
docker compose up --build -d --wait
```

Para detener los servicios sin borrar los vuelos, ejecuta `docker compose down`.

## 2. Navegador

Abre http://localhost:3000. Pulsa Nuevo vuelo para registrar uno. Para buscar, escribe UIO en Origen y LIM en Destino y pulsa Filtrar. Usa Limpiar para volver al listado. Cada fila tiene botones para editar o eliminar el vuelo.

## 3. Postman

1. Abre Postman de escritorio. Pulsa Import y selecciona `Vuelos.postman_collection.json` en la carpeta del proyecto.
2. En Collections, abre Registro de vuelos. Abre cada petición en orden y pulsa Send.

## 4. MySQL Workbench

1. Abre MySQL Workbench y pulsa + junto a MySQL Connections.
2. Usa el puerto `3307` y las credenciales definidas en `.env`.
3. El esquema inicial se encuentra en `database/schema.sql`.
