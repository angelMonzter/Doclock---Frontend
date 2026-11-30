# Unificación del permiso de eliminación

Alcance: únicamente sustituir los permisos individuales por tabla por un permiso común.

- Casilla en Roles: **Eliminar registros**.
- Clave conservada: `puede_eliminar_archivos`; no se añaden columnas ni se requiere migración para este ajuste.
- Aplica a archivos, carpetas, usuarios, roles, categorías, tipos de archivo y mensajes. Los dos últimos mantienen su transporte dummy en la interfaz.
- DELETE y desactivación mediante PUT/PATCH comprueban el mismo permiso.
- Se mantienen los permisos de acceso/gestión por módulo, las protecciones de cuenta propia y relaciones, y el registro de historial.
- Vaciar papelera conserva su autorización independiente para eliminación definitiva.
- Los valores existentes de la columna común permanecen: las antiguas autorizaciones específicas dejan de usarse. No se modifican credenciales, datos ni columnas existentes.

Pruebas: denegación de DELETE en los seis módulos administrativos con permiso común apagado; eliminación permitida de usuarios y catálogos al activarlo; gestión del módulo todavía requerida; formulario con una sola casilla y un solo campo de eliminación enviado. Se conservan las pruebas de carpetas con contenido, cuenta propia y rol ocupado.

Resultado: 69/69 pruebas de backend, 85/85 de frontend y compilación TypeScript/Vite aprobadas. Se usaron servicios simulados; no se conectó la BD real ni se modificó AWS. No hubo cambios de estilos ni props compartidas.
