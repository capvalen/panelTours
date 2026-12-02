<template>
	<div class="container-fluid">
		<nav aria-label="breadcrumb">
			<ol class="breadcrumb">
				<li class="breadcrumb-item"><a href="/"><i class="bi bi-house"></i></a></li>
				<li class="breadcrumb-item"><router-link to="/cotizaciones">Cotizaciones</router-link></li>
				<li class="breadcrumb-item active">Nueva cotización</li>
			</ol>
		</nav>

		<h2 >Nueva Cotización</h2>
		<p class="mb-3 text-muted"><small>Armado de presupuestos</small></p>
		<!-- Filtro de cliente -->
		<div class="card">
			<div class="card-body">
				<h6 class="card-title"><i class="bi bi-caret-right"></i> Seleccionar cliente</h6>
				<div class="row g-3">
					<!-- Columna 1: Buscar cliente -->
					<div class="col-md-6">
						<label class="form-label">Buscar cliente</label>
						<div class="input-group">
							<input
								type="text"
								class="form-control"
								v-model="terminoBusqueda"
								placeholder="Buscar por nombre, DNI o celular..."
								@input="buscarClienteDebounced()"
								@keyup.enter="buscarCliente"
							>
							<button class="btn btn-primary" @click="buscarCliente" :disabled="cargando">
								<i v-if="cargando" class="bi bi-arrow-repeat spinner"></i>
								<i v-else class="bi bi-search"></i>
							</button>
						</div>
						<!-- Resultados -->
						<div v-if="resultados.length > 0" class="list-group mt-2">
							<button
								v-for="cliente in resultados"
								:key="cliente.id"
								class="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
								@click="seleccionarCliente(cliente)"
							>
								<span>
									<strong>{{ cliente.razon_social || [cliente.apellidos, cliente.nombres].filter(Boolean).join(' ') }}</strong>
									<br>
									<small class="text-muted">{{ cliente.dni || cliente.ruc || 'Sin DNI/RUC' }} {{ cliente.celular ? '| ' + cliente.celular : '' }}</small>
								</span>
								<i class="bi bi-chevron-right text-muted"></i>
							</button>
						</div>
						<div v-if="sinResultados && !buscandoReniec && !personaReniec" class="alert alert-warning mt-2 py-2 small mb-0">
							<i class="bi bi-exclamation-triangle"></i> No se encontraron clientes con ese término.
						</div>

						<!-- Buscando en RENIEC -->
						<div v-if="buscandoReniec" class="alert alert-light border mt-2 py-2 small mb-0">
							<span class="spinner-border spinner-border-sm text-primary me-2"></span> Buscando en RENIEC...
						</div>

						<!-- Persona encontrada en RENIEC (aún no registrada como cliente) -->
						<div v-else-if="personaReniec" class="card border-success mt-2">
							<div class="card-body py-2 px-3">
								<div class="d-flex justify-content-between align-items-center gap-3">
									<div>
										<small class="text-success d-block">
											<i class="bi bi-search"></i> Encontrado en RENIEC (no registrado)
										</small>
										<strong>{{ [personaReniec.apellidos, personaReniec.nombres].filter(Boolean).join(' ') }}</strong>
										<br>
										<small class="text-muted">DNI: {{ personaReniec.dni }}</small>
									</div>
									<button
										class="btn btn-sm btn-success text-nowrap"
										:disabled="creandoClienteReniec"
										@click="seleccionarPersonaReniec"
									>
										<i v-if="creandoClienteReniec" class="bi bi-arrow-repeat spinner"></i>
										<i v-else class="bi bi-person-check"></i>
										{{ creandoClienteReniec ? 'Creando...' : 'Seleccionar persona' }}
									</button>
								</div>
							</div>
						</div>
					</div>
					<!-- Columna 2: Crear cliente nuevo -->
					<div class="col-md-6 d-flex flex-column align-items-center justify-content-end">
						<p class="text-muted mb-2"><small>¿El cliente no está registrado?</small></p>
						<a href="/cliente/nuevo" target="_blank" rel="noopener noreferrer" class="btn btn-outline-success">
							<i class="bi bi-person-plus"></i> Crear cliente nuevo
						</a>
					</div>
				</div>
			</div>
		</div>

		<!-- Datos del cliente seleccionado -->
		<div class="card mt-3">
			<div class="card-body">
				<div class="d-flex justify-content-between align-items-center">
					<h6 class="card-title mb-0"><i class="bi bi-caret-right"></i> Datos del cliente</h6>
					<button
						v-if="clienteReal"
						class="btn btn-sm btn-link p-0"
						:title="editandoCliente ? 'Cancelar edición' : 'Editar celular, correo y nacionalidad'"
						@click="editandoCliente ? cancelarEdicionCliente() : iniciarEdicionCliente()"
					>
						<i class="bi" :class="editandoCliente ? 'bi-x-lg' : 'bi-pencil'"></i>
					</button>
				</div>
				<div class="row row-cols-2 row-cols-md-5 g-3 mt-1">
					<div class="col">
						<label class="form-label text-muted small mb-0">Nombre / Razón Social</label>
						<p class="fw-semibold mb-0 fs-6">{{ clienteSeleccionado.razon_social || [clienteSeleccionado.apellidos, clienteSeleccionado.nombres].filter(Boolean).join(' ') || 'cliente sin especificar' }}</p>
					</div>
					<div class="col">
						<label class="form-label text-muted small mb-0">DNI / RUC</label>
						<p class="fw-semibold mb-0 fs-6">{{ clienteSeleccionado.dni || clienteSeleccionado.ruc || '-' }}</p>
					</div>
					<div class="col">
						<label class="form-label text-muted small mb-0">Nacionalidad</label>
						<select v-if="editandoCliente" class="form-select form-select-sm" v-model="clienteEdit.nacionalidad">
							<option value="peruano">Peruano</option>
							<option value="extranjero">Extranjero</option>
						</select>
						<p v-else class="fw-semibold mb-0 fs-6">{{ capitalize(clienteSeleccionado.nacionalidad || 'peruano') }}</p>
					</div>
					<div class="col">
						<label class="form-label text-muted small mb-0">Celular</label>
						<input
							v-if="editandoCliente"
							type="text"
							class="form-control form-control-sm"
							inputmode="numeric"
							pattern="[0-9]{9,15}"
							maxlength="15"
							autocomplete="off"
							v-model="clienteEdit.celular"
						>
						<p v-else class="fw-semibold mb-0 fs-6">{{ clienteSeleccionado.celular || '-' }}</p>
					</div>
					<div class="col">
						<label class="form-label text-muted small mb-0">Correo</label>
						<input
							v-if="editandoCliente"
							type="email"
							class="form-control form-control-sm"
							autocomplete="off"
							v-model="clienteEdit.correo"
						>
						<p v-else class="fw-semibold mb-0 fs-6">{{ clienteSeleccionado.correo || '-' }}</p>
					</div>
				</div>
				<div v-if="editandoCliente" class="d-flex justify-content-end gap-2 mt-3">
					<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionCliente">Cancelar</button>
					<button class="btn btn-sm btn-primary" :disabled="guardandoCliente" @click="guardarEdicionCliente">
						<span v-if="guardandoCliente" class="spinner-border spinner-border-sm me-1"></span>
						<i v-else class="bi bi-check-lg me-1"></i> Guardar
					</button>
				</div>
			</div>
		</div>

		<!-- Filtro de viaje: departamento, fechas, pasajeros -->
		<div class="card mt-3">
			<div class="card-body">
				<h6 class="card-title"><i class="bi bi-caret-right"></i> Datos del viaje</h6>
				<div class="row g-3">
					<div class="col-md-3">
						<label class="form-label">Departamento destino</label>
						<select class="form-select" v-model="filtros.departamento">
							<option value="">Seleccionar...</option>
							<option v-for="dep in departamentosLista" :key="dep" :value="dep">{{ dep }}</option>
						</select>
					</div>
					<div class="col-md-9">
						<label class="form-label">Ruta</label>
						<textarea class="form-control" v-model="rutaTexto" rows="2" placeholder="Describir la ruta del viaje..."></textarea>
					</div>
				</div>
				<div class="row g-3 mt-2">
					<div class="col-md-3">
						<label class="form-label">Fecha inicio</label>
						<input type="date" class="form-control" v-model="filtros.fechaInicio">
					</div>
					<div class="col-md-3">
						<label class="form-label">Fecha fin</label>
						<input type="date" class="form-control" v-model="filtros.fechaFin">
					</div>
					<div class="col-md-1">
						<label class="form-label">Adultos</label>
						<input type="number" class="form-control" v-model.number="filtros.adultos" min="1" value="1">
					</div>
					<div class="col-md-1">
						<label class="form-label">Niños</label>
						<input type="number" class="form-control" v-model.number="filtros.ninos" min="0" value="0">
					</div>
				</div>
			</div>
		</div>

		<!-- Botones de servicio -->
		<div class="d-flex flex-wrap gap-2 mt-3 mb-3">
			<button class="btn btn-outline-primary" @click="abrirModalExtraer">
				<i class="bi bi-globe"></i> Extraer Tour desde la web
			</button>
			<button class="btn btn-outline-secondary" @click="agregarServicio('tour')">
				<i class="bi bi-suitcase-lg"></i> Tour privado
			</button>
			<button class="btn btn-outline-secondary" @click="agregarServicio('hospedaje')">
				<i class="bi bi-buildings"></i> Hospedaje
			</button>
			<button class="btn btn-outline-secondary" @click="agregarServicio('vuelo')">
				<i class="bi bi-airplane"></i> Avión
			</button>
			<button class="btn btn-outline-secondary" @click="agregarServicio('restaurante')">
				<i class="bi bi-shop"></i> Restaurante
			</button>
		</div>

		<!-- Lista de servicios agregados (tabla) -->
		<div v-if="servicios.length > 0" ref="tablaServiciosRef" class="mt-3">
			<h6 class="card-title mb-3"><i class="bi bi-caret-right"></i> Servicios agregados</h6>
			<div class="table-responsive">
				<table class="table table-bordered table-hover align-middle mb-0">
					<thead class="table-light">
						<tr>
							<th class="text-center" style="width: 40px;">N°</th>
							<th>Tipo servicio</th>
							<th>Servicio</th>
							<th>Destino</th>
							<th class="text-end" style="width: 100px;">P. Adulto</th>
							<th class="text-end" style="width: 100px;">P. Niño</th>
							<th style="width: 90px;">Descuento</th>
							<th style="width: 140px;">Motivo descuento</th>
							<th class="text-end" style="width: 110px;">Subtotal</th>
							<th class="text-center" style="width: 40px;"></th>
						</tr>
					</thead>
					<tbody>
						<tr v-for="(servicio, index) in servicios" :key="index">
							<td class="text-center text-muted">{{ index + 1 }}</td>
							<td>{{ getIcono(servicio.tipo) }} {{ capitalize(servicio.tipo) }}</td>
							
							<td>
								<input
									type="text"
									class="form-control form-control-sm"
									v-model="servicio.descripcion"
									placeholder="Describir servicio..."
								>
								<!-- Hora del tour (se guarda en cotizacion.hora_inicio y al convertir pasa a ventas.hora_inicio) -->
								<!-- Tour web con hora y hora2: elige entre ambas -->
								<div
									v-if="esServicioTour(servicio) && servicio.horasDisponibles && servicio.horasDisponibles.length > 1"
									class="input-group input-group-sm mt-1"
								>
									<span class="input-group-text"><i class="bi bi-clock"></i></span>
									<select
										class="form-select form-select-sm"
										v-model="servicio.hora_inicio"
										title="Selecciona la hora del tour"
									>
										<option v-for="hora in servicio.horasDisponibles" :key="hora" :value="hora">{{ hora }}</option>
									</select>
								</div>
								<!-- Una sola hora del tour web: se muestra fija, sin edición -->
								<div v-else-if="esServicioTour(servicio) && servicio.horaBloqueada" class="input-group input-group-sm mt-1">
									<span class="input-group-text"><i class="bi bi-clock"></i></span>
									<input
										type="text"
										class="form-control form-control-sm hora-fija"
										v-model="servicio.hora_inicio"
										readonly
										title="Hora definida por el tour"
									>
								</div>
								<!-- Hora libre: selector nativo del navegador (evita valores inválidos) -->
								<div v-else-if="esServicioTour(servicio)" class="mt-1">
									<input
										type="time"
										class="form-control form-control-sm"
										v-model="servicio.hora_inicio"
										title="Hora del tour"
									>
									<small v-if="servicio.hora_inicio" class="form-text">
										<i class="bi bi-clock me-1"></i>{{ horaA12(servicio.hora_inicio) }}
									</small>
								</div>
							</td>
							<td>
								<input type="text" class="form-control form-control-sm" v-model="servicio.destino" placeholder="">
							</td>
							<td>
								<input
									type="number"
									class="form-control form-control-sm text-end"
									v-model.number="servicio.precio_adulto"
									min="0"
									style="width: 100px;"
								>
							</td>
							<td>
								<input
									type="number"
									class="form-control form-control-sm text-end"
									v-model.number="servicio.precio_kids"
									min="0"
									style="width: 100px;"
								>
							</td>
							<td>
								<input
									type="number"
									class="form-control form-control-sm"
									v-model.number="servicio.descuento"
									min="0"
									style="width: 80px;"
								>
							</td>
							<td>
								<input
									type="text"
									class="form-control form-control-sm"
									v-model="servicio.motivo_descuento"
									placeholder=""
								>
							</td>
							<td class="text-end fw-semibold">S/ {{ formatPrecio(calcularSubtotal(servicio)) }}</td>
							<td class="text-center">
								<button class="btn btn-sm btn-outline-danger" @click="eliminarServicio(index)">
									<i class="bi bi-x-lg"></i>
								</button>
							</td>
						</tr>
					</tbody>
				</table>
			</div>
			<div class="row g-3 mt-3">
				<div class="col-md-4">
					<label class="form-label fw-semibold">Servicios</label>
					<div class="input-group mb-2">
						<input type="text" class="form-control" v-model="inputServicio" placeholder="Agregar servicio..." @keyup.enter="agregarServicioArr">
						<button class="btn btn-outline-primary" @click="agregarServicioArr">+</button>
					</div>
					<ul class="list-group" v-if="serviciosArr.length">
						<li class="list-group-item d-flex justify-content-between align-items-center py-1" v-for="(item, index) in serviciosArr" :key="'srv-'+index">
							{{ item }}
							<button class="btn btn-sm btn-outline-danger border-0 rounded-circle px-2" @click="eliminarServicioArr(index)"><i class="bi bi-x"></i></button>
						</li>
					</ul>
				</div>
				<div class="col-md-4">
					<label class="form-label fw-semibold">Incluye</label>
					<div class="input-group mb-2">
						<input type="text" class="form-control" v-model="inputIncluye" placeholder="Agregar..." @keyup.enter="agregarIncluye">
						<button class="btn btn-outline-success" @click="agregarIncluye">+</button>
					</div>
					<ul class="list-group" v-if="incluyeArr.length">
						<li class="list-group-item d-flex justify-content-between align-items-center py-1" v-for="(item, index) in incluyeArr" :key="'inc-'+index">
							{{ item }}
							<button class="btn btn-sm btn-outline-danger border-0 rounded-circle px-2" @click="eliminarIncluye(index)"><i class="bi bi-x"></i></button>
						</li>
					</ul>
				</div>
				<div class="col-md-4">
					<label class="form-label fw-semibold">No incluye</label>
					<div class="input-group mb-2">
						<input type="text" class="form-control" v-model="inputNoIncluye" placeholder="Agregar..." @keyup.enter="agregarNoIncluye">
						<button class="btn btn-outline-danger" @click="agregarNoIncluye">+</button>
					</div>
					<ul class="list-group" v-if="noIncluyeArr.length">
						<li class="list-group-item d-flex justify-content-between align-items-center py-1" v-for="(item, index) in noIncluyeArr" :key="'noinc-'+index">
							{{ item }}
							<button class="btn btn-sm btn-outline-danger border-0 rounded-circle px-2" @click="eliminarNoIncluye(index)"><i class="bi bi-x"></i></button>
						</li>
					</ul>
				</div>
			</div>
			<div class="d-flex justify-content-end mt-3">
				<div class="bg-light p-3 rounded border">
					<strong class="fs-5">Total a cobrar: <span class="text-primary">S/ {{ formatPrecio(totalAPagar) }}</span></strong>
				</div>
			</div>
			<div class="d-flex justify-content-end mt-3 mb-4">
				<button
					class="btn btn-lg btn-success"
					@click="guardarCotizacion"
					:disabled="guardando"
				>
					<i v-if="guardando" class="bi bi-arrow-repeat spinner"></i>
					<i v-else class="bi bi-check2-circle"></i>
					{{ guardando ? 'Guardando...' : 'Guardar cotización' }}
				</button>
			</div>
		</div>

		<!-- Espacio extra al final para permitir scroll -->
		<div class="pb-5"></div>

		<!-- Modal: Extraer Tour desde la web -->
		<div class="modal fade" id="modalExtraerTour" tabindex="-1" aria-labelledby="modalExtraerTourLabel" aria-hidden="true">
			<div class="modal-dialog modal-lg modal-dialog-scrollable">
				<div class="modal-content">
					<div class="modal-header border-0">
						<h5 class="modal-title" id="modalExtraerTourLabel">
							<i class="bi bi-globe"></i> Tours desde la web
						</h5>
						<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button>
					</div>
					<div class="modal-body">
						<div class="text-muted small mb-3" v-if="filtros.departamento">
							<i class="bi bi-geo-alt"></i> {{ filtros.departamento }}
						</div>
						<!-- Filtros -->
						<div class="row g-2 mb-3" v-if="toursWeb.length > 0">
							<div class="col-md-6">
								<input type="text" class="form-control form-control-sm" v-model="filtroTexto" placeholder="Buscar por nombre...">
							</div>
							<div class="col-md-6">
								<select class="form-select form-select-sm" v-model="filtroCiudad">
									<option value="">Todas las ciudades</option>
									<option v-for="ciudad in ciudadesDisponibles" :key="ciudad" :value="ciudad">{{ ciudad }}</option>
								</select>
							</div>
						</div>
						<!-- Loading -->
						<div v-if="cargandoTours" class="text-center py-4">
							<div class="spinner-border text-primary" role="status">
								<span class="visually-hidden">Cargando...</span>
							</div>
							<p class="mt-2 text-muted">Buscando tours...</p>
						</div>
						<!-- Error -->
						<div v-else-if="errorTours" class="alert alert-danger">
							<i class="bi bi-exclamation-triangle"></i> {{ errorTours }}
						</div>
						<!-- Sin resultados -->
						<div v-else-if="toursWeb.length === 0 && !cargandoTours" class="text-center py-4 text-muted">
							<i class="bi bi-search" style="font-size: 2rem;"></i>
							<p class="mt-2">Selecciona un departamento y haz clic en "Buscar tours"</p>
						</div>
						<!-- Lista de tours -->
						<div v-else-if="toursFiltrados.length === 0" class="text-center py-4 text-muted">
							<i class="bi bi-filter" style="font-size: 2rem;"></i>
							<p class="mt-2">No hay tours que coincidan con los filtros.</p>
						</div>
						<div v-else class="list-group">
							<button
								v-for="tour in toursFiltrados"
								:key="tour.id"									class="list-group-item list-group-item-action text-start"
									data-bs-dismiss="modal"
									@click="agregarTourWeb(tour)"
							>
								<div class="d-flex justify-content-between align-items-start">
									<div>
										<strong class="fs-6">{{ tour.contenido.nombre }}</strong>
										<div class="d-flex gap-2 align-items-end">
											<p class="mb-0 text-muted small"><span class="badge text-bg-secondary">{{ tour.contenido.tipo == 1 ? 'Tour' : 'Paquete' }}</span></p>
											<div class="mt-1">
												<template v-if="esPeruano">
													<span class="badge bg-white border border-success text-success me-1">S/ {{ formatPrecio(tour.contenido.peruanos?.adultos) }} x Adulto</span>
													<span class="badge bg-white border border-success text-success">S/ {{ formatPrecio(tour.contenido.peruanos?.kids) }} x Niño</span>
												</template>
												<template v-else>
													<span class="badge bg-white border border-warning text-warning text-dark me-1">S/ {{ formatPrecio(tour.contenido.extranjeros?.adultos) }} x Adulto</span>
													<span class="badge bg-white border border-warning text-warning text-dark">S/ {{ formatPrecio(tour.contenido.extranjeros?.kids) }} x Niño</span>
												</template>
											</div>
										</div>
									</div>
									<div class="text-end ms-3">
										<small class="text-success"><i class="bi bi-plus-circle"></i> Agregar</small>
									</div>
								</div>
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { ref, reactive, watch, onMounted, computed, nextTick } from 'vue';
import api from '@/services/axios';
import { useRoute, useRouter } from 'vue-router';
import { useClienteStore } from '@/stores/clienteStore';
import { normalizarCelular, celularParaEditar, esCelularValido } from '@/composables/celular';
import { normalizarCorreo, esCorreoValido } from '@/composables/correo';
import { useAuthStore } from '@/stores/auth';
import { useDepartamentosStore } from '@/stores/departamentoStore';
import { useCotizacionStore } from '@/stores/cotizacionStore';
import { Modal } from 'bootstrap';
import Swal from 'sweetalert2';

const API_URL = import.meta.env.VITE_API_GRUPO
	|| (import.meta.env.MODE === 'production'
		? 'https://grupoeuroandino.com/app/api/'
		: 'http://localhost/appTours/api/');
const route = useRoute();
const router = useRouter();
const clienteStore = useClienteStore();
const authStore = useAuthStore();
const departamentoStore = useDepartamentosStore();
const cotizacionStore = useCotizacionStore();

// ── Cliente ──
const terminoBusqueda = ref('');
const resultados = ref([]);
const sinResultados = ref(false);
const cargando = ref(false);

// ── Fallback RENIEC (cuando el cliente no está registrado) ──
const personaReniec = ref(null);
const buscandoReniec = ref(false);
const creandoClienteReniec = ref(false);

const clienteSeleccionado = ref({
	id: 1,
	nombres: 'cliente sin especificar',
	apellidos: '',
	razon_social: '',
	dni: '-',
	ruc: '',
	celular: '-',
	correo: '-',
	nacionalidad: 'peruano',
});

// Notificación tipo toast (esquina inferior derecha)
const notificar = (mensaje, icono) => {
	Swal.fire({
		toast: true,
		position: 'bottom-end',
		icon: icono,
		title: mensaje,
		showConfirmButton: false,
		timer: 2500,
		timerProgressBar: true,
	});
};

const esDni = (valor) => /^\d{8}$/.test(valor);

// Debounce: busca automáticamente mientras se escribe
let debounceBusquedaTimer = null;
const buscarClienteDebounced = () => {
	clearTimeout(debounceBusquedaTimer);
	const termino = terminoBusqueda.value.trim();
	if (!termino) {
		resultados.value = [];
		sinResultados.value = false;
		personaReniec.value = null;
		return;
	}
	debounceBusquedaTimer = setTimeout(() => {
		buscarCliente();
	}, 500);
};

const buscarCliente = async () => {
	const termino = terminoBusqueda.value.trim();
	if (!termino) return;
	clearTimeout(debounceBusquedaTimer);
	cargando.value = true;
	sinResultados.value = false;
	resultados.value = [];
	personaReniec.value = null;
	try {
		await clienteStore.buscarClientes(termino);
		resultados.value = clienteStore.clientes;
		sinResultados.value = resultados.value.length === 0;
		// Si el término es un DNI y se encontró localmente, se notifica
		if (esDni(termino) && resultados.value.length > 0) {
			notificar('DNI encontrado', 'success');
		}
		// Si no se encontró nada y el término es un DNI de 8 dígitos, buscamos en RENIEC
		if (sinResultados.value && esDni(termino)) {
			await buscarPersonaReniec(termino);
		}
	} catch (error) {
		console.error('Error al buscar clientes:', error);
		sinResultados.value = true;
		if (esDni(termino)) {
			await buscarPersonaReniec(termino);
		}
	} finally {
		cargando.value = false;
	}
};

const buscarPersonaReniec = async (dni) => {
	buscandoReniec.value = true;
	personaReniec.value = null;
	try {
		const persona = await clienteStore.buscarReniec(dni);
		personaReniec.value = persona;
		notificar('DNI encontrado', 'success');
	} catch (error) {
		// 404 => el DNI no existe en RENIEC
		personaReniec.value = null;
		notificar('DNI no encontrado', 'error');
		if (error?.response?.status !== 404) {
			console.error('Error al consultar RENIEC:', error);
		}
	} finally {
		buscandoReniec.value = false;
	}
};

// Crea el cliente a partir de los datos de RENIEC y lo asigna a la cotización en curso
const seleccionarPersonaReniec = async () => {
	if (!personaReniec.value) return;
	creandoClienteReniec.value = true;
	try {
		let cliente;
		if (personaReniec.value.cliente_id) {
			// Ya existía un cliente con ese DNI: lo cargamos
			cliente = await clienteStore.obtenerClienteId(personaReniec.value.cliente_id);
		} else {
			// Se crea un cliente nuevo con los datos de RENIEC
			cliente = await clienteStore.crearDesdeReniec(personaReniec.value.dni);
		}

		clienteSeleccionado.value = { ...cliente };
		editandoCliente.value = false;
		resultados.value = [];
		sinResultados.value = false;
		terminoBusqueda.value = '';
		personaReniec.value = null;

		notificar('Cliente asignado a la cotización', 'success');
	} catch (error) {
		console.error('Error al crear el cliente desde RENIEC:', error);
		Swal.fire('Error', 'No se pudo crear el cliente. Intente nuevamente.', 'error');
	} finally {
		creandoClienteReniec.value = false;
	}
};

const seleccionarCliente = (cliente) => {
	clienteSeleccionado.value = { ...cliente };
	editandoCliente.value = false;
	resultados.value = [];
	sinResultados.value = false;
	personaReniec.value = null;
	terminoBusqueda.value = '';
};

// ── Edición inline de celular y nacionalidad del cliente ──
const editandoCliente = ref(false);
const guardandoCliente = ref(false);
const clienteEdit = reactive({ celular: '', correo: '', nacionalidad: 'peruano' });
// Evita el lápiz mientras siga el cliente de relleno (sin selección real)
// y con el cliente genérico (id 1), que nunca debe editarse.
const clienteReal = computed(() =>
	Boolean(clienteSeleccionado.value.id)
	&& Number(clienteSeleccionado.value.id) !== 1
	&& clienteSeleccionado.value.nombres !== 'cliente sin especificar'
);

const iniciarEdicionCliente = () => {
	if (Number(clienteSeleccionado.value.id) === 1) {
		Swal.fire('No permitido', 'El cliente genérico no se puede editar', 'info');
		return;
	}
	clienteEdit.celular = celularParaEditar(clienteSeleccionado.value.celular);
	clienteEdit.correo = clienteSeleccionado.value.correo && clienteSeleccionado.value.correo !== '-' ? clienteSeleccionado.value.correo : '';
	clienteEdit.nacionalidad = clienteSeleccionado.value.nacionalidad || 'peruano';
	editandoCliente.value = true;
};

const cancelarEdicionCliente = () => {
	editandoCliente.value = false;
};

const guardarEdicionCliente = async () => {
	const celular = String(clienteEdit.celular ?? '').trim();
	if (!esCelularValido(celular)) {
		Swal.fire('Validación', 'El celular debe tener entre 9 y 15 dígitos', 'warning');
		return;
	}
	const correo = String(clienteEdit.correo ?? '').trim();
	if (!esCorreoValido(correo)) {
		Swal.fire('Validación', 'Ingresa un correo válido', 'warning');
		return;
	}
	if (!clienteSeleccionado.value?.id) return;
	if (Number(clienteSeleccionado.value.id) === 1) {
		Swal.fire('No permitido', 'El cliente genérico no se puede editar', 'info');
		return;
	}
	guardandoCliente.value = true;
	try {
		const payload = {
			...clienteSeleccionado.value,
			celular: normalizarCelular(celular),
			correo: normalizarCorreo(correo),
			nacionalidad: clienteEdit.nacionalidad,
		};
		const actualizado = await clienteStore.actualizarCliente(payload);
		clienteSeleccionado.value = { ...clienteSeleccionado.value, ...actualizado };
		editandoCliente.value = false;
		notificar('Cliente actualizado', 'success');
	} catch (error) {
		console.error('Error al actualizar el cliente:', error);
		Swal.fire('Error', 'No se pudo actualizar el cliente', 'error');
	} finally {
		guardandoCliente.value = false;
	}
};

// ── Filtros de viaje ──
const departamentosLista = [
	'Amazonas', 'Ancash', 'Apurímac', 'Arequipa', 'Ayacucho', 'Cajamarca',
	'Cusco', 'El Callao', 'Huancavelica', 'Huánuco', 'Ica', 'Junín',
	'La Libertad', 'Lambayeque', 'Lima', 'Loreto', 'Madre de Dios',
	'Moquegua', 'Pasco', 'Piura', 'Puno', 'San Martín', 'Tacna', 'Tumbes', 'Ucayali'
];

const filtros = reactive({
	departamento: '',
	fechaInicio: '',
	fechaFin: '',
	adultos: 1,
	ninos: 0,
});

// ── Servicios agregados a la cotización ──
watch(() => filtros.fechaInicio, (nueva) => {
	if (nueva && filtros.fechaFin && filtros.fechaFin < nueva) {
		filtros.fechaFin = nueva;
	}
});

const servicios = ref([]);
const tablaServiciosRef = ref(null);

const scrollTablaServicios = async () => {
	await nextTick();
	const el = tablaServiciosRef.value;
	if (el) {
		el.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}
};

// ── Compartido / Privado ──
// Campo oculto: por defecto 'compartido'; solo cambia a 'privado' si se agrega un tour privado
const compartido = ref('compartido');

const capitalize = (str) => {
	if (!str) return '';
	return str.charAt(0).toUpperCase() + str.slice(1);
};

const getIcono = (tipo) => {
	const iconos = {
			web: '🌐',
			tour: '🧳',
			hospedaje: '🏨',
			vuelo: '✈️',
			restaurante: '🍽️',
	};
	return iconos[tipo] || '📦';
};

const esServicioTour = (servicio) => servicio.tipo === 'tour' || servicio.tipo === 'web';

// Convierte una hora 24h ("8:00", "08:00" o "08:00:00") a texto 12h: "08:00 a.m.".
const horaA12 = (hora24) => {
	if (!hora24) return '';
	const match = String(hora24).match(/^(\d{1,2}):(\d{2})/);
	if (!match) return '';
	let horas = Number(match[1]);
	if (horas > 23) return '';
	const periodo = horas >= 12 ? 'p.m.' : 'a.m.';
	const horas12 = horas % 12 || 12;
	return `${String(horas12).padStart(2, '0')}:${match[2]} ${periodo}`;
};

// Acepta "08:00 a.m.", "8:00 pm", "02:30 p. m.", "20:00" y devuelve HH:MM en 24h (o null).
const horaA24 = (texto) => {
	if (!texto) return null;
	const match = String(texto)
		.trim()
		.toLowerCase()
		.match(/^(\d{1,2})(?::(\d{2}))?\s*(a\.?\s?m\.?|p\.?\s?m\.?)?$/);
	if (!match) return null;
	let horas = Number(match[1]);
	const minutos = match[2] ? Number(match[2]) : 0;
	const periodo = (match[3] || '').replace(/[.\s]/g, '');
	if (minutos > 59) return null;
	if (periodo && (horas < 1 || horas > 12)) return null;
	if (!periodo && horas > 23) return null;
	if (periodo) {
		if (horas === 12) horas = periodo === 'am' ? 0 : 12;
		else horas = periodo === 'am' ? horas : horas + 12;
	}
	return `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}`;
};

// La web envía 24h; devuelve "" si el valor no es una hora válida (null, undefined,
// "null", "undefined", vacío, etc.), para no ofrecerla en el select.
const normalizarHora = (hora) => horaA12(hora);

const agregarServicio = (tipo) => {
	if (!filtros.departamento) {
		Swal.fire('Selecciona un departamento', 'Debes seleccionar un departamento antes de agregar un servicio.', 'warning');
		return;
	}
	const nombreMap = {
		tour: 'Tour privado',
		hospedaje: 'Hospedaje',
		vuelo: 'Avión',
		restaurante: 'Restaurante',
	};
	if (tipo === 'tour') {
		compartido.value = 'privado';
	}
	servicios.value.push({
		tipo,
		destino: filtros.departamento,
		descripcion: nombreMap[tipo] || tipo,
		precio_adulto: 0,
		precio_kids: 0,
		descuento: 0,
		motivo_descuento: '',
		horasDisponibles: [],
		hora_inicio: '',
		horaBloqueada: false,
	});
	scrollTablaServicios();
};

const eliminarServicio = (index) => {
	servicios.value.splice(index, 1);
};

// ── Ruta, Servicios, Incluye, No incluye ──
const rutaTexto = ref('');
const serviciosArr = ref([]);
const incluyeArr = ref([]);
const noIncluyeArr = ref([]);
const inputServicio = ref('');
const inputIncluye = ref('');
const inputNoIncluye = ref('');

const agregarServicioArr = () => {
	const val = inputServicio.value.trim();
	if (val) {
		serviciosArr.value.push(val);
		inputServicio.value = '';
	}
};
const eliminarServicioArr = (index) => {
	serviciosArr.value.splice(index, 1);
};
const agregarIncluye = () => {
	const val = inputIncluye.value.trim();
	if (val) {
		incluyeArr.value.push(val);
		inputIncluye.value = '';
	}
};
const eliminarIncluye = (index) => {
	incluyeArr.value.splice(index, 1);
};
const agregarNoIncluye = () => {
	const val = inputNoIncluye.value.trim();
	if (val) {
		noIncluyeArr.value.push(val);
		inputNoIncluye.value = '';
	}
};
const eliminarNoIncluye = (index) => {
	noIncluyeArr.value.splice(index, 1);
};

const calcularSubtotal = (servicio) => {
	const base = (Number(servicio.precio_adulto || 0) * filtros.adultos) + (Number(servicio.precio_kids || 0) * filtros.ninos);
	const desc = Number(servicio.descuento || 0);
	return Math.max(0, base - desc);
};

const totalAPagar = computed(() => {
	return servicios.value.reduce((sum, s) => sum + calcularSubtotal(s), 0);
});

// ── Precios según nacionalidad ──
const esPeruano = computed(() => {
	const nac = (clienteSeleccionado.value.nacionalidad || 'peruano').toLowerCase();
	return nac === 'peruano' || nac === 'peruana';
});

const formatPrecio = (val) => {
	if (val === null || val === undefined || val === '') return '-';
	const num = Number(val);
	return isNaN(num) ? val : num.toFixed(2);
};

// ── Modal: Extraer Tour desde la web ──
const toursWeb = ref([]);
const cargandoTours = ref(false);
const errorTours = ref('');
const filtroTexto = ref('');
const filtroCiudad = ref('');

const ciudadesDisponibles = computed(() => {
	const ciudades = new Set();
	toursWeb.value.forEach(tour => {
		const dest = tour.contenido?.destino;
		if (dest) ciudades.add(dest);
	});
	return [...ciudades].sort();
});

const toursFiltrados = computed(() => {
	let resultado = toursWeb.value;
	const texto = filtroTexto.value.trim().toLowerCase();
	if (texto) {
		resultado = resultado.filter(tour =>
			(tour.contenido?.nombre || '').toLowerCase().includes(texto)
		);
	}
	if (filtroCiudad.value) {
		resultado = resultado.filter(tour =>
			tour.contenido?.destino === filtroCiudad.value
		);
	}
	return resultado;
});

const buscarToursWeb = async () => {
	if (!filtros.departamento) return;
	cargandoTours.value = true;
	errorTours.value = '';
	toursWeb.value = [];

	try {
		const formData = new FormData();
		formData.append('idPais', '140');
		formData.append('idDepartamento', String(departamentosLista.indexOf(filtros.departamento)));
		formData.append('idTour', '-1');
		formData.append('idActividad', '-1');
		formData.append('texto', '');
		formData.append('idCategoria', '-1');
		formData.append('idTransporte', '-1');
		formData.append('idDia', '-1');
		formData.append('idHospedaje', '-1');
		formData.append('idPrecio', '-1');
		formData.append('bloque', '100');

		const response = await fetch(`${API_URL}buscarFiltroTienda.php`, {
			method: 'POST',
			body: formData,
		});
		const data = await response.json();
		const rawData = Array.isArray(data) ? data : (data.data || []);
		toursWeb.value = rawData.map(item => ({
			id: item.id,
			contenido: JSON.parse(item.contenido),
			_data: item,
		}));
	} catch (error) {
		console.error('Error al buscar tours:', error);
		errorTours.value = 'No se pudieron cargar los tours. Intente nuevamente.';
	} finally {
		cargandoTours.value = false;
	}
};

const abrirModalExtraer = () => {
	if (!filtros.departamento) {
		Swal.fire('Selecciona un destino', 'Debes seleccionar un departamento de destino antes de buscar tours.', 'warning');
		return;
	}
	const modalEl = document.getElementById('modalExtraerTour');
	if (modalEl) {
		const modal = new Modal(modalEl);
		modal.show();
		// Disparar búsqueda automática al abrir
		buscarToursWeb();
	}
};

const agregarTourWeb = (tour) => {
	const contenido = tour?.contenido || {};
	const destino = contenido.destino || filtros.departamento || '';
	const precio_adulto = Number(esPeruano.value
		? contenido.peruanos?.adultos
		: contenido.extranjeros?.adultos) || 0;
	const precio_kids = Number(esPeruano.value
		? contenido.peruanos?.kids
		: contenido.extranjeros?.kids) || 0;

	// El contenido puede traer `hora`, `hora2` o ambas (alguna puede ser null).
	const horasDisponibles = [...new Set(
		[contenido.hora, contenido.hora2]
			.map(normalizarHora)
			.filter(Boolean)
	)];

	servicios.value.push({
		tipo: 'web',
		idTour: tour.id,
		destino,
		punto_partida: destino,
		descuento: 0,
		motivo_descuento: '',
		precio_adulto,
		precio_kids,
		horasDisponibles,
		hora_inicio: horasDisponibles[0] || '',
		// Con una sola hora disponible no se puede editar; con dos, se elige en un select.
		horaBloqueada: horasDisponibles.length === 1,
		descripcion: contenido.nombre || 'Tour web',
	});
	scrollTablaServicios();
};

// ── Inicialización ──
onMounted(async () => {
	// Fecha por defecto: hoy (hora local)
	filtros.fechaInicio = generarFechaHoy();
	filtros.fechaFin = generarFechaHoy();

	try {
		await departamentoStore.listar();
	} catch (e) {
		console.warn('No se pudieron cargar departamentos', e);
	}
	const clienteId = route.query.clienteId || 1;
	try {
		const cliente = await clienteStore.obtenerClienteId(clienteId);
		if (cliente) {
			clienteSeleccionado.value = { ...cliente };
		}
	} catch (error) {
		console.warn('No se pudo cargar el cliente, usando valores predeterminados');
	}
});

// ── Guardar cotización ──
const guardando = ref(false);

const departamentoIdMap = {
	'Amazonas': 1, 'Ancash': 2, 'Apurímac': 3, 'Arequipa': 4,
	'Ayacucho': 5, 'Cajamarca': 6, 'El Callao': 7, 'Cusco': 8,
	'Huancavelica': 9, 'Huánuco': 10, 'Ica': 11, 'Junín': 12,
	'La Libertad': 13, 'Lambayeque': 14, 'Lima': 15, 'Loreto': 16,
	'Madre de Dios': 17, 'Moquegua': 18, 'Pasco': 19, 'Piura': 20,
	'Puno': 21, 'San Martín': 22, 'Tacna': 23, 'Tumbes': 24, 'Ucayali': 25,
};

const obtenerDepartamentoId = (nombreDepartamento) => {
	if (!nombreDepartamento) return null;
	return departamentoIdMap[nombreDepartamento] || null;
};

const generarFechaHoy = () => {
	const hoy = new Date();
	const year = hoy.getFullYear();
	const month = String(hoy.getMonth() + 1).padStart(2, '0');
	const day = String(hoy.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
};

const guardarCotizacion = async () => {
	// Validaciones
	if (!clienteSeleccionado.value?.id) {
		Swal.fire('Selecciona un cliente', 'Debes seleccionar un cliente antes de guardar.', 'warning');
		return;
	}
	if (!filtros.departamento) {
		Swal.fire('Selecciona un destino', 'Debes seleccionar un departamento de destino.', 'warning');
		return;
	}
	if (servicios.value.length === 0) {
		Swal.fire('Agrega servicios', 'Debes agregar al menos un servicio a la cotización.', 'warning');
		return;
	}

	const tourConHoraInvalida = servicios.value.find(s => esServicioTour(s) && s.hora_inicio && !horaA24(s.hora_inicio));
	if (tourConHoraInvalida) {
		Swal.fire('Hora inválida', `La hora "${tourConHoraInvalida.hora_inicio}" del tour no es válida. Usa el formato 12h, por ejemplo <strong>02:30 p.m.</strong>.`, 'warning');
		return;
	}

	const servicioConCero = servicios.value.find(s => calcularSubtotal(s) <= 0);
	if (servicioConCero) {
		const idx = servicios.value.indexOf(servicioConCero) + 1;
		Swal.fire({
			title: 'Servicio con subtotal en cero',
			html: `El servicio <strong>#${idx}</strong> (${capitalize(servicioConCero.tipo)}: ${servicioConCero.descripcion || 'sin descripción'}) tiene un subtotal de <strong>S/ 0.00</strong>.<br><br>Asigna un precio antes de guardar la cotización.`,
			icon: 'warning',
		});
		return;
	}

	guardando.value = true;

	try {
		const departamentoId = obtenerDepartamentoId(filtros.departamento);
		const hoy = filtros.fechaInicio || generarFechaHoy();
		const totalAdultos = servicios.value.reduce((sum, s) => sum + (Number(s.precio_adulto || 0) * filtros.adultos), 0);
		const totalKids = servicios.value.reduce((sum, s) => sum + (Number(s.precio_kids || 0) * filtros.ninos), 0);
		const totalGlobal = totalAPagar.value;
		const horaInicio = horaA24(servicios.value.find(s => s.hora_inicio)?.hora_inicio);

		// Preparar canasta: agregar precio (subtotal) a cada item
		const canasta = servicios.value.map(s => ({
			tipo: s.tipo,
			descripcion: s.descripcion || '',
			destino: s.destino || '',
			precio_adulto: Number(s.precio_adulto || 0),
			precio_kids: Number(s.precio_kids || 0),
			descuento: Number(s.descuento || 0),
			motivo_descuento: s.motivo_descuento || '',
			id_tour: s.idTour || null,
			hora_inicio: horaA24(s.hora_inicio),
			precio: calcularSubtotal(s),
		}));

		const payload = {
			venta: {
				usuario_id: authStore.user?.id || 1,
				cliente_id: clienteSeleccionado.value.id,
				fecha: hoy,
				fecha_inicio: filtros.fechaInicio || null,
				fecha_fin: filtros.fechaFin || null,
				hora_inicio: horaInicio,
				adults: filtros.adultos,
				kids: filtros.ninos,
				cuantas_personas: filtros.adultos + filtros.ninos,
				departamento_id: departamentoId,
				precio_adultos: totalAdultos,
				precio_kids: totalKids,
				precio: totalGlobal,
				nacionalidad: esPeruano.value ? 'peruana' : 'extranjera',
				ruta: rutaTexto.value,
				servicios: serviciosArr.value,
				incluye: incluyeArr.value,
				no_incluye: noIncluyeArr.value,
				compartido: compartido.value,
				estado: 'activo',
			},
			canasta,
		};

		const resultado = await cotizacionStore.guardar(payload);

		await Swal.fire({
			title: 'Cotización guardada',
			text: `Cotización #${resultado.id} creada correctamente.`,
			icon: 'success',
			timer: 3000,
			timerProgressBar: true,
		});

		router.push(`/cotizacion/detalle/${resultado.id}`);
	} catch (error) {
		console.error('Error al guardar cotización:', error);
		Swal.fire('Error', 'No se pudo guardar la cotización. Intente nuevamente.', 'error');
	} finally {
		guardando.value = false;
	}
};
</script>

<style scoped>
/* Hora fija del tour web (única): se ve gris para indicar que no es editable. */
.hora-fija {
	background-color: #e9ecef;
	color: #6c757d;
	cursor: not-allowed;
}
</style>
