## Ajuste de carga 2026-11-29

UploadDropzone (módulo de documentos, consumidor UploadPage) conserva props, estilos, teclado y estados; muestra únicamente el tamaño máximo. El adaptador real incorpora extensiones adicionales declaradas por el servidor para carga y nuevas versiones. Se conservan cuotas, límites y transporte fragmentado; la demo permanece independiente. El servidor verifica firmas de contenido y bloquea extensiones de código/ejecutables. CAD usa cabeceras DWG/DXF; no implica análisis antivirus ni validación estructural completa. No se habilitan archivos desconocidos ni contenedores arbitrarios.

## Límites por rol — 2026-11-27

RoleForm conserva props, estados y permisos; ofrece 3 GB, 2 GB, 1 GB y 100 MB, además de heredar para mantener roles existentes. Los valores son bytes decimales (100 MB = 100000000). La API valida las mismas opciones. El tamaño de fragmento permanece en 100 MiB (104857600 bytes). Pruebas de integración verifican guardar cada opción.

## Gráfica de volumen — 2026-11-26



UploadStatistics conserva el transporte real y muestra bytes por defecto con Hoy, 7 días, mes actual UTC y rango personalizado. UploadActivityChart, consumidor único UploadStatisticsResults, conserva props tipadas, tabla accesible y selección por teclado; sustituye barras por línea con área, eje MB/GB automático y desplazamiento horizontal móvil. No modifica estadísticas, almacenamiento ni datos de producción.



## Corrección de eliminación administrativa — 2026-11-26



`DeactivateRecord` confirma eliminación definitiva para usuarios, roles y categorías mediante DELETE, incluidos registros inactivos. Mantiene permisos, invalidación de consultas, estados de error/carga y foco. Tipos y mensajes conservan su transporte dummy y desactivación; documentos y carpetas conservan papelera. La API elimina los registros administrativos en transacción con historial; protege cuenta propia y roles asignados. PATCH conserva la desactivación existente. No se modificaron credenciales ni se conectó la base de datos.



# Contratos, consumidores e impacto



## Ajuste del 26 de noviembre de 2026: permiso Ãºnico de eliminaciÃ³n



Sustituye los seis permisos por tabla de la evoluciÃ³n anterior. `RoleForm` presenta una sola casilla Â«Eliminar registrosÂ», respaldada por la columna existente `puede_eliminar_archivos`. El catÃ¡logo tipado de roles solo envÃ­a esa clave para eliminaciÃ³n ordinaria. `DeactivateRecord`, formularios administrativos, ediciÃ³n dummy, `FolderActions`, rutas DELETE y validaciÃ³n de `activo: 0` usan el mismo permiso. No se modificaron props ni estilos compartidos.



Conserva acceso/gestiÃ³n por mÃ³dulo, prohibiciÃ³n de eliminar cuenta/rol propios, protecciÃ³n de roles ocupados, historial y separaciÃ³n dummy/API. `puede_vaciar_papelera` sigue controlando la purga irreversible. No requiere migraciÃ³n ni toca credenciales: los roles conservan el valor que ya tenÃ­an en `puede_eliminar_archivos`. Las antiguas columnas por tabla, si existen, no autorizan operaciones ni se eliminan de la BD.



## EvoluciÃ³n del 25 de noviembre de 2026



Esta secciÃ³n actualiza el contrato de cargas y las acciones administrativas descritos mÃ¡s abajo.



- `UploadStatistics` pertenece al mÃ³dulo documental y se compone Ãºnicamente en `DashboardPage`. Sin props; usa la sesiÃ³n y el servicio tipado `StatisticsService`. Estado local: perÃ­odo (30 dÃ­as por defecto), rango personalizado, mÃ©trica y validaciÃ³n. React Query administra carga/error/reintento y cachÃ© por usuario, permisos y perÃ­odo. No consulta sin `puede_ver_archivos`.

- `UploadStatisticsResults`: presentaciÃ³n con `data: UploadStatistics`, `metric: 'uploads' | 'bytes'` y `range: {from,to}` requeridos. Compone totales y categorÃ­as; los enlaces abren documentos actuales. `UploadActivityChart` recibe `series: UploadDay[]`, mÃ©trica y rango; mantiene Ãºnicamente el dÃ­a seleccionado, inicialmente ninguno. Barras con botones nativos, `aria-pressed`, foco visible y tabla textual alternativa. CSS local `upload-statistics.css`, sin modificar `DataTable` ni controles compartidos.

- `RoleForm`: conserva `record?`, `onClose`, `onSaved`. AÃ±ade `maximo_archivo_bytes` con herencia por defecto y 1/2/3 GB decimales; deshabilitado si no permite cargas ni ediciÃ³n. Los nuevos permisos se deniegan por defecto. `RolesPage` muestra el lÃ­mite asignado. El transporte real serializa nÃºmeros/null; el dummy conserva su propia interfaz.

- `DeactivateRecord`: mÃ³dulo administrativo, consumidores `UsersPage`, `RolesPage`, `CategoriesPage`, `FileTypesPage`, `MessagesPage`. Props requeridas `module: DeactivationModule`, `record: AdminRecord`, `name: string`; `disabled=false`. Responsabilidad: permisos, confirmaciÃ³n explÃ­cita, mutaciÃ³n, error y foco tras cancelar/completar. El servicio `DeactivationService` separa API real de dummy. No se aÃ±ade lÃ³gica de negocio a `components/ui`. Usuarios/roles propios se bloquean por el consumidor y por la API.

- `UserForm`, `CategoryForm`, `RoleForm`, `FileTypeForm` y `MessageForm`: la casilla Activo no permite desactivar un registro existente sin permiso de eliminaciÃ³n. La API valida ademÃ¡s la transiciÃ³n en PATCH/PUT. `FolderActions` distingue gestionar de eliminar; restaurar carpetas conserva gestiÃ³n.

- `PendingUploads`: mÃ³dulo documental, consumidor `UploadPage`. `busy=false`, `onResume: (pending: PendingUpload) => void` requerido. Consulta pendientes del usuario, presenta recuperaciÃ³n de metadatos y descarte con confirmaciÃ³n/error. El callback prepara categorÃ­a, carpeta, descripciÃ³n y tÃ­tulos; el usuario vuelve a seleccionar archivos locales. No guarda archivos en localStorage.

- `DocumentActionsService.upload` mantiene argumentos existentes y aÃ±ade `phase?` para progreso textual. `RealUpload.resumeId?` identifica una reanudaciÃ³n explÃ­cita. Lotes pequeÃ±os conservan XHR; si un archivo supera 100 MiB, el lote completo usa `resumableUploadService`. Progreso 100 solo tras recibo; 99 es confirmaciÃ³n. `useUploadQueue` conserva la validaciÃ³n y orden de IDs; al preparar una reanudaciÃ³n recupera el orden original por nombre/tamaÃ±o y comprueba hashes en el servidor.

- `DocumentVersions` conserva props, aÃ±ade estado textual y pausa de nuevas versiones. `replace` admite `options?` con `signal?` y `phase?`; otros consumidores conservan compatibilidad. Al desmontarse interrumpe el transporte.

- `useRefreshDocuments` invalida tambiÃ©n estadÃ­sticas y cargas pendientes. La reanudaciÃ³n no se mezcla con `mockDocumentService`.



Registro de lÃ­nea base y pruebas: `CAMBIOS_2026-11-25.md`. Protocolo, lÃ­mites, migraciÃ³n y restricciones operativas: `backend/docs/EVOLUCION_CARGAS.md`.



- `LoginForm`: el botÃ³n de acceso permanece desactivado mientras falte correo o contraseÃ±a, y durante la peticiÃ³n. Su cursor desactivado es normal; conserva la validaciÃ³n y el indicador interno de envÃ­o existentes. El estilo se limita a `.login-submit` y no modifica `Button` compartido.



## Color de categorÃ­as



- `CategoryLabel` pertenece al mÃ³dulo `components/categories`. Props: `name?: string | null`, `color?: string | null`; sin color predeterminado. Solo muestra un indicador decorativo para valores hexadecimales de seis dÃ­gitos. El nombre permanece legible y, si falta, indica Â«CategorÃ­a no disponibleÂ». No consulta servicios ni aÃ±ade interacciÃ³n o foco.

- Consumidores: `CategoriesPage`, vista previa de `CategoryForm`, `DocumentCollection` (Inicio y Documentos, lista/cuadrÃ­cula) y `DocumentDetails`. Estilos locales en `category-label.css`; etiqueta con fondo blanco, texto negro, borde del color elegido y pestaÃ±a izquierda de 9px. Sin color usa borde neutro y omite la pestaÃ±a. Los nombres largos pueden partirse.

- `Category.color` es opcional y nullable; `repositoryService` conserva el valor real de la API y representa su ausencia con `null`. No se asignan colores de ejemplo ni se cambia el filtrado de categorÃ­as activas.

- El formulario permite un hexadecimal opcional o el selector nativo. El negro inicial del selector es Ãºnicamente el valor tÃ©cnico que exige `input[type=color]`; no se asigna al registro hasta una selecciÃ³n del usuario. El campo textual vacÃ­o se guarda como `null`. La vista previa usa el nombre escrito, nunca uno de ejemplo. Guardar mantiene la invalidaciÃ³n de consultas existente.

- Estados de carga, error, permisos y disabled siguen a cargo de los componentes existentes. El indicador es decorativo (`aria-hidden`), no sustituye el nombre ni los estados de selecciÃ³n y no altera los colores de los iconos de archivo. Los transportes simulados de pruebas permanecen aislados del flujo real.



## Operaciones documentales S3



Esta secciÃ³n sustituye la descripciÃ³n anterior de subida simulada. Comentarios `//code mode S3` identifican el cambio. El dummy permanece separado y se usa Ãºnicamente en sus pruebas.



- `DocumentActionsService` define carga real con `File`, ediciÃ³n/movimiento, descarga, versiones y papelera. `documentActionsService` usa el transporte HTTP autenticado; XHR se limita al lote para medir envÃ­o. No mezcla resultados simulados ni credenciales AWS con el navegador.

- `useUploadQueue` conserva los objetos File solo en memoria; la cola revalida polÃ­tica/categorÃ­a/capacidad antes de enviar un multipart atÃ³mico con tÃ­tulos individuales. El progreso llega hasta 99 durante transporte y 100 solo con confirmaciÃ³n. CancelaciÃ³n o respuesta perdida advierten resultado incierto; no hay reintento automÃ¡tico. El servidor puede completar el lote si ya recibiÃ³ el contenido.

- `useDocumentAction` concentra estado de mutaciÃ³n e invalidaciÃ³n de repositorio, historial, versiones y papelera. Errores no confirman Ã©xito. Los permisos se aplican en UI y backend.

- `DocumentActions` es documental y recibe `document: DocumentFile` y `data: RepositorySnapshot`, sin defaults; solo lo consume `DocumentDetails`, montado por ID. Usa controles existentes para ediciÃ³n, movimiento y confirmaciÃ³n de papelera. Error de acciÃ³n enfoca el aviso. `DocumentDetails.data` ahora requiere RepositorySnapshot; consumidor Ãºnico DocumentsPage actualizado.

- `DocumentVersions` recibe `documentId` y `data`, sin defaults. Consulta al abrir el details, muestra error/reintento/carga, permite descargar versiones y, con polÃ­tica y permiso, cargar/restaurar una versiÃ³n. Las confirmaciones conservan versiones previas.

- `RepositoryTrash` no recibe props; lo compone DocumentsPage. Consulta al abrir, restaura con permisos y no ofrece eliminaciÃ³n fÃ­sica. `FolderActions` recibe `folder` y `folders`; administra nombre, padre y envÃ­o de carpetas vacÃ­as a papelera. Descendientes se excluyen del selector; backend valida ciclos.

- `FilePolicy` aÃ±ade allowDownloads/allowReplacement opcionales por compatibilidad de fixtures; su ausencia no habilita acciones. La API real devuelve ambos valores. RepositoryService aÃ±ade updateFolder. apiRequest admite FormData sin forzar Content-Type; consumidores JSON conservan comportamiento.

- Los componentes ui no cambian. Se aÃ±aden reglas locales `.document-actions` para asegurar formularios de una columna en el panel de detalle y evitar desbordamiento de archivos/nombres; se reutilizan layout, colores, controles y breakpoints existentes.

- MySQL recibe columnas nullable para rutas y VersionId AWS, sin recrear tablas. El dashboard sigue usando SUM(tamano_bytes) de todas las versiones; no equivale a facturaciÃ³n AWS cuando existan objetos huÃ©rfanos/no registrados.



GuÃ­as: `backend/docs/S3_IMPLEMENTACION.md` y `frontend/docs/S3_PRUEBAS_MANUALES.md`. Limpieza programada, reconciliaciÃ³n, recuperaciÃ³n e idempotencia persistente de reintentos permanecen pendientes antes de producciÃ³n.



VerificaciÃ³n: build aprobado, 52 pruebas frontend y 42 backend aprobadas. Navegador Edge con todas las respuestas API simuladas: revisiÃ³n de acciones a 320, 768, 1024 y 1440 px sin desbordamiento horizontal, Tab de tÃ­tulo a descripciÃ³n, panel de versiones y envÃ­o de archivo hasta confirmaciÃ³n. Capturas en `docs/screenshots/s3-actions-*.png`. No se efectuaron cargas reales AWS; el perfil local anterior no autentica y el perfil dedicado debe configurarlo el usuario.



## IntegraciÃ³n del repositorio y polÃ­ticas reales



Esta secciÃ³n actualiza las referencias histÃ³ricas a simulaciÃ³n de carpetas, categorÃ­as, lÃ­mites y almacenamiento. La subida del contenido sigue simulada por decisiÃ³n de alcance; no se modifica S3, el diseÃ±o ni los componentes UI compartidos.



- `RepositoryService` (`types/repository.ts`) separa consultas y creaciÃ³n de carpetas reales de `DocumentService`, que conserva la simulaciÃ³n. `repositoryService` adapta todas las pÃ¡ginas de la API, filtra categorÃ­as/tipos activos y consulta documentos solo si la sesiÃ³n tiene permiso. Los errores se muestran sin recurrir a datos dummy.

- `useDocuments` consulta por usuario y permisos, refresca al montar/recuperar foco y expone `RepositorySnapshot`: documentos, carpetas, categorÃ­as, actividad de incorporaciones, `policy` y `storageBytes`. El guardado de categorÃ­as/configuraciÃ³n invalida este snapshot; crear carpetas tambiÃ©n refresca historial. No se almacenan copias permanentes en el navegador.

- `FilePolicy` define extensiones, tamaÃ±o mÃ¡ximo efectivo, cantidad mÃ¡xima efectiva y capacidad nullable (null = sin lÃ­mite). El backend publica el menor lÃ­mite entre BD y servidor. El almacenamiento cuenta todas las versiones, incluida papelera; nunca se deriva solo de los documentos visibles.

- `CreateFolderForm` sigue siendo un componente documental, con las mismas props y foco/disabled/error. Guarda mediante POST `/carpetas`; la acciÃ³n se deshabilita sin permiso. `DocumentsPage` obtiene carpetas/categorÃ­as reales y conserva filtros, navegaciÃ³n y composiciÃ³n.

- `UploadDropzone` incorpora `policy: FilePolicy` obligatoria (consumidor Ãºnico: `UploadPage`). Conserva clases, controles, arrastre y comportamiento de teclado. Sin formatos activos o sin permiso se deshabilita. `validateFile` acepta la polÃ­tica explÃ­cita; el valor de demo predeterminado queda reservado a pruebas/simulaciÃ³n aislada.

- `useUploadQueue` revalida archivos al cambiar polÃ­ticas y consulta datos vigentes antes de confirmar. La simulaciÃ³n recibe una copia del snapshot real y su cuota; sus resultados no se insertan en consultas reales ni en la BD. Se conservan cancelaciÃ³n, errores, tÃ­tulos y progreso simulado.

- `AppShell` aÃ±ade `capacityBytes?: number | null` y `storageError?: boolean = false`; `storageBytes` sigue opcional mientras carga. `ProtectedWorkspace` es su Ãºnico consumidor. Muestra cuota real, capacidad ilimitada y errores conservando estructura y clases. `DashboardPage` muestra bytes reales y Ãºltimas incorporaciones de la API. El tema/logotipo global y el catÃ¡logo administrativo de tipos no cambian en esta entrega.

- No se alteran props ni estilos de `components/ui`; se conservan los breakpoints y la arquitectura pÃ¡gina â†’ hooks/componentes â†’ servicios â†’ API. Las nuevas pruebas comprueban paginaciÃ³n, activos, carpetas persistidas, permisos, errores, cuota y actualizaciÃ³n de consultas despuÃ©s de guardar categorÃ­as o configuraciÃ³n.



ValidaciÃ³n de esta integraciÃ³n: compilaciÃ³n correcta y 45 pruebas frontend aprobadas; tres pruebas aisladas del controlador de uso aprobadas con MySQL simulado. La ejecuciÃ³n integral del backend estÃ¡ bloqueada por `backend/index.js`, que actualmente importa rutas inexistentes de otro sistema. La comprobaciÃ³n de lectura de MySQL real devolviÃ³ `ECONNREFUSED`; no se insertaron ni alteraron registros. No se afirma validaciÃ³n visual en navegador ni funcionamiento de extremo a extremo contra la BD local.



Formato del cÃ³digo: indentaciÃ³n de dos espacios y bloques TypeScript, JSX y CSS en varias lÃ­neas. La normalizaciÃ³n de formato conserva contratos, consumidores, estados, textos y estilos.



Antes de cambiar un componente: localizar consumidores con rg, determinar su Ã¡mbito, revisar props y defaults, mantener compatibilidad y verificar todos los estados afectados. No crear flags de pÃ¡gina como isLogin/isDashboard en primitivas.



## Componentes compartidos



| Componente | Props / defaults                                                                                                                          | Responsabilidad y consumidores                                                                                                                                                                                                                                 |

| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

| Button     | Props nativas de button incluido ref. variant=primary (primary/secondary/ghost), size=default (default/small), asChild=false, type=button | LoginForm, DashboardPage, DocumentsPage, CreateFolderForm, UploadPage, UploadDropzone, RepositoryState. Slot compone un Ãºnico hijo, por ejemplo Link; disabled no deshabilita semÃ¡nticamente un enlace.                                                        |

| TextField  | Props nativas de input incluido ref; label obligatorio; error, hint, leadingIcon, trailingAction, id, className opcionales                | LoginForm, bÃºsqueda, CreateFolderForm y UploadQueue. Genera id, asocia mensajes mediante aria-describedby, error prevalece sobre hint. className afecta al input.                                                                                              |

| Notice     | tone=info (info/error/success), children                                                                                                  | Auth y documentos: ayuda, errores y confirmaciones. error usa role=alert; demÃ¡s role=status.                                                                                                                                                                   |

| Brand      | inverse=false, className opcional                                                                                                         | LoginPage y AppShell. Identidad desde config/brand, sin navegaciÃ³n propia.                                                                                                                                                                                     |

| PageHeader | title, description, action opcional                                                                                                       | DashboardPage, DocumentsPage y UploadPage. h1 y acciÃ³n; enfoca tÃ­tulo al montar/cambiarlo.                                                                                                                                                                     |

| EmptyState | title, description, action opcional                                                                                                       | DocumentsPage: carpeta vacÃ­a y filtros sin coincidencias. Sin dominio.                                                                                                                                                                                         |

| AppShell   | userName, storageBytes opcional, onSignOut, children                                                                                      | ProtectedWorkspace. Sidebar, cabecera, menÃº mÃ³vil, bytes simulados y footer. Sin features/servicios. MenÃº en flujo; Escape cierra y restaura foco. Ajuste de despliegue: retirados imports de iconos sin uso; sin cambios de contrato, estados o presentaciÃ³n. |



Cambio compartido: Button y TextField usan ComponentProps nativas para declarar ref (React 19). Sin cambios a props previas o apariencia del login. workspace.css limita nuevos tamaÃ±os y layouts a .workspace o clases propias.



## Componentes de dominio



| Componente         | Props / defaults                                                          | Responsabilidad / consumidores                                                     |

| ------------------ | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |

| LoginForm          | Sin props                                                                 | LoginPage; valida, llama useLogin y AuthProvider recibe usuario.                   |

| RepositoryState    | error opcional, retry                                                     | Las tres pÃ¡ginas internas. Carga y error recuperable de consulta.                  |

| FileIcon           | extension                                                                 | Collection, Details y Queue; formato con icono y texto, sin vista previa real.     |

| DocumentCollection | documents, categories, onSelect(id); view=list; selectedId opcional       | Dashboard y explorador comparten filas; lista/cuadrÃ­cula, selecciÃ³n simple.        |

| DocumentDetails    | document, data, onClose                                                   | DocumentsPage; metadatos, foco en encabezado, Escape cierra. PÃ¡gina restaura foco. |

| CreateFolderForm   | parentId (string/null), onClose, onCreated(name)                          | DocumentsPage; servicio, invalidaciÃ³n de snapshot y resultado.                     |

| UploadDropzone     | disabled, onFiles(FileList)                                               | UploadPage; diÃ¡logo/arrastre, sin validaciÃ³n o persistencia.                       |

| UploadQueue        | files, busy, progress, validationVisible, onRemove(id), onTitle(id,title) | UploadPage; tÃ­tulos, validaciÃ³n y progreso, sin transporte.                        |



## Estado y servicios



- AuthProvider: user, signIn(user), signOut(). Identidad en sessionStorage, sin contraseÃ±a/token. Rutas protegidas en app.

- useDocuments: documentsKey Ãºnico y DocumentService.getSnapshot. staleTime=Infinity para memoria; invalidaciÃ³n tras crear/subir.

- useUploadQueue: files, addFiles, remove, updateTitle, submit, cancel, reset. Solo metadatos; aborta al desmontar. No confirma hasta completar toda la operaciÃ³n.

- DocumentService: getSnapshot, createFolder, upload(request, options), reset. FÃ¡brica para pruebas aisladas y adaptador singleton para app.

- UploadRequest: nombre/tamaÃ±o/tÃ­tulo de archivos, carpeta nullable, categorÃ­a, descripciÃ³n y autor. UploadOptions: signal, onProgress, simulateFailure (solo demo).

- models/documents.ts: getSummary, filterDocuments, folderTrail, validateFile. Sin React.



Dependencias: app â†’ pages + layouts + providers; pages â†’ components + hooks + modelos; components de dominio â†’ hooks + components/ui + lib + config; services â†’ tipos/modelos. components/ui no importa pÃ¡ginas, mÃ³dulos ni servicios. Dashboard consume el dominio documental sin duplicar colecciones.



## UbicaciÃ³n de los archivos



- `components/ui` y `components/brand`: componentes compartidos.

- `components/auth`, `components/documents`, `components/categories`, `components/users`, `components/roles`, `components/appearance`, `components/fileSettings`, `components/fileTypes` y `components/messages`: piezas especÃ­ficas de cada dominio. `components/administration` contiene Ãºnicamente el marco comÃºn de formularios.

- `layouts/AppShell.tsx`: estructura visual compartida de las pantallas internas.

- `pages`: pÃ¡ginas que componen los mÃ³dulos, sin subcarpetas salvo `pages/auth` para autenticaciÃ³n.

- `services/auth` y `services/documents`: adaptadores simulados y sus pruebas; datos iniciales en `services/documents/seed.ts`.

- `hooks/auth` y `hooks/documents`: hooks por dominio.

- `providers/AuthProvider.tsx`: contexto de sesiÃ³n.

- `schemas/auth/loginSchema.ts`, `types/auth.ts`, `types/documents.ts` y `models/documents.ts`: validaciones, contratos y funciones de dominio.



La reorganizaciÃ³n conserva las props, valores predeterminados, estados y responsabilidades documentados arriba. Solo cambian las ubicaciones, sus importaciones y el formato del cÃ³digo.



## Matriz de impacto



1. Button/TextField/Notice: login, carpeta y subida; teclado, ref, error, disabled y contraste.

2. DocumentService/modelo: listado, detalle, dashboard, actividad y sidebar; pruebas de consistencia y confirmaciÃ³n atÃ³mica.

3. AppShell: Inicio, Documentos, Subir y ocho mÃ³dulos administrativos; navegaciÃ³n desplazable, menÃº mÃ³vil, rutas activas y logout.

4. Tokens: login y rutas a 320, 768, 1024 y 1440 px. Estilos internos en workspace.css.

5. Subida: formatos/tamaÃ±os/cola, tÃ­tulos/categorÃ­a, cancelaciÃ³n/fallo/reintento y ausencia de duplicados.



## AdministraciÃ³n (extensiÃ³n basada en db.sql)



PÃ¡ginas: CategoriesPage, UsersPage, RolesPage, HistoryPage, AppearancePage, FileSettingsPage, FileTypesPage y MessagesPage, todas directamente en src/pages. DashboardPage, DocumentsPage y UploadPage fueron movidas sin cambiar su contenido. Solo auth conserva subcarpeta.



- Cada pÃ¡gina administrativa compone su encabezado, estados de consulta, acciones, filtros, tabla o resumen y formulario. Las columnas se declaran en la pÃ¡gina. AdministrationModule fue eliminado.

- Los formularios CategoryForm, UserForm, RoleForm, AppearanceForm, FileSettingsForm, FileTypeForm y MessageForm contienen campos explÃ­citos en sus carpetas de dominio. AdministrationEditor fue eliminado. Conservan validaciÃ³n HTML y del servicio, permisos booleanos y vistas previas locales.

- HistoryPage: composiciÃ³n de historial de solo lectura, filtros por texto/mÃ³dulo/acciÃ³n/fechas locales y detalle antes/despuÃ©s. Nunca muestra contraseÃ±as.

- AdministrationService: getSnapshot, save(module, values, actor, id?), reset. Tipos ModuleId, AdminRecord, AdminField y AuditEvent explÃ­citos. Adaptador mock en memoria, separado de UI; una futura API implementarÃ¡ la interfaz. El contrato de valores es Record<string, string | number | boolean>; la definiciÃ³n de cada mÃ³dulo y el servicio validan campos, lÃ­mites y relaciones.

- useAdministration: query compartida; invalidaciÃ³n al guardar. Logout reinicia administraciÃ³n y documentos y limpia QueryClient.

- AppShell (consumidor Ãºnico: ProtectedWorkspace): Ãºnicamente enlaces nuevos e iconos. Sidebar desplazable para mantener todos los mÃ³dulos alcanzables. No cambia props ni variantes. RouteMetadata incorpora tÃ­tulos de mÃ³dulos.

- Button, TextField, Notice, PageHeader y EmptyState se reutilizan sin cambios de contratos o estilos. Consumidores administrativos: pÃ¡ginas, formularios de dominio, AdministrationFormFrame e HistoryPage.

- administration.css: clases admin-* aisladas; Ãºnica regla de shell aÃ±ade overflow-y para navegaciÃ³n extensa. No modifica pantallas ni estilos de login/documentos.



LÃ­mites intencionales: los catÃ¡logos administrativos son una simulaciÃ³n separada; no alteran categorÃ­as, permisos, textos ni polÃ­ticas de las pantallas existentes. Ver MODULES_GAPS.md para integraciÃ³n pendiente. No hay conexiÃ³n a BD, S3 ni API.



## Controles reutilizables y composiciÃ³n de pÃ¡ginas



Los contratos de props se exportan desde el archivo del componente; los contratos de datos permanecen en types. IndentaciÃ³n de dos espacios, props y bloques JSX en varias lÃ­neas. No existen componentes globales que seleccionen una pantalla mediante una prop de mÃ³dulo.



| Componente              | Contrato y valores predeterminados                                                                                                                                                          | Responsabilidad y consumidores                                                                                                                                                                                                                                            |

| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

| SelectField             | SelectFieldProps extiende props nativas de select, incluido ref; label obligatorio; containerClassName, hint, error opcionales; id autogenerado si se omite; children contiene las opciones | Filtros de cinco catÃ¡logos, DocumentsPage, HistoryPage, UploadPage, UserForm, AppearanceForm y MessageForm. Etiqueta y mensajes asociados; error prevalece sobre hint; combina aria-describedby. className aplica al select.                                              |

| TextareaField           | TextareaFieldProps extiende props nativas de textarea, incluido ref; label obligatorio; containerClassName, hint y error opcionales; id autogenerado                                        | Descripciones en CategoryForm, RoleForm, FileTypeForm y UploadPage; contenido de MessageForm. className aplica al textarea. Conserva lÃ­mites, filas, readonly y disabled nativos.                                                                                         |

| CheckboxField           | CheckboxFieldProps extiende props nativas de input salvo type, fijo en checkbox; label obligatorio; containerClassName opcional; id autogenerado                                            | Booleanos de los formularios administrativos y simulaciÃ³n de fallo en UploadPage. checked/onChange o defaultChecked nativos; sin reglas de dominio.                                                                                                                       |

| DataTable<T>            | caption, rows, columns, getRowId obligatorios; emptyState=null. DataTableColumn<T>: id, header, cell(row)                                                                                   | UsersPage, RolesPage, CategoriesPage, FileTypesPage, MessagesPage. Tabla semÃ¡ntica con encabezados, caption y regiÃ³n enfocables para desplazamiento horizontal. Cada pÃ¡gina define columnas, acciones y estado vacÃ­o. Carga/error y filtrado pertenecen a la pÃ¡gina/hook. |

| AdministrationFormFrame | title, legend, busy, children, onSubmit, onClose obligatorios; error, note y preview opcionales                                                                                             | Marco de siete formularios de administraciÃ³n. Enfoca encabezado al montar y error despuÃ©s de guardar; fieldset y acciones disabled durante guardado; Escape cancela si no estÃ¡ ocupado. No consulta servicios ni decide campos o mÃ³dulos.                                 |

| Formularios de dominio  | Cada archivo exporta su tipo FormProps: record opcional, onClose y onSaved; UserForm aÃ±ade roles. Sin record significa alta                                                                 | Cada pÃ¡gina monta su formulario especÃ­fico. Campos explÃ­citos construidos con controles ui; permisos en RoleForm, vista previa en AppearanceForm/MessageForm y opciones de rol en UserForm. Se desmontan al cerrar para reiniciar valores en la siguiente ediciÃ³n.        |



- useAdministrationPage(module): consulta, bÃºsqueda/estado, registros filtrados, ediciÃ³n, confirmaciÃ³n y retorno de foco al disparador (o tÃ­tulo si el registro deja de aparecer). No devuelve JSX.

- useAdministrationForm(module, record, onSaved): valores iniciales, setValue y mutaciÃ³n de guardado. Usa el adaptador mock existente e invalida la consulta antes de notificar Ã©xito; conserva errores del servicio. No conoce componentes visuales.

- Las pÃ¡ginas componen los estados de carga/error/reintento y conectan los formularios. Los componentes ui no importan config de mÃ³dulos, pÃ¡ginas, hooks de dominio ni servicios.

- components.css contiene los estilos de DataTable, extraÃ­dos con los mismos valores de administration.css. Los controles conservan los elementos HTML y las clases existentes para mantener el aspecto y los breakpoints.

- ButtonProps y TextFieldProps ahora son exportados; no cambian variantes ni valores predeterminados.



VerificaciÃ³n de impacto: login, catÃ¡logos, configuraciones, documentos, subida e historial; alta/ediciÃ³n, duplicados, bÃºsqueda, estado vacÃ­o, permisos, vista previa, foco, Escape, disabled y diseÃ±o mÃ³vil/escritorio. Se mantienen separados los servicios mock y sus interfaces; no se conecta BD ni API.



ValidaciÃ³n de esta reorganizaciÃ³n: 20 pruebas automatizadas aprobadas (servicios y contratos accesibles de controles). En navegador: acceso demo; alta/ediciÃ³n de usuario; filtros, vacÃ­o y duplicados; Escape y retorno del foco; apertura de los siete formularios y vistas previas; filtrado PDF, controles de subida e historial. Vista de Usuarios revisada en escritorio y a 390 px, sin desbordamiento de pÃ¡gina. Sin errores de consola en la sesiÃ³n revisada.



## Login y usuarios conectados a la API



<!-- //code mode usuarios: actualizaciÃ³n de contratos, consumidores y alcance. -->



Esta secciÃ³n reemplaza la descripciÃ³n de datos simulados Ãºnicamente para login y Usuarios. El resto de los mÃ³dulos conserva su implementaciÃ³n anterior.



- AuthService ahora devuelve AuthSession (token y AuthUser) y expone me(signal). authService adapta los campos del backend. AuthProvider valida /auth/me al recargar, conserva el token por pestaÃ±a, permite reintentar fallos de red y limpia sesiÃ³n/cachÃ© ante 401 o logout.

- LoginForm mantiene TextField, Button, Notice, disposiciÃ³n y clases originales. Se retiran credenciales, botÃ³n y panel de prueba. Los mensajes provienen de la API; la ayuda de contraseÃ±a remite al administrador.

- UsersService es un contrato independiente de AdministrationService. usersService consulta todas las pÃ¡ginas de usuarios y los roles necesarios para el selector. No conecta el mÃ³dulo administrativo de Roles.

- useUsersPage sustituye useAdministrationPage solo en UsersPage. Mantiene bÃºsqueda, filtro, estados de carga/error/vacÃ­o y retorno de foco. AÃ±ade desactivaciÃ³n mediante DELETE (borrado lÃ³gico), confirmaciÃ³n y control de permisos.

- UserForm conserva sus props (record?, roles, onClose, onSaved) y los controles compartidos. useUsersForm usa POST/PATCH reales. ContraseÃ±a obligatoria al crear y opcional al editar; no se guarda en cachÃ© ni almacenamiento. El formulario permite reactivar cuentas. El rol y estado propios se deshabilitan de acuerdo con la API.

- No se cambiaron estilos, variantes ni contratos de components/ui. AppShell conserva diseÃ±o y actualiza Ãºnicamente el texto de la cuenta. WorkspaceRoutes espera la validaciÃ³n de sesiÃ³n antes de navegar.

- Los cambios de cÃ³digo llevan el comentario //code mode usuarios. El backend solo aÃ±ade orden estable en el listado paginado de usuarios; no cambia tablas ni endpoints.

- VerificaciÃ³n: pruebas HTTP simuladas con componentes reales para login, /me, CRUD, foco, errores, permisos y expiraciÃ³n; no se insertan usuarios de prueba en la base de datos.



## CategorÃ­as, roles, historial y configuraciÃ³n conectados



<!-- //code mode control: contratos y alcance de la integraciÃ³n. -->



Esta secciÃ³n reemplaza las referencias anteriores a datos simulados para CategorÃ­as, Roles y permisos, Historial, Apariencia y ConfiguraciÃ³n de archivos.



- ControlService (types/control.ts) separa el contrato HTTP de los componentes. controlService consulta los catÃ¡logos paginados y la configuraciÃ³n global; guarda categorÃ­as/roles con POST o PATCH y configuraciÃ³n con PUT. Solo envÃ­a campos editables, convierte booleanos a 0/1, nÃºmeros a enteros seguros y valores opcionales vacÃ­os a null.

- useControl y useControlPage conservan filtros, ediciÃ³n, carga, error, reintento, vacÃ­o y retorno de foco. Consultan segÃºn permisos de la sesiÃ³n. Los valores de un formulario nuevo son predeterminados, no registros ficticios.

- CategoryForm, RoleForm, AppearanceForm y FileSettingsForm conservan sus props record?, onClose y onSaved, asÃ­ como sus controles, composiciÃ³n, CSS y vista previa. useControlForm guarda en la API y refresca el mÃ³dulo y el historial; Roles tambiÃ©n invalida la consulta del selector de Usuarios.

- Roles no permite editar el rol de la sesiÃ³n, conforme a la restricciÃ³n del backend. CategorÃ­as y Roles se activan o desactivan desde la casilla Activo existente.

- HistoryService consulta /historial. useHistory requiere puede_ver_historial. HistoryPage mantiene sus filtros y detalles; admite entidades SQL, JSON nativo/texto, datos nulos, eventos de eliminaciÃ³n y cambios parciales sin presentar campos omitidos como borrados. Los cambios de Usuarios tambiÃ©n invalidan su cachÃ©.

- Apariencia persiste nombre, tema, ruta S3 y colores; conserva la vista previa existente. No aÃ±ade carga de logotipos ni aplicaciÃ³n global de tema al shell. ConfiguraciÃ³n de archivos persiste lÃ­mites y polÃ­ticas que la API ya aplica; las pantallas documentales aÃºn usan su servicio simulado.

- No cambian props, variantes ni estilos de components/ui. Sus consumidores mantienen controles nativos, foco, Escape y disabled al guardar; DataTable conserva su contenedor adaptable y las configuraciones su cuadrÃ­cula existente.

- El backend mantiene rutas y estructura. Solo se aÃ±ade desempate por identificador a la ordenaciÃ³n paginada de catÃ¡logos e historial. No se modifican tablas ni datos.

- Los cambios llevan //code mode control. Pruebas de HTTP simulado cubren formularios reales, permisos, foco/teclado, carga, errores, paginaciÃ³n, inicializaciÃ³n de configuraciÃ³n y diferencias de historial. No se escriben datos de prueba en MySQL.



## PaginaciÃ³n de tablas y listados



- `Pagination` pertenece a `components/ui`: recibe `label`, `page`, `pageSize`, `total`, `busy` (false por defecto), `onPageChange` y `onPageSizeChange`. Compone Button y SelectField; no importa servicios ni mÃ³dulos. Usa 10/25/50/100 registros, navegaciÃ³n nativa por teclado, estado anunciado y botones disabled en los lÃ­mites o durante una consulta.

- Consumidores: Historial, Usuarios, Roles, CategorÃ­as, Tipos, Mensajes, documentos, carpetas, versiones y papelera. DataTable y DocumentCollection conservan sus contratos y estilos; la paginaciÃ³n se compone fuera de ellos.

- Historial, Usuarios, Roles, CategorÃ­as, documentos, versiones y papelera consultan una sola pÃ¡gina en el servidor. `PageResult<T>` contiene items/total/limit/offset. Las rutas existentes conservan su respuesta de arreglo cuando no se solicita `paginated=1`; formularios y selectores siguen accediendo a sus catÃ¡logos completos.

- Los filtros se aplican en SQL antes de contar y limitar. Historial admite mÃ³dulo, acciÃ³n, bÃºsqueda por descripciÃ³n/usuario y lÃ­mites UTC calculados desde las fechas locales. Sus opciones de filtro se obtienen de todos los eventos, no Ãºnicamente de la pÃ¡gina actual.

- `usePagination` conserva los filtros de administraciÃ³n y vuelve a pÃ¡gina 1 al cambiarlos o cambiar el tamaÃ±o. DocumentsPage conserva sus parÃ¡metros de URL e incorpora pagina/cantidad. Los resultados anteriores se ocultan mientras llega la nueva pÃ¡gina; el paginador permanece montado para conservar el foco. Errores muestran Reintentar y no se presentan como listas vacÃ­as.

- `useLocalPagination` se limita a Tipos/Mensajes (transporte simulado existente) y a la jerarquÃ­a de carpetas, que ya debe estar disponible para selectores, rutas y validaciÃ³n de descendientes. Filtra antes de paginar, reinicia la pÃ¡gina al cambiar filtros y ajusta pÃ¡ginas que desaparecen. No conecta los mÃ³dulos simulados a MySQL.

- El snapshot documental compartido carga solo los cinco documentos recientes y un resumen agregado de totales, categorÃ­as utilizadas, incorporaciones del dÃ­a local, formatos y archivos por carpeta. El dashboard conserva sus cifras globales. La selecciÃ³n de un documento consulta su detalle por ID, aunque estÃ© en otra pÃ¡gina. La cuota y los lÃ­mites siguen usando su endpoint existente.

- Versiones y papelera conservan sus formularios y acciones; sus claves de cachÃ© incluyen la pÃ¡gina y se invalidan con las mutaciones existentes. Papelera usa una consulta conjunta de archivos/carpetas ordenada por fecha e identificador.

- No se modifican tablas, registros ni polÃ­ticas de S3. VerificaciÃ³n: pruebas de contratos y filtros SQL, integraciÃ³n de formularios, compilaciÃ³n, consultas de lectura en MySQL y `scripts/pagination-ui-check.cjs` con HTTP interceptado a 320/768/1024/1440 px, navegaciÃ³n de teclado, errores y reintentos.



## Logo de la empresa



- Brand utiliza `src/logo_sistema.png` en lugar del icono y los textos de marca. Conserva las props `inverse` (false por defecto) y `className`.

- Consumidores: menÃº lateral de AppShell y login de escritorio/mÃ³vil. La imagen conserva su proporciÃ³n, ancho mÃ¡ximo adaptable y texto alternativo; inverse proporciona fondo blanco para mantener el contraste sobre el panel oscuro.

- Login: la variante inverse utiliza `logo_sistema_white.png` en escritorio y mÃ³vil. En mÃ³vil se aÃ±ade fondo primario al logo para que el blanco sea legible. AppShell mantiene `logo_sistema.png` mediante la variante predeterminada.



## Paleta azul y configuraciÃ³n temporalmente oculta



- La identidad visual usa primary #262c62, hover #1d224d, foco #505aa0 y superficies azules suaves. Se conservan estructura, dimensiones, colores semÃ¡nticos de avisos y colores por tipo de archivo.

- AppShell oculta los accesos a Apariencia y ConfiguraciÃ³n de archivos. Las rutas y permisos del backend se mantienen.

- RoleForm omite la casilla Gestionar configuraciÃ³n; useControlForm conserva el valor cargado del rol y lo envÃ­a sin alterarlo. Los roles nuevos conservan el valor predeterminado false. No se modifica la definiciÃ³n del permiso ni datos existentes.



## Interfaz segÃºn permisos de rol



- `workspaceAccess` centraliza el acceso de navegaciÃ³n: Inicio para toda sesiÃ³n; Documentos con lectura o gestiÃ³n de carpetas; Subir con permiso de carga; CategorÃ­as con lectura, carga, ediciÃ³n o gestiÃ³n de categorÃ­as; Usuarios/Roles con gestiÃ³n de usuarios; Historial con lectura de historial. Apariencia y ConfiguraciÃ³n de archivos permanecen ocultas.

- `AppShell` es una composiciÃ³n del sistema: recibe `permissions` tipado desde `WorkspaceLayout`, su Ãºnico consumidor de producciÃ³n. Conserva navegaciÃ³n, estilos, apertura mÃ³vil y retorno de foco con Escape.

- `DocumentActions`, `DocumentVersions`, `FolderActions` y `RepositoryTrash` pertenecen al mÃ³dulo documental. Mantienen visibles las acciones restringidas con controles nativos deshabilitados y motivos en texto. Respetan tambiÃ©n las polÃ­ticas globales de descarga y reemplazo. Los servicios y operaciones existentes no cambian.

- `DocumentsPage` impide el acceso sin lectura ni gestiÃ³n de carpetas y no muestra detalles de archivos al perder lectura. Inicio y Documentos deshabilitan las entradas de carga sin permiso; UploadPage mantiene la validaciÃ³n existente y vuelve a Inicio cuando el usuario no puede entrar al explorador.

- CategoriesPage conserva consulta y filtros con ediciÃ³n deshabilitada para lectores. CreateFolderForm bloquea el guardado al perder permiso; Cancelar sigue disponible. No cambian contratos ni estilos de components/ui.

- AuthProvider vuelve a consultar `/auth/me` al recuperar foco o visibilidad, sin desmontar formularios durante la consulta. Un fallo transitorio conserva la sesiÃ³n; el tratamiento existente de HTTP 401 sigue cerrÃ¡ndola. El backend continÃºa validando cada operaciÃ³n.

- Pruebas con HTTP simulado: menÃº por combinaciones de permisos, lector sin mutaciones, actualizaciÃ³n de sesiÃ³n y fallo de red, ademÃ¡s de compilaciÃ³n y revisiÃ³n adaptable/teclado. No se modifican backend, MySQL ni S3.



## Vaciar papelera e historial legible



- `EmptyTrashActions` pertenece al mÃ³dulo documental; su Ãºnico consumidor es `RepositoryTrash`. Recibe `total`, `pending`, `busy` (false por defecto) y `onBusyChange`. Compone Button/Notice sin cambiar sus variantes ni estilos compartidos. Conserva el foco al cancelar, admite Escape, explica la acciÃ³n irreversible y bloquea confirmaciÃ³n/restauraciÃ³n mientras se procesa.

- `DocumentActionsService.emptyTrash(pendingOnly = false)` usa POST `/archivos/papelera/vaciar`; el reintento envÃ­a `solo_pendientes: true` y no vacÃ­a elementos nuevos. `TrashPage` conserva la paginaciÃ³n e incorpora `pendientes` opcional para tolerar respuestas previas.

- El permiso `puede_vaciar_papelera` se edita en RoleForm y se mantiene independiente de enviar a papelera/restaurar. Requiere ademÃ¡s Ver archivos. Se presenta deshabilitado con explicaciÃ³n para otros roles. Se conserva la prohibiciÃ³n existente de editar el propio rol.

- Historial muestra actor, acciÃ³n y nombre en lenguaje natural. Los datos originales permanecen en BD; la interfaz omite identificadores, rutas y secretos en los detalles, y traduce los tipos de acciÃ³n. Los eventos antiguos se presentan con los nombres disponibles sin inventar datos faltantes.

- Pruebas de frontend cubren confirmaciÃ³n, cancelaciÃ³n/foco, permiso denegado y error/reintento. `scripts/trash-ui-check.cjs` intercepta HTTP para revisar 320/768/1024/1440 px e historial sin borrar datos reales.


## Capacidad automática (2026-11-30)

`StorageNotice` pertenece al módulo documental y lo consume exclusivamente `DashboardPage`. Recibe `usedBytes: number` y `policy: FilePolicy`; `policy.growth` es opcional y la ausencia de política conserva la vista anterior. Compone `Notice` sin cambiar estilos ni props compartidas. Oculto antes del 85 %, preaviso desde 85 %, confirmación persistente de la última ampliación y alerta de saturación desde 90 % del último nivel. No contiene controles nuevos ni cambia el foco; carga y error mantienen `RepositoryState`.

El adaptador HTTP incorpora `StorageGrowth`; el dummy sigue independiente. `formatStorageBytes` se limita al indicador de AppShell, cifra del dashboard y avisos de capacidad: GB decimales. El formateo de archivos individuales permanece intacto. La cola permite que el servidor evalúe el crecimiento hasta el último nivel. `FileSettingsForm` mantiene sus props; el campo de cuota es de solo lectura cuando la API declara niveles automáticos. El adaptador administrativo omite esa cuota al guardar otros cambios para evitar sobrescribir una ampliación concurrente.

Activación y extensión manual: `backend/docs/CRECIMIENTO_ALMACENAMIENTO.md`. La migración se aplicó el 2026-11-30 con autorización explícita del usuario; cuota inicial verificada de 50 GB y niveles 50/100/150 GB.


## Identidad PEXEA y estados de tablas (2026-11-30)

- `StatusBadge` pertenece al sistema compartido (`components/ui`), sin dependencias de páginas, módulos ni servicios. Props: `active?: boolean` (sin valor: neutral) y `children: ReactNode` (etiqueta obligatoria). No tiene estado interno, eventos ni interacción; conserva el texto del consumidor y el punto decorativo se oculta a tecnologías de asistencia.
- Consumidores: Usuarios, Roles, Categorías, Tipos de archivo y Mensajes. El booleano normalizado selecciona verde/rojo; valores no booleanos conservan la etiqueta existente con tono neutral. Consultas, filtros, permisos, formularios y mutaciones no cambian.
- Los tokens `--status-active-*` y `--status-inactive-*` controlan exclusivamente estas etiquetas: fondos suaves, texto oscuro, sin depender solo del color. `--brand-accent` añade naranja a títulos PageHeader, navegación seleccionada y progreso de almacenamiento de AppShell. Los demás progresos conservan azul.
- `Brand` conserva `inverse = false` y `className`; la variante normal utiliza el archivo original proporcionado `logo_sistema_color.png`, con proporción intacta. El login sobre fondo oscuro conserva su variante blanca para mantener contraste.
- Se mantienen dimensiones, puntos de adaptación, foco, estados de carga/error y controles disabled. Formato: dos espacios, comillas simples y Prettier.

## Protección y borrado de carpetas (2026-11-30)

- `FolderSafetyActions` pertenece al módulo documental; lo compone `FolderActions`. Props: `folder: Folder`, `folders: Folder[]`, `busy = false`, `onBusyChange(busy: boolean)`. Coordina consulta del resumen, confirmación, mutación, error/reintento y foco. Escape cancela; cancelar devuelve el foco al control de origen. Confirmar permanece deshabilitado durante carga, error, protección o falta de permiso.
- `FolderProtectionBadge` pertenece al mismo módulo. Prop `inherited = false`; lo consumen `DocumentsPage` y `FolderSafetyActions`. Presenta texto accesible junto al candado naranja `--brand-accent`, sin depender únicamente del color.
- `FolderSafetyService` define el contrato tipado; `folderSafetyService` es el transporte HTTP. La revisión visual aislada sustituye servicios solo en `scripts/folder-safety-preview.tsx`; no conecta datos reales ni forma parte de la entrada de producción.
- Consumidores afectados: `FolderActions` bloquea cambios de nombre y padre cuando la rama tiene protección; `DocumentActions` bloquea movimiento y eliminación bajo protección; `RepositoryTrash` explica restauración por lote. `RoleForm` permite configurar por separado eliminación y protección, ambas dependientes de gestionar carpetas.
- Revisión visual con datos simulados a 1440 y 320 px: candado naranja, confirmación, carga, error, controles deshabilitados y foco. En móvil no hubo desbordamiento horizontal; consola sin errores en la revisión final. Pruebas automatizadas cubren carpeta vacía/con contenido, permisos, protección interior, desbloqueo y revisión caducada.
- Activación pendiente y reglas del servidor: `backend/docs/PROTECCION_CARPETAS.md`. La migración no se ejecutó.

### Controles en tarjetas y activación (2026-11-30)

`DocumentsPage` compone cada tarjeta como un artículo: enlace de navegación y acciones independientes, sin botones dentro de enlaces. Reutiliza `FolderSafetyActions` con `compact = true`; el valor predeterminado sigue siendo false. `onBusyChange` ahora es opcional para consumidores sin formulario asociado. El modo compacto muestra Eliminar carpeta y el candado naranja, manteniendo confirmación, permisos, foco, carga y errores. `FolderActions` conserva el modo completo. La migración fue aplicada con autorización explícita del usuario; protección habilitada para ROLADMIN01.

## Política abierta de formatos (2026-12-01)

`FilePolicy` incorpora `formatMode?: 'exclusiones'` y `excludedExtensions?: readonly string[]`. El adaptador HTTP obtiene ambos desde `politica_formatos` de la API. Su ausencia conserva la política anterior para dummy y compatibilidad. `validateFile` mantiene tamaño y archivo vacío, normaliza nombres y aplica exclusiones también a extensiones intermedias. Archivos sin extensión conservan su nombre; el servidor registra extensión técnica dat. Se conserva la restricción del esquema de 1 a 10 caracteres alfanuméricos para extensiones.

Consumidores revisados: `UploadDropzone` y `DocumentVersions` omiten accept en modo abierto; `UploadPage` no deshabilita la carga por un catálogo vacío. No se modificaron props, estilos, foco ni distribución. `FileTypesPage` explica que el catálogo es descriptivo y sus estados no autorizan cargas. Los límites y permisos anteriores se conservan. Pruebas de política cubren formatos especializados, comprimidos, mayúsculas, doble extensión y tamaños.

## Papelera con seguimiento (2026-12-02)

`RepositoryTrash` sigue siendo un módulo documental consumido por `DocumentsPage`. Compone `DataTable`, `Pagination`, `TextField`, `SelectField`, `Button`, `Notice` y `FolderProtectionBadge` sin cambiar sus contratos ni estilos compartidos. No se añadieron dependencias UI a servicios ni imports de módulos a components/ui.

`TrashOperationsService` define listado, resumen persistente, confirmación, estado, recuperación y reintento. `trashOperationsService` implementa HTTP separado de la vista simulada `scripts/trash-progress-preview.tsx`. Los tipos están en `types/trashOperations.ts`. Búsqueda, filtros, orden y paginación se resuelven en el servidor. La selección se limpia al cambiar página/filtro y admite hasta 100 seleccionados; seleccionar una carpeta incluye descendientes elegibles. Tamaños por archivo incluyen versiones; carpetas evitan sumar de nuevo ese espacio.

La confirmación espera la ejecución de la API y consulta el resultado final. No hay polling, barra de progreso ni reintentos automáticos. El botón muestra Eliminando… y bloquea confirmación/cancelación mientras espera. Confirmación recibe foco; Escape solo cancela cuando no hay solicitud pendiente y devuelve el foco al botón. El resultado distingue eliminados, errores y omitidos; los errores indican intentarlo más tarde y permiten volver al listado para seleccionar uno o varios elementos. Actualizar estado solo lee el resultado. Las operaciones antiguas sin resultado final muestran un aviso y permiten volver, sin prometer trabajo en segundo plano.

La limpieza anterior se conserva si no existen las tablas nuevas. La API reciente informa available=false y la tabla utiliza EmptyTrashActions hasta la activación; no se bloquea la restauración. El despliegue actual retira el worker separado; ver backend/docs/PAPELERA_OPERACIONES.md. Se conservan los contratos de UI compartida y del transporte HTTP.

Revisión visual con fixtures: escritorio y 390 px, tabla desplazable por teclado, foco en confirmación, progreso y resultado, candado naranja. Sin desbordamiento de la página ni errores de consola. Pruebas cubren confirmación, permisos, recuperación, idempotencia, resumen obsoleto, protección, errores de S3 y reintento acotado.

Activación local de papelera: migración aplicada el 2026-12-02 y worker iniciado con autorización explícita. No se ejecutaron eliminaciones de datos reales. Validación final: 117 pruebas frontend y 106 backend aprobadas; build correcto.

### Ajuste de eliminación directa y diagnóstico

La comprobación actual pasó en escritorio (1440 px) y móvil (320 px), con fixtures de éxito y error, foco de confirmación, botones deshabilitados durante la solicitud y ausencia de desbordamiento de página. Se mantuvo el desplazamiento horizontal propio de la tabla en móvil. Pasaron las 119 pruebas frontend y la compilación. En backend pasaron la suite completa inicial y las pruebas posteriores del endpoint HTTP y vaciado parcial; todo con S3/MySQL simulados. No se conectó la base de datos real ni se borraron objetos reales durante este ajuste.
