import { test, expect } from '@playwright/test';

test.describe('Control de Mermas E2E Flow', () => {
  let mermasCount = 45;
  const activeLotes = [
    {
      id: 1,
      producto_id: 10,
      producto: { id: 10, nombre: 'Leche Entera 1L' },
      cantidad_inicial: 50,
      cantidad_actual: 50,
      fecha_vencimiento: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      estado: 'ACTIVO',
    }
  ];

  test.beforeEach(async ({ page }) => {
    // Interceptar login API
    await page.route('**/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ accessToken: 'mocked-valid-token' }),
      });
    });

    // Interceptar llamadas al Dashboard
    await page.route('**/dashboard/lotes-en-riesgo', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(activeLotes.filter(l => l.estado === 'ACTIVO')),
      });
    });

    await page.route('**/dashboard/mermas-del-mes', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ total_mermas_mes_actual: mermasCount }),
      });
    });

    await page.route('**/dashboard/top-productos-merma', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ nombre: 'Leche Entera 1L', total_mermado: '20' }]),
      });
    });

    await page.route('**/dashboard/evolucion-mermas**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ mes: 'Julio', year: 2026, cantidad: 20 }]),
      });
    });

    await page.route('**/dashboard/analisis-ia', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ analisis: 'Recomendaciones IA Mock' }),
      });
    });

    // Interceptar inventario de lotes y productos
    await page.route('**/lotes-inventario', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(activeLotes),
        });
      } else if (route.request().method() === 'POST') {
        const body = JSON.parse(route.request().postData() || '{}');
        const newLote = {
          id: activeLotes.length + 1,
          producto_id: body.producto_id,
          producto: { id: body.producto_id, nombre: 'Leche Entera 1L' },
          cantidad_inicial: body.cantidad_inicial,
          cantidad_actual: body.cantidad_inicial,
          fecha_vencimiento: body.fecha_vencimiento,
          estado: 'ACTIVO',
        };
        activeLotes.push(newLote);
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(newLote),
        });
      }
    });

    await page.route('**/productos', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ id: 10, nombre: 'Leche Entera 1L', alertaDiasPrevios: 7 }]),
      });
    });

    // Interceptar endpoints de modificación del lote (Registrar Merma y Marcar Revisado)
    await page.route('**/lotes-inventario/1/registrar-merma', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');
      mermasCount += body.cantidad_mermada;
      activeLotes[0].cantidad_actual -= body.cantidad_mermada;
      activeLotes[0].estado = 'REVISADO';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.route('**/lotes-inventario/*/marcar-revisado', async (route) => {
      // Para simulaciones "Sin Merma"
      const urlParts = route.request().url().split('/');
      const id = Number(urlParts[urlParts.length - 2]);
      const target = activeLotes.find(l => l.id === id);
      if (target) {
        target.estado = 'REVISADO';
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.route('**/lotes-inventario/*', async (route) => {
      if (route.request().method() === 'PATCH' && !route.request().url().endsWith('marcar-revisado')) {
        const urlParts = route.request().url().split('/');
        const id = Number(urlParts[urlParts.length - 1]);
        const body = JSON.parse(route.request().postData() || '{}');
        const target = activeLotes.find(l => l.id === id);
        if (target) {
          if (body.cantidad_actual !== undefined) target.cantidad_actual = body.cantidad_actual;
          if (body.estado !== undefined) target.estado = body.estado;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(target || { success: true }),
        });
      } else {
        await route.continue();
      }
    });
  });

  test('debería completar exitosamente el login, creación de lote y flujo de merma en el inventario', async ({ page }) => {
    // 1. Ir a la vista de login
    await page.goto('/login');

    // 2. Llenar credenciales e ingresar
    await page.fill('#email', 'teik4825@gmail.com');
    await page.fill('#password', 'camiloben10');
    await page.click('button:has-text("Entrar al sistema")');

    // 3. Validar redirección al Dashboard
    await page.waitForURL('**/dashboard');
    await expect(page.locator('h1:has-text("Panel de Control")')).toBeVisible();

    // Validar el KPI inicial de mermas del mes (que es 45)
    await expect(page.locator('p:text("Mermas del mes") + p')).toHaveText('45');

    // 4. Ir a la sección de Lotes desde el menú lateral
    await page.click('text=Lotes');
    await page.waitForURL('**/lotes');

    // 5. Crear un nuevo lote
    await page.click('text=Nuevo Lote');
    
    // Interactuar con el select de productos usando teclado para evitar que el overlay del diálogo intercepte clics
    await page.click('text=Selecciona un producto');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');

    // Llenar el resto del formulario
    await page.fill('#cantidad_inicial', '50');
    
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 14); // 2 semanas adelante
    const futureDateString = futureDate.toISOString().split('T')[0];
    await page.fill('#fecha_vencimiento', futureDateString);

    // Enviar formulario
    await page.click('form button:has-text("Registrar")');

    // Esperar a que se cierre el modal y el lote aparezca en la lista
    await expect(page.locator('text=Registrar Nuevo Lote')).toBeHidden();

    // 6. Registrar una merma de 5 unidades en el primer lote (ID 1)
    await page.click('tr:has-text("Leche Entera 1L") button:has-text("Registrar Merma")');
    await page.fill('#cantidad_merma', '5');
    await page.click('button:has-text("Confirmar")');

    // Esperar que se cierre el modal de merma
    await expect(page.locator('text=Cantidad Mermada')).toBeHidden();

    // 7. Volver al Dashboard y verificar que el KPI "Mermas del mes" subió de 45 a 50
    await page.click('text=Dashboard');
    await page.waitForURL('**/dashboard');

    // El KPI ahora debe ser 50 (45 iniciales + 5 mermadas)
    await expect(page.locator('p:text("Mermas del mes") + p')).toHaveText('50');
  });

  test('debería registrar una venta parcial de lote exitosamente', async ({ page }) => {
    // 1. Ir a la vista de login
    await page.goto('/login');

    // 2. Llenar credenciales e ingresar
    await page.fill('#email', 'teik4825@gmail.com');
    await page.fill('#password', 'camiloben10');
    await page.click('button:has-text("Entrar al sistema")');

    // 3. Validar redirección al Dashboard
    await page.waitForURL('**/dashboard');

    // 4. Ir a la sección de Lotes desde el menú lateral
    await page.click('text=Lotes');
    await page.waitForURL('**/lotes');

    // 5. Registrar una venta de 20 unidades del primer lote (que tiene 50 unidades)
    await page.click('tr:has-text("Leche Entera 1L") button:has-text("Registrar Venta")');
    await page.fill('#cantidad_venta', '20');
    await page.click('button:has-text("Confirmar")');

    // Esperar que se cierre el modal de venta
    await expect(page.locator('text=Cantidad Vendida')).toBeHidden();

    // 6. Verificar que la cantidad actual se actualizó a 30 (50 inicial - 20 vendidas)
    await expect(page.locator('tr:has-text("Leche Entera 1L")').locator('text=30')).toBeVisible();
  });
});
