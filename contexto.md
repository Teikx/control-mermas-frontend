
TÍTULO DEL PROYECTO: Sistema de Control de Mermas por Vencimiento (Enfoque de Descarte Directo)

1. DESCRIPCIÓN GENERAL
Desarrollo de una aplicación web enfocada exclusivamente en el control de mermas y caducidad de productos para una tienda. El sistema NO es un punto de venta (POS). Su objetivo principal es alertar al encargado sobre productos próximos a vencer y registrar las unidades que efectivamente se perdieron (mermas), asumiendo que el resto del inventario se vende de forma externa.


2. REGLAS DE NEGOCIO Y LÓGICA DE ALERTAS

Catálogo vs. Existencias: Existe una separación estricta entre Productos (catálogo visual y configuración de reglas de alerta) y Lotes_Inventario (existencias físicas con fechas de caducidad).

Motor de Alertas (Cron Job Diario): Una tarea se ejecuta a las 8:00 AM para evaluar todos los lotes en estado ACTIVO.

Notifica si faltan alerta_dias_previos días para el vencimiento.

Si alerta_frecuencia es 'DIARIA', notifica todos los días desde el inicio de la ventana de alerta hasta la caducidad. Si es 'UNICA', solo notifica el primer día de la ventana.

Si alerta_al_vencer es TRUE, notifica obligatoriamente el día exacto de la caducidad.

Consolidación de Correos: El sistema nunca envía un correo por producto. Genera un único correo diario (Daily Digest) en formato HTML resumiendo todos los lotes que requieren atención ese día.

3. FLUJO DE USUARIO (ENFOQUE DE DESCARTE DIRECTO)

Registro de Entrada: El encargado registra un nuevo lote (ej. 10 yogures que vencen el 30/11).

Operación Pasiva: No se registran ventas en este sistema.

Alerta: El sistema envía el correo resumen matutino cuando los lotes entran en periodo crítico.

Revisión Física y Cierre: El encargado revisa el estante físico al recibir la alerta.

Escenario A (Hubo merma): En el sistema, selecciona el lote y declara cuántas unidades se vencieron (ej. 2). El sistema inserta '2' en Registro_Mermas, y pasa el lote a estado REVISADO.

Escenario B (Todo vendido): Hace clic en "Sin Merma". El lote pasa a estado REVISADO sin registrar datos en Registro_Mermas.

4. MÓDULOS DEL SISTEMA Y VISTAS (FRONTEND)

Autenticación: Login simple (email y contraseña).

Dashboard (Pantalla Principal):

KPI: Lotes en riesgo crítico (próximos 7 días).

KPI: Tasa de merma (unidades perdidas en el mes actual).

Gráfico: Top 5 productos con mayor cantidad de mermas (basado en Registro_Mermas).

Lista rápida de "Lotes Activos con Alertas Pendientes" para facilitar la revisión y cierre.

Módulo de Productos: CRUD del catálogo. Permite ingresar nombre, URL de imagen, y configurar las reglas de notificación por defecto.

Módulo de Lotes: Permite ingresar nuevas existencias, asociarlas a un producto existente, definir cantidad inicial (la cantidad actual se iguala automáticamente) y establecer la fecha de vencimiento.

5. ESQUEMA DE BASE DE DATOS (REFERENCIA RÁPIDA)

Usuarios: id, nombre, email, password_hash.

Productos: id, nombre, imagen_url, alerta_dias_previos, alerta_frecuencia, alerta_al_vencer.

Lotes_Inventario: id, producto_id, cantidad_inicial, cantidad_actual, fecha_vencimiento, estado.

Registro_Mermas: id, lote_id, cantidad_mermada, fecha_reporte.