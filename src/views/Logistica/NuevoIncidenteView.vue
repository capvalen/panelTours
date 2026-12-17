<template>
	<div class="container-fluid">
		<nav aria-label="breadcrumb">
			<ol class="breadcrumb">
				<li class="breadcrumb-item"><a href="/"><i class="bi bi-house"></i></a></li>
				<li class="breadcrumb-item"><router-link to="/logistica">Logística</router-link></li>
				<li class="breadcrumb-item">
					<router-link :to="{ name: 'LogisticaDetalle', params: { id: route.params.id } }">Detalle</router-link>
				</li>
				<li class="breadcrumb-item active">Nuevo incidente</li>
			</ol>
		</nav>

		<div class="card mb-3">
			<div class="card-header bg-white">
				<h5 class="mb-0"><i class="bi bi-exclamation-triangle text-danger"></i> Registrar incidente</h5>
			</div>
			<div class="card-body">
				<div class="row g-3">
					<div class="col-md-6">
						<label class="form-label small">Tipo de evento</label>
						<select class="form-select" v-model="form.tipo_evento">
							<option v-for="tipo in tiposEvento" :key="tipo" :value="tipo">{{ capitalizeFirst(tipo) }}</option>
						</select>
					</div>
					<div class="col-md-3">
						<label class="form-label small">Fecha</label>
						<input type="date" class="form-control" v-model="form.fecha" required>
					</div>
					<div class="col-md-3">
						<label class="form-label small">Hora</label>
						<input type="time" class="form-control" v-model="form.hora" required>
					</div>
					<div class="col-md-6">
						<label class="form-label small">Asunto</label>
						<input type="text" class="form-control" v-model="form.asunto" @blur="form.asunto = capitalizeFirst(form.asunto.trim())" placeholder="Resumen breve del incidente" required>
					</div>
					<div class="col-md-6">
						<label class="form-label small">Lugar</label>
						<input type="text" class="form-control" v-model="form.lugar" @blur="form.lugar = capitalizeFirst(form.lugar.trim())" placeholder="Lugar donde ocurrió">
					</div>
					<div class="col-md-6">
						<label class="form-label small">Proveedor involucrado</label>
						<input type="text" class="form-control" v-model="form.proveedor_involucrado" @blur="form.proveedor_involucrado = capitalizeFirst(form.proveedor_involucrado.trim())" placeholder="Nombre del proveedor involucrado">
					</div>
				</div>
			</div>
		</div>

		<div class="card mb-3">
			<div class="card-header bg-white">
				<h6 class="mb-0">Detalles del incidente</h6>
			</div>
			<div class="card-body">
				<div class="row g-3">
					<div class="col-12">
						<label class="form-label small">Detalles del suceso</label>
						<textarea class="form-control" rows="2" v-model="form.observaciones" @blur="form.observaciones = capitalizeFirst(form.observaciones.trim())"></textarea>
					</div>
					<div class="col-md-4">
						<label class="form-label small">Gravedad</label>
						<select class="form-select" v-model="form.detalle.gravedad">
							<option v-for="g in gravedades" :key="g" :value="g">{{ capitalizeFirst(g) }}</option>
						</select>
					</div>
					<div class="col-md-4">
						<label class="form-label small">¿Atención médica?</label>
						<select class="form-select" v-model="form.detalle.atencion_medica">
							<option :value="false">No</option>
							<option :value="true">Sí</option>
						</select>
					</div>
					<div class="col-md-4">
						<label class="form-label small">¿Involucró autoridades?</label>
						<select class="form-select" v-model="form.detalle.involucro_autoridades">
							<option :value="false">No</option>
							<option :value="true">Sí</option>
						</select>
					</div>
					<div class="col-md-4" v-if="form.detalle.involucro_autoridades">
						<label class="form-label small">¿Qué autoridad?</label>
						<select class="form-select" v-model="form.detalle.que_autoridad">
							<option value="">Seleccione</option>
							<option v-for="a in autoridades" :key="a" :value="a">{{ a }}</option>
						</select>
					</div>
					<div class="col-md-4">
						<label class="form-label small">N° de Acta/Registro</label>
						<input type="text" class="form-control" v-model="form.detalle.acta" @blur="form.detalle.acta = capitalizeFirst(form.detalle.acta.trim())">
					</div>
					<div class="col-md-4">
						<label class="form-label small">¿Cuánto se desembolsó?</label>
						<input type="number" min="0" step="0.01" class="form-control" v-model.number="form.detalle.desembolso">
					</div>
					<div class="col-md-6">
						<label class="form-label small">Motivo del desembolso</label>
						<input type="text" class="form-control" v-model="form.detalle.motivo_desembolso" @blur="form.detalle.motivo_desembolso = capitalizeFirst(form.detalle.motivo_desembolso.trim())">
					</div>
					<div class="col-12">
						<label class="form-label small">Fotos</label>
						<input type="file" class="form-control" accept="image/*" multiple @change="subirFotos" :disabled="subiendo">
						<small v-if="subiendo" class="text-muted">Subiendo imágenes...</small>
						<div v-if="form.detalle.fotos.length" class="d-flex flex-wrap gap-2 mt-2">
							<div v-for="(foto, i) in form.detalle.fotos" :key="foto" class="position-relative">
								<img :src="urlFoto(foto)" alt="Foto del incidente" class="rounded border" style="width: 90px; height: 90px; object-fit: cover;">
								<button type="button" class="btn btn-sm btn-danger rounded-circle position-absolute top-0 end-0 p-0"
									style="width: 20px; height: 20px; font-size: 10px; line-height: 1;" @click="quitarFoto(i)" title="Quitar">
									<i class="bi bi-x"></i>
								</button>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>

		<div class="d-flex justify-content-end gap-2 mb-4">
			<router-link :to="{ name: 'LogisticaDetalle', params: { id: route.params.id } }" class="btn btn-outline-secondary">
				Cancelar
			</router-link>
			<button class="btn btn-danger" :disabled="guardando || subiendo" @click="guardar">
				<span v-if="guardando" class="spinner-border spinner-border-sm me-1" role="status"></span>
				<i v-else class="bi bi-save"></i> Registrar incidente
			</button>
		</div>
	</div>
</template>

<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '@/services/axios';
import Swal from 'sweetalert2';
import { useFormat } from '@/composables/formatos';

const route = useRoute();
const router = useRouter();
const { capitalizeFirst } = useFormat();

const tiposEvento = ['accidente menor', 'accidente con lesión', 'incidente operativo', 'pérdida de pertenencias', 'problema médico'];
const gravedades = ['leve', 'moderado', 'grave', 'crítico', 'fatal'];
const autoridades = ['Bomberos', 'Defensa Civil', 'MINCETUR', 'Municipalidad', 'Policía'];

const hoy = () => {
	const d = new Date();
	const off = d.getTimezoneOffset();
	return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
};
const ahora = () => {
	const d = new Date();
	return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const form = ref({
	tipo_evento: 'accidente menor',
	fecha: hoy(),
	hora: ahora(),
	asunto: '',
	lugar: '',
	proveedor_involucrado: '',
	observaciones: '',
	detalle: {
		gravedad: 'leve',
		atencion_medica: false,
		involucro_autoridades: false,
		que_autoridad: '',
		acta: '',
		desembolso: 0,
		motivo_desembolso: '',
		fotos: [],
	},
});

const guardando = ref(false);
const subiendo = ref(false);

const baseArchivos = import.meta.env.MODE === 'production'
	? 'https://apipanel2.grupoeuroandino.com'
	: 'http://127.0.0.1:8000';

const urlFoto = (path) => {
	if (!path) return '';
	if (path.startsWith('http')) return path;
	return `${baseArchivos}/${path}`;
};

const subirFotos = async (e) => {
	const archivos = Array.from(e.target.files || []);
	if (!archivos.length) return;

	const formData = new FormData();
	archivos.forEach((archivo) => formData.append('fotos[]', archivo));

	subiendo.value = true;
	try {
		const { data } = await api.post('/incidentes/fotos', formData);
		form.value.detalle.fotos.push(...(data.fotos || []));
	} catch (err) {
		console.error('Error al subir fotos:', err);
		Swal.fire('Error', 'No se pudieron subir las fotos', 'error');
	} finally {
		subiendo.value = false;
		e.target.value = '';
	}
};

const quitarFoto = (index) => {
	form.value.detalle.fotos.splice(index, 1);
};

const guardar = async () => {
	if (guardando.value) return;
	if (!form.value.asunto.trim()) {
		Swal.fire('Falta el asunto', 'Indica un asunto para el incidente', 'warning');
		return;
	}

	guardando.value = true;
	try {
		const f = form.value;
		await api.post(`/logistica/${route.params.id}/incidentes`, {
			tipo_evento: f.tipo_evento,
			fecha: f.fecha,
			hora: f.hora,
			asunto: capitalizeFirst(f.asunto.trim()),
			lugar: f.lugar ? capitalizeFirst(f.lugar.trim()) : null,
			proveedor_involucrado: f.proveedor_involucrado ? capitalizeFirst(f.proveedor_involucrado.trim()) : null,
			observaciones: f.observaciones ? capitalizeFirst(f.observaciones.trim()) : null,
			detalle: {
				gravedad: f.detalle.gravedad,
				atencion_medica: !!f.detalle.atencion_medica,
				involucro_autoridades: !!f.detalle.involucro_autoridades,
				que_autoridad: f.detalle.involucro_autoridades ? (f.detalle.que_autoridad || null) : null,
				acta: f.detalle.acta ? capitalizeFirst(f.detalle.acta.trim()) : null,
				desembolso: Number(f.detalle.desembolso) || 0,
				motivo_desembolso: f.detalle.motivo_desembolso ? capitalizeFirst(f.detalle.motivo_desembolso.trim()) : null,
				fotos: f.detalle.fotos,
			},
		});

		await Swal.fire({ icon: 'success', title: 'Incidente registrado', timer: 1500, showConfirmButton: false });
		router.push({ name: 'LogisticaDetalle', params: { id: route.params.id } });
	} catch (err) {
		console.error('Error al registrar incidente:', err);
		const msg = err.response?.data?.message || 'No se pudo registrar el incidente';
		Swal.fire('Error', msg, 'error');
	} finally {
		guardando.value = false;
	}
};

</script>
