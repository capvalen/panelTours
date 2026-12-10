<script setup>
import { ref, computed, watch } from 'vue'
import { Offcanvas } from 'bootstrap'
import api from '@/services/axios'
import Swal from 'sweetalert2'
import { useFormat } from '@/composables/formatos'

const props = defineProps({
	departamentoId: { type: [String, Number], default: null },
	// Si es true, la selección crea/actualiza el registro en venta_hospedajes
	// y el offcanvas pasa a mostrar el formulario de datos del hospedaje.
	persistir: { type: Boolean, default: false },
});

const emit = defineEmits(['seleccionado'])

const { capitalizeFirst } = useFormat();

const tiposHabitacion = ['Sin asignar', 'Simple', 'Suite', 'Doble', 'Individual', 'King', 'Queen', 'Familiar', 'Económica', 'Compartida', 'Triple', 'Cuádruple'];
const estadosHospedaje = ['pendiente', 'reservado', 'confirmado', 'checkin', 'checkout', 'cancelado'];
const estadosPago = ['pendiente', 'adelantado', 'pagado', 'anulado'];

const itemSeleccionado = ref(null);
const registro = ref(null);
const hospedajeAsociado = ref(null);
const formulario = ref(null);
const mostrarLista = ref(true);
const guardando = ref(false);
const verSoloDepartamento = ref(true);
const busqueda = ref('');
const hospedajes = ref([]);
const buscando = ref(false);
let offcanvasInstance = null;
let timer = null;

const enFormulario = computed(() => props.persistir && !!registro.value && !mostrarLista.value);

const aFecha = (valor) => (valor ? String(valor).slice(0, 10) : '');
const aHora = (valor) => (valor ? String(valor).slice(0, 5) : '');

const cargarFormulario = (data) => {
	formulario.value = {
		tipo_habitacion: data.tipo_habitacion || 'Sin asignar',
		numero_habitacion: data.numero_habitacion || '',
		fecha_ingreso: aFecha(data.fecha_ingreso),
		fecha_salida: aFecha(data.fecha_salida),
		hora_checkin: aHora(data.hora_checkin),
		hora_checkout: aHora(data.hora_checkout),
		cantidad_noches: Number(data.cantidad_noches ?? 0),
		num_habitaciones: Number(data.num_habitaciones ?? 1),
		cantidad_adultos: Number(data.cantidad_adultos ?? 1),
		cantidad_ninos: Number(data.cantidad_ninos ?? 0),
		precio_por_noche: Number(data.precio_por_noche ?? 0),
		precio: Number(data.precio ?? 0),
		estado: data.estado || 'pendiente',
		estado_pago: data.estado_pago || 'pendiente',
		requiere_cuna: !!data.requiere_cuna,
		habitacion_fumador: !!data.habitacion_fumador,
		preferencias_especiales: data.preferencias_especiales || '',
	};
};

const abrir = (item) => {
	itemSeleccionado.value = item;
	const existente = props.persistir && item?.detalle?.id ? item.detalle : null;
	registro.value = existente;
	hospedajeAsociado.value = existente?.hospedaje ?? null;
	formulario.value = null;
	if (existente) cargarFormulario(existente);
	// Si el registro existe pero aún no tiene hospedaje, se muestra la lista para asociarlo.
	mostrarLista.value = !existente || !existente.hospedaje_id;
	busqueda.value = '';
	if (!offcanvasInstance) {
		offcanvasInstance = new Offcanvas(document.getElementById('offcanvasAsociarHospedaje'));
	}
	offcanvasInstance.show();
	if (mostrarLista.value) buscar();
};

const buscarDebounce = () => {
	clearTimeout(timer);
	timer = setTimeout(buscar, 300);
};

const buscar = async () => {
	buscando.value = true;
	try {
		const params = {};
		if (verSoloDepartamento.value && props.departamentoId) params.departamento_id = props.departamentoId;
		if (busqueda.value.trim()) params.buscar = busqueda.value.trim();
		const res = await api.get('/hospedajes', { params });
		hospedajes.value = (res.data || []).slice(0, 10);
	} catch (err) {
		console.error('Error al buscar hospedajes:', err);
		hospedajes.value = [];
	} finally {
		buscando.value = false;
	}
};

const limpiarBusqueda = () => {
	busqueda.value = '';
	buscar();
};

const seleccionar = async (hospedaje) => {
	if (!props.persistir) {
		if (itemSeleccionado.value) {
			emit('seleccionado', { item: itemSeleccionado.value, hospedaje });
		}
		return;
	}
	if (!itemSeleccionado.value?.id || !hospedaje?.id || guardando.value) return;

	guardando.value = true;
	try {
		const { data } = await api.post('/venta_hospedajes/asociar', {
			venta_item_id: itemSeleccionado.value.id,
			hospedaje_id: hospedaje.id,
		});
		registro.value = data;
		hospedajeAsociado.value = data.hospedaje ?? hospedaje;
		cargarFormulario(data);
		mostrarLista.value = false;
		emit('seleccionado', {
			item: itemSeleccionado.value,
			hospedaje: hospedajeAsociado.value,
			registro: data,
		});
	} catch (err) {
		console.error('Error al asociar hospedaje:', err);
		Swal.fire('Error', 'No se pudo asociar el hospedaje a la venta', 'error');
	} finally {
		guardando.value = false;
	}
};

const cambiarHospedaje = () => {
	mostrarLista.value = true;
	buscar();
};

const guardarCambios = async () => {
	if (!registro.value?.id || !formulario.value || guardando.value) return;

	guardando.value = true;
	try {
		const f = formulario.value;
		const payload = {
			tipo_habitacion: f.tipo_habitacion,
			numero_habitacion: f.numero_habitacion || null,
			fecha_ingreso: f.fecha_ingreso || null,
			fecha_salida: f.fecha_salida || null,
			hora_checkin: f.hora_checkin || null,
			hora_checkout: f.hora_checkout || null,
			cantidad_noches: Number(f.cantidad_noches) || 0,
			num_habitaciones: Number(f.num_habitaciones) || 1,
			cantidad_adultos: Number(f.cantidad_adultos) || 1,
			cantidad_ninos: Number(f.cantidad_ninos) || 0,
			precio_por_noche: Number(f.precio_por_noche) || 0,
			precio: Number(f.precio) || 0,
			estado: f.estado,
			estado_pago: f.estado_pago,
			requiere_cuna: !!f.requiere_cuna,
			habitacion_fumador: !!f.habitacion_fumador,
			preferencias_especiales: f.preferencias_especiales || null,
		};
		const { data } = await api.put(`/venta_hospedajes/${registro.value.id}`, payload);
		registro.value = { ...registro.value, ...data };
		cargarFormulario(registro.value);
		emit('seleccionado', {
			item: itemSeleccionado.value,
			hospedaje: hospedajeAsociado.value,
			registro: registro.value,
		});
		Swal.fire({
			icon: 'success',
			title: 'Datos guardados',
			timer: 1500,
			showConfirmButton: false,
		});
	} catch (err) {
		console.error('Error al guardar el hospedaje de la venta:', err);
		Swal.fire('Error', 'No se pudieron guardar los datos del hospedaje', 'error');
	} finally {
		guardando.value = false;
	}
};

watch(verSoloDepartamento, () => {
	if (mostrarLista.value) buscar();
});

defineExpose({ abrir });
</script>
<template>
	<div class="offcanvas offcanvas-end" tabindex="-1" id="offcanvasAsociarHospedaje" aria-labelledby="offcanvasAsociarHospedajeLabel">
		<div class="offcanvas-header">
			<h5 class="offcanvas-title" id="offcanvasAsociarHospedajeLabel">
				<i class="bi bi-building"></i> {{ enFormulario ? 'Hospedaje asociado' : 'Asociar hospedaje' }}
			</h5>
			<button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
		</div>
		<div class="offcanvas-body">
			<template v-if="!enFormulario">
				<div class="form-check form-switch mb-3">
					<input class="form-check-input" type="checkbox" id="switchDeptoHospedaje" v-model="verSoloDepartamento">
					<label class="form-check-label small" for="switchDeptoHospedaje">
						Ver solo el departamento de esta {{ itemSeleccionado ? 'reserva' : 'cotización' }}
					</label>
				</div>
				<div class="input-group input-group-sm mb-3">
					<span class="input-group-text"><i class="bi bi-search"></i></span>
					<input type="text" class="form-control" v-model="busqueda" @input="buscarDebounce"
						placeholder="Hospedaje, RUC, contacto o celular...">
					<button class="btn btn-outline-secondary" type="button" @click="limpiarBusqueda" title="Limpiar búsqueda">
						<i class="bi bi-x-lg"></i>
					</button>
				</div>

				<div v-if="buscando" class="text-center py-3">
					<div class="spinner-border spinner-border-sm text-primary" role="status"></div>
				</div>
				<div v-else-if="hospedajes.length === 0" class="text-muted text-center py-3 small">
					<i class="bi bi-inbox"></i> No se encontraron hospedajes
				</div>
				<div v-else class="list-group">
					<button v-for="h in hospedajes" :key="h.id" class="list-group-item list-group-item-action text-start"
						:disabled="guardando" @click="seleccionar(h)">
						<div class="fw-semibold"><i class="bi bi-building"></i> {{ h.hospedaje || '-' }}</div>
						<small class="text-muted">RUC: {{ h.ruc || '-' }} · Cel: {{ h.celular || '-' }} · Contacto: {{ h.contacto || '-' }}</small>
					</button>
				</div>

				<div class="text-muted small mt-3">
					<i class="bi bi-info-circle"></i>
					<template v-if="persistir">Al seleccionar un hospedaje se asocia a la venta.</template>
					<template v-else>Vista previa: la selección aún no se guarda en la base de datos.</template>
				</div>
			</template>

			<template v-else>
				<div v-if="hospedajeAsociado" class="border rounded p-2 mb-3">
					<div class="fw-semibold"><i class="bi bi-building"></i> {{ hospedajeAsociado.hospedaje || '-' }}</div>
					<small class="text-muted">
						RUC: {{ hospedajeAsociado.ruc || '-' }} · Cel: {{ hospedajeAsociado.celular || '-' }} · Contacto: {{ hospedajeAsociado.contacto || '-' }}
					</small>
				</div>

				<div class="row g-2" v-if="formulario">
					<div class="col-12">
						<label class="form-label small mb-1">Tipo de habitación</label>
						<select class="form-select form-select-sm" v-model="formulario.tipo_habitacion">
							<option v-for="tipo in tiposHabitacion" :key="tipo" :value="tipo">{{ tipo }}</option>
						</select>
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">N° de habitación</label>
						<input type="text" class="form-control form-control-sm" v-model="formulario.numero_habitacion" placeholder="Ej: 101">
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">N° de habitaciones</label>
						<input type="number" class="form-control form-control-sm" min="1" v-model.number="formulario.num_habitaciones">
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">Fecha de ingreso</label>
						<input type="date" class="form-control form-control-sm" v-model="formulario.fecha_ingreso">
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">Fecha de salida</label>
						<input type="date" class="form-control form-control-sm" v-model="formulario.fecha_salida">
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">Hora de check-in</label>
						<input type="time" class="form-control form-control-sm" v-model="formulario.hora_checkin">
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">Hora de check-out</label>
						<input type="time" class="form-control form-control-sm" v-model="formulario.hora_checkout">
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">Noches</label>
						<input type="number" class="form-control form-control-sm" min="0" v-model.number="formulario.cantidad_noches">
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">Adultos</label>
						<input type="number" class="form-control form-control-sm" min="1" v-model.number="formulario.cantidad_adultos">
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">Niños</label>
						<input type="number" class="form-control form-control-sm" min="0" v-model.number="formulario.cantidad_ninos">
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">Precio por noche</label>
						<input type="number" class="form-control form-control-sm" min="0" step="0.01" v-model.number="formulario.precio_por_noche">
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">Precio total</label>
						<input type="number" class="form-control form-control-sm" min="0" step="0.01" v-model.number="formulario.precio">
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">Estado</label>
						<select class="form-select form-select-sm" v-model="formulario.estado">
							<option v-for="estado in estadosHospedaje" :key="estado" :value="estado">{{ capitalizeFirst(estado) }}</option>
						</select>
					</div>
					<div class="col-6">
						<label class="form-label small mb-1">Estado de pago</label>
						<select class="form-select form-select-sm" v-model="formulario.estado_pago">
							<option v-for="estado in estadosPago" :key="estado" :value="estado">{{ capitalizeFirst(estado) }}</option>
						</select>
					</div>
					<div class="col-6">
						<div class="form-check form-switch mt-3">
							<input class="form-check-input" type="checkbox" id="switchRequiereCuna" v-model="formulario.requiere_cuna">
							<label class="form-check-label small" for="switchRequiereCuna">Requiere cuna</label>
						</div>
					</div>
					<div class="col-6">
						<div class="form-check form-switch mt-3">
							<input class="form-check-input" type="checkbox" id="switchHabitacionFumador" v-model="formulario.habitacion_fumador">
							<label class="form-check-label small" for="switchHabitacionFumador">Habitación fumador</label>
						</div>
					</div>
					<div class="col-12">
						<label class="form-label small mb-1">Preferencias especiales</label>
						<textarea class="form-control form-control-sm" rows="2" v-model="formulario.preferencias_especiales"></textarea>
					</div>
				</div>

				<div class="d-flex justify-content-between gap-2 mt-3">
					<button class="btn btn-primary btn-sm" :disabled="guardando" @click="guardarCambios">
						<span v-if="guardando" class="spinner-border spinner-border-sm me-1" role="status"></span>
						<i v-else class="bi bi-save"></i> Guardar cambios
					</button>
					<button class="btn btn-outline-secondary btn-sm" :disabled="guardando" @click="cambiarHospedaje">
						<i class="bi bi-arrow-repeat"></i> Cambiar hospedaje
					</button>
				</div>
			</template>
		</div>
	</div>
</template>
