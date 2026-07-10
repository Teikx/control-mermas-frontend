# Requerimientos del Sistema: Control de Mermas por Vencimiento (Enfoque de Descarte Directo)

Este documento define de forma precisa los requerimientos funcionales y no funcionales que rigen el comportamiento, las reglas de negocio y los estándares técnicos del sistema actual (Frontend React y Backend NestJS).

---

## 1. REQUERIMIENTOS FUNCIONALES (RF)

### Módulo de Autenticación y Seguridad
*   **RF-01: Autenticación de Usuarios (Login)**
    El sistema debe permitir a los usuarios (encargados de tienda o bodegueros) iniciar sesión de forma segura proporcionando un correo electrónico registrado y su contraseña correspondiente.
*   **RF-02: Control de Acceso y Mensajería de Error**
    El sistema debe denegar el acceso a las rutas protegidas y mostrar un mensaje de error claro en la interfaz si el usuario ingresa credenciales inválidas (correo no registrado o contraseña incorrecta).
*   **RF-03: Cierre de Sesión Seguro (Logout)**
    El sistema debe permitir al usuario finalizar su sesión activa de manera segura, eliminando el token de acceso localmente para evitar accesos no autorizados a la bodega.

### Módulo de Gestión del Catálogo de Productos
*   **RF-04: Registrar Producto en el Catálogo**
    El sistema debe permitir registrar un nuevo producto en el catálogo general ingresando obligatoriamente el **Nombre del Producto**. Opcionalmente, se debe poder registrar una **URL de Imagen** para la previsualización del producto y configurar las **reglas de notificación personalizadas** por defecto para ese producto (días previos de alerta, frecuencia de la alerta, alerta al vencer).
*   **RF-05: Modificar Información del Catálogo**
    El sistema debe permitir editar la información de cualquier producto previamente registrado en el catálogo (nombre, imagen y parámetros de alertas por defecto).
*   **RF-06: Eliminar Producto del Catálogo**
    El sistema debe permitir eliminar permanentemente un producto del catálogo, siempre y cuando no afecte a la integridad de los datos de inventario histórico (o bajo las restricciones lógicas de la base de datos).
*   **RF-07: Búsqueda y Filtrado de Catálogo**
    El sistema debe proporcionar una barra de búsqueda para filtrar la lista de productos por su nombre.

### Módulo de Gestión de Lotes de Inventario (Existencias Físicas)
*   **RF-08: Registrar Lote de Existencias Físicas**
    El sistema debe permitir registrar la entrada de un nuevo lote de existencias físicas para un producto específico del catálogo, ingresando obligatoriamente la **Cantidad Inicial** (la cual iguala por defecto a la cantidad actual) y la **Fecha de Vencimiento**. Todo lote se creará por defecto en estado **"ACTIVO"**.
*   **RF-09: Modificar Parámetros de Lote**
    El sistema debe permitir actualizar la **Cantidad Actual** o el **Estado** del lote registrado (activo o revisado).
*   **RF-10: Eliminar Lote de Inventario**
    El sistema debe permitir la eliminación de un lote de inventario en caso de errores de ingreso.
*   **RF-11: Flujo de Cierre / Descarte Directo: "Registrar Merma" (Escenario A)**
    El sistema debe permitir seleccionar un lote activo e ingresar la cantidad de unidades que efectivamente se vencieron (mermaron). Al procesar esta acción, el sistema debe registrar esta cantidad en la tabla de `Registro_Mermas`, actualizar la cantidad actual en el lote y cambiar el estado del lote a **"REVISADO"**.
*   **RF-12: Flujo de Cierre / Descarte Directo: "Sin Merma" (Escenario B)**
    El sistema debe permitir al encargado marcar un lote activo como "Sin Merma". Esta acción debe cambiar inmediatamente el estado del lote a **"REVISADO"** sin registrar mermas en `Registro_Mermas`, asumiendo que el resto de las existencias se vendieron o consumieron externamente.

### Motor de Alertas y Notificaciones (Daily Digest)
*   **RF-13: Verificación de Alertas por Reglas de Negocio Personalizadas**
    El sistema debe evaluar diariamente los lotes en estado **"ACTIVO"** según la configuración de alerta del producto asociado:
    *   *Días Previos (`alerta_dias_previos`)*: Iniciar alertas cuando queden los días especificados para el vencimiento.
    *   *Frecuencia (`alerta_frecuencia`)*: Si es **'DIARIA'**, notificar todos los días durante la ventana de vencimiento; si es **'UNICA'**, notificar únicamente el primer día en que entra en la ventana de vencimiento.
    *   *Alerta al Vencer (`alerta_al_vencer`)*: Notificar obligatoriamente en el día exacto de la fecha de vencimiento si este valor está activo.
    *   *Estado Vencido*: Si el lote tiene fecha vencida (días restantes menores a 0) y sigue **ACTIVO**, se considerará crítico y se notificará.
*   **RF-14: Consolidación y Envío del Correo de Alerta (Daily Digest)**
    El sistema debe generar un **único correo electrónico de resumen diario** (en formato HTML) en lugar de múltiples correos individuales. Este correo consolidado debe enviarse automáticamente a todos los usuarios del sistema (o al correo configurado por defecto) y resumir detalladamente los lotes que requieren revisión física ese día.
*   **RF-15: Ejecución Automatizada del Motor (Cron Job)**
    El sistema debe contar con una tarea automatizada (Cron Job) configurada para ejecutarse todos los días a las **8:00 AM (Zona Horaria America/Bogota)** para correr la lógica de alertas y enviar los correos correspondientes.
*   **RF-16: Ejecución del Motor Bajo Demanda (Trigger Manual)**
    El sistema debe proporcionar una opción en la interfaz (botón "Disparar Alerta") para forzar manualmente la ejecución del motor de notificaciones en tiempo real sin tener que esperar a las 8:00 AM.

### Módulo de Dashboard y Analítica
*   **RF-17: Indicadores Clave de Rendimiento (KPIs)**
    El Dashboard principal del sistema debe mostrar en tiempo real los siguientes indicadores estadísticos:
    *   *Mermas del mes*: Suma total de unidades perdidas (mermadas) en el mes actual.
    *   *Lotes en Riesgo*: Cantidad de lotes activos próximos a vencer en los siguientes 7 días.
    *   *Lotes Vencidos*: Cantidad de lotes activos con fecha de vencimiento ya rebasada.
    *   *Salud del Inventario*: Porcentaje de lotes activos que se encuentran seguros (sin riesgo de vencimiento en los próximos 7 días y no vencidos).
*   **RF-18: Visualización Gráfica del Top 5 de Productos con Más Mermas**
    El Dashboard debe renderizar un gráfico de barras horizontales o verticales interactivo que clasifique los 5 productos que acumulan la mayor cantidad de unidades mermadas a nivel histórico.
*   **RF-19: Historial y Evolución de Mermas por Mes**
    El Dashboard debe incluir un gráfico de área interactivo que trace la evolución mensual de unidades perdidas, permitiendo al usuario filtrar dinámicamente el rango de visualización histórica en opciones de: **3 meses (3m)**, **6 meses (6m)**, **1 año (1a)** o **Todo el Histórico (Todo)**.
*   **RF-20: Lista Rápida de Lotes Activos con Alertas Pendientes**
    El Dashboard debe listar de manera compacta y ordenada por fecha los lotes en riesgo y lotes vencidos en estado "ACTIVO" para facilitar al encargado su rápida revisión física y la ejecución de las acciones de descarte directo ("Registrar Merma" o "Sin Merma").
*   **RF-21: Módulo de Recomendaciones de Inventario mediante Inteligencia Artificial**
    El sistema debe contar con un botón interactivo que permita al usuario solicitar un análisis predictivo y de control del inventario. El sistema recopilará estadísticas agregadas de compras (cantidad inicial) y mermas por producto, las transmitirá a la IA para su análisis, y renderizará en formato Markdown legible recomendaciones personalizadas categorizadas en:
    1.  *Productos Críticos*: Productos con alta tasa de merma y sugerencias de compra.
    2.  *Productos Estables*: Productos de rotación saludable.
    3.  *Recomendaciones Generales*: Estrategias de rotación (PEPS/FIFO) o ajustes de tiempos de alertas.

### Módulo de Usuarios (CRUD de Gestión Interna)
*   **RF-22: Gestión de Cuentas de Usuario (CRUD)**
    El sistema debe permitir a los encargados realizar la gestión completa de las cuentas autorizadas para acceder al sistema, lo cual incluye crear nuevos usuarios (ingresando Nombre, Correo y Contraseña), listar los usuarios existentes, actualizar sus datos o contraseñas, y eliminar cuentas obsoletas.

---

## 2. REQUERIMIENTOS NO FUNCIONALES (RNF)

### Interfaz de Usuario y Usabilidad
*   **RNF-01: Diseño Adaptable y Enfoque Mobile First**
    La interfaz de usuario debe desarrollarse utilizando el enfoque Mobile First, asegurando que todas las pantallas y herramientas del sistema sean completamente responsivas y legibles desde dispositivos móviles (teléfonos de los bodegueros en tienda) hasta monitores de escritorio.
*   **RNF-02: Estética y Experiencia Premium**
    La UI debe incorporar una paleta de colores moderna basada en HSL (escala de grises elegantes, verdes suaves, amarillos de advertencia y rojos de alerta), animaciones suaves de transición de página, micro-interacciones de carga (spinners y skeletons) y tipografía moderna (Inter / JetBrains Mono) para ofrecer una sensación premium y profesional.
*   **RNF-03: Facilidad de Uso y Curva de Aprendizaje**
    El diseño del sistema debe ser intuitivo y directo, diseñado de modo que cualquier operario de bodega o encargado de tienda sea capaz de aprender a registrar lotes y procesar mermas en menos de 1 hora de capacitación.

### Tecnologías y Arquitectura del Sistema
*   **RNF-04: Arquitectura Modular del Backend**
    El backend debe construirse en **NestJS** en lenguaje **TypeScript**, estructurado en módulos autocontenidos para cada entidad del sistema (usuarios, productos, lotes, notificaciones, dashboard, auth) que sigan las convenciones del framework.
*   **RNF-05: Cliente Frontend SPA**
    El frontend debe implementarse como una Single Page Application (SPA) usando **React (TypeScript)**, empaquetado y servido a través de **Vite** para garantizar una recarga rápida y un desarrollo ágil.
*   **RNF-06: Sistema de Estilos y Componentes**
    La maquetación visual debe realizarse combinando **Tailwind CSS** para estilos dinámicos y clases utilitarias rápidas, y componentes de **shadcn/ui** y **Radix UI** para elementos de interfaz consistentes y accesibles (tablas, tarjetas, diálogos, etc.).
*   **RNF-07: Gestión de Base de Datos Relacional**
    El sistema debe emplear una base de datos relacional **MySQL** para mantener la coherencia e integridad de las relaciones entre las entidades (Productos -> Lotes -> Mermas), persistido y consultado mediante el ORM **TypeORM**.

### Seguridad
*   **RNF-08: Cifrado de Contraseñas**
    Toda contraseña de usuario registrada en el sistema debe encriptarse utilizando un algoritmo de hashing fuerte (**bcrypt**) en el backend antes de ser guardada en la base de datos.
*   **RNF-09: Autenticación y Autorización por JWT**
    Las rutas de la API del backend y las vistas del frontend deben protegerse mediante JSON Web Tokens (JWT). El token obtenido tras el inicio de sesión debe incluirse en la cabecera HTTP `Authorization` con el formato `Bearer <token>` para cada petición subsiguiente.

### Integraciones y Servicios de Terceros
*   **RNF-10: Integración de Motor de Inteligencia Artificial**
    La generación de insights y recomendaciones en el dashboard debe realizarse a través de la API oficial de **Google Gemini** (usando el modelo `gemini-2.5-flash` mediante el SDK `@google/generative-ai`) de forma asíncrona.
*   **RNF-11: Servidor SMTP para Envío de Alertas**
    El sistema de notificaciones por correo electrónico debe integrarse con servidores SMTP de terceros (por ejemplo, Gmail SMTP) mediante la biblioteca **Nodemailer** y gestionarse a través de variables de entorno seguras para las credenciales de correo.

### Infraestructura y Costo de Operación
*   **RNF-12: Despliegue de Capa Gratuita (Free Tier)**
    El diseño técnico del sistema debe estar optimizado para permitir su alojamiento e implementación en servicios en la nube con planes gratuitos (por ejemplo, Vercel para el Frontend React, Render/Railway para el Backend NestJS y bases de datos MySQL gestionadas gratuitas como Aiven), manteniendo el costo mensual de infraestructura del proyecto en **$0.00** (o S/ 0.00).
