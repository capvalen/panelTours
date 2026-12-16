<script setup>
import { computed, onMounted, ref, nextTick, watch } from 'vue';
import api from '@/services/axios';
import { useAuthStore } from '@/stores/auth';
import { useConfiguracionStore } from '@/stores/configuracionStore';
import Swal from 'sweetalert2';

const authStore = useAuthStore();
const configStore = useConfiguracionStore();

const title = ref('Configuraciones');
const activeTab = ref('password');

// ── Quill editor ──
const editorContainer = ref(null);
let quillInstance = null;

const initQuill = () => {
	nextTick(() => {
		if (quillInstance) return;
		const el = editorContainer.value;
		if (!el) return;
		quillInstance = new Quill(el, {
			theme: 'snow',
			placeholder: 'Escribe el contenido de la temporada...',
			modules: {
				toolbar: [
					[{ header: [1, 2, 3, false] }],
					['bold', 'italic', 'underline'],
					[{ list: 'ordered' }, { list: 'bullet' }],
					['link', 'image'],
					['clean'],
				],
			},
		});
	});
};

// ── Temporadas ──
const temporadaForm = ref({ titulo: '', contenido: '' });
const editandoId = ref(null);
const editandoRegistroId = ref(null);

const guardarTemporada = async () => {
	if (!temporadaForm.value.titulo.trim()) {
		Swal.fire('Aviso', 'El título es obligatorio', 'warning');
		return;
	}
	const contenido = quillInstance ? quillInstance.root.innerHTML : '';
	if (!contenido || contenido === '<p><br></p>') {
		Swal.fire('Aviso', 'El contenido es obligatorio', 'warning');
		return;
	}

	try {
		if (editandoRegistroId.value) {
			await configStore.actualizarTemporada(editandoRegistroId.value, temporadaForm.value.titulo.trim(), contenido);
			Swal.fire('Éxito', 'Temporada actualizada', 'success');
		} else {
			await configStore.guardarTemporada(temporadaForm.value.titulo.trim(), contenido);
			Swal.fire('Éxito', 'Temporada creada', 'success');
		}
		resetFormTemporada();
	} catch {
		Swal.fire('Error', 'No se pudo guardar la temporada', 'error');
	}
};

const editarTemporada = (t) => {
	temporadaForm.value.titulo = t.valor?.titulo || '';
	editandoId.value = t.id;
	editandoRegistroId.value = t.id;
	nextTick(() => {
		initQuill();
		if (quillInstance) {
			quillInstance.root.innerHTML = t.valor?.contenido || '';
		}
	});
};

const eliminarTemporada = async (t) => {
	const result = await Swal.fire({
		title: '¿Eliminar temporada?',
		text: 'Esta acción no se puede deshacer',
		icon: 'warning',
		showCancelButton: true,
		confirmButtonText: 'Sí, eliminar',
		cancelButtonText: 'Cancelar',
	});
	if (!result.isConfirmed) return;

	try {
		await configStore.eliminarTemporada(t.id);
		Swal.fire('Eliminado', 'Temporada eliminada', 'success');
		resetFormTemporada();
	} catch {
		Swal.fire('Error', 'No se pudo eliminar la temporada', 'error');
	}
};

const resetFormTemporada = () => {
	temporadaForm.value = { titulo: '', contenido: '' };
	editandoId.value = null;
	editandoRegistroId.value = null;
	if (quillInstance) {
		quillInstance.root.innerHTML = '';
	}
};

// ── Mensajes de WhatsApp ──
// Editor limitado: sin imágenes, tachado, listas, numeración ni tamaños de texto.
const whatsappEditorContainer = ref(null);
let whatsappQuillInstance = null;
const whatsappForm = ref({ titulo: '', contenido: '' });

// Vuelca whatsappForm.contenido dentro del editor (reemplaza lo que hubiera).
const aplicarContenidoWhatsapp = () => {
	if (!whatsappQuillInstance) return;
	const html = whatsappForm.value.contenido || '';
	whatsappQuillInstance.setContents([]);
	if (html) {
		whatsappQuillInstance.clipboard.dangerouslyPasteHTML(html);
	}
	whatsappQuillInstance.setSelection(whatsappQuillInstance.getLength() - 1, 0);
};

const initWhatsappQuill = () => {
	nextTick(() => {
		const el = whatsappEditorContainer.value;
		if (!el) return;
		// El editor se recrea si el contenedor anterior se destruyó al cambiar de pestaña.
		if (whatsappQuillInstance && el.contains(whatsappQuillInstance.root)) {
			// Instancia viva: se sincroniza el contenido para cargar el mensaje a editar.
			aplicarContenidoWhatsapp();
			return;
		}
		whatsappQuillInstance = new Quill(el, {
			theme: 'snow',
			placeholder: 'Escribe el mensaje. Usa {nombre} para el nombre del viajero...',
			formats: ['bold', 'italic', 'underline', 'link'],
			modules: {
				toolbar: [
					['bold', 'italic', 'underline'],
					['link'],
					['clean'],
				],
			},
		});
		whatsappQuillInstance.on('text-change', () => {
			whatsappForm.value.contenido = whatsappQuillInstance.root.innerHTML;
		});
		aplicarContenidoWhatsapp();
	});
};

const editandoWhatsappId = ref(null);
const mostrarVariables = ref(false);

const variablesWhatsapp = [
	{ codigo: '{nombre}', descripcion: 'para poner el nombre del viajero' },
	{ codigo: '{pago_total}', descripcion: 'pago total del servicio' },
	{ codigo: '{adelanto}', descripcion: 'adelanto monetario del servicio' },
	{ codigo: '{pendiente}', descripcion: 'saldo pendiente del servicio' },
	{ codigo: '{codigo_tour}', descripcion: 'código del tour del servicio' },
	{ codigo: '{nombre_servicio}', descripcion: 'nombre del servicio (ej: Tour Huancaya)' },
	{ codigo: '{duracion}', descripcion: 'duración del servicio (ej: 1 día)' },
	{ codigo: '{fecha_viaje}', descripcion: 'fecha del viaje (ej: 12/06/2027)' },
	{ codigo: '{totalPersonas}', descripcion: 'total de personas (ej: 2 personas)' },
	{ codigo: '{punto_partida}', descripcion: 'punto de partida (ej: Hospedaje del Centro)' },
	{ codigo: '{url_checkin}', descripcion: 'enlace de check-in (ej: https://grupoeuroandino.com)' },
	{ codigo: '{incluye}', descripcion: 'qué incluye el servicio (ej: Mochila y bastones)' },
];

const filtroWhatsapp = ref('');

const mensajesWhatsappFiltrados = computed(() => {
	const termino = filtroWhatsapp.value.trim().toLowerCase();
	if (!termino) return configStore.mensajesWhatsapp;
	return configStore.mensajesWhatsapp.filter((m) =>
		String(m.valor?.titulo || '').toLowerCase().includes(termino)
	);
});

// Convierte el HTML de Quill a texto plano (para copiar a WhatsApp).
const htmlATexto = (html) => {
	if (!html) return '';
	const contenedor = document.createElement('div');
	contenedor.innerHTML = String(html)
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<\/(p|div|li|h[1-6])>/gi, '\n');
	return (contenedor.textContent || '')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
};

// Extracto de máximo 30 palabras para la lista.
const MAX_PALABRAS_EXTRACTO = 25;
const extractoMensaje = (html) => {
	const texto = htmlATexto(html).replace(/\s+/g, ' ').trim();
	if (!texto) return '';
	const palabras = texto.split(' ');
	if (palabras.length <= MAX_PALABRAS_EXTRACTO) return texto;
	return palabras.slice(0, MAX_PALABRAS_EXTRACTO).join(' ') + '...';
};

// Inserta la variable en la posición del cursor (o al final si el editor no tenía foco).
const insertarVariableWhatsapp = (codigo) => {
	if (!whatsappQuillInstance) return;
	const teniaFoco = whatsappQuillInstance.hasFocus();
	const rango = whatsappQuillInstance.getSelection(true);
	const limite = whatsappQuillInstance.getLength() - 1;
	const index = teniaFoco && rango ? Math.min(rango.index, limite) : limite;
	whatsappQuillInstance.insertText(index, codigo, 'user');
	whatsappQuillInstance.setSelection(index + codigo.length, 0);
	whatsappForm.value.contenido = whatsappQuillInstance.root.innerHTML;
};

// ── Previsualización del mensaje con datos de ejemplo ──
const valoresEjemploWhatsapp = {
	'{nombre}': 'Carlos',
	'{pago_total}': '500',
	'{adelanto}': '200',
	'{pendiente}': '300',
	'{codigo_tour}': '21',
	'{nombre_servicio}': 'Tour Huancaya',
	'{duracion}': '1 día',
	'{fecha_viaje}': '12/06/2027',
	'{totalPersonas}': '2 personas',
	'{punto_partida}': 'Hospedaje del Centro',
	'{url_checkin}': 'https://grupoeuroandino.com',
	'{incluye}': 'Mochila y bastones',
};

const isPreviewMensajeOpen = ref(false);
const mensajePreview = ref({ titulo: '', contenidoHtml: '', contenidoTexto: '' });

const reemplazarVariablesWhatsapp = (texto) => {
	let resultado = String(texto ?? '');
	Object.entries(valoresEjemploWhatsapp).forEach(([codigo, valorEjemplo]) => {
		resultado = resultado.split(codigo).join(valorEjemplo);
	});
	return resultado;
};

const abrirPreviewMensaje = (m) => {
	const html = reemplazarVariablesWhatsapp(m?.valor?.contenido || '');
	mensajePreview.value = {
		titulo: m?.valor?.titulo || '',
		contenidoHtml: html,
		contenidoTexto: htmlATexto(html),
	};
	isPreviewMensajeOpen.value = true;
};

const cerrarPreviewMensaje = () => {
	isPreviewMensajeOpen.value = false;
};

const copiarMensajePreview = async () => {
	const texto = mensajePreview.value.contenidoTexto;
	try {
		await navigator.clipboard.writeText(texto);
	} catch {
		// Fallback para navegadores sin permiso de portapapeles.
		const area = document.createElement('textarea');
		area.value = texto;
		area.style.position = 'fixed';
		area.style.opacity = '0';
		document.body.appendChild(area);
		area.select();
		document.execCommand('copy');
		document.body.removeChild(area);
	}
	Swal.fire({
		toast: true,
		position: 'bottom-end',
		icon: 'success',
		title: 'Mensaje copiado',
		showConfirmButton: false,
		timer: 2000,
	});
};

const guardarMensajeWhatsapp = async () => {
	if (!whatsappForm.value.titulo.trim()) {
		Swal.fire('Aviso', 'El título es obligatorio', 'warning');
		return;
	}
	if (whatsappQuillInstance) {
		whatsappForm.value.contenido = whatsappQuillInstance.root.innerHTML;
	}
	const contenido = whatsappForm.value.contenido;
	if (!contenido || contenido === '<p><br></p>') {
		Swal.fire('Aviso', 'El contenido es obligatorio', 'warning');
		return;
	}

	try {
		if (editandoWhatsappId.value) {
			await configStore.actualizarMensajeWhatsapp(editandoWhatsappId.value, whatsappForm.value.titulo.trim(), contenido);
			Swal.fire('Éxito', 'Mensaje actualizado', 'success');
		} else {
			await configStore.guardarMensajeWhatsapp(whatsappForm.value.titulo.trim(), contenido);
			Swal.fire('Éxito', 'Mensaje creado', 'success');
		}
		resetFormWhatsapp();
	} catch {
		Swal.fire('Error', 'No se pudo guardar el mensaje', 'error');
	}
};

const editarMensajeWhatsapp = (m) => {
	whatsappForm.value = {
		titulo: m.valor?.titulo || '',
		contenido: m.valor?.contenido || '',
	};
	editandoWhatsappId.value = m.id;
	initWhatsappQuill();
};

const eliminarMensajeWhatsapp = async (m) => {
	const result = await Swal.fire({
		title: '¿Eliminar mensaje?',
		text: 'Esta acción no se puede deshacer',
		icon: 'warning',
		showCancelButton: true,
		confirmButtonText: 'Sí, eliminar',
		cancelButtonText: 'Cancelar',
	});
	if (!result.isConfirmed) return;

	try {
		await configStore.eliminarMensajeWhatsapp(m.id);
		Swal.fire('Eliminado', 'Mensaje eliminado', 'success');
		resetFormWhatsapp();
	} catch {
		Swal.fire('Error', 'No se pudo eliminar el mensaje', 'error');
	}
};

const resetFormWhatsapp = () => {
	whatsappForm.value = { titulo: '', contenido: '' };
	editandoWhatsappId.value = null;
	if (whatsappQuillInstance) {
		whatsappQuillInstance.setContents([]);
	}
};

// ── Sistema ──
const DESCOMPRIMIR_URL = 'https://panel.grupoeuroandino.com/descomprimir.php';

const descomprimiendo = ref(false);
const logDescompresion = ref('');

const descomprimir = async () => {
	descomprimiendo.value = true;
	logDescompresion.value = '';
	try {
		const resp = await fetch(DESCOMPRIMIR_URL, { cache: 'no-store' });
		const texto = await resp.text();
		logDescompresion.value = texto;

		if (resp.ok) {
			Swal.fire({ title: 'Listo', text: 'Descompresión ejecutada en el servidor', icon: 'success', timer: 3000, showConfirmButton: false });
		} else {
			Swal.fire('Aviso', 'El servidor devolvió un error, revisa el detalle', 'warning');
		}
	} catch (error) {
		console.error('Error al descomprimir:', error);
		logDescompresion.value = 'No se pudo conectar con ' + DESCOMPRIMIR_URL + '\n' + (error?.message || error);
		Swal.fire('Error', 'No se pudo conectar con el servidor', 'error');
	} finally {
		descomprimiendo.value = false;
	}
};

// ── Subida del zip de despliegue ──
const archivoZipInput = ref(null);
const archivoZip = ref(null);
const subiendo = ref(false);

const seleccionarArchivoZip = (event) => {
	archivoZip.value = event.target.files?.[0] || null;
};

const limpiarArchivoZip = () => {
	archivoZip.value = null;
	if (archivoZipInput.value) {
		archivoZipInput.value.value = '';
	}
};

const subirYDescomprimir = async () => {
	if (!archivoZip.value) {
		Swal.fire('Aviso', 'Selecciona un archivo .zip', 'warning');
		return;
	}
	if (!/\.zip$/i.test(archivoZip.value.name)) {
		Swal.fire('Aviso', 'El archivo debe ser un .zip', 'warning');
		return;
	}

	subiendo.value = true;
	logDescompresion.value = '';
	try {
		const datos = new FormData();
		datos.append('archivo', archivoZip.value);
		const resp = await fetch(DESCOMPRIMIR_URL, { method: 'POST', body: datos });
		const texto = await resp.text();
		logDescompresion.value = texto;

		if (resp.ok) {
			Swal.fire({ title: 'Listo', text: 'Archivo subido y descomprimido en el servidor', icon: 'success', timer: 3000, showConfirmButton: false });
			limpiarArchivoZip();
		} else {
			Swal.fire('Aviso', 'El servidor devolvió un error, revisa el detalle', 'warning');
		}
	} catch (error) {
		console.error('Error al subir el archivo:', error);
		logDescompresion.value = 'No se pudo conectar con ' + DESCOMPRIMIR_URL + '\n' + (error?.message || error);
		Swal.fire('Error', 'No se pudo subir el archivo al servidor', 'error');
	} finally {
		subiendo.value = false;
	}
};

// ── Usuarios ──
const passwordForm = ref({
	currentPassword: '',
	newPassword: '',
	confirmPassword: ''
});

const users = ref([]);
const loadingUsers = ref(false);

const isUserModalOpen = ref(false);
const isPasswordModalOpen = ref(false);
const editingUserId = ref(null);
const targetExternalUser = ref(null);

const userForm = ref({
	nombre: '',
	user: '',
	perfil: 'agente',
	activo: true,
	password: ''
});

const externalPasswordForm = ref({
	newPassword: '',
	confirmPassword: ''
});

const changePassword = async () => {
	if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
		alert('Las contraseñas no coinciden');
		return;
	}
	if (passwordForm.value.newPassword.length < 5) {
		alert('La contraseña debe tener al menos 5 caracteres');
		return;
	}
	try {
		await api.put('/cambiar-password', {
			currentPassword: passwordForm.value.currentPassword,
			newPassword: passwordForm.value.newPassword
		});
		alert('Contraseña cambiada correctamente');
		passwordForm.value = { currentPassword: '', newPassword: '', confirmPassword: '' };
	} catch (error) {
		const msg = error.response?.data?.message || 'No se pudo cambiar la contraseña';
		alert(msg);
	}
};

const openCreateUserModal = () => {
	editingUserId.value = null;
	userForm.value = {
		nombre: '',
		user: '',
		perfil: 'counter',
		activo: true,
		password: ''
	};
	isUserModalOpen.value = true;
};

const openEditUserModal = (user) => {
	editingUserId.value = user.id;
	userForm.value = {
		nombre: user.nombre,
		user: user.user,
		perfil: user.perfil || 'counter',
		activo: user.activo ?? true,
		password: ''
	};
	isUserModalOpen.value = true;
};

const closeUserModal = () => {
	isUserModalOpen.value = false;
};

const listarUsuarios = async () => {
	loadingUsers.value = true;
	try {
		const response = await api.get('/usuarios');
		users.value = Array.isArray(response.data) ? response.data : [];
	} catch (error) {
		console.error(error);
		alert('No se pudo listar usuarios');
	} finally {
		loadingUsers.value = false;
	}
};

const saveUserApi = async () => {
	try {
		const payload = {
			nombre: userForm.value.nombre,
			user: userForm.value.user,
			perfil: userForm.value.perfil,
			activo: userForm.value.activo ? 1 : 0
		};

		if (!editingUserId.value || userForm.value.password) {
			payload.password = userForm.value.password;
		}

		if (!editingUserId.value && !payload.password) {
			alert('La clave es obligatoria para crear usuario');
			return;
		}

		if (editingUserId.value) {
			await api.put(`/usuarios/${editingUserId.value}`, payload);
			alert('Usuario actualizado correctamente');
		} else {
			await api.post('/usuarios', payload);
			alert('Usuario creado correctamente');
		}

		closeUserModal();
		await listarUsuarios();
	} catch (error) {
		console.error(error);
		alert('No se pudo guardar el usuario');
	}
};

const deleteUserApi = async (user) => {
	try {
		await api.delete(`/usuarios/${user.id}`);
		alert('Usuario eliminado');
		await listarUsuarios();
	} catch (error) {
		console.error(error);
		alert('No se pudo eliminar el usuario');
	}
};

const openExternalPasswordModal = (user) => {
	targetExternalUser.value = user;
	externalPasswordForm.value = { newPassword: '', confirmPassword: '' };
	isPasswordModalOpen.value = true;
};

const closeExternalPasswordModal = () => {
	isPasswordModalOpen.value = false;
	targetExternalUser.value = null;
};

const changeExternalUserPassword = async () => {
	if (!targetExternalUser.value) return;
	if (externalPasswordForm.value.newPassword !== externalPasswordForm.value.confirmPassword) {
		alert('Las contraseñas no coinciden');
		return;
	}
	if (externalPasswordForm.value.newPassword.length < 5) {
		alert('La contraseña debe tener al menos 5 caracteres');
		return;
	}

	try {
		await api.put(`/usuarios/${targetExternalUser.value.id}`, {
			password: externalPasswordForm.value.newPassword
		});
		alert(`Clave actualizada para ${targetExternalUser.value.nombre}`);
		closeExternalPasswordModal();
		await listarUsuarios();
	} catch (error) {
		console.error(error);
		alert('No se pudo cambiar la clave');
	}
};

const saveUser = async () => {
	if (!userForm.value.nombre || !userForm.value.user) {
		alert('Completa nombre y usuario');
		return;
	}
	await saveUserApi();
};

const deleteUserAction = async (user) => {
	const shouldDelete = confirm(`¿Eliminar al usuario ${user.nombre}?`);
	if (!shouldDelete) return;
	await deleteUserApi(user);
};

// Watch for tab changes to init Quill when switching to temporadas
watch(activeTab, (val) => {
	if (val === 'temporadas') {
		initQuill();
	}
	if (val === 'whatsapp') {
		initWhatsappQuill();
	}
});

onMounted(() => {
	if (authStore.user?.perfil === 'administrador') {
		listarUsuarios();
	}
	// Una sola carga trae temporadas y mensajes de WhatsApp.
	configStore.cargarTodas();
});
</script>

<template>
	<h1>{{ title }}</h1>
	<div class="config-panel">
		<ul class="nav nav-tabs mb-3">
			<li class="nav-item" v-if="authStore.user?.perfil === 'administrador'">
				<button class="nav-link" :class="{ active: activeTab === 'usuarios' }" @click="activeTab = 'usuarios'">
					<i class="bi bi-people me-1"></i> Usuarios
				</button>
			</li>
			<li class="nav-item">
				<button class="nav-link" :class="{ active: activeTab === 'password' }" @click="activeTab = 'password'">
					<i class="bi bi-key me-1"></i> Mi contraseña
				</button>
			</li>
			<li class="nav-item">
				<button class="nav-link" :class="{ active: activeTab === 'temporadas' }" @click="activeTab = 'temporadas'">
					<i class="bi bi-calendar-event me-1"></i> Contenido de temporadas
				</button>
			</li>
			<li class="nav-item">
				<button class="nav-link" :class="{ active: activeTab === 'whatsapp' }" @click="activeTab = 'whatsapp'">
					<i class="bi bi-whatsapp me-1"></i> Mensajes WhatsApp
				</button>
			</li>
			<li class="nav-item">
				<button class="nav-link" :class="{ active: activeTab === 'sistema' }" @click="activeTab = 'sistema'">
					<i class="bi bi-gear me-1"></i> Sistema
				</button>
			</li>
		</ul>

		<!-- ══════════ TAB: USUARIOS ══════════ -->
		<div class="config-section" v-if="activeTab === 'usuarios' && authStore.user?.perfil === 'administrador'">
			<div class="section-header">
				<h3>Usuarios</h3>
				<button class="btn btn-outline-primary" @click="openCreateUserModal"><i class="bi bi-person-plus"></i> Nuevo usuario</button>
			</div>
			<table class="users-table">
				<thead>
					<tr>
						<th>#</th>
						<th>Nombre</th>
						<th>Usuario</th>
						<th>Perfil</th>
						<th>Estado</th>
						<th>Tipo</th>
						<th>Acciones</th>
					</tr>
				</thead>
				<tbody>
					<tr v-if="loadingUsers">
						<td colspan="7">Cargando usuarios...</td>
					</tr>
					<tr v-else-if="users.length === 0">
						<td colspan="7">No hay usuarios registrados</td>
					</tr>
					<tr v-for="(user, index) in users" :key="user.id">
						<td>{{ index + 1 }}</td>
						<td>{{ user.nombre }}</td>
						<td>{{ user.user }}</td>
						<td class="text-capitalize">{{ user.perfil || '-' }}</td>
						<td>{{ user.activo ? 'Activo' : 'Inactivo' }}</td>
						<td>Interno</td>
						<td class="actions-cell">
							<button class="btn btn-outline-primary btn-sm" @click="openEditUserModal(user)"><i class="bi bi-pencil"></i> Editar</button>
							<button class="btn btn-outline-danger btn-sm" @click="deleteUserAction(user)"><i class="bi bi-trash"></i> Eliminar</button>
							<button class="btn btn-outline-secondary btn-sm" @click="openExternalPasswordModal(user)">
								<i class="bi bi-key"></i> Cambiar clave
							</button>
						</td>
					</tr>
				</tbody>
			</table>
		</div>

		<!-- ══════════ TAB: CONTRASEÑA ══════════ -->
		<div class="config-section" v-if="activeTab === 'password'">
			<h3>Cambiar contraseña</h3>
			<form @submit.prevent="changePassword">
				<div class="form-group">
					<label for="currentPassword">Contraseña actual:</label>
					<input type="password" id="currentPassword" v-model="passwordForm.currentPassword" required />
				</div>
				<div class="form-group">
					<label for="newPassword">Nueva contraseña:</label>
					<input type="password" id="newPassword" v-model="passwordForm.newPassword" required minlength="5" />
				</div>
				<div class="form-group">
					<label for="confirmPassword">Confirmar nueva contraseña:</label>
					<input type="password" id="confirmPassword" v-model="passwordForm.confirmPassword" required />
				</div>
				<button type="submit" class="btn btn-outline-primary"><i class="bi bi-passport"></i> Cambiar contraseña</button>
			</form>
		</div>

		<!-- ══════════ TAB: TEMPORADAS ══════════ -->
		<div class="config-section" v-if="activeTab === 'temporadas'">
			<div class="row g-4">
				<!-- Formulario a la izquierda -->
				<div class="col-md-5">						<h3>{{ editandoId !== null ? 'Editar temporada' : 'Nueva temporada' }}</h3>
					<form @submit.prevent="guardarTemporada">
						<div class="form-group">
							<label>Título <span class="text-danger">*</span></label>
							<input type="text" class="form-control" v-model="temporadaForm.titulo" placeholder="Ej: Temporada alta 2025" required>
						</div>
						<div class="form-group">
							<label>Contenido <span class="text-danger">*</span></label>
							<div class="quill-wrapper">
								<div ref="editorContainer"></div>
							</div>
						</div>
						<div class="d-flex gap-2">
							<button type="submit" class="btn btn-primary">
								<i class="bi" :class="editandoId !== null ? 'bi-check-lg' : 'bi-plus-lg'"></i>
								{{ editandoId !== null ? 'Actualizar' : 'Guardar' }}
							</button>
							<button v-if="editandoId !== null" type="button" class="btn btn-outline-secondary" @click="resetFormTemporada">
								Cancelar
							</button>
						</div>
					</form>
				</div>

				<!-- Lista de temporadas a la derecha -->
				<div class="col-md-7">						<h3>Temporadas registradas</h3>
					<div v-if="configStore.temporadas.length === 0" class="text-muted text-center py-4">
						<i class="bi bi-inbox fs-1"></i>
						<p class="mt-2">No hay temporadas registradas</p>
					</div>
					<div v-else class="temporadas-list">
						<div v-for="t in configStore.temporadas" :key="t.id" class="temporada-card">
							<div class="temporada-header">
								<h5 class="mb-0">{{ t.valor?.titulo }}</h5>
								<div class="d-flex gap-1">
									<button class="btn btn-sm btn-outline-primary" @click="editarTemporada(t)" title="Editar">
										<i class="bi bi-pencil"></i>
									</button>
									<button class="btn btn-sm btn-outline-danger" @click="eliminarTemporada(t)" title="Eliminar">
										<i class="bi bi-trash"></i>
									</button>
								</div>
							</div>
							<div class="temporada-contenido" v-html="t.valor?.contenido"></div>
						</div>
					</div>
				</div>
			</div>
		</div>
		<!-- ══════════ TAB: MENSAJES WHATSAPP ══════════ -->
		<div class="config-section" v-if="activeTab === 'whatsapp'">
			<div class="row g-4">
				<!-- Formulario a la izquierda -->
				<div class="col-md-5">
					<h3>{{ editandoWhatsappId !== null ? 'Editar mensaje' : 'Nuevo mensaje' }}</h3>
					<div class="alert alert-info py-2 px-3 small">
						<i class="bi bi-info-circle me-1"></i>
						Puedes usar variables en el mensaje.
						<button
							type="button"
							class="btn btn-link btn-sm p-0 align-baseline fw-semibold"
							@click="mostrarVariables = !mostrarVariables"
						>
							{{ mostrarVariables ? 'Ocultar variables' : 'Mostrar variables' }}
							<i class="bi ms-1" :class="mostrarVariables ? 'bi-chevron-up' : 'bi-chevron-down'"></i>
						</button>
						<ul v-if="mostrarVariables" class="mb-0 mt-2 ps-3">
							<li v-for="v in variablesWhatsapp" :key="v.codigo">
								<button
									type="button"
									class="btn btn-link btn-sm p-0 align-baseline"
									:title="'Insertar ' + v.codigo"
									@mousedown.prevent
									@click="insertarVariableWhatsapp(v.codigo)"
								>
									<code>{{ v.codigo }}</code>
								</button>
								{{ v.descripcion }}
							</li>
						</ul>
					</div>
					<form @submit.prevent="guardarMensajeWhatsapp">
						<div class="form-group">
							<label>Título <span class="text-danger">*</span></label>
							<input type="text" class="form-control" v-model="whatsappForm.titulo" placeholder="Ej: Recordatorio de recojo" required>
						</div>
						<div class="form-group">
							<label>Mensaje <span class="text-danger">*</span></label>
							<div class="quill-wrapper">
								<div ref="whatsappEditorContainer"></div>
							</div>
						</div>
						<div class="d-flex gap-2">
							<button type="submit" class="btn btn-primary">
								<i class="bi" :class="editandoWhatsappId !== null ? 'bi-check-lg' : 'bi-plus-lg'"></i>
								{{ editandoWhatsappId !== null ? 'Actualizar' : 'Guardar' }}
							</button>
							<button v-if="editandoWhatsappId !== null" type="button" class="btn btn-outline-secondary" @click="resetFormWhatsapp">
								Cancelar
							</button>
						</div>
					</form>
				</div>

				<!-- Lista de mensajes a la derecha -->
				<div class="col-md-7">
					<div class="d-flex justify-content-between align-items-center gap-2 flex-wrap mb-2">
						<h3 class="mb-0">Mensajes registrados</h3>
						<div class="input-group input-group-sm filtro-whatsapp">
							<span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
							<input
								type="text"
								class="form-control"
								v-model="filtroWhatsapp"
								placeholder="Buscar por título..."
								aria-label="Buscar mensaje por título"
							>
							<button
								v-if="filtroWhatsapp"
								type="button"
								class="btn btn-outline-secondary"
								title="Limpiar"
								@click="filtroWhatsapp = ''"
							>
								<i class="bi bi-x-lg"></i>
							</button>
						</div>
					</div>
					<div v-if="configStore.mensajesWhatsapp.length === 0" class="text-muted text-center py-4">
						<i class="bi bi-inbox fs-1"></i>
						<p class="mt-2">No hay mensajes registrados</p>
					</div>
					<div v-else-if="mensajesWhatsappFiltrados.length === 0" class="text-muted text-center py-4">
						<i class="bi bi-search fs-1"></i>
						<p class="mt-2">No se encontraron mensajes para "{{ filtroWhatsapp }}"</p>
					</div>
					<div v-else class="temporadas-list">
						<div v-for="m in mensajesWhatsappFiltrados" :key="m.id" class="temporada-card">
							<div class="temporada-header">
								<h5 class="mb-0">
									{{ m.valor?.titulo }}
									<span class="badge bg-light text-dark border ms-1 small">
										<i class="bi bi-whatsapp text-success"></i>
									</span>
								</h5>
								<div class="d-flex gap-1">
									<button class="btn btn-sm btn-outline-success" @click="abrirPreviewMensaje(m)" title="Visualizar mensaje">
										<i class="bi bi-eye"></i>
									</button>
									<button class="btn btn-sm btn-outline-primary" @click="editarMensajeWhatsapp(m)" title="Editar">
										<i class="bi bi-pencil"></i>
									</button>
									<button class="btn btn-sm btn-outline-danger" @click="eliminarMensajeWhatsapp(m)" title="Eliminar">
										<i class="bi bi-trash"></i>
									</button>
								</div>
							</div>
							<div class="temporada-contenido">{{ extractoMensaje(m.valor?.contenido) }}</div>
						</div>
					</div>
				</div>
			</div>
		</div>
		<!-- ══════════ TAB: SISTEMA ══════════ -->
		<div class="config-section" v-if="activeTab === 'sistema'">
			<h3>Sistema</h3>
			<p class="text-muted mb-3">
				Herramientas de despliegue del sistema.
			</p>
			<div class="form-group">
				<label>Subir y descomprimir archivo de despliegue</label>
				<p class="text-muted small mb-2">
					Sube el <code>dist.zip</code> generado por el build: el servidor lo guarda junto a
					<code>index.html</code> y lo descomprime en el mismo paso.
				</p>
				<div class="d-flex gap-2 flex-wrap align-items-center">
					<input
						ref="archivoZipInput"
						type="file"
						class="form-control subida-zip-input"
						accept=".zip,application/zip"
						:disabled="subiendo"
						@change="seleccionarArchivoZip"
					>
					<button type="button" class="btn btn-primary" :disabled="subiendo || !archivoZip" @click="subirYDescomprimir">
						<span v-if="subiendo" class="spinner-border spinner-border-sm me-1"></span>
						<i v-else class="bi bi-cloud-arrow-up me-1"></i>
						{{ subiendo ? 'Subiendo...' : 'Subir y descomprimir' }}
					</button>
				</div>
			</div>
			<div class="form-group">
				<label>Descomprimir archivo ya existente</label>
				<p class="text-muted small mb-2">
					Busca <code>Archivador.zip</code> o <code>dist.zip</code> junto a <code>index.html</code> en el servidor
					y descomprime el más reciente sobre esa misma carpeta.
				</p>
				<button type="button" class="btn btn-outline-primary" :disabled="descomprimiendo" @click="descomprimir">
					<span v-if="descomprimiendo" class="spinner-border spinner-border-sm me-1"></span>
					<i v-else class="bi bi-file-earmark-zip me-1"></i>
					{{ descomprimiendo ? 'Descomprimiendo...' : 'Descomprimir ahora' }}
				</button>
				<p class="text-muted small mt-2 mb-0">{{ DESCOMPRIMIR_URL }}</p>
			</div>
			<pre v-if="logDescompresion" class="sistema-log">{{ logDescompresion }}</pre>
		</div>
	</div>

	<!-- ══════════ MODAL: VISUALIZAR MENSAJE WHATSAPP ══════════ -->
	<div class="modal-backdrop" v-if="isPreviewMensajeOpen" @click.self="cerrarPreviewMensaje">
		<div class="modal-card">
			<div class="d-flex justify-content-between align-items-center mb-2">
				<h3 class="mb-0">
					<i class="bi bi-whatsapp text-success me-1"></i>
					{{ mensajePreview.titulo || 'Mensaje' }}
				</h3>
				<button type="button" class="btn btn-sm btn-link p-0" @click="cerrarPreviewMensaje" title="Cerrar">
					<i class="bi bi-x-lg"></i>
				</button>
			</div>
			<p class="text-muted small mb-2">
				Previsualización con datos de ejemplo.
			</p>
			<div class="preview-mensaje-wrap">
				<div class="preview-mensaje">
					<div class="preview-mensaje-cuerpo" v-html="mensajePreview.contenidoHtml"></div>
				</div>
			</div>
			<div class="modal-actions">
				<button type="button" class="btn btn-outline-secondary" @click="cerrarPreviewMensaje">Cerrar</button>
				<button type="button" class="btn btn-success" @click="copiarMensajePreview">
					<i class="bi bi-clipboard me-1"></i> Copiar mensaje
				</button>
			</div>
		</div>
	</div>

	<!-- ══════════ MODAL: USUARIO ══════════ -->
	<div class="modal-backdrop" v-if="isUserModalOpen" @click.self="closeUserModal">
		<div class="modal-card">
			<h3>{{ editingUserId ? 'Editar usuario' : 'Nuevo usuario' }}</h3>
			<form @submit.prevent="saveUser">
				<div class="form-group">
					<label for="userName">Nombre</label>
					<input id="userName" type="text" v-model="userForm.nombre" required />
				</div>
				<div class="form-group">
					<label for="username">Usuario</label>
					<input id="username" type="text" v-model="userForm.user" required />
				</div>
				<div class="form-group">
					<label for="userRole">Rol</label>
					<select id="userRole" v-model="userForm.perfil">
						<option value="administrador">Administrador</option>
						<option value="counter">Counter</option>
						<option value="logística">Logística</option>
						<option value="caja">Caja</option>
					</select>
				</div>
				<div class="form-group">
					<label for="userPassword">Clave {{ editingUserId ? '(opcional)' : '' }}</label>
					<input id="userPassword" type="password" v-model="userForm.password" :required="!editingUserId" minlength="5" />
				</div>
				<div class="modal-actions">
					<button type="button" class="btn btn-outline-secondary" @click="closeUserModal">Cancelar</button>
					<button type="submit" class="btn btn-outline-primary">Guardar</button>
				</div>
			</form>
		</div>
	</div>

	<!-- ══════════ MODAL: CONTRASEÑA EXTERNA ══════════ -->
	<div class="modal-backdrop" v-if="isPasswordModalOpen" @click.self="closeExternalPasswordModal">
		<div class="modal-card">
			<h3>Cambiar clave de {{ targetExternalUser?.nombre }}</h3>
			<form @submit.prevent="changeExternalUserPassword">
				<div class="form-group">
					<label for="extPassword">Nueva clave</label>
					<input id="extPassword" type="password" v-model="externalPasswordForm.newPassword" minlength="5" required />
				</div>
				<div class="form-group">
					<label for="extPasswordConfirm">Confirmar clave</label>
					<input id="extPasswordConfirm" type="password" v-model="externalPasswordForm.confirmPassword" required />
				</div>
				<div class="modal-actions">
					<button type="button" class="btn btn-outline-secondary" @click="closeExternalPasswordModal">Cancelar</button>
					<button type="submit" class="btn btn-outline-primary">Actualizar clave</button>
				</div>
			</form>
		</div>
	</div>
</template>

<style scoped>
.config-panel {
	max-width: 1100px;
	margin: 0 auto;
	padding: 1rem;
}

.nav-tabs .nav-link {
	color: #64748b;
	border: none;
	border-bottom: 2px solid transparent;
	border-radius: 0;
	padding: 0.65rem 1.1rem;
	font-weight: 500;
	background: transparent;
	transition: all 0.2s ease;
}

.nav-tabs .nav-link:hover {
	color: #0d6efd;
	border-bottom-color: #93c5fd;
}

.nav-tabs .nav-link.active {
	color: #0d6efd;
	border-bottom: 2px solid #0d6efd;
	background: transparent;
}

.config-section {
	background: #f8f9fa;
	border-radius: 8px;
	padding: 1.5rem;
	box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.config-section h3 {
	margin-top: 0;
	color: #333;
}

.sistema-log {
	background: #0f172a;
	color: #e2e8f0;
	border-radius: 6px;
	padding: 0.85rem 1rem;
	font-size: 0.85rem;
	line-height: 1.5;
	white-space: pre-wrap;
	word-break: break-word;
	margin-top: 1rem;
	margin-bottom: 0;
	max-height: 320px;
	overflow: auto;
}

.subida-zip-input {
	max-width: 340px;
	background: #fff;
}

.form-group {
	margin-bottom: 1rem;
}

.form-group label {
	display: block;
	margin-bottom: 0.5rem;
	font-weight: bold;
}

.form-group input,
.form-group select {
	width: 100%;
	padding: 0.75rem;
	border: 1px solid #ddd;
	border-radius: 4px;
	font-size: 1rem;
	box-sizing: border-box;
}

.form-group input:focus {
	outline: none;
	border-color: #007bff;
	box-shadow: 0 0 0 2px rgba(0,123,255,0.25);
}

.section-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 1rem;
}

.users-table {
	width: 100%;
	border-collapse: collapse;
	background: #fff;
}

.users-table th,
.users-table td {
	border: 1px solid #e2e8f0;
	padding: 0.65rem;
	text-align: left;
}

.actions-cell {
	display: flex;
	gap: 0.35rem;
	flex-wrap: wrap;
}

.btn-sm {
	padding: 0.35rem 0.55rem;
	font-size: 0.85rem;
}

.modal-backdrop {
	position: fixed;
	inset: 0;
	background: rgba(0, 0, 0, 0.45);
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 1rem;
	z-index: 1050;
}

.modal-card {
	background: #fff;
	border-radius: 10px;
	width: 100%;
	max-width: 480px;
	padding: 1rem;
}

.modal-actions {
	display: flex;
	justify-content: flex-end;
	gap: 0.5rem;
	margin-top: 1rem;
}

/* ── Quill wrapper ── */
.quill-wrapper {
	background: #fff;
	border: 1px solid #ddd;
	border-radius: 4px;
}

.quill-wrapper :deep(.ql-toolbar) {
	border-radius: 4px 4px 0 0;
	border-color: #ccc;
}

.quill-wrapper :deep(.ql-container) {
	border-radius: 0 0 4px 4px;
	border-color: #ccc;
	min-height: 200px;
	font-size: 0.95rem;
}

/* ── Temporadas list ── */
.temporadas-list {
	display: flex;
	flex-direction: column;
	gap: 1rem;
}

.temporada-card {
	background: #fff;
	border: 1px solid #e2e8f0;
	border-radius: 8px;
	padding: 1rem;
	transition: box-shadow 0.2s;
}

.temporada-card:hover {
	box-shadow: 0 2px 8px rgba(0,0,0,0.08);
}

.temporada-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 0.75rem;
	padding-bottom: 0.5rem;
	border-bottom: 1px solid #f1f5f9;
}

.temporada-header h5 {
	font-size: 1.05rem;
	font-weight: 600;
	color: #1e293b;
}

.temporada-contenido {
	font-size: 0.9rem;
	color: #475569;
	line-height: 1.6;
}

.temporada-contenido :deep(img) {
	max-width: 100%;
	border-radius: 4px;
	margin: 0.5rem 0;
}

.temporada-contenido :deep(ul),
.temporada-contenido :deep(ol) {
	padding-left: 1.5rem;
	margin: 0.5rem 0;
}

.filtro-whatsapp {
	width: 240px;
	max-width: 100%;
}

/* ── Previsualización de mensaje WhatsApp ── */
.preview-mensaje-wrap {
	position: relative;
	padding-left: 9px;
	margin-bottom: 0.5rem;
}

.preview-mensaje {
	position: relative;
	background: #dcf8c6;
	border-radius: 8px 8px 8px 2px;
	padding: 0.85rem 1rem;
	font-size: 0.92rem;
	line-height: 1.55;
	color: #1f2d1f;
	word-break: break-word;
}

/* Colita de burbuja de chat (mensaje entrante, arriba a la izquierda) */
.preview-mensaje::before {
	content: '';
	position: absolute;
	top: 0;
	left: -8px;
	width: 10px;
	height: 14px;
	background: #dcf8c6;
	clip-path: polygon(100% 0, 100% 100%, 0 0);
	border-bottom-left-radius: 2px;
}

/* El scroll va en el cuerpo para que la colita no se recorte */
.preview-mensaje-cuerpo {
	max-height: 320px;
	overflow: auto;
	white-space: pre-wrap;
}

.preview-mensaje :deep(a) {
	color: #0b6bcb;
}
</style>
