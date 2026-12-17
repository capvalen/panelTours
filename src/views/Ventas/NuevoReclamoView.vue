<template>
	<div class="container-fluid">
		<nav aria-label="breadcrumb">
			<ol class="breadcrumb">
				<li class="breadcrumb-item"><a href="/"><i class="bi bi-house"></i></a></li>
				<li class="breadcrumb-item"><router-link to="/ventas">Ventas</router-link></li>
				<li class="breadcrumb-item">
					<router-link :to="{ name: 'detalleVenta', params: { id: route.params.id } }">Detalle de venta</router-link>
				</li>
				<li class="breadcrumb-item active">Nuevo reclamo</li>
			</ol>
		</nav>

		<div class="card mb-3">
			<div class="card-header bg-white">
				<h5 class="mb-0"><i class="bi bi-exclamation-octagon text-danger"></i> Registrar reclamo</h5>
			</div>
			<div class="card-body">
				<div class="row g-3">
					<div class="col-md-4">
						<label class="form-label small">Fecha y hora de recepción</label>
						<input type="datetime-local" class="form-control" v-model="form.fecha_hora_recepcion">
					</div>
					<div class="col-md-4">
						<label class="form-label small">Fecha límite (15 días hábiles)</label>
						<input type="text" class="form-control" :value="fechaLimiteFormateada" readonly>
					</div>
					<div class="col-md-4">
						<label class="form-label small">Canal de recepción</label>
						<select class="form-select" v-model="form.canal_recepcion">
							<option v-for="c in canales" :key="c" :value="c">{{ c }}</option>
						</select>
					</div>
					<div class="col-md-4">
						<label class="form-label small">Origen</label>
						<select class="form-select" v-model="form.origen">
							<option v-for="o in origenes" :key="o" :value="o">{{ o }}</option>
						</select>
					</div>
				</div>
			</div>
		</div>

		<div class="card mb-3">
			<div class="card-header bg-white d-flex justify-content-between align-items-center">
				<h6 class="mb-0">Datos del reclamante</h6>
				<div class="form-check form-switch mb-0">
					<input class="form-check-input" type="checkbox" id="switchEsTitular" v-model="form.es_titular">
					<label class="form-check-label small" for="switchEsTitular">Es el titular de la venta</label>
				</div>
			</div>
			<div class="card-body">
				<div v-if="form.es_titular" class="alert alert-info py-2 mb-0 small">
					<i class="bi bi-info-circle"></i> Se tomarán los datos del titular de la venta; los campos del reclamante no son necesarios.
				</div>
				<div v-else class="row g-3">
					<div class="col-md-6">
						<label class="form-label small">Nombre completo</label>
						<input type="text" class="form-control" v-model="form.nombre_completo" @blur="form.nombre_completo = capitalizeFirst(form.nombre_completo.trim())">
					</div>
					<div class="col-md-3">
						<label class="form-label small">Tipo de documento</label>
						<select class="form-select" v-model="form.tipo_documento">
							<option v-for="d in tiposDocumento" :key="d" :value="d">{{ d }}</option>
						</select>
					</div>
					<div class="col-md-3">
						<label class="form-label small">Número de documento</label>
						<input type="text" class="form-control" v-model="form.numero_documento">
					</div>
					<div class="col-md-6">
						<label class="form-label small">Email</label>
						<input type="email" class="form-control" v-model="form.email">
					</div>
					<div class="col-md-6">
						<label class="form-label small">Teléfono</label>
						<input type="text" class="form-control" v-model="form.telefono">
					</div>
					<div class="col-12">
						<label class="form-label small">Dirección</label>
						<input type="text" class="form-control" v-model="form.direccion" @blur="form.direccion = capitalizeFirst(form.direccion.trim())">
					</div>
				</div>
				<div class="row g-3 mt-1">
					<div class="col-12">
						<label class="form-label small">Involucrados</label>
						<textarea class="form-control" rows="2" v-model="form.involucrados" @blur="form.involucrados = capitalizeFirst(form.involucrados.trim())"></textarea>
					</div>
				</div>
			</div>
		</div>

		<div class="card mb-3">
			<div class="card-header bg-white">
				<h6 class="mb-0">Reclamo</h6>
			</div>
			<div class="card-body">
				<div class="row g-3">
					<div class="col-md-5">
						<label class="form-label small">Clasificación</label>
						<select class="form-select" v-model="form.clasificacion">
							<option v-for="c in clasificaciones" :key="c" :value="c">{{ c }}</option>
						</select>
					</div>
					<div class="col-md-3">
						<label class="form-label small">Prioridad</label>
						<select class="form-select" v-model="form.prioridad">
							<option v-for="p in prioridades" :key="p" :value="p">{{ p }}</option>
						</select>
					</div>
					<div class="col-md-4">
						<label class="form-label small">Monto reclamado</label>
						<input type="number" min="0" step="0.01" class="form-control" v-model.number="form.monto_reclamado">
					</div>
					<div class="col-12">
						<label class="form-label small">Descripción del reclamo</label>
						<input type="text" class="form-control" v-model="form.descripcion_reclamo" @blur="form.descripcion_reclamo = capitalizeFirst(form.descripcion_reclamo.trim())">
					</div>
					<div class="col-12">
						<label class="form-label small">Detalle del reclamo</label>
						<textarea class="form-control" rows="3" v-model="form.detalle_reclamo" placeholder="Narración del cliente" @blur="form.detalle_reclamo = capitalizeFirst(form.detalle_reclamo.trim())"></textarea>
					</div>
					<div class="col-12">
						<label class="form-label small">Pedido concreto</label>
						<textarea class="form-control" rows="2" v-model="form.pedido_concreto" placeholder="Qué solicita específicamente" @blur="form.pedido_concreto = capitalizeFirst(form.pedido_concreto.trim())"></textarea>
					</div>
					<div class="col-12">
						<label class="form-label small">Adjuntar archivos</label>
						<input type="file" class="form-control" multiple @change="subirAdjuntos" :disabled="subiendo">
						<small v-if="subiendo" class="text-muted">Subiendo archivos...</small>
						<div v-if="form.adjuntos.length" class="mt-2 d-flex flex-wrap gap-2">
							<span v-for="(adj, i) in form.adjuntos" :key="adj" class="badge bg-light text-dark border">
								<i class="bi" :class="iconoAdjunto(adj)"></i>
								<a :href="urlAdjunto(adj)" target="_blank" rel="noopener" class="text-decoration-none ms-1">Archivo {{ i + 1 }}</a>
								<button type="button" class="btn btn-sm btn-link text-danger p-0 ms-1" @click="quitarAdjunto(i)"><i class="bi bi-x"></i></button>
							</span>
						</div>
					</div>
				</div>
			</div>
		</div>

		<div class="d-flex justify-content-end gap-2 mb-4">
			<router-link :to="{ name: 'detalleVenta', params: { id: route.params.id } }" class="btn btn-outline-secondary">Cancelar</router-link>
			<button class="btn btn-danger" :disabled="guardando || subiendo" @click="guardar">
				<span v-if="guardando" class="spinner-border spinner-border-sm me-1" role="status"></span>
				<i v-else class="bi bi-save"></i> Registrar reclamo
			</button>
		</div>
	</div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '@/services/axios';
import Swal from 'sweetalert2';
import { useFormat } from '@/composables/formatos';

const route = useRoute();
const router = useRouter();
const { capitalizeFirst } = useFormat();

const canales = ['Presencial', 'Web', 'Email', 'WhatsApp', 'Teléfono', 'Libro de Reclamaciones', 'Redes sociales'];
const origenes = ['Cliente directo', 'Tercero', 'Agencia intermediaria', 'Operador'];
const clasificaciones = ['Servicio deficiente', 'Incumplimiento de itinerario', 'Trato del personal', 'Problema con transporte', 'Problema con hospedaje', 'Cobro indebido', 'Información engañosa', 'Otro'];
const prioridades = ['Baja', 'Media', 'Alta', 'Crítica'];
const tiposDocumento = ['D.N.I.', 'C.E.', 'Pasaporte'];

const ahoraLocal = () => {
	const d = new Date();
	const off = d.getTimezoneOffset();
	const local = new Date(d.getTime() - off * 60000);
	return local.toISOString().slice(0, 16);
};

const form = ref({
	fecha_hora_recepcion: ahoraLocal(),
	canal_recepcion: 'Presencial',
	origen: 'Cliente directo',
	es_titular: true,
	nombre_completo: '',
	tipo_documento: 'D.N.I.',
	numero_documento: '',
	email: '',
	telefono: '',
	direccion: '',
	involucrados: '',
	clasificacion: 'Servicio deficiente',
	prioridad: 'Media',
	monto_reclamado: 0,
	descripcion_reclamo: '',
	detalle_reclamo: '',
	pedido_concreto: '',
	adjuntos: [],
});

const guardando = ref(false);
const subiendo = ref(false);

const baseArchivos = import.meta.env.MODE === 'production'
	? 'https://apipanel2.grupoeuroandino.com'
	: 'http://127.0.0.1:8000';

const urlAdjunto = (path) => {
	if (!path) return '';
	if (path.startsWith('http')) return path;
	return `${baseArchivos}/${path}`;
};

const iconoAdjunto = (path) => {
	const ext = (path || '').split('.').pop().toLowerCase();
	if (ext === 'pdf') return 'bi-file-earmark-pdf';
	if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) return 'bi-file-earmark-image';
	if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'bi-file-earmark-zip';
	return 'bi-file-earmark';
};

const sumarDiasHabiles = (fechaStr, dias) => {
	if (!fechaStr) return '';
	const base = new Date(fechaStr);
	if (isNaN(base.getTime())) return '';
	const r = new Date(base.getFullYear(), base.getMonth(), base.getDate());
	let agregados = 0;
	while (agregados < dias) {
		r.setDate(r.getDate() + 1);
		const dia = r.getDay();
		if (dia !== 0 && dia !== 6) agregados++;
	}
	return r;
};

const fechaLimiteFormateada = computed(() => {
	const f = sumarDiasHabiles(form.value.fecha_hora_recepcion, 15);
	if (!f) return '-';
	return `${String(f.getDate()).padStart(2, '0')}/${String(f.getMonth() + 1).padStart(2, '0')}/${f.getFullYear()}`;
});

const LIMITE_MB = 5;

const excedeLimite = (archivos) => archivos.some((a) => a.size > LIMITE_MB * 1024 * 1024);

const subirAdjuntos = async (e) => {
	const archivos = Array.from(e.target.files || []);
	if (!archivos.length) return;
	if (excedeLimite(archivos)) {
		e.target.value = '';
		Swal.fire('Archivo muy grande', 'El archivo no puede ser superior a 5MB', 'warning');
		return;
	}

	const formData = new FormData();
	archivos.forEach((archivo) => formData.append('archivos[]', archivo));

	subiendo.value = true;
	try {
		const { data } = await api.post('/reclamos/adjuntos', formData);
		form.value.adjuntos.push(...(data.archivos || []));
	} catch (err) {
		console.error('Error al subir adjuntos:', err);
		const msg = err.response?.data?.message || 'No se pudieron subir los archivos';
		Swal.fire('Error', msg, 'error');
	} finally {
		subiendo.value = false;
		e.target.value = '';
	}
};

const quitarAdjunto = (index) => {
	form.value.adjuntos.splice(index, 1);
};

const guardar = async () => {
	if (guardando.value) return;

	guardando.value = true;
	try {
		const f = form.value;
		await api.post(`/ventas/${route.params.id}/reclamos`, {
			fecha_hora_recepcion: f.fecha_hora_recepcion,
			canal_recepcion: f.canal_recepcion,
			origen: f.origen,
			es_titular: !!f.es_titular,
			nombre_completo: f.es_titular ? null : (f.nombre_completo || null),
			tipo_documento: f.tipo_documento || 'D.N.I.',
			numero_documento: f.es_titular ? null : (f.numero_documento || null),
			email: f.es_titular ? null : (f.email || null),
			telefono: f.es_titular ? null : (f.telefono || null),
			direccion: f.es_titular ? null : (f.direccion || null),
			involucrados: f.involucrados || null,
			clasificacion: f.clasificacion,
			prioridad: f.prioridad,
			monto_reclamado: Number(f.monto_reclamado) || 0,
			descripcion_reclamo: f.descripcion_reclamo || null,
			detalle_reclamo: f.detalle_reclamo || null,
			pedido_concreto: f.pedido_concreto || null,
			adjuntos: f.adjuntos,
		});

		await Swal.fire({ icon: 'success', title: 'Reclamo registrado', timer: 1500, showConfirmButton: false });
		router.push({ name: 'detalleVenta', params: { id: route.params.id } });
	} catch (err) {
		console.error('Error al registrar reclamo:', err);
		const msg = err.response?.data?.message || 'No se pudo registrar el reclamo';
		Swal.fire('Error', msg, 'error');
	} finally {
		guardando.value = false;
	}
};
</script>
