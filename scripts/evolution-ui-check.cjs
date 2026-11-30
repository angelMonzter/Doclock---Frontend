const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');

// API completamente interceptada. No inicia backend ni consulta BD/S3.
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  const directory = path.resolve(__dirname, '../../output/evolution-ui');
  await fs.mkdir(directory, { recursive: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const permissions = Object.fromEntries(['ver_archivos', 'subir_archivos', 'editar_archivos', 'eliminar_archivos', 'gestionar_carpetas', 'gestionar_categorias', 'gestionar_usuarios', 'gestionar_configuracion', 'ver_historial', 'eliminar_usuarios', 'eliminar_roles', 'eliminar_categorias', 'eliminar_carpetas', 'eliminar_tipos_archivo', 'eliminar_mensajes'].map((name) => ['puede_' + name, 1]));
  const role = { id_rol: 'ROLEOTHER1', nombre: 'Colaboradores', descripcion: 'Equipo documental', activo: 1, maximo_archivo_bytes: 2e9, ...permissions };
  const person = { id_usuario: 'USUARIO002', nombre: 'Ana Torres', correo: 'ana@example.test', sid_rol: role.id_rol, rol: role.nombre, activo: 1 };
  const category = { id_categoria: 'CATINFO001', nombre: 'Informes', activo: 1, color: '#194e3e' };
  let save;
  let failStats = false;
  let emptyStats = false;
  await page.addInitScript(() => sessionStorage.setItem('archivo.api.session.v1', 'test-session'));
  await page.route('**/api/**', async (route) => {
    const req = route.request(); const url = new URL(req.url()); const endpoint = url.pathname.slice(4);
    let body; let status = 200;
    const paged = (items) => url.searchParams.get('paginated') === '1' ? { items, total: items.length, limit: 25, offset: 0 } : items;
    if (endpoint === '/auth/me') body = { id_usuario: 'USUARIO001', nombre: 'Mariana', correo: 'mariana@example.test', sid_rol: 'ROLADMIN01', rol: 'Administrador', ...permissions };
    else if (endpoint === '/configuracion/archivos/uso') body = { bytes_utilizados: 1.5e9, almacenamiento_maximo_bytes: 30e9, tamano_maximo_efectivo_bytes: 3e9, archivos_maximos_efectivos: 10, permitir_descargas: 1, permitir_reemplazar_archivos: 1 };
    else if (endpoint === '/archivos/resumen') body = { total: 42, categories: 1, today: 3, folders: [], extensions: ['pdf'] };
    else if (endpoint === '/archivos/estadisticas') {
      if (failStats) { status = 503; body = { msg: 'Estadísticas temporalmente no disponibles' }; }
      else body = { current: { uploads: emptyStats ? 0 : 42, bytes: emptyStats ? 0 : 1.5e9, versions: emptyStats ? 0 : 8 }, previous: { uploads: 28, bytes: 1e9, versions: 5 }, series: Array.from({ length: 30 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, '0')}`, uploads: emptyStats ? 0 : i % 7, bytes: emptyStats ? 0 : (i % 7) * 10e6 })), categories: emptyStats ? [] : [{ id: category.id_categoria, name: category.nombre, uploads: 42, bytes: 1.5e9 }] };
    }
    else if (endpoint === '/archivos') body = paged([{ id_archivo: 'ARCHIVO001', titulo: 'Informe de noviembre', nombre_original: 'informe.pdf', extension: 'pdf', tamano_bytes: 50000, sid_categoria: category.id_categoria, sid_carpeta: null, descripcion: '', usuario_subida: 'Ana', fecha_subida: '2026-11-25 12:00:00' }]);
    else if (endpoint === '/categorias') body = paged([category]);
    else if (endpoint === '/carpetas') body = [];
    else if (endpoint === '/tipos-archivo') body = [{ extensiones: ['pdf'], activo: 1 }];
    else if (endpoint === '/roles') body = paged([role]);
    else if (endpoint === '/usuarios') body = paged([person]);
    else if (endpoint.startsWith('/roles/') && req.method() === 'PATCH') { save = req.postDataJSON(); Object.assign(role, save); body = { msg: 'Guardado' }; }
    else if (endpoint.startsWith('/usuarios/') && req.method() === 'DELETE') { person.activo = 0; body = { msg: 'Desactivado' }; }
    else if (endpoint === '/cargas') body = [];
    else if (endpoint === '/historial') body = paged([]);
    else { status = 404; body = { msg: 'Ruta no simulada: ' + endpoint }; }
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
  try {
    for (const width of [320, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const route of ['dashboard', 'roles', 'usuarios', 'subir']) {
        await page.goto('http://127.0.0.1:5175/' + route);
        await page.locator('h1').waitFor();
        if (route === 'dashboard') {
          const bar = page.getByRole('button', { name: /2026-11-02: 1 cargas/ });
          await bar.waitFor(); await bar.focus(); await page.keyboard.press('Enter');
          assert.equal(await bar.getAttribute('aria-pressed'), 'true');
          await page.getByLabel('Mostrar en gráfica').selectOption('bytes');
        }
        if (route === 'roles') {
          await page.getByRole('button', { name: 'Editar Colaboradores' }).click();
          await page.getByLabel('Tamaño máximo por archivo').selectOption('3000000000');
          assert.equal(await page.getByLabel('Eliminar registros', { exact: true }).isChecked(), true);
        }
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Desbordamiento ${route} ${width}`);
        await page.screenshot({ path: path.join(directory, `${route}-${width}.png`), fullPage: true });
      }
    }
    await page.goto('http://127.0.0.1:5175/roles');
    await page.getByRole('button', { name: 'Editar Colaboradores' }).click();
    await page.getByLabel('Tamaño máximo por archivo').selectOption('3000000000');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await page.getByRole('button', { name: 'Editar Colaboradores' }).waitFor();
    assert.equal(save.maximo_archivo_bytes, 3e9);
    await page.goto('http://127.0.0.1:5175/usuarios');
    await page.getByRole('button', { name: 'Eliminar Ana Torres' }).click();
    await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Eliminar Ana Torres');
    await page.getByRole('button', { name: 'Eliminar Ana Torres' }).click();
    await page.getByRole('button', { name: 'Confirmar eliminación' }).click();
    await page.getByText('Inactivo', { exact: true }).waitFor();
    await page.goto('http://127.0.0.1:5175/dashboard');
    failStats = true;
    await page.getByLabel('Período').selectOption('7');
    await page.getByText('Estadísticas temporalmente no disponibles').waitFor();
    failStats = false; emptyStats = true;
    await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
    await page.getByText('No hubo cargas en este período.').waitFor();
    permissions.puede_eliminar_archivos = 0; person.activo = 1;
    await page.goto('http://127.0.0.1:5175/usuarios');
    assert.equal(await page.getByRole('button', { name: 'Eliminar Ana Torres' }).isDisabled(), true);
    assert.deepEqual(errors, []);
    console.log('Dashboard, roles, usuarios y carga: 320/768/1024/1440 px, teclado, permisos, error y vacío correctos.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
