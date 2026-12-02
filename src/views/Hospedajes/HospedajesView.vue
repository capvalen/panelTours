<script setup>
import { useHospedajesStore } from '@/stores/hospedajeStore';
import { useDepartamentosStore } from '@/stores/departamentoStore';
import { onMounted, reactive, ref } from 'vue';
import Swal from 'sweetalert2'

const hospedajeStore = useHospedajesStore();
const departamentosStore = useDepartamentosStore();
const texto = ref('');
const departamentoId = ref('');

// Modal
const modalVisible = ref(false);
const modalTitle = ref('');
const editingHospedaje = ref(null);
const formData = reactive({
	ruc: '',
	hospedaje: '',
	direccion: '',
	departamento_id: '',
	contacto: '',
	celular: '',
	correo: '',
	incluye_desayuno: false,
	incluye_estacionamiento: false,
	incluye_wifi: false,
	servicios_extra: '',
	banco: '',
	numero_cuenta: '',
	aplicativo: '',
	propietario_aplicativo: '',
});

function abrirModalNuevo() {
	editingHospedaje.value = null;
	modalTitle.value = 'Nuevo hospedaje';
	Object.assign(formData, {
		ruc: '',
		hospedaje: '',
		direccion: '',
		departamento_id: '',
		contacto: '',
		celular: '',
		correo: '',
		incluye_desayuno: false,
		incluye_estacionamiento: false,
		incluye_wifi: false,
		servicios_extra: '',
		banco: '',
		numero_cuenta: '',
		aplicativo: '',
		propietario_aplicativo: '',
	});
	modalVisible.value = true;
}

function abrirModalEditar(hospedaje) {
	editingHospedaje.value = hospedaje;
	modalTitle.value = 'Editar hospedaje';
	Object.assign(formData, {
		ruc: hospedaje.ruc ?? '',
		hospedaje: hospedaje.hospedaje ?? '',
		direccion: hospedaje.direccion ?? '',
		departamento_id: hospedaje.departamento_id ?? '',
		contacto: hospedaje.contacto ?? '',
		celular: hospedaje.celular ?? '',
		correo: hospedaje.correo ?? '',
		incluye_desayuno: hospedaje.incluye_desayuno === true,
		incluye_estacionamiento: hospedaje.incluye_estacionamiento === true,
		incluye_wifi: hospedaje.incluye_wifi === true,
		servicios_extra: hospedaje.servicios_extra ?? '',
		banco: hospedaje.banco ?? '',
		numero_cuenta: hospedaje.numero_cuenta ?? '',
		aplicativo: hospedaje.aplicativo ?? '',
		propietario_aplicativo: hospedaje.propietario_aplicativo ?? '',
	});
	modalVisible.value = true;
}

function guardarModal() {
	if (formData.hospedaje.trim() == '') {
		Swal.fire('Error', 'Por favor complete el nombre del hospedaje', 'error')
		return
	}
	if (formData.departamento_id == '') {
		Swal.fire('Error', 'Por favor elija un departamento', 'error')
		return
	}

	const datos = { ...formData };
	const peticion = editingHospedaje.value
		? hospedajeStore.actualizar(editingHospedaje.value.id, datos)
		: hospedajeStore.guardar(datos);

	peticion
		.then(resp => {
			modalVisible.value = false;
			if (editingHospedaje.value)
				Swal.fire('Hospedaje actualizado', `El hospedaje "${resp.hospedaje}" ha sido actualizado`, 'success')
			else
				Swal.fire('Hospedaje creado', `El hospedaje "${resp.hospedaje}" ha sido creado`, 'success')
		})
		.catch(error => {
			console.error(error)
			Swal.fire('Error', `Error al ${editingHospedaje.value ? 'actualizar' : 'crear'} hospedaje`, 'error')
		})
}

function eliminarHospedaje(id, nombre) {
	if( confirm(`¿Confirma que desea eliminar el hospedaje "${nombre}"?`) ){
		hospedajeStore.eliminar(id)
			.then( resp => {
				if(resp)
					Swal.fire('Hospedaje eliminado', `El hospedaje "${nombre}" ha sido eliminado`, 'success')
				else
					Swal.fire('Error', 'Error al eliminar hospedaje', 'error')
			})
			.catch( error => {
				console.error(error)
				Swal.fire('Error', 'Error al eliminar hospedaje', 'error')
			})
	}
}
function buscar() {
	const filtros = {};
	if (departamentoId.value) filtros.departamento_id = departamentoId.value;

	if(texto.value.trim() == ''){
		hospedajeStore.listar(filtros)
	}else{
		hospedajeStore.buscar(texto.value, filtros)
	}
}

onMounted(() => {
	departamentosStore.listar();
	hospedajeStore.listar();
})
</script>
<template>
	<h1>Panel de hospedajes</h1>

	<div class="row">
		<div class="col-md-10">
			<div class="card">
				<div class="card-body">
					<label for=""><i class="bi bi-funnel"></i> Búsqueda</label>
					<div class="row">
						<div class="col-12 col-md my-1">
							<div class="input-group">
								<input type="text" class="form-control" placeholder="RUC, nombre o contacto" v-model="texto" @keyup.enter="buscar">
							</div>
						</div>
						<div class="col-12 col-md my-1">
							<select id="sltDepartamento" class="form-select" v-model="departamentoId">
								<option value="">Todos los departamentos</option>
								<option v-for="dep in departamentosStore.departamentos" :key="dep.id" :value="dep.id">
									{{ dep.departamento }}
								</option>
							</select>
						</div>
						<div class="col-6 col-md">
							<button class="btn btn-outline-secondary" @click="buscar"><i class="bi bi-search"></i> Buscar</button>
						</div>
						<div class="col-6 col-md d-flex justify-content-center">
							<div>
								<button class="btn btn-outline-primary" @click="abrirModalNuevo"><i class="bi bi-star"></i> Nuevo hospedaje</button>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
	<div class="row mt-3">
		<div class="col">
			<p>Últimos registrados</p>
			<div class="table-responsive">
				<table class="table-hover table">
				<thead>
					<tr>
						<th scope="col">#</th>
						<th scope="col">RUC</th>
						<th scope="col">Hospedaje</th>
						<th scope="col">Departamento</th>
						<th scope="col">Contacto</th>
						<th scope="col">Celular</th>
						<th scope="col">Correo</th>
						<th>Acciones</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(hospedaje, index ) in hospedajeStore.hospedajes" @click="$router.push({ name: 'perfilHospedaje', params: { id: hospedaje.id } })" style="cursor: pointer;">
						<td>{{ index + 1 }}</td>
						<td>{{ hospedaje.ruc ?? 'Sin documento' }}</td>
						<td>{{ hospedaje.hospedaje }}</td>
						<td>{{ hospedaje.departamento?.departamento }}</td>
						<td>{{ hospedaje.contacto }}</td>
						<td>{{ hospedaje.celular }}</td>
						<td>{{ hospedaje.correo }}</td>
						<td class="d-flex gap-2" v-if="hospedaje.id !== 1" @click.stop>
							<button class="btn btn-sm btn-outline-primary" @click.stop="abrirModalEditar(hospedaje)"><i class="bi bi-pencil"></i></button>
							<button class="btn btn-sm btn-outline-danger" @click.stop="eliminarHospedaje(hospedaje.id, hospedaje.hospedaje)"><i class="bi bi-x-lg"></i></button>
						</td>
						<td v-else @click.stop></td>
					</tr>
				</tbody>
			</table>
			</div>
		</div>
	</div>

	<!-- Modal Nuevo / Editar Hospedaje -->
	<div class="modal fade" tabindex="-1" :class="{ 'show d-block': modalVisible }" style="background-color: rgba(0,0,0,0.5);" v-if="modalVisible">
		<div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title">{{ modalTitle }}</h5>
					<button type="button" class="btn-close" @click="modalVisible = false"></button>
				</div>
				<div class="modal-body">
					<form @submit.prevent="guardarModal">
						<h6 class="mb-3"><strong>Datos del hospedaje</strong></h6>
						<div class="row mb-3">
							<div class="col-md-6">
								<label for="modalRuc" class="form-label">R.U.C.</label>
								<input type="text" class="form-control" id="modalRuc" v-model="formData.ruc">
							</div>
							<div class="col-md-6">
								<label for="modalHospedaje" class="form-label">Nombre del hospedaje <span class="text-danger">*</span></label>
								<input type="text" class="form-control" id="modalHospedaje" v-model="formData.hospedaje">
							</div>
						</div>
						<div class="row mb-3">
							<div class="col-md-6">
								<label for="modalDireccion" class="form-label">Dirección</label>
								<input type="text" class="form-control" id="modalDireccion" v-model="formData.direccion">
							</div>
							<div class="col-md-6">
								<label for="modalDepartamento" class="form-label">Departamento <span class="text-danger">*</span></label>
								<select class="form-select" id="modalDepartamento" v-model="formData.departamento_id">
									<option value="">Seleccionar...</option>
									<option v-for="depto in departamentosStore.departamentos" :key="depto.id" :value="depto.id">
										{{ depto.departamento }}
									</option>
								</select>
							</div>
						</div>
						<div class="row mb-3">
							<div class="col-md-4">
								<label for="modalContacto" class="form-label">Contacto</label>
								<input type="text" class="form-control" id="modalContacto" v-model="formData.contacto">
							</div>
							<div class="col-md-4">
								<label for="modalCelular" class="form-label">Celular</label>
								<input type="tel" class="form-control" id="modalCelular" v-model="formData.celular">
							</div>
							<div class="col-md-4">
								<label for="modalCorreo" class="form-label">Correo</label>
								<input type="email" class="form-control" id="modalCorreo" v-model="formData.correo">
							</div>
						</div>

						<h6 class="mb-3"><strong>Servicios incluidos</strong></h6>
						<div class="row mb-3">
							<div class="col-md-4">
								<div class="form-check form-switch">
									<input class="form-check-input" type="checkbox" id="modalIncluyeDesayuno" v-model="formData.incluye_desayuno">
									<label class="form-check-label" for="modalIncluyeDesayuno">Incluye desayuno</label>
								</div>
							</div>
							<div class="col-md-4">
								<div class="form-check form-switch">
									<input class="form-check-input" type="checkbox" id="modalIncluyeEstacionamiento" v-model="formData.incluye_estacionamiento">
									<label class="form-check-label" for="modalIncluyeEstacionamiento">Incluye estacionamiento</label>
								</div>
							</div>
							<div class="col-md-4">
								<div class="form-check form-switch">
									<input class="form-check-input" type="checkbox" id="modalIncluyeWifi" v-model="formData.incluye_wifi">
									<label class="form-check-label" for="modalIncluyeWifi">Incluye WiFi</label>
								</div>
							</div>
						</div>
						<div class="row mb-3">
							<div class="col-12">
								<label for="modalServiciosExtra" class="form-label">Servicios extra</label>
								<textarea class="form-control" id="modalServiciosExtra" rows="3" v-model="formData.servicios_extra"></textarea>
							</div>
						</div>

						<h6 class="mb-3"><strong>Datos bancarios y aplicativo</strong></h6>
						<div class="row mb-3">
							<div class="col-md-6">
								<label for="modalBanco" class="form-label">Banco</label>
								<input type="text" class="form-control" id="modalBanco" v-model="formData.banco">
							</div>
							<div class="col-md-6">
								<label for="modalNumeroCuenta" class="form-label">Número de cuenta</label>
								<input type="text" class="form-control" id="modalNumeroCuenta" v-model="formData.numero_cuenta">
							</div>
						</div>
						<div class="row mb-3">
							<div class="col-md-6">
								<label for="modalAplicativo" class="form-label">Aplicativo</label>
								<input type="text" class="form-control" id="modalAplicativo" v-model="formData.aplicativo">
							</div>
							<div class="col-md-6">
								<label for="modalPropietarioAplicativo" class="form-label">Propietario del aplicativo</label>
								<input type="text" class="form-control" id="modalPropietarioAplicativo" v-model="formData.propietario_aplicativo">
							</div>
						</div>
					</form>
				</div>
				<div class="modal-footer">
					<button type="button" class="btn btn-secondary" @click="modalVisible = false">Cancelar</button>
					<button type="button" class="btn btn-primary" @click="guardarModal">{{ editingHospedaje ? 'Guardar cambios' : 'Crear hospedaje' }}</button>
				</div>
			</div>
		</div>
	</div>
</template>
