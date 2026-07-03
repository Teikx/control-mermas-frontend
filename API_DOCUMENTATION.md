# Documentación de la API - Control de Mermas

Este documento detalla todos los endpoints disponibles en el backend del sistema de Control de Mermas.

**URL Base:** `http://localhost:3000`

---

## 1. Autenticación

La mayoría de los endpoints requerirán un Token de Acceso (JWT). Este token debe ser enviado en la cabecera `Authorization` de las peticiones subsiguientes.

`Authorization: Bearer <accessToken>`

### **Login de Usuario**

- **Endpoint:** `POST /auth/login`
- **Descripción:** Autentica a un usuario y devuelve un token de acceso.
- **Body (Request):**
  ```json
  {
    "email": "usuario@ejemplo.com",
    "password": "your_password"
  }
  ```
- **Response (Éxito `200 OK`):**
  ```json
  {
    "accessToken": "ey..."
  }
  ```

---

## 2. Módulo de Usuarios (CRUD)

Rutas para la gestión de usuarios.

### **Crear un Usuario**
- **Endpoint:** `POST /usuarios`
- **Descripción:** Crea un nuevo usuario. La contraseña se hashea automáticamente.
- **Body (Request):**
  ```json
  {
    "nombre": "Nombre Apellido",
    "email": "nuevo@ejemplo.com",
    "password": "password_seguro"
  }
  ```
- **Response (Éxito `201 Created`):** El objeto del usuario creado (sin el hash de la contraseña).

### **Obtener todos los Usuarios**
- **Endpoint:** `GET /usuarios`
- **Response (Éxito `200 OK`):** Un array de objetos `User` (sin el hash de la contraseña).

### **Obtener un Usuario por ID**
- **Endpoint:** `GET /usuarios/:id`
- **Response (Éxito `200 OK`):** Un único objeto `User` (sin el hash de la contraseña).

### **Actualizar un Usuario**
- **Endpoint:** `PATCH /usuarios/:id`
- **Descripción:** Actualiza los datos de un usuario. Si se provee una contraseña, se hashea.
- **Body (Request):**
  ```json
  {
    "nombre": "Nuevo Nombre",
    "password": "un_nuevo_password_mas_seguro"
  }
  ```
- **Response (Éxito `200 OK`):** El objeto del usuario actualizado (sin el hash de la contraseña).

### **Eliminar un Usuario**
- **Endpoint:** `DELETE /usuarios/:id`
- **Response (Éxito `204 No Content`):** Sin contenido.

---

## 3. Módulo de Productos

Rutas para la gestión del catálogo de productos.

### **Crear un Producto**
- **Endpoint:** `POST /productos`
- **Descripción:** Crea un nuevo producto en el catálogo.
- **Body (Request):**
  ```json
  {
    "nombre": "Yogur de Fresa 200g",
    "imagen_url": "https://example.com/imagen.jpg",
    "alerta_dias_previos": 7,
    "alerta_frecuencia": "DIARIA",
    "alerta_al_vencer": true
  }
  ```
  *Nota: Solo `nombre` es obligatorio.*
- **Response (Éxito `201 Created`):** El objeto del producto creado.

### **Obtener todos los Productos**
- **Endpoint:** `GET /productos`
- **Response (Éxito `200 OK`):** Un array de objetos `Producto`.

### **Obtener un Producto por ID**
- **Endpoint:** `GET /productos/:id`
- **Response (Éxito `200 OK`):** Un único objeto `Producto`.

### **Actualizar un Producto**
- **Endpoint:** `PATCH /productos/:id`
- **Body (Request):** Un objeto con cualquiera de los campos de la creación.
  ```json
  {
    "alerta_dias_previos": 10
  }
  ```
- **Response (Éxito `200 OK`):** El objeto del producto actualizado.

### **Eliminar un Producto**
- **Endpoint:** `DELETE /productos/:id`
- **Response (Éxito `204 No Content`):** Sin contenido.

---

## 4. Módulo de Lotes de Inventario

Rutas para gestionar las existencias y sus fechas de vencimiento.

### **Crear un Lote**
- **Endpoint:** `POST /lotes-inventario`
- **Descripción:** Registra un nuevo lote de un producto existente.
- **Body (Request):**
  ```json
  {
    "producto_id": 1,
    "cantidad_inicial": 50,
    "fecha_vencimiento": "2024-12-31"
  }
  ```
- **Response (Éxito `201 Created`):** El objeto del lote creado.

### **Obtener todos los Lotes**
- **Endpoint:** `GET /lotes-inventario`
- **Response (Éxito `200 OK`):** Un array de objetos `LoteInventario`, cada uno con su `producto` anidado.

### **Obtener un Lote por ID**
- **Endpoint:** `GET /lotes-inventario/:id`
- **Response (Éxito `200 OK`):** Un único objeto `LoteInventario` con su `producto` anidado.

### **Actualizar un Lote**
- **Endpoint:** `PATCH /lotes-inventario/:id`
- **Descripción:** Actualiza la cantidad actual o el estado de un lote.
- **Body (Request):**
  ```json
  {
    "cantidad_actual": 45,
    "estado": "REVISADO"
  }
  ```
- **Response (Éxito `200 OK`):** El objeto del lote actualizado.

### **Eliminar un Lote**
- **Endpoint:** `DELETE /lotes-inventario/:id`
- **Response (Éxito `204 No Content`):** Sin contenido.

### **Registrar Merma de un Lote**
- **Endpoint:** `POST /lotes-inventario/:id/registrar-merma`
- **Descripción:** Registra unidades perdidas para un lote y lo marca como `REVISADO`.
- **Body (Request):**
  ```json
  {
    "cantidad_mermada": 5
  }
  ```
- **Response (Éxito `204 No Content`):** Sin contenido.

### **Marcar Lote como Revisado (Sin Merma)**
- **Endpoint:** `PATCH /lotes-inventario/:id/marcar-revisado`
- **Descripción:** Marca un lote como `REVISADO` cuando no hubo mermas.
- **Body (Request):** (No requiere)
- **Response (Éxito `200 OK`):** El objeto del lote actualizado.

---

## 5. Módulo de Dashboard

Rutas para obtener datos agregados para la pantalla principal.

### **Obtener Lotes en Riesgo**
- **Endpoint:** `GET /dashboard/lotes-en-riesgo`
- **Descripción:** Devuelve los lotes activos que vencen en los próximos 7 días.
- **Response (Éxito `200 OK`):** Un array de objetos `LoteInventario`.

### **Obtener Mermas del Mes**
- **Endpoint:** `GET /dashboard/mermas-del-mes`
- **Descripción:** Devuelve el total de unidades registradas como merma en el mes en curso.
- **Response (Éxito `200 OK`):**
  ```json
  {
    "total_mermas_mes_actual": 120
  }
  ```

### **Obtener Top 5 Productos con Merma**
- **Endpoint:** `GET /dashboard/top-productos-merma`
- **Descripción:** Devuelve un ranking con los 5 productos que más mermas han generado.
- **Response (Éxito `200 OK`):**
  ```json
  [
    {
      "nombre": "Leche Descremada 1L",
      "total_mermado": "55"
    },
    {
      "nombre": "Queso Fresco 500g",
      "total_mermado": "43"
    }
  ]
  ```

### **Obtener Evolución de Mermas**
- **Endpoint:** `GET /dashboard/evolucion-mermas?rango=6m`
- **Descripción:** Devuelve la evolución histórica de las mermas agrupadas por mes.
- **Query Parameters:**
  - `rango`: Periodo de tiempo. Opciones: `3m` (3 meses), `6m` (6 meses, por defecto), `1y` (1 año), `all` (histórico completo).
- **Response (Éxito `200 OK`):**
  ```json
  [
    {
      "mes": "Enero",
      "year": 2024,
      "cantidad": 65
    },
    {
      "mes": "Febrero",
      "year": 2024,
      "cantidad": 59
    }
  ]
  ```

---
## 6. Modelos de Datos y Enums

### **Enum: `LoteEstado`**
- `ACTIVO`
- `REVISADO`

### **Enum: `AlertaFrecuencia`**
- `UNICA`
- `DIARIA`

---
## 7. Módulo de Notificaciones (Alertas)

Rutas para la gestión y prueba del motor de alertas (Daily Digest). El sistema cuenta con un Cron Job que se ejecuta todos los días a las 8:00 AM automáticamente, pero también provee un endpoint para ejecutarlo bajo demanda (ideal para pruebas desde el frontend).

### **Ejecutar Verificación Diaria Manualmente**
- **Endpoint:** `POST /notificaciones/trigger-diario`
- **Descripción:** Ejecuta bajo demanda la verificación de lotes próximos a vencer. Si hay lotes que cumplan los criterios de alerta, compila el "Daily Digest" y envía el correo electrónico a la dirección configurada en el sistema.
- **Body (Request):** (No requiere)
- **Response (Éxito `200 OK`):**
  ```json
  {
    "message": "Proceso de notificaciones ejecutado exitosamente",
    "data": {
      "procesados": 10,
      "alertados": 2
    }
  }
  ```

---
## 8. Módulo de Recomendaciones de IA

Ruta para obtener un análisis de inventario impulsado por inteligencia artificial (usando Google Gemini).

### **Obtener Análisis de Inventario por IA**
- **Endpoint:** `GET /dashboard/analisis-ia`
- **Descripción:** Genera un reporte dinámico en formato Markdown con sugerencias y alertas de inventario (ej. reducir la compra de productos con alta merma, mantener compras estables de productos con baja pérdida y consejos prácticos).
- **Body (Request):** (No requiere)
- **Response (Éxito `200 OK`):**
  ```json
  {
    "analisis": "## Recomendaciones de Inventario\n\n1. **Productos Críticos**...\n"
  }
  ```
