<template>
	<div class="container-fluid">
		<nav aria-label="breadcrumb">
			<ol class="breadcrumb">
				<li class="breadcrumb-item"><a href="/"><i class="bi bi-house"></i></a></li>
				<li class="breadcrumb-item active">Cierre operativo</li>
			</ol>
		</nav>

		<h2><i class="bi bi-clipboard-check"></i> Cierre operativo</h2>
		<p class="text-muted">Operaciones anuladas y finalizadas</p>

		<div class="card mb-3">
			<div class="card-body">
				<div class="row g-2">
					<div class="col-md-4">
						<label class="form-label small">Fecha</label>
						<div class="d-flex gap-1">
							<button class="btn btn-sm btn-outline-secondary" @click="setFecha(-1)"><i class="bi bi-arrow-left"></i> Ayer</button>
							<button class="btn btn-sm btn-outline-secondary" @click="setFecha(0)"><i class="bi bi-calendar-event"></i> Hoy</button>
							<button class="btn btn-sm btn-outline-secondary" @click="setFecha(1)">Mañana <i class="bi bi-arrow-right"></i></button>
							<input type="date" class="form-control form-control-sm" v-model="filtros.fecha" style="width: auto; min-width: 140px;">
						</div>
					</div>
					<div class="col-md-4">
						<label class="form-label small">Buscar</label>
						<input type="text" class="form-control form-control-sm" v-model="filtros.texto" placeholder="Título, destino o ciudad">
					</div>
					<div class="col-md-2">
						<label class="form-label small">&nbsp;</label>
						<button class="btn btn-sm btn-outline-secondary w-100" @click="limpiar">
							<i class="bi bi-eraser"></i> Limpiar
						</button>
					</div>
				</div>
			</div>
		</div>

		<div v-if="cargando" class="text-center py-5">
			<div class="spinner-border text-primary" role="status">
				<span class="visually-hidden">Cargando...</span>
			</div>
		</div>

		<div v-else-if="operacionesFiltradas.length === 0" class="text-muted text-center py-5">
			<i class="bi bi-inbox" style="font-size: 2rem;"></i>
			<p class="mt-2">No hay operaciones cerradas</p>
		</div>

		<div v-else class="row g-3">
			<div v-for="item in operacionesFiltradas" :key="item.id" class="col-12">
				<div class="card">
					<div class="card-body">
						<div class="d-flex justify-content-between align-items-center">
							<div>
								<h5 class="card-title mb-1">
									{{ item.titulo }} | {{ formatFecha(item.fecha) }}
									<span v-if="primeraCiudad(item)" class="badge bg-light text-dark ms-2">{{ primeraCiudad(item) }}</span>
									<span class="badge ms-2 text-capitalize" :class="item.estado === 'finalizado' ? 'bg-success' : 'bg-danger'">
										{{ item.estado }}
									</span>
								</h5>
								<p class="card-text text-muted mb-0">
									{{ totalPasajeros(item) }}/{{ totalPersonas(item) }} pasajeros
									<span class="ms-2">· {{ item.destino || '-' }}</span>
									<span v-if="item.vehiculo" class="ms-2">· 🚐 {{ item.vehiculo.placa }}</span>
									<span v-if="item.guia" class="ms-2">· 🧑‍🏫 {{ item.guia.nombre }}</span>
								</p>
							</div>
							<button class="btn btn-outline-primary" @click="entrarManifiesto(item.id)">
								<i class="bi bi-person-lines-fill"></i> Ver manifiesto
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue';
import api from '@/services/axios';

const operaciones = ref([]);
const cargando = ref(true);

const filtros = reactive({
	fecha: '',
	texto: '',
});

const fechaLocal = (offset = 0) => {
	const d = new Date();
	d.setDate(d.getDate() + offset);
	const anio = d.getFullYear();
	const mes = String(d.getMonth() + 1).padStart(2, '0');
	const dia = String(d.getDate()).padStart(2, '0');
	return `${anio}-${mes}-${dia}`;
};

const setFecha = (offset) => {
	filtros.fecha = fechaLocal(offset);
};

// Vuelve al estado inicial de la página (7 días atrás y 7 adelante).
const limpiar = () => {
	window.location.reload();
};

const formatFecha = (fecha) => {
	if (!fecha) return '-';
	return new Date(fecha).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
};

const totalPasajeros = (item) => {
	return (item.ventas || []).reduce((sum, v) => sum + (v.personas ? v.personas.length : 0), 0);
};

const totalPersonas = (item) => {
	return (item.ventas || []).reduce((sum, v) => sum + Number(v.cuantas_personas || 0), 0);
};

const primeraCiudad = (item) => {
	const venta = (item.ventas || []).find(v => v.personas && v.personas.length > 0);
	return venta ? venta.ciudad : '';
};

const entrarManifiesto = (id) => {
	window.location.href = `/logistica/${id}`;
};

const operacionesFiltradas = computed(() => {
	let resultados = [...operaciones.value];

	const texto = filtros.texto.trim().toLowerCase();
	if (texto) {
		resultados = resultados.filter(item =>
			(item.titulo || '').toLowerCase().includes(texto) ||
			(item.destino || '').toLowerCase().includes(texto) ||
			primeraCiudad(item).toLowerCase().includes(texto)
		);
	}

	return resultados.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
});

const cargar = async () => {
	cargando.value = true;
	try {
		const params = { estados: 'anulado,finalizado' };
		if (filtros.fecha) {
			params.fecha = filtros.fecha;
		} else {
			// Rango inicial: 7 días atrás y 7 días adelante desde hoy.
			params.desde = fechaLocal(-7);
			params.hasta = fechaLocal(7);
		}
		const res = await api.get('/logistica', { params });
		operaciones.value = res.data;
	} catch (err) {
		console.error('Error al cargar el cierre operativo:', err);
	} finally {
		cargando.value = false;
	}
};

watch(() => filtros.fecha, () => {
	cargar();
});

onMounted(cargar);
</script>
