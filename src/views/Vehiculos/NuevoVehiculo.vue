<script setup>
import { reactive, onMounted, ref } from 'vue'
import { useVehiculosStore } from '@/stores/vehiculoStore'
import { useFormat } from '@/composables/formatos'
import Swal from 'sweetalert2'
import { normalizarCelular } from '@/composables/celular'

const vehiculoStore = useVehiculosStore()
const { listaDepartamentos } = useFormat()
const departamentos = ref([])
const nuevo = reactive({
	tipo_carro: 'ninguno',
	capacidad: '',
	placa: '',
	dni_conductor: '',
	nombre_conductor: '',
	licencia_conductor: '',
	edad_conductor: '',
	celular: '',
	ciudad: '',
	tipo_combustible: 'gasolina',
	incluye_seguro: false,
	seguro: '',
	incluye_gps: false,
	incluye_silla_bebe: false,
	acepta_mascotas: false,
	departamento_id: '',
	banco: '',
	numero_cuenta: '',
	aplicativo: '',
	propietario_aplicativo: '',
})

onMounted(async () => {
	departamentos.value = await listaDepartamentos()
})

function guardar() {
	if (nuevo.tipo_carro == '' || nuevo.tipo_carro == 'ninguno' || nuevo.nombre_conductor == '') {
		Swal.fire('Error', 'Por favor complete los campos obligatorios (tipo de carro y nombre del conductor)', 'error')
		return
	}

	const datos = { ...nuevo }
	datos.celular = normalizarCelular(datos.celular)
	if (datos.placa === '') datos.placa = null
	if (datos.departamento_id === '') datos.departamento_id = null

	vehiculoStore.guardar(datos)
		.then(resp => {
			if (parseInt(resp.id) > 0)
				Swal.fire('Vehículo creado', `El vehículo "${nuevo.nombre_conductor}" ha sido creado`, 'success')
					.then(() => {
						window.location.href = '/vehiculo/perfil/' + resp.id
					})
			else
				Swal.fire('Error', 'Error al crear vehículo', 'error')
		})
		.catch(error => {
			console.error(error)
			Swal.fire('Error', 'Error al crear vehículo', 'error')
		})
}
</script>
<template>
	<h1>Nuevo Vehículo</h1>

	<nav aria-label="breadcrumb">
		<ol class="breadcrumb">
			<li class="breadcrumb-item"><a href="/"><i class="bi bi-house"></i></a></li>
			<li class="breadcrumb-item"><a href="/vehiculos">Vehículos</a></li>
			<li class="breadcrumb-item active" aria-current="page">Nuevo</li>
		</ol>
	</nav>

	<div class="row my-2">
		<div class="col-8 mx-auto">
			<div class="card">
				<div class="card-body">
					<h5 class="mb-4"><strong>Datos del vehículo</strong></h5>
					<div class="row mb-3">
						<div class="col-md-6">
							<label for="tipoCarro" class="form-label">Tipo de carro <span class="text-danger">*</span></label>
							<select class="form-select" id="tipoCarro" v-model="nuevo.tipo_carro">
								<option value="ninguno">Sin especificar</option>
								<option value="auto">Auto</option>
								<option value="minivan">Minivan</option>
								<option value="van">Van</option>
								<option value="coaster">Coaster</option>
								<option value="minibus">Minibus</option>
								<option value="bus">Bus</option>
							</select>
						</div>
						<div class="col-md-6">
							<label for="placa" class="form-label">Placa</label>
							<input type="text" class="form-control" id="placa" v-model="nuevo.placa">
						</div>
					</div>

					<div class="row mb-3">
						<div class="col-md-6">
							<label for="capacidad" class="form-label">Capacidad (asientos)</label>
							<input type="number" class="form-control" id="capacidad" v-model="nuevo.capacidad" min="1" max="60" placeholder="1 - 60">
						</div>
					</div>

					<div class="row mb-3">
						<div class="col-md-4">
							<label for="tipoCombustible" class="form-label">Tipo de combustible</label>
							<select class="form-select" id="tipoCombustible" v-model="nuevo.tipo_combustible">
								<option value="gasolina">Gasolina</option>
								<option value="diesel">Diésel</option>
								<option value="electrico">Eléctrico</option>
								<option value="hibrido">Híbrido</option>
							</select>
						</div>
						<div class="col-md-4">
							<label for="departamento" class="form-label">Departamento</label>
							<select class="form-select" id="departamento" v-model="nuevo.departamento_id">
								<option value="">Seleccionar...</option>
								<option v-for="depto in departamentos" :key="depto.id" :value="depto.id">
									{{ depto.departamento }}
								</option>
							</select>
						</div>
						<div class="col-md-4">
							<label for="ciudad" class="form-label">Ciudad</label>
							<input type="text" class="form-control" id="ciudad" v-model="nuevo.ciudad" placeholder="Ej: Cusco">
						</div>
					</div>
					<div class="row mb-3">
						<div class="col-md-4">
							<div class="form-check form-switch mt-4">
								<input class="form-check-input" type="checkbox" id="incluyeSeguro" v-model="nuevo.incluye_seguro">
								<label class="form-check-label" for="incluyeSeguro">Incluye seguro</label>
							</div>
						</div>
						<div class="col-md-4">
							<label for="seguro" class="form-label">Seguro</label>
							<input type="text" class="form-control" id="seguro" v-model="nuevo.seguro">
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
					<h5 class="mb-4"><strong>Datos del conductor</strong></h5>
					<div class="row mb-3">
						<div class="col-md-4">
							<label for="dniConductor" class="form-label">DNI</label>
							<input type="text" class="form-control" id="dniConductor" v-model="nuevo.dni_conductor">
						</div>
						<div class="col-md-4">
							<label for="nombreConductor" class="form-label">Nombre <span class="text-danger">*</span></label>
							<input type="text" class="form-control" id="nombreConductor" v-model="nuevo.nombre_conductor">
						</div>
						<div class="col-md-4">
							<label for="licenciaConductor" class="form-label">Licencia</label>
							<input type="text" class="form-control" id="licenciaConductor" v-model="nuevo.licencia_conductor">
						</div>
					</div>
					<div class="row mb-3">
						<div class="col-md-4">
							<label for="edadConductor" class="form-label">Edad</label>
							<input type="number" class="form-control" id="edadConductor" v-model="nuevo.edad_conductor">
						</div>
						<div class="col-md-4">
							<label for="celularConductor" class="form-label">Celular</label>
							<input type="tel" class="form-control" id="celularConductor" v-model="nuevo.celular" maxlength="15">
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
					<h5 class="mb-4"><strong>Adicionales</strong></h5>
					<div class="row mb-3">
						<div class="col-md-4">
							<div class="form-check form-switch">
								<input class="form-check-input" type="checkbox" id="incluyeGps" v-model="nuevo.incluye_gps">
								<label class="form-check-label" for="incluyeGps">Incluye GPS</label>
							</div>
						</div>
						<div class="col-md-4">
							<div class="form-check form-switch">
								<input class="form-check-input" type="checkbox" id="incluyeSillaBebe" v-model="nuevo.incluye_silla_bebe">
								<label class="form-check-label" for="incluyeSillaBebe">Incluye silla de bebé</label>
							</div>
						</div>
						<div class="col-md-4">
							<div class="form-check form-switch">
								<input class="form-check-input" type="checkbox" id="aceptaMascotas" v-model="nuevo.acepta_mascotas">
								<label class="form-check-label" for="aceptaMascotas">Acepta mascotas</label>
							</div>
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
				<button type="submit" class="btn btn-primary" @click="guardar()">Generar nuevo vehículo</button>
			</div>
		</div>
	</div>
</template>
