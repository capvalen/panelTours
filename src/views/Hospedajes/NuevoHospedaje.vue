<script setup>
import { reactive, onMounted, ref } from 'vue'
import { useHospedajesStore } from '@/stores/hospedajeStore'
import Swal from 'sweetalert2'
import { useFormat } from '@/composables/formatos'
import api from '@/services/axios';
import { normalizarCelular } from '@/composables/celular'

const hospedajeStore = useHospedajesStore()
const { listaDepartamentos } = useFormat()
const departamentos = ref([])
const nuevo = reactive({
	ruc: '',
	hospedaje: '',
	direccion: '',
	contacto: '',
	celular: '',
	correo: '',
	departamento_id: '',
	incluye_desayuno: false,
	incluye_estacionamiento: false,
	incluye_wifi: false,
	servicios_extra: '',
	banco: '',
	numero_cuenta: '',
	aplicativo: '',
	propietario_aplicativo: '',
})

onMounted(async () => {
	departamentos.value = await listaDepartamentos()
})

// Búsqueda del RUC en la base de datos (como el DNI con RENIEC en clientes)
const notificar = (mensaje, icono) => {
	Swal.fire({
		toast: true,
		position: 'bottom-end',
		icon: icono,
		title: mensaje,
		showConfirmButton: false,
		timer: 2500,
		timerProgressBar: true,
	})
}

let rucTimer = null

function buscarRucDebounced() {
	clearTimeout(rucTimer)
	rucTimer = setTimeout(() => {
		buscarRucDb()
	}, 500)
}

async function buscarRucDb() {
	const ruc = nuevo.ruc?.trim()
	if (!ruc || ruc.length !== 11) return;

	// Consulta SUNAT para autocompletar razón social y dirección
	try {
		const resp = await api.get(`/empresas/sunat/${ruc}`);
		nuevo.hospedaje = resp.data.razon_social || nuevo.hospedaje
		nuevo.direccion = resp.data.direccion || nuevo.direccion
		notificar('RUC encontrado', 'success')
	} catch (error) {
		if (error?.response?.status !== 404) {
			console.error(error)
			return
		}
		notificar('RUC no encontrado en SUNAT', 'error')
		return
	}

	// Verifica duplicados en la base de datos
	try {
		const response = await api.get('/hospedajes', { params: { buscar: ruc } });
		const existente = (response.data || []).find(h => h.ruc === ruc);
		if (existente)
			notificar(`El RUC ya está registrado: "${existente.hospedaje}"`, 'error')
	} catch (error) {
		console.error(error)
	}
}

function guardar() {
	if (nuevo.hospedaje == '') {
		Swal.fire('Error', 'Por favor complete el nombre del hospedaje', 'error')
		return
	}
	if (nuevo.departamento_id == '') {
		Swal.fire('Error', 'Por favor elija un departamento', 'error')
		return
	}

	nuevo.celular = normalizarCelular(nuevo.celular)
	hospedajeStore.guardar(nuevo)
		.then(resp => {
			if (parseInt(resp.id) > 0)
				Swal.fire('Hospedaje creado', `El hospedaje "${nuevo.hospedaje}" ha sido creado`, 'success')
					.then(() => {
						window.location.href = '/hospedaje/perfil/' + resp.id
					})
			else
				Swal.fire('Error', 'Error al crear hospedaje', 'error')
		})
		.catch(error => {
			console.error(error)
			Swal.fire('Error', 'Error al crear hospedaje', 'error')
		})
}
</script>
<template>
	<h1>Nuevo Hospedaje</h1>

	<nav aria-label="breadcrumb">
		<ol class="breadcrumb">
			<li class="breadcrumb-item"><a href="/"><i class="bi bi-house"></i></a></li>
			<li class="breadcrumb-item"><a href="/hospedajes">Hospedajes</a></li>
			<li class="breadcrumb-item active" aria-current="page">Nuevo</li>
		</ol>
	</nav>

	<div class="row my-2">
		<div class="col-8 mx-auto">
			<div class="card">
				<div class="card-body">
					<h5 class="mb-4"><strong>Datos del hospedaje</strong></h5>
					<div class="row mb-3">
						<div class="col-md-6">
							<label for="ruc" class="form-label">R.U.C.</label>
							<div class="input-group">
								<input type="text" class="form-control" id="ruc" v-model="nuevo.ruc" maxlength="11"
									@input="buscarRucDebounced" @keyup.enter="buscarRucDb()">
								<button class="btn btn-outline-secondary" type="button" @click="buscarRucDb()" title="Buscar RUC en SUNAT">
									<i class="bi bi-search"></i>
								</button>
							</div>
						</div>
						<div class="col-md-6">
							<label for="hospedaje" class="form-label">Nombre del hospedaje <span class="text-danger">*</span></label>
							<input type="text" class="form-control" id="hospedaje" v-model="nuevo.hospedaje">
						</div>
					</div>

					<div class="row mb-3">
						<div class="col-md-6">
							<label for="direccion" class="form-label">Dirección</label>
							<input type="text" class="form-control" id="direccion" v-model="nuevo.direccion">
						</div>
						<div class="col-md-6">
							<label for="departamento" class="form-label">Departamento <span class="text-danger">*</span></label>
							<select class="form-select" id="departamento" v-model="nuevo.departamento_id">
								<option value="">Seleccionar...</option>
								<option v-for="depto in departamentos" :key="depto.id" :value="depto.id">
									{{ depto.departamento }}
								</option>
							</select>
						</div>
					</div>

					<div class="row mb-3">
						<div class="col-md-4">
							<label for="contacto" class="form-label">Contacto</label>
							<input type="text" class="form-control" id="contacto" v-model="nuevo.contacto">
						</div>
						<div class="col-md-4">
							<label for="celular" class="form-label">Celular</label>
							<input type="tel" class="form-control" id="celular" v-model="nuevo.celular" maxlength="15">
						</div>
						<div class="col-md-4">
							<label for="correo" class="form-label">Correo</label>
							<input type="email" class="form-control" id="correo" v-model="nuevo.correo">
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="row my-2">
		<div class="col-8 mx-auto">
			<div class="card">
				<div class="card-body">
					<h5 class="mb-4"><strong>Servicios incluidos</strong></h5>
					<div class="row mb-3">
						<div class="col-md-4">
							<div class="form-check form-switch">
								<input class="form-check-input" type="checkbox" id="incluyeDesayuno" v-model="nuevo.incluye_desayuno">
								<label class="form-check-label" for="incluyeDesayuno">Incluye desayuno</label>
							</div>
						</div>
						<div class="col-md-4">
							<div class="form-check form-switch">
								<input class="form-check-input" type="checkbox" id="incluyeEstacionamiento" v-model="nuevo.incluye_estacionamiento">
								<label class="form-check-label" for="incluyeEstacionamiento">Incluye estacionamiento</label>
							</div>
						</div>
						<div class="col-md-4">
							<div class="form-check form-switch">
								<input class="form-check-input" type="checkbox" id="incluyeWifi" v-model="nuevo.incluye_wifi">
								<label class="form-check-label" for="incluyeWifi">Incluye WiFi</label>
							</div>
						</div>
					</div>
					<div class="row mb-3">
						<div class="col-12">
							<label for="serviciosExtra" class="form-label">Servicios extra</label>
							<textarea class="form-control" id="serviciosExtra" rows="3" v-model="nuevo.servicios_extra"></textarea>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="row my-2">
		<div class="col-8 mx-auto">
			<div class="card">
				<div class="card-body">
					<h5 class="mb-4"><strong>Datos bancarios y aplicativo</strong></h5>
					<div class="row mb-3">
						<div class="col-md-6">
							<label for="banco" class="form-label">Banco</label>
							<input type="text" class="form-control" id="banco" v-model="nuevo.banco">
						</div>
						<div class="col-md-6">
							<label for="numeroCuenta" class="form-label">Número de cuenta</label>
							<input type="text" class="form-control" id="numeroCuenta" v-model="nuevo.numero_cuenta">
						</div>
					</div>
					<div class="row mb-3">
						<div class="col-md-6">
							<label for="aplicativo" class="form-label">Aplicativo</label>
							<input type="text" class="form-control" id="aplicativo" v-model="nuevo.aplicativo">
						</div>
						<div class="col-md-6">
							<label for="propietarioAplicativo" class="form-label">Propietario del aplicativo</label>
							<input type="text" class="form-control" id="propietarioAplicativo" v-model="nuevo.propietario_aplicativo">
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="row mb-5">
		<div class="col-8 mx-auto">
			<div class="d-grid">
				<button type="submit" class="btn btn-primary" @click="guardar()">Generar nuevo hospedaje</button>
			</div>
		</div>
	</div>
</template>
