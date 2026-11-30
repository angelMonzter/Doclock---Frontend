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
      else {
        const from = url.searchParams.get('from');
        const count = Math.round((Date.parse(url.searchParams.get('to')) - Date.parse(from)) / 86400000) + 1;
        const values = [180, 340, 260, 570, 430, 850, 690];
        const series = Array.from({length:count}, (_,i) => ({day: new Date(Date.parse(from)+i*86400000).toISOString().slice(0,10), uploads: 3+i%5, bytes: values[i%7]*1024**2}));
        body = { current: { uploads: series.reduce((s,d)=>s+d.uploads,0), bytes: series.reduce((s,d)=>s+d.bytes,0), versions: 3 }, previous: {uploads:20,bytes:2*1024**3,versions:2}, series, categories: [] };
      }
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
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 1100 });
      await page.goto('http://127.0.0.1:5176/dashboard');
      await page.locator('.statistics-filters select').first().selectOption('7');
      await page.locator('.statistics-point').first().waitFor();
      await page.locator('.statistics-point').nth(3).focus();
      await page.keyboard.press('Enter');
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.locator('.upload-statistics').screenshot({path:path.join(directory, `grafica-volumen-${width}.png`)});
      for (const period of ['1', 'month', 'custom']) {
        await page.locator('.statistics-filters select').first().selectOption(period);
        if (period === 'custom') {
          await page.getByLabel('Desde', {exact:true}).fill('2026-11-01');
          await page.getByLabel('Hasta', {exact:true}).fill('2026-11-07');
          await page.getByRole('button', {name:'Aplicar', exact:true}).click();
        }
        await page.locator('.statistics-point').first().waitFor();
      }
    }
    assert.deepEqual(errors, []);
    console.log('Capturas y filtros correctos, escritorio y m�vil. API simulada.');
  } finally { await browser.close(); }
})();

