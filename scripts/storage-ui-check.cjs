//code mode S3: revisión visual aislada; todas las rutas /api se interceptan.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

(async () => {
    const browser = await chromium.launch({ headless: true, channel: 'msedge' });
    try {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.addInitScript(() => sessionStorage.setItem('archivo.api.session.v1', 'visual-test'));
        const permissions = Object.fromEntries(['ver_archivos', 'subir_archivos', 'editar_archivos', 'eliminar_archivos', 'gestionar_carpetas', 'gestionar_categorias', 'gestionar_configuracion', 'ver_historial', 'gestionar_usuarios'].map((name) => ['puede_' + name, 1]));
        const document = { id_archivo: 'ARCHIVO001', titulo: 'PRUEBA-S3 Proyección anual', nombre_original: 'proyeccion.pdf', extension: 'pdf', tamano_bytes: 500, sid_carpeta: 'CARPETA001', sid_categoria: 'CATEGORIA1', descripcion: 'Documento para revisión visual aislada.', usuario_subida: 'Usuario de pruebas', fecha_subida: '2026-10-09 12:00:00' };
        let scenario = 'warning';
        await page.route('**/api/**', async (route) => {
            const url = new URL(route.request().url());
            const endpoint = url.pathname.slice(4);
            let body;
            if (endpoint === '/auth/me') body = { id_usuario: 'USUARIO001', nombre: 'Usuario de pruebas', correo: 'visual@example.test', sid_rol: 'ROLADMIN01', rol: 'Administrador', ...permissions };
            else if (endpoint === '/configuracion/archivos/uso') body = { bytes_utilizados: scenario === 'warning' ? 43000000000 : scenario === 'full' ? 150000000000 : 45000000000, almacenamiento_maximo_bytes: scenario === 'warning' ? 50000000000 : scenario === 'full' ? 150000000000 : 100000000000, crecimiento: { nextBytes: scenario === 'full' ? null : 100000000000, maxBytes: 150000000000, threshold: 90, reservedBytes: 0, lastExpansion: scenario === 'expanded' ? { fromBytes: 50000000000, toBytes: 100000000000, at: '2026-11-30T00:00:00Z' } : null }, tamano_maximo_efectivo_bytes: 20971520, archivos_maximos_efectivos: 10, permitir_descargas: 1, permitir_reemplazar_archivos: 1 };
            else if (endpoint === '/archivos/estadisticas') body = { current: { uploads: 0, bytes: 0, versions: 0 }, previous: { uploads: 0, bytes: 0, versions: 0 }, series: [], categories: [] };
            else if (endpoint === '/archivos/lote') body = { ids: ['ARCHIVO002'] };
            else if (endpoint === '/archivos/resumen') body = { total: 1, categories: 1, today: 1, folders: [{ id: 'CARPETA001', total: 1 }], extensions: ['pdf'] };
            else if (endpoint === '/archivos/ARCHIVO001') body = document;
            else if (endpoint === '/archivos/ARCHIVO001/versiones') body = [{ id_version: 'VERSION001', numero_version: 1, nombre_original: 'proyeccion.pdf', tamano_bytes: 500, comentario: 'Inicial' }];
            else if (url.searchParams.get('papelera') === '1') body = [];
            else if (endpoint === '/archivos') body = [document];
            else if (endpoint === '/carpetas') body = [{ id_carpeta: 'CARPETA001', nombre: 'Proyecciones', sid_carpeta_padre: null }];
            else if (endpoint === '/categorias') body = [{ id_categoria: 'CATEGORIA1', nombre: 'Informes', activo: 1 }];
            else if (endpoint === '/tipos-archivo') body = [{ extensiones: ['pdf', 'png'], activo: 1 }];
            else body = { msg: 'Operación simulada por la prueba' };
            if (url.searchParams.get('paginated') === '1' && Array.isArray(body)) body = { items: body, total: body.length, offset: 0, limit: Number(url.searchParams.get('limit')) };
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
        });
        for (const state of ['warning', 'expanded', 'full']) {
            scenario = state;
            for (const width of [320, 768, 1024, 1440]) {
                await page.setViewportSize({ width, height: 950 });
                await page.goto('http://127.0.0.1:5174/dashboard');
                const text = state === 'warning' ? 'El almacenamiento está por ampliarse' : state === 'full' ? 'Se alcanzó la capacidad de 150 GB' : 'La capacidad se amplió automáticamente';
                await page.getByText(text, { exact: false }).waitFor();
                await page.evaluate(() => document.fonts.ready);
                assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Desbordamiento ' + state + ' ' + width);
                await page.getByRole('link', { name: 'Subir archivos', exact: true }).last().focus();
                await page.keyboard.press('Tab');
                assert.notEqual(await page.evaluate(() => document.activeElement?.tagName), 'BODY');
                await page.screenshot({ path: path.join(__dirname, '../docs/screenshots/storage-' + state + '-' + width + '.png'), fullPage: true });
            }
        }
        assert.deepEqual(errors, []);
        console.log('Capacidad: preaviso, ampliación y saturación; 320/768/1024/1440 px y teclado sin errores.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
