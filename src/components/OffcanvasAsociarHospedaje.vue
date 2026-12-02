<script setup>
import { ref, watch } from 'vue'
import { Offcanvas } from 'bootstrap'
import api from '@/services/axios'

const props = defineProps({
	departamentoId: { type: [String, Number], default: null },
});

const emit = defineEmits(['seleccionado']);

const itemSeleccionado = ref(null);
const verSoloDepartamento = ref(true);
const busqueda = ref('');
const hospedajes = ref([]);
const buscando = ref(false);
let offcanvasInstance = null;
let timer = null;

const abrir = (item) => {
	itemSeleccionado.value = item;
	busqueda.value = '';
	if (!offcanvasInstance) {
		offcanvasInstance = new Offcanvas(document.getElementById('offcanvasAsociarHospedaje'));
	}
	offcanvasInstance.show();
	buscar();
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

const seleccionar = (hospedaje) => {
	if (itemSeleccionado.value) {
		emit('seleccionado', { item: itemSeleccionado.value, hospedaje });
	}
};

watch(verSoloDepartamento, () => {
	buscar();
});

defineExpose({ abrir });
</script>
<template>
	<div class="offcanvas offcanvas-end" tabindex="-1" id="offcanvasAsociarHospedaje" aria-labelledby="offcanvasAsociarHospedajeLabel">
		<div class="offcanvas-header">
			<h5 class="offcanvas-title" id="offcanvasAsociarHospedajeLabel"><i class="bi bi-building"></i> Asociar hospedaje</h5>
			<button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
		</div>
		<div class="offcanvas-body">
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
					@click="seleccionar(h)">
					<div class="fw-semibold"><i class="bi bi-building"></i> {{ h.hospedaje || '-' }}</div>
					<small class="text-muted">RUC: {{ h.ruc || '-' }} · Cel: {{ h.celular || '-' }} · Contacto: {{ h.contacto || '-' }}</small>
				</button>
			</div>

			<div class="text-muted small mt-3">
				<i class="bi bi-info-circle"></i> Vista previa: la selección aún no se guarda en la base de datos.
			</div>
		</div>
	</div>
</template>
