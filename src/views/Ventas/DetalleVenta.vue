<template>
	<div class="container-fluid">
		<nav aria-label="breadcrumb">
			<ol class="breadcrumb">
				<li class="breadcrumb-item"><a href="/"><i class="bi bi-house"></i></a></li>
				<li class="breadcrumb-item"><router-link to="/ventas">Ventas</router-link></li>
				<li class="breadcrumb-item active">Venta {{ ventaIdFormateado }}</li>
			</ol>
		</nav>

		<div v-if="cargando" class="text-center py-5">
			<div class="spinner-border text-primary" role="status">
				<span class="visually-hidden">Cargando...</span>
			</div>
			<p class="mt-2 text-muted">Cargando venta...</p>
		</div>

		<div v-else-if="error" class="alert alert-danger">
			<i class="bi bi-exclamation-triangle"></i> {{ error }}
		</div>

		<template v-else-if="venta">
			<div class="d-flex justify-content-between align-items-start mb-3">
				<div>
					<h2 class="mb-1">Venta {{ ventaIdFormateado }}</h2>
					<p class="text-muted mb-0">
						<i class="bi bi-calendar"></i>
						{{ venta.fecha_inicio && venta.fecha_fin ? `${formatFecha(venta.fecha_inicio)} - ${formatFecha(venta.fecha_fin)}` : formatFecha(venta.fecha) }}
						&middot;
						<span :class="'badge bg-' + estadoBadgeColor">
							{{ capitalize(venta.estado) }}
						</span>
						&middot;
						<i class="bi bi-person"></i>
						<span v-if="!esAdmin">{{ vendedorActualNombre }}</span>
						<select v-else class="form-select form-select-sm d-inline-block" style="width: auto;" :value="venta.vendedor_id || ''" @change="cambiarVendedor($event.target.value)">
							<option value="">Ningún vendedor</option>
							<option v-for="v in vendedoresLista" :key="v.id" :value="v.id">{{ v.razon_social || v.nombre }}</option>
						</select>
					</p>
				</div>
				<div class="d-flex gap-2">
					<router-link :to="{ name: 'editarVenta', params: { id: venta.id } }" class="btn btn-outline-secondary">
						<i class="bi bi-pencil-square"></i> Editar venta
					</router-link>
				</div>
			</div>

			<div class="row g-3">
				<!-- Datos del cliente -->
				<div class="col-md-4">
					<div class="card h-100">
						<div class="card-body">
							<div class="d-flex justify-content-between align-items-center">
								<h6 class="card-title mb-0"><i class="bi bi-person"></i> Datos del cliente</h6>
								<button
									v-if="venta.cliente?.id && !esClienteGenerico"
									class="btn btn-sm btn-link p-0"
									:title="editandoCliente ? 'Cancelar edición' : 'Editar celular, correo y nacionalidad'"
									@click="editandoCliente ? cancelarEdicionCliente() : iniciarEdicionCliente()"
								>
									<i class="bi" :class="editandoCliente ? 'bi-x-lg' : 'bi-pencil'"></i>
								</button>
							</div>
							<table class="table table-sm table-borderless mb-0 mt-2">
								<tbody>
									<tr>
										<td class="text-muted small" style="width: 100px;">Nombre</td>
										<td class="fw-semibold">{{ clienteNombre }}</td>
									</tr>
									<tr>
										<td class="text-muted small">DNI / RUC</td>
										<td>{{ venta.cliente?.dni || venta.cliente?.ruc || '-' }}</td>
									</tr>
									<tr>
										<td class="text-muted small">Celular</td>
										<td>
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
											<span v-else>{{ venta.cliente?.celular || '-' }}</span>
										</td>
									</tr>
									<tr>
										<td class="text-muted small">Correo</td>
										<td>
											<input
												v-if="editandoCliente"
												type="email"
												class="form-control form-control-sm"
												autocomplete="off"
												v-model="clienteEdit.correo"
											>
											<span v-else>{{ venta.cliente?.correo || '-' }}</span>
										</td>
									</tr>
									<tr>
										<td class="text-muted small">Nacionalidad</td>
										<td>
											<select v-if="editandoCliente" class="form-select form-select-sm" v-model="clienteEdit.nacionalidad">
												<option value="peruano">Peruano</option>
												<option value="extranjero">Extranjero</option>
											</select>
											<span v-else>{{ capitalize(venta.cliente?.nacionalidad || 'peruano') }}</span>
										</td>
									</tr>
								</tbody>
							</table>
							<div v-if="editandoCliente" class="d-flex justify-content-end gap-2 mt-2">
								<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionCliente">Cancelar</button>
								<button class="btn btn-sm btn-primary" :disabled="guardandoCliente" @click="guardarEdicionCliente">
									<span v-if="guardandoCliente" class="spinner-border spinner-border-sm me-1"></span>
									<i v-else class="bi bi-check-lg me-1"></i> Guardar
								</button>
							</div>
							<div class="d-flex gap-1 mt-2">
								<button class="btn btn-sm btn-outline-primary" @click="abrirModalCambiarCliente">
									<i class="bi bi-arrow-repeat"></i> Cambiar cliente
								</button>
								<button class="btn btn-sm btn-success" @click="abrirModalMensajesWhatsapp">
									<i class="bi bi-whatsapp"></i> Enviar Mensajes de Whatsapp
								</button>
							</div>
						</div>
					</div>
				</div>

				<!-- Datos del viaje -->
				<div class="col-md-8">
					<div class="card h-100">
						<div class="card-body">
							<h6 class="card-title"><i class="bi bi-geo-alt"></i> Datos del viaje</h6>
							<div class="row">
								<div class="col-md-6">
									<table class="table table-sm table-borderless mb-0">
										<tbody>
											<tr>
												<td class="text-muted small" style="width: 100px;">Destino</td>
												<td class="fw-semibold">{{ venta.departamento?.departamento || '-' }}</td>
											</tr>
											<tr>
												<td class="text-muted small">Fecha inicio</td>
												<td class="fw-semibold">
													<span v-if="!editandoFechas">
														{{ formatFechaLarga(venta.fecha_inicio) }}
														<button class="btn btn-sm btn-link p-0 ms-1" @click="iniciarEdicionFechas" title="Editar fechas">
															<i class="bi bi-pencil"></i>
														</button>
													</span>
													<input v-else type="date" class="form-control form-control-sm" v-model="fechaInicioEdit">
												</td>
											</tr>
											<tr>
												<td class="text-muted small">Fecha fin</td>
												<td class="fw-semibold">
													<span v-if="!editandoFechas">{{ formatFechaLarga(venta.fecha_fin) }}</span>
													<input v-else type="date" class="form-control form-control-sm" v-model="fechaFinEdit">
												</td>
											</tr>
											<tr v-if="editandoFechas">
												<td></td>
												<td class="d-flex gap-1">
													<button class="btn btn-sm btn-success" @click="guardarFechas" title="Guardar"><i class="bi bi-check-lg"></i></button>
													<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionFechas" title="Cancelar"><i class="bi bi-x-lg"></i></button>
												</td>
											</tr>
											<tr>
												<td class="text-muted small">Hora inicio</td>
												<td class="fw-semibold">
													<span v-if="!editandoHora">
														<span v-if="venta.hora_inicio">{{ formatHora(venta.hora_inicio) }}</span>
														<small class="text-muted" v-else>Sin asignar</small>
														<button class="btn btn-sm btn-link p-0 ms-1" @click="iniciarEdicionHora" title="Editar">
															<i class="bi bi-pencil"></i>
														</button>
													</span>
													<div v-else class="d-flex align-items-start gap-1">
														<input type="time" class="form-control form-control-sm" v-model="horaEdit" style="flex:1; min-width:200px;">
														<button class="btn btn-sm btn-success" @click="guardarHora" title="Guardar"><i class="bi bi-check-lg"></i></button>
														<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionHora" title="Cancelar"><i class="bi bi-x-lg"></i></button>
													</div>
												</td>
											</tr>
											<tr>
												<td class="text-muted small">Modalidad</td>
												<td class="fw-semibold">
													<span v-if="!editandoModalidad">
														<span class="text-capitalize">{{ venta.compartido || 'compartido' }}</span>
														<button class="btn btn-sm btn-link p-0 ms-1" @click="iniciarEdicionModalidad" title="Editar">
															<i class="bi bi-pencil"></i>
														</button>
													</span>
													<div v-else class="d-flex align-items-start gap-1">
														<select class="form-select form-select-sm" v-model="modalidadEdit" style="flex:1; min-width:200px;">
															<option value="compartido">Compartido</option>
															<option value="privado">Privado</option>
														</select>
														<button class="btn btn-sm btn-success" @click="guardarModalidad" title="Guardar"><i class="bi bi-check-lg"></i></button>
														<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionModalidad" title="Cancelar"><i class="bi bi-x-lg"></i></button>
													</div>
												</td>
											</tr>
										</tbody>
									</table>
								</div>
								<div class="col-md-6">
									<table class="table table-sm table-borderless mb-0">
										<tbody>
											<tr>
												<td class="text-muted small" style="width: 100px;">Adultos</td>
												<td>{{ venta.adults || 0 }}</td>
											</tr>
											<tr>
												<td class="text-muted small">Niños</td>
												<td>{{ venta.kids || 0 }}</td>
											</tr>
											<tr>
												<td class="text-muted small">Total personas</td>
												<td>{{ venta.cuantas_personas || (venta.adults + venta.kids) || 0 }}</td>
											</tr>
											<tr v-if="venta.ciudad">
												<td class="text-muted small">Ciudad</td>
												<td>{{ venta.ciudad }}</td>
											</tr>
										</tbody>
									</table>
								</div>
							</div>
							<div class="mt-2 pt-2">
								<span class="text-muted small">Emergencias:</span>
								<span class="text-capitalize ms-1">{{ contactoEmergenciaTitular || '-' }}</span>
								<span v-if="celularEmergenciaTitular" class="ms-1">- {{ celularEmergenciaTitular }}</span>
							</div>
						</div>
					</div>
				</div>

				<div class="col-12">
					<div class="card">
						<div class="card-body">
							<h6 class="card-title"><i class="bi bi-card-checklist"></i> Datos extras</h6>
							<div class="row row-cols-3">
								<div class="col-md">
									<div class="mb-2">
										<strong class="text-muted small">Punto de Recojo</strong>
										<span v-if="!editandoPuntoRecojo">
											<span class="ms-1" v-if="venta.punto_recojo">{{ venta.punto_recojo }}</span>
											<small class="text-muted ms-1" v-else>Sin asignar</small>
											<button class="btn btn-sm btn-link p-0 ms-1" @click="iniciarEdicionPuntoRecojo" title="Editar">
												<i class="bi bi-pencil"></i>
											</button>
										</span>
										<div v-else class="d-flex align-items-start gap-1 mt-1">
											<textarea class="form-control form-control-sm" v-model="puntoRecojoEdit" rows="2" style="flex:1; min-width:200px;" placeholder="Ingrese el punto de recojo..."></textarea>
											<button class="btn btn-sm btn-success" @click="guardarPuntoRecojo" title="Guardar"><i class="bi bi-check-lg"></i></button>
											<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionPuntoRecojo" title="Cancelar"><i class="bi bi-x-lg"></i></button>
										</div>
									</div>
									<div class="mb-2">
										<strong class="text-muted small">Ruta</strong>
										<span v-if="!editandoRuta">
											<span class="ms-1" v-if="venta.ruta">{{ venta.ruta }}</span>
											<small class="text-muted ms-1" v-else>Sin asignar</small>
											<button class="btn btn-sm btn-link p-0 ms-1" @click="iniciarEdicionRuta" title="Editar">
												<i class="bi bi-pencil"></i>
											</button>
										</span>
										<div v-else class="d-flex align-items-start gap-1 mt-1">
											<textarea class="form-control form-control-sm" v-model="rutaEdit" rows="2" style="flex:1; min-width:200px;" placeholder="Ingrese la ruta..."></textarea>
											<button class="btn btn-sm btn-success" @click="guardarRuta" title="Guardar"><i class="bi bi-check-lg"></i></button>
											<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionRuta" title="Cancelar"><i class="bi bi-x-lg"></i></button>
										</div>
									</div>
								</div>
								<div class="col-md">
									<div class="mb-2">
										<strong class="text-muted small">Servicios</strong>
										<button class="btn btn-sm btn-outline-primary ms-1 rounded-circle p-0" style="width:20px;height:20px;font-size:14px;line-height:1" @click="agregarServicio" title="Agregar servicio">+</button>
										<div class="mt-1">
											<div v-for="(item, index) in venta.servicios || []" :key="'srv-'+index" class="d-flex align-items-center gap-1 mb-1">
												<span class="small">{{ item }}</span>
												<button class="btn btn-sm btn-outline-danger rounded-circle p-0" style="width:20px;height:20px;font-size:10px;line-height:1" @click="eliminarServicio(index)" title="Eliminar"><i class="bi bi-x"></i></button>
											</div>
										</div>
									</div>
								</div>
								<div class="col-md">
									<div class="mb-2">
										<strong class="text-muted small">Incluye</strong>
										<button class="btn btn-sm btn-outline-primary ms-1 rounded-circle p-0"
											style="width:20px;height:20px;font-size:14px;line-height:1" @click="agregarIncluye"
											title="Agregar">+</button>
										<div class="mt-1">
											<div v-for="(item, index) in venta.incluye || []" :key="'inc-' + index"
												class="d-flex align-items-center gap-1 mb-1">
												<span class="small">{{ item }}</span>
												<button class="btn btn-sm btn-outline-danger rounded-circle p-0"
													style="width:20px;height:20px;font-size:10px;line-height:1" @click="eliminarIncluye(index)"
													title="Eliminar"><i class="bi bi-x"></i></button>
											</div>
										</div>
									</div>
									<div class="mb-2">
										<strong class="text-muted small">No incluye</strong>
										<button class="btn btn-sm btn-outline-primary ms-1 rounded-circle p-0"
											style="width:20px;height:20px;font-size:14px;line-height:1" @click="agregarNoIncluye"
											title="Agregar">+</button>
										<div class="mt-1">
											<div v-for="(item, index) in venta.no_incluye || []" :key="'noinc-' + index"
												class="d-flex align-items-center gap-1 mb-1">
												<span class="small">{{ item }}</span>
												<button class="btn btn-sm btn-outline-danger rounded-circle p-0"
													style="width:20px;height:20px;font-size:10px;line-height:1" @click="eliminarNoIncluye(index)"
													title="Eliminar"><i class="bi bi-x"></i></button>
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>

	<!-- Servicios -->
	<div class="col-12">
		<div class="card">
			<div class="card-body">
				<h6 class="card-title"><i class="bi bi-list-check"></i> Servicios contratados</h6>
				<div v-if="venta.items && venta.items.length > 0" class="table-responsive">
					<table class="table table-bordered table-hover align-middle mb-0">
						<thead class="table-light">
							<tr>
								<th class="text-center" style="width: 40px;">N°</th>
								<th>Tipo</th>
								<th>Servicio</th>
								<th class="text-end">P. Adulto</th>
								<th class="text-end">P. Niño</th>
								<th class="text-end">Descuento</th>
								<th>Motivo descuento</th>
								<th class="text-end">Subtotal</th>
								<th class="text-center" style="width: 160px;">Acción</th>
							</tr>
						</thead>
						<tbody>
							<tr v-for="(item, index) in venta.items" :key="item.id">
								<td class="text-center text-muted">{{ index + 1 }}</td>
								<td>
									{{ getIcono(item.tipo) }} {{ capitalize(item.tipo) }}
									<button
										v-if="item.tipo === 'hospedaje'"
										class="btn btn-sm btn-link text-primary p-0 ms-1 align-baseline"
										@click="abrirOffcanvasHospedaje(item)"
										title="Asociar hospedaje"
									>
										<i class="bi bi-box-arrow-in-right"></i>
									</button>
									<span v-if="asignacionesHospedaje[item.id]" class="badge bg-success-subtle text-success-emphasis border border-success-subtle ms-1 fw-normal">
										<i class="bi bi-building"></i> {{ asignacionesHospedaje[item.id].hospedaje }}
									</span>
								</td>
								<td>{{ item.descripcion || '-' }}</td>
								<td class="text-end">S/ {{ formatPrecio(item.precio_adulto) }}</td>
								<td class="text-end">S/ {{ formatPrecio(item.precio_kids) }}</td>
								<td class="text-end">{{ item.descuento ? 'S/ ' + formatPrecio(item.descuento) : '-' }}</td>
								<td>{{ item.motivo_descuento || '-' }}</td>
								<td class="text-end fw-semibold">S/ {{ formatPrecio(item.precio) }}</td>
								<td class="text-center">
									<button class="btn btn-sm btn-success" @click="abrirModalConfirmacionServicio(item)" title="Confirmación de servicio">
										<i class="bi bi-whatsapp"></i> Conf. Servicio
									</button>
								</td>
							</tr>
						</tbody>
					</table>
				</div>
				<div v-else class="text-muted text-center py-3">
					<i class="bi bi-inbox"></i> Sin servicios registrados
				</div>
			</div>
		</div>
	</div>


	<!-- Pagos -->
				<div class="col-12">
					<div class="card">
						<div class="card-header d-flex justify-content-between align-items-center">
							<h6 class="mb-0 fw-bold"><i class="bi bi-wallet2"></i> Pagos</h6>
							<button class="btn btn-sm btn-primary" @click="abrirModalNuevoPago">
								<i class="bi bi-plus-lg"></i> Agregar pago
							</button>
						</div>
						<div class="card-body">
							<div class="row mb-3">
								<div class="col-md-4">
									<small class="text-muted">Total pagado</small>
									<p class="fw-bold fs-5 mb-0 text-success">S/ {{ formatPrecio(totalPagado) }}</p>
								</div>
								<div class="col-md-4">
									<small class="text-muted">Saldo pendiente</small>
									<p class="fw-bold fs-5 mb-0" :class="saldoPendiente > 0 ? 'text-danger' : 'text-muted'">S/ {{ formatPrecio(saldoPendiente) }}</p>
								</div>
								<div class="col-md-4">
									<small class="text-muted">Total a pagar</small>
									<p class="fw-bold fs-5 mb-0 text-primary">S/ {{ formatPrecio(totalFinal) }}</p>
								</div>
							</div>
							<div v-if="pagos.length" class="table-responsive">
								<table class="table table-bordered table-hover align-middle mb-0">
									<thead class="table-light">
										<tr>
											<th class="text-center" style="width: 40px;">N°</th>
											<th>N° Comprobante</th>
											<th>Fecha</th>
											<th class="text-end">Monto</th>
											<th>Estado</th>
											<th>Método</th>
											<th>¿Quién paga?</th>
											<th>Observaciones</th>
											<th class="text-center" style="width: 100px;">Acciones</th>
										</tr>
									</thead>
									<tbody>
										<tr v-for="(pago, index) in pagos" :key="pago.id">
											<td class="text-center text-muted">{{ index + 1 }}</td>
											<td>{{ pago.codigo_referencia || '-' }}</td>
											<td>{{ pago.fecha ? fechaLatamSimple(pago.fecha) : '-' }}</td>
											<td class="text-end fw-semibold">S/ {{ formatPrecio(pago.monto_abonado) }}</td>
											<td>
												<span class="badge border text-capitalize" :class="badgeEstadoPago(pago.estado_pago)">
													{{ pago.estado_pago || '-' }}
												</span>
											</td>
											<td>{{ capitalize(pago.metodo_pago || '-') }}</td>
											<td>{{ pago.quien_paga || '-' }}</td>
											<td>{{ pago.observaciones || '-' }}</td>
											<td class="text-center" style="white-space: nowrap;">
												<button class="btn btn-sm btn-outline-success me-1" title="Ticket" @click="abrirTicketPago(pago.id)">
													<i class="bi bi-receipt"></i>
												</button>
												<button v-if="pago.estado_pago !== 'anulado'" class="btn btn-sm btn-outline-primary me-1" title="Editar" @click="abrirModalEditarPago(pago)">
													<i class="bi bi-pencil-square"></i>
												</button>
												<button v-if="pago.estado_pago !== 'anulado'" class="btn btn-sm btn-outline-danger" title="Anular" @click="anularPago(pago)">
													<i class="bi bi-x-lg"></i>
												</button>
												<span v-else class="text-danger small">Anulado</span>
											</td>
										</tr>
									</tbody>
								</table>
							</div>
							<div v-else class="text-muted text-center py-3">
								<i class="bi bi-inbox"></i> No hay pagos registrados
							</div>
						</div>
					</div>
				</div>

				<!-- Personas -->
				<div class="col-12">
					<div class="card">
						<div class="card-header d-flex justify-content-between align-items-center">
							<h6 class="mb-0 fw-bold"><i class="bi bi-people"></i> Manifiesto de personas ({{ personas.length }} / {{ totalPersonas }}) <span class="text-danger fw-normal small">(Faltan checkin: {{ faltanCheckin }})</span></h6>
							<div class="d-flex gap-2">
								<button class="btn btn-sm btn-outline-secondary" @click="copiarLinkCheckin">
									<i class="bi bi-send"></i> Enviar link check-in
								</button>
								<button v-if="personas.length < totalPersonas" class="btn btn-sm btn-primary" @click="abrirModalNuevaPersona">
									<i class="bi bi-plus-lg"></i> Agregar persona
								</button>
							</div>
						</div>
						<div class="card-body">
							<div v-if="personas.length" class="table-responsive">
								<table class="table table-bordered table-hover align-middle mb-0">
									<thead class="table-light">
										<tr>
											<th class="text-center" style="width: 40px;">N°</th>
											<th>Nombre</th>
											<th>DNI</th>
											<th>Celular</th>
											<th>Parentesco</th>
											<th>Fecha nac.</th>
											<th>Enfermedades</th>
											<th>Alergias</th>
											<th>Pedido especial</th>
											<th v-if="tieneVuelo">Pasaporte</th>
											<th class="text-center" style="width: 100px;">Acciones</th>
										</tr>
									</thead>
									<tbody>
										<tr v-for="(persona, index) in personas" :key="persona.id">
											<td class="text-center text-muted">{{ index + 1 }}</td>
											<td>
												{{ persona.nombre }}
												<span v-if="persona.es_titular" class="badge bg-primary ms-1">Titular</span>
											</td>
											<td>{{ persona.dni || '-' }}</td>
											<td>
												<a
													v-if="linkWhatsApp(persona.celular)"
													:href="linkWhatsApp(persona.celular)"
													target="_blank"
													rel="noopener noreferrer"
													class="text-decoration-none"
												>
													<i class="bi bi-whatsapp text-success me-1"></i>{{ persona.celular }}
												</a>
												<span v-else>{{ persona.celular || '-' }}</span>
											</td>
											<td>{{ capitalize(persona.parentesco || '-') }}</td>
											<td>{{ formatFechaNacimiento(persona.fecha_nacimiento) }}</td>
											<td>
												<span v-if="persona.enfermedades === 'si'" class="text-danger">Sí</span>
												<span v-else class="text-muted">No</span>
												<span v-if="persona.enfermedades === 'si' && persona.detalle_enfermedades" class="small text-muted ms-1">({{ persona.detalle_enfermedades }})</span>
											</td>
											<td>
												<span v-if="persona.alergia === 'si'" class="text-danger">Sí</span>
												<span v-else class="text-muted">No</span>
												<span v-if="persona.alergia === 'si' && persona.detalle_alergia" class="small text-muted ms-1">({{ persona.detalle_alergia }})</span>
											</td>
											<td>{{ persona.pedido_especial || '-' }}</td>
											<td v-if="tieneVuelo">{{ persona.pasaporte || '-' }}</td>
											<td class="text-center">
												<button class="btn btn-sm btn-outline-primary me-1" title="Editar" @click="abrirModalEditarPersona(persona)">
													<i class="bi bi-pencil-square"></i>
												</button>
												<button class="btn btn-sm btn-outline-danger" title="Eliminar" @click="eliminarPersona(persona)">
													<i class="bi bi-trash"></i>
												</button>
											</td>
										</tr>
									</tbody>
								</table>
							</div>
							<div v-else class="text-muted text-center py-3">
								<i class="bi bi-inbox"></i> No hay personas registradas
							</div>
						</div>
					</div>
				</div>

				<!-- Acciones -->
				<div class="col-12 mb-4">
					<div class="d-flex justify-content-end">
						<button class="btn btn-success" @click="enviarLogistica">
							<i class="bi bi-truck"></i>
							Enviar a logística
						</button>
					</div>
				</div>

				<!-- Reclamos -->
				<div class="col-12 mb-4">
					<div class="card">
						<div class="card-body">
							<div class="d-flex justify-content-between align-items-center">
								<div>
									<h6 class="fw-bold mb-0 text-danger"><i class="bi bi-exclamation-octagon"></i> Reclamos</h6>
									<p class="text-muted small mb-0">¿Existe algún reclamo? Regístralo aquí.</p>
								</div>
								<router-link
									:to="{ name: 'NuevoReclamo', params: { id: route.params.id } }"
									class="btn btn-sm btn-outline-danger"
								>
									<i class="bi bi-plus-lg"></i> Nuevo reclamo
								</router-link>
							</div>
							<div v-if="reclamos.length === 0" class="text-muted small mt-3">
								<i class="bi bi-inbox"></i> Sin reclamos registrados.
							</div>
							<div v-else class="list-group mt-3">
								<button
									v-for="r in reclamos"
									:key="r.id"
									class="list-group-item list-group-item-action text-start"
									@click="abrirDetalleReclamo(r)"
								>
									<div class="d-flex justify-content-between align-items-center gap-2">
										<div class="fw-semibold">{{ r.descripcion_reclamo || ('Reclamo #' + r.id) }}</div>
										<span class="badge" :class="claseEstadoReclamo(r.estado)">{{ r.estado }}</span>
									</div>
									<small class="text-muted">
										{{ r.clasificacion }} · {{ formatFechaHora(r.fecha_hora_recepcion) }} · Prioridad: {{ r.prioridad }}
									</small>
								</button>
							</div>
						</div>
					</div>
				</div>
			</div>
		</template>
	</div>

	<!-- Modal Pago -->
	<div class="modal fade" id="modalPago" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
		<div class="modal-dialog modal-sm modal-dialog-scrollable">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title">{{ pagoEditando ? 'Editar pago' : 'Nuevo pago' }}</h5>
					<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
				</div>
				<div class="modal-body">
					<div class="row g-3">
						<div class="col-12">
							<label class="form-label">N° Comprobante</label>
							<input type="text" class="form-control" v-model="pagoForm.numeroComprobante" placeholder="Ej: B001-000001">
						</div>
						<div class="col-12">
							<label class="form-label">Fecha de pago <span class="text-danger">*</span></label>
							<input type="date" class="form-control" v-model="pagoForm.fechaPago" required>
						</div>
						<div class="col-12">
							<label class="form-label">Monto (S/) <span class="text-danger">*</span></label>
							<input type="number" class="form-control" v-model="pagoForm.monto" step="0.01" min="0" placeholder="0.00">
						</div>
						<div class="col-12">
							<label class="form-label">Método de pago</label>
							<select class="form-select" v-model="pagoForm.metodoPago">
								<option value="efectivo">Efectivo</option>
								<option value="yape">Yape</option>
								<option value="plin">Plin</option>
								<option value="tarjeta">Tarjeta</option>
								<option value="depósito">Depósito</option>
								<option value="POS">POS</option>
								<option value="transferencia">Transferencia</option>
							</select>
						</div>
						<div class="col-12">
							<label class="form-label">¿Quién paga?</label>
							<input type="text" class="form-control" v-model="pagoForm.quienPaga" placeholder="Ej: el cliente, un tercero, nombre...">
						</div>
						<div class="col-12 d-none">
							<label class="form-label">Estado del pago</label>
							<select class="form-select" v-model="pagoForm.estadoPago">
								<option value="pendiente">Pendiente</option>
								<option value="adelantado">Adelantado</option>
								<option value="pagado">Pagado</option>
								<option value="anulado">Anulado</option>
							</select>
						</div>
						<div class="col-12">
							<label class="form-label">Observaciones</label>
							<textarea class="form-control" rows="2" v-model="pagoForm.observaciones"></textarea>
						</div>
					</div>
				</div>
				<div class="modal-footer">
					<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
					<button type="button" class="btn btn-primary" @click="guardarPago" :disabled="guardandoPago">
						<span v-if="guardandoPago" class="spinner-border spinner-border-sm me-1"></span>
						{{ pagoEditando ? 'Actualizar' : 'Guardar' }}
					</button>
				</div>
			</div>
		</div>
	</div>

	<!-- Modal Logística -->
	<div class="modal fade" id="modalLogistica" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
		<div class="modal-dialog modal-sm modal-dialog-scrollable">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title">Enviar a logística</h5>
					<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
				</div>
				<div class="modal-body">
					<div class="row g-3">
						<div class="col-12">
							<label class="form-label">Fecha de destino del viaje</label>
							<p class="form-control-plaintext fw-semibold">{{ formatFechaSimple(logisticaForm.fecha) }}</p>
						</div>
						<div class="col-12" v-if="logisticaSalidas.length > 0">
							<label class="form-label">Elija la salida</label>
							<select class="form-select" v-model="logisticaForm.logisticaExistenteId">
								<option value="">-- Seleccione --</option>
								<option v-for="s in logisticaSalidas" :key="s.id" :value="s.id">{{ s.titulo }}</option>
							</select>
						</div>
						<div class="col-12" v-if="!logisticaForm.logisticaExistenteId">
							<label class="form-label">Nombre de la salida</label>
							<input type="text" class="form-control" :value="capitalize(logisticaForm.titulo)" @input="logisticaForm.titulo = capitalize($event.target.value)">
						</div>
					</div>
				</div>
				<div class="modal-footer">
					<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
					<button type="button" class="btn btn-primary" @click="confirmarEnvioLogistica" :disabled="guardandoEnvio">
						<span v-if="guardandoEnvio" class="spinner-border spinner-border-sm me-1"></span>
						Enviar
					</button>
				</div>
			</div>
		</div>
	</div>

	<!-- Modal Persona -->
	<div class="modal fade" id="modalPersona" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
		<div class="modal-dialog modal-sm modal-dialog-scrollable">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title">{{ personaEditando ? 'Editar persona' : 'Nueva persona' }}</h5>
					<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
				</div>
				<div class="modal-body">
					<div class="row g-3">
						<div class="col-12">
							<label class="form-label">DNI</label>
							<input type="text" class="form-control" v-model="personaForm.dni" placeholder="12345678">
						</div>
						<div class="col-12">
							<label class="form-label">Nombre <span class="text-danger">*</span></label>
							<input type="text" class="form-control" v-model="personaForm.nombre" placeholder="Nombre completo">
						</div>
						<div class="col-12">
							<label class="form-label">Celular</label>
							<input
								type="text"
								class="form-control"
								v-model="personaForm.celular"
								inputmode="numeric"
								pattern="[0-9]{9,15}"
								maxlength="15"
								autocomplete="off"
								placeholder="987654321"
							>
						</div>
						<div class="col-12">
							<label class="form-label">Fecha de nacimiento</label>
							<input type="date" class="form-control" v-model="personaForm.fecha_nacimiento">
						</div>
						<div class="col-12">
							<label class="form-label">Parentesco</label>
							<select class="form-select" v-model="personaForm.parentesco">
								<option v-for="p in parentescos" :key="p" :value="p">{{ capitalize(p) }}</option>
							</select>
						</div>
						<div class="col-12">
							<div class="d-flex justify-content-between align-items-center">
								<label class="form-label mb-0">Es titular</label>
								<div class="form-check form-switch mb-0">
									<input class="form-check-input" type="checkbox" role="switch" v-model="personaForm.es_titular" :true-value="true" :false-value="false">
								</div>
							</div>
						</div>
						<div class="col-12">
							<div class="d-flex justify-content-between align-items-center">
								<label class="form-label mb-0">¿Enfermedades?</label>
								<div class="form-check form-switch mb-0">
									<input class="form-check-input" type="checkbox" role="switch" v-model="personaForm.enfermedades" true-value="si" false-value="no">
								</div>
							</div>
						</div>
						<div class="col-12" v-if="personaForm.enfermedades === 'si'">
							<label class="form-label">Detalle enfermedades</label>
							<input type="text" class="form-control" v-model="personaForm.detalle_enfermedades" placeholder="Describa las enfermedades">
						</div>
						<template v-if="tieneVuelo">
							<div class="col-12">
								<label class="form-label">N° Pasaporte</label>
								<input type="text" class="form-control" v-model="personaForm.pasaporte">
							</div>
							<div class="col-12">
								<label class="form-label">Vencimiento pasaporte</label>
								<input type="date" class="form-control" v-model="personaForm.fecha_caducidad_pasaporte">
							</div>
							<div class="col-12">
								<label class="form-label">País de emisión</label>
								<input type="text" class="form-control" v-model="personaForm.pais_emision">
							</div>
						</template>
						<div class="col-12">
							<div class="d-flex justify-content-between align-items-center">
								<label class="form-label mb-0">¿Vacunas?</label>
								<div class="form-check form-switch mb-0">
									<input class="form-check-input" type="checkbox" role="switch" v-model="personaForm.vacunas" true-value="si" false-value="no">
								</div>
							</div>
						</div>
						<div class="col-12" v-if="personaForm.vacunas === 'si'">
							<label class="form-label">Detalle vacunas</label>
							<input type="text" class="form-control" v-model="personaForm.detalle_vacunas" placeholder="Describa las vacunas">
						</div>
						<div class="col-12">
							<label class="form-label">Observaciones</label>
							<textarea class="form-control" rows="2" v-model="personaForm.observaciones"></textarea>
						</div>
					</div>
				</div>
				<div class="modal-footer">
					<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
					<button type="button" class="btn btn-primary" @click="guardarPersona" :disabled="guardando">
						<span v-if="guardando" class="spinner-border spinner-border-sm me-1"></span>
						{{ personaEditando ? 'Actualizar' : 'Guardar' }}
					</button>
				</div>
			</div>
		</div>
	</div>

	<!-- Modal Enviar mensajes de WhatsApp -->
	<div class="modal fade" id="modalMensajesWhatsapp" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
		<div class="modal-dialog modal-lg modal-dialog-scrollable">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title"><i class="bi bi-whatsapp text-success"></i> Enviar mensaje de WhatsApp</h5>
					<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
				</div>
				<div class="modal-body">
					<div class="row g-3">
						<div class="col-md-4">
							<h6 class="fw-bold text-muted small text-uppercase mb-2">Mensajes</h6>
							<div v-if="configStore.mensajesWhatsapp.length === 0" class="text-muted small py-3">
								<i class="bi bi-inbox"></i> No hay mensajes configurados.
							</div>
							<div v-else class="d-flex flex-column gap-2">
								<button
									v-for="m in configStore.mensajesWhatsapp"
									:key="m.id"
									type="button"
									class="temporada-option text-start p-3 rounded-3 border"
									:class="{ active: mensajeWhatsappId === m.id }"
									@click="seleccionarMensajeWhatsapp(m)"
								>
									<div>
										<i class="bi bi-whatsapp text-success me-1"></i>{{ m.valor?.titulo }}
									</div>
								</button>
							</div>
						</div>
						<div class="col-md-8">
							<template v-if="mensajeWhatsappPreview">
								<div class="d-flex justify-content-between align-items-center mb-2">
									<h6 class="fw-bold mb-0">{{ mensajeWhatsappPreview.titulo }}</h6>
									
								</div>
								<div class="preview-mensaje-acciones">
									<label class="preview-destino">
										<span>Enviar a:</span>
										<input
											type="tel"
											class="form-control form-control-sm"
											v-model="telefonoWhatsappDestino"
											placeholder="Número de WhatsApp"
										/>
									</label>
									<button type="button" class="btn btn-sm btn-light shadow-sm" :disabled="!mensajeWhatsappPreview" @click="copiarMensajeWhatsappVenta">
										<i class="bi bi-clipboard"></i> Copiar
									</button>
									<button type="button" class="btn btn-sm btn-success shadow-sm" :disabled="!mensajeWhatsappPreview" @click="enviarMensajeWhatsappVenta">
										<i class="bi bi-whatsapp"></i> Enviar por WhatsApp
									</button>
								</div>
								<div class="preview-mensaje-wrap" title="Doble clic para editar el mensaje" @dblclick="iniciarEdicionMensajeWhatsapp">
									<div class="preview-mensaje" :class="{ 'preview-mensaje-editando': editandoMensajeWhatsapp }">
										<div
											class="preview-mensaje-cuerpo"
											:contenteditable="editandoMensajeWhatsapp"
											@blur="finalizarEdicionMensajeWhatsapp"
											v-html="mensajeWhatsappPreview.html"
										></div>
									</div>
								</div>
							</template>
							<div v-else class="h-100 d-flex flex-column align-items-center justify-content-center text-muted small py-5">
								<i class="bi bi-arrow-left-circle fs-3"></i>
								<p class="mt-2 mb-0">Selecciona un mensaje para ver la vista previa</p>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>

	<!-- Modal Cambiar Cliente -->
	<div class="modal fade" id="modalCambiarCliente" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
		<div class="modal-dialog modal-sm modal-dialog-scrollable">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title">Cambiar cliente</h5>
					<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
				</div>
				<div class="modal-body">
					<label class="form-label">Buscar cliente</label>
					<div class="input-group mb-2">
						<input type="text" class="form-control" v-model="terminoBusquedaCliente" placeholder="Nombre, DNI o celular..." @keyup.enter="buscarClientes">
						<button class="btn btn-primary" @click="buscarClientes" :disabled="buscandoClientes">
							<i v-if="buscandoClientes" class="bi bi-arrow-repeat spinner"></i>
							<i v-else class="bi bi-search"></i>
						</button>
					</div>
					<div v-if="resultadosClientes.length > 0" class="list-group mt-2">
						<button
							v-for="cliente in resultadosClientes"
							:key="cliente.id"
							class="list-group-item list-group-item-action text-start"
							@click="seleccionarCliente(cliente)"
						>
							<strong>{{ cliente.razon_social || [cliente.apellidos, cliente.nombres].filter(Boolean).join(' ') }}</strong>
							<br>
							<small class="text-muted">{{ cliente.dni || cliente.ruc || 'Sin DNI/RUC' }} {{ cliente.celular ? '| ' + cliente.celular : '' }}</small>
						</button>
					</div>
					<div v-else-if="sinResultadosClientes" class="alert alert-warning mt-2 py-2 small">
						<i class="bi bi-exclamation-triangle"></i> No se encontraron clientes.
					</div>
				</div>
			</div>
		</div>
	</div>

	<!-- Modal Recordatorio: seleccionar temporada -->
	<div class="modal fade" id="modalRecordatorio" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
		<div class="modal-dialog modal-lg modal-dialog-scrollable">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title">{{ modoRecordatorio === 'confirmacion' ? 'Confirmación de servicio' : 'Enviar recordatorio' }}</h5>
					<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
				</div>
				<div class="modal-body">
					<p class="text-muted small mb-3">{{ modoRecordatorio === 'confirmacion' ? 'Selecciona la temporada para incluir las recomendaciones en el mensaje de confirmación.' : 'Selecciona la temporada para incluir las recomendaciones en el mensaje de recordatorio.' }}</p>
					<div class="d-flex flex-column gap-2">
						<button
							class="temporada-option text-start p-3 rounded-3 border"
							:class="{ 'active': recordatorioTemporadaSeleccionada === -1 }"
							@click="recordatorioTemporadaSeleccionada = -1"
						>
							<div class="d-flex align-items-center gap-2">
								<i class="bi" :class="recordatorioTemporadaSeleccionada === -1 ? 'bi-check-circle-fill text-primary' : 'bi-circle'" style="font-size: 1.1rem;"></i>
								<div class="fw-semibold">Sin temporada</div>
							</div>
						</button>
						<button
							v-for="(t, index) in temporadas"
							:key="index"
							class="temporada-option text-start p-3 rounded-3 border"
							:class="{ 'active': recordatorioTemporadaSeleccionada === index }"
							@click="recordatorioTemporadaSeleccionada = index"
						>
							<div class="d-flex align-items-center gap-2">
								<i class="bi" :class="recordatorioTemporadaSeleccionada === index ? 'bi-check-circle-fill text-primary' : 'bi-circle'" style="font-size: 1.1rem;"></i>
								<div>
									<div class="fw-semibold">{{ t.valor?.titulo || 'Temporada' }}</div>
									<div class="text-muted small">{{ stripHtml(t.valor?.contenido).substring(0, 80) }}{{ stripHtml(t.valor?.contenido).length > 80 ? '...' : '' }}</div>
								</div>
							</div>
						</button>
					</div>
				</div>
				<div class="modal-footer">
					<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
					<button type="button" class="btn btn-primary" @click="confirmarRecordatorio">Continuar</button>
				</div>
			</div>
		</div>
	</div>

	<!-- Modal Recordatorio: opciones de envío -->
	<div class="modal fade" id="modalRecordatorioOpciones" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
		<div class="modal-dialog modal-sm modal-dialog-centered">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title">{{ modoRecordatorio === 'confirmacion' ? 'Confirmación de servicio' : 'Enviar recordatorio' }}</h5>
					<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
				</div>
				<div class="modal-body">
					<p class="text-muted small mb-3">¿Cómo deseas enviar {{ modoRecordatorio === 'confirmacion' ? 'la confirmación' : 'el recordatorio' }}?</p>
					<div class="d-flex flex-column gap-2">
						<button class="btn btn-success" @click="enviarRecordatorioWhatsApp" :disabled="!venta?.cliente?.celular">
							<i class="bi bi-whatsapp"></i> Enviar por WhatsApp Web
						</button>
						<button class="btn btn-outline-primary" @click="copiarRecordatorio">
							<i class="bi bi-clipboard"></i> Copiar al portapapeles
						</button>
					</div>
					<p v-if="!venta?.cliente?.celular" class="text-muted small mt-2 mb-0">
						<i class="bi bi-info-circle"></i> El cliente no tiene celular registrado, solo puedes copiar el mensaje.
					</p>
				</div>
			</div>
		</div>
	</div>

	<!-- Offcanvas Asociar hospedaje -->
	<OffcanvasAsociarHospedaje
		ref="offcanvasHospedajeRef"
		:departamento-id="venta?.departamento_id ?? venta?.departamento?.id"
		:persistir="true"
		@seleccionado="alSeleccionarHospedaje"
	/>

	<!-- Offcanvas Detalle Reclamo -->
	<div class="offcanvas offcanvas-end" tabindex="-1" id="offcanvasReclamo" aria-labelledby="offcanvasReclamoLabel" style="--bs-offcanvas-width: 560px;">
		<div class="offcanvas-header">
			<h5 class="offcanvas-title" id="offcanvasReclamoLabel">Reclamo</h5>
			<button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
		</div>
		<div class="offcanvas-body" v-if="reclamoSeleccionado">
			<div class="mb-3">
				<div class="reclamo-label">Descripción</div>
				<div class="fw-semibold">{{ reclamoSeleccionado.descripcion_reclamo || '-' }}</div>
			</div>

			<div class="small">
				<div class="reclamo-item"><span class="reclamo-label">Fecha y hora de recepción</span><span class="text-end">{{ formatFechaHora(reclamoSeleccionado.fecha_hora_recepcion) }}</span></div>
				<div class="reclamo-item"><span class="reclamo-label">Fecha límite</span><span class="text-end">{{ fechaLatamSimple(reclamoSeleccionado.fecha_limite) }}</span></div>
				<div class="reclamo-item"><span class="reclamo-label">Canal de recepción</span><span class="text-end">{{ reclamoSeleccionado.canal_recepcion }}</span></div>
				<div class="reclamo-item"><span class="reclamo-label">Origen</span><span class="text-end">{{ reclamoSeleccionado.origen }}</span></div>
				<template v-if="reclamoSeleccionado.es_titular">
					<div class="reclamo-item"><span class="reclamo-label">Reclamante (titular)</span><span class="text-end">{{ titularVenta?.nombre || '-' }}</span></div>
					<div class="reclamo-item"><span class="reclamo-label">Documento</span><span class="text-end">{{ titularVenta?.dni || '-' }}</span></div>
					<div class="reclamo-item"><span class="reclamo-label">Teléfono</span><span class="text-end">{{ titularVenta?.celular || '-' }}</span></div>
				</template>
				<template v-else>
					<div class="reclamo-item"><span class="reclamo-label">Reclamante</span><span class="text-end">{{ reclamoSeleccionado.nombre_completo || '-' }}</span></div>
					<div class="reclamo-item"><span class="reclamo-label">Documento</span><span class="text-end">{{ reclamoSeleccionado.tipo_documento }} {{ reclamoSeleccionado.numero_documento || '' }}</span></div>
					<div class="reclamo-item"><span class="reclamo-label">Email</span><span class="text-end">{{ reclamoSeleccionado.email || '-' }}</span></div>
					<div class="reclamo-item"><span class="reclamo-label">Teléfono</span><span class="text-end">{{ reclamoSeleccionado.telefono || '-' }}</span></div>
					<div class="reclamo-item"><span class="reclamo-label">Dirección</span><span class="text-end">{{ reclamoSeleccionado.direccion || '-' }}</span></div>
				</template>
				<div class="reclamo-item"><span class="reclamo-label">Involucrados</span><span class="text-end">{{ reclamoSeleccionado.involucrados || '-' }}</span></div>
				<div class="reclamo-item"><span class="reclamo-label">Clasificación</span><span class="text-end">{{ reclamoSeleccionado.clasificacion }}</span></div>
				<div class="reclamo-item"><span class="reclamo-label">Prioridad</span><span class="text-end">{{ reclamoSeleccionado.prioridad }}</span></div>
				<div class="reclamo-item"><span class="reclamo-label">Monto reclamado</span><span class="text-end">{{ formatMoneda(reclamoSeleccionado.monto_reclamado) }}</span></div>
				<div class="reclamo-item"><span class="reclamo-label">Detalle del reclamo</span><span class="text-end">{{ reclamoSeleccionado.detalle_reclamo || '-' }}</span></div>
				<div class="reclamo-item"><span class="reclamo-label">Pedido concreto</span><span class="text-end">{{ reclamoSeleccionado.pedido_concreto || '-' }}</span></div>
				<div class="reclamo-item"><span class="reclamo-label">Registrado por</span><span class="text-end">{{ reclamoSeleccionado.registrado_por?.nombre || '-' }}</span></div>
				<div class="reclamo-item"><span class="reclamo-label">Fecha de cierre</span><span class="text-end">{{ reclamoSeleccionado.fecha_cierre ? formatFechaHora(reclamoSeleccionado.fecha_cierre) : '-' }}</span></div>
			</div>

			<div v-if="reclamoSeleccionado.adjuntos?.length" class="mt-3">
				<div class="reclamo-label mb-1">Adjuntos</div>
				<div class="d-flex flex-wrap gap-2">
					<a v-for="(adj, i) in reclamoSeleccionado.adjuntos" :key="adj" :href="urlAdjunto(adj)" target="_blank" rel="noopener" class="badge bg-light text-dark border"><i class="bi" :class="iconoAdjunto(adj)"></i> Archivo {{ i + 1 }}</a>
				</div>
			</div>

			<hr>
			<h6 class="fw-bold">Bitácora</h6>
			<div class="mb-2" v-if="!mostrandoNuevaGestion">
				<button class="btn btn-sm btn-success" @click="mostrandoNuevaGestion = true">
					<i class="bi bi-plus-lg"></i> Nueva gestión
				</button>
			</div>

			<div v-if="mostrandoNuevaGestion" class="border rounded p-2 small mb-3">
				<div class="fw-semibold mb-2">Nueva gestión</div>
				<div class="row g-2">
					<div class="col-6">
						<label class="form-label small">Fecha y hora de acción</label>
						<input type="datetime-local" class="form-control form-control-sm" v-model="bitacoraForm.fecha_hora_accion">
					</div>
					<div class="col-6">
						<label class="form-label small">Tipo de acción</label>
						<select class="form-select form-select-sm" v-model="bitacoraForm.tipo_accion">
							<option v-for="t in tiposAccion" :key="t" :value="t">{{ t }}</option>
						</select>
					</div>
					<div class="col-12">
						<label class="form-label small">Descripción de la gestión</label>
						<textarea class="form-control form-control-sm" rows="2" v-model="bitacoraForm.descripcion"></textarea>
					</div>
					<div class="col-6">
						<label class="form-label small">Próxima acción pendiente</label>
						<input type="text" class="form-control form-control-sm" v-model="bitacoraForm.proxima_accion">
					</div>
					<div class="col-6">
						<label class="form-label small">Fecha próxima acción</label>
						<input type="date" class="form-control form-control-sm" v-model="bitacoraForm.proxima_accion_fecha">
					</div>
					<div class="col-12">
						<label class="form-label small">Adjuntar archivos</label>
						<input type="file" class="form-control form-control-sm" multiple @change="subirAdjuntosBitacora" :disabled="subiendoBitacora">
						<small v-if="subiendoBitacora" class="text-muted">Subiendo...</small>
						<div v-if="bitacoraForm.adjuntos.length" class="d-flex flex-wrap gap-1 mt-2">
							<span v-for="(adj, i) in bitacoraForm.adjuntos" :key="adj" class="badge bg-light text-dark border">
								<i class="bi" :class="iconoAdjunto(adj)"></i>
								<a :href="urlAdjunto(adj)" target="_blank" rel="noopener" class="text-decoration-none ms-1">Archivo {{ i + 1 }}</a>
								<button type="button" class="btn btn-sm btn-link text-danger p-0 ms-1" @click="quitarAdjuntoBitacora(i)"><i class="bi bi-x"></i></button>
							</span>
						</div>
					</div>
					<div class="col-12 d-flex justify-content-end gap-2">
						<button class="btn btn-sm btn-outline-secondary" @click="cancelarNuevaGestion">Cancelar</button>
						<button class="btn btn-sm btn-success" :disabled="guardandoBitacora" @click="guardarBitacora">
							<span v-if="guardandoBitacora" class="spinner-border spinner-border-sm me-1" role="status"></span>
							<i v-else class="bi bi-plus-lg"></i> Agregar a bitácora
						</button>
					</div>
				</div>
			</div>

			<div v-if="reclamoSeleccionado.bitacora?.length" class="mb-3">
				<div v-for="b in reclamoSeleccionado.bitacora" :key="b.id" class="border rounded p-2 mb-2 small">
					<div class="d-flex justify-content-between">
						<span class="fw-semibold">{{ b.tipo_accion }}</span>
						<span class="text-muted">{{ formatFechaHora(b.fecha_hora_accion) }}</span>
					</div>
					<div class="mt-1">{{ b.descripcion }}</div>
					<div class="text-muted">Responsable: {{ b.usuario?.nombre || '-' }}</div>
					<div v-if="b.proxima_accion" class="text-muted">
						Próxima acción: {{ b.proxima_accion }}<template v-if="b.proxima_accion_fecha"> ({{ fechaLatamSimple(b.proxima_accion_fecha) }})</template>
					</div>
					<div v-if="b.adjuntos?.length" class="mt-1 d-flex flex-wrap gap-1">
						<a v-for="(adj, i) in b.adjuntos" :key="adj" :href="urlAdjunto(adj)" target="_blank" rel="noopener" class="badge bg-light text-dark border"><i class="bi" :class="iconoAdjunto(adj)"></i> Archivo {{ i + 1 }}</a>
					</div>
				</div>
			</div>
			<div v-else class="text-muted small mb-3">Sin gestiones registradas.</div>

			<hr>
			<h6 class="fw-bold">Gestión y estado</h6>
			<template v-if="!editandoGestion">
				<div class="small">
					<div class="reclamo-item"><span class="reclamo-label">Estado</span><span class="text-end">{{ reclamoSeleccionado.estado }}</span></div>
					<div class="reclamo-item"><span class="reclamo-label">Funcionario asignado</span><span class="text-end">{{ reclamoSeleccionado.funcionario_asignado || '-' }}</span></div>
					<div class="reclamo-item"><span class="reclamo-label">Observaciones internas</span><span class="text-end">{{ reclamoSeleccionado.observaciones_internas || '-' }}</span></div>
					<div class="reclamo-item"><span class="reclamo-label">Fecha de cierre</span><span class="text-end">{{ reclamoSeleccionado.fecha_cierre ? formatFechaHora(reclamoSeleccionado.fecha_cierre) : '-' }}</span></div>
				</div>
				<div class="text-end mt-2">
					<button class="btn btn-sm btn-outline-primary" @click="editandoGestion = true">
						<i class="bi bi-pencil"></i> Actualizar campos
					</button>
				</div>
			</template>
			<template v-else>
				<div class="row g-2 small">
					<div class="col-6">
						<label class="form-label small">Estado</label>
						<select class="form-select form-select-sm" v-model="gestion.estado">
							<option v-for="e in estadosReclamo" :key="e" :value="e">{{ e }}</option>
						</select>
					</div>
					<div class="col-6">
						<label class="form-label small">Funcionario asignado</label>
						<input type="text" class="form-control form-control-sm" v-model="gestion.funcionario_asignado" @blur="gestion.funcionario_asignado = capitalizeFirst(gestion.funcionario_asignado.trim())">
					</div>
					<div class="col-12">
						<label class="form-label small">Observaciones internas</label>
						<textarea class="form-control form-control-sm" rows="2" v-model="gestion.observaciones_internas"></textarea>
					</div>
					<div class="col-6">
						<label class="form-label small">Fecha de cierre</label>
						<input type="datetime-local" class="form-control form-control-sm" v-model="gestion.fecha_cierre">
					</div>
					<div class="col-12">
						<label class="form-label small">Adjuntar archivos</label>
						<input type="file" class="form-control form-control-sm" multiple @change="subirAdjuntosGestion" :disabled="subiendoGestion">
						<small v-if="subiendoGestion" class="text-muted">Subiendo...</small>
						<div v-if="gestion.adjuntos.length" class="d-flex flex-wrap gap-1 mt-2">
							<span v-for="(adj, i) in gestion.adjuntos" :key="adj" class="badge bg-light text-dark border">
								<i class="bi" :class="iconoAdjunto(adj)"></i>
								<a :href="urlAdjunto(adj)" target="_blank" rel="noopener" class="text-decoration-none ms-1">Archivo {{ i + 1 }}</a>
								<button type="button" class="btn btn-sm btn-link text-danger p-0 ms-1" @click="quitarAdjuntoGestion(i)"><i class="bi bi-x"></i></button>
							</span>
						</div>
					</div>
					<div class="col-12 d-flex justify-content-end gap-2">
						<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionGestion">Cancelar</button>
						<button class="btn btn-sm btn-primary" :disabled="guardandoGestion" @click="guardarGestion">
							<span v-if="guardandoGestion" class="spinner-border spinner-border-sm me-1" role="status"></span>
							<i v-else class="bi bi-save"></i> Guardar gestión
						</button>
					</div>
				</div>
			</template>
		</div>
	</div>
</template>

<style scoped>
.reclamo-label {
	color: #6c757d;
	font-weight: 600;
	font-size: 0.82rem;
}

.reclamo-item {
	display: flex;
	justify-content: space-between;
	align-items: flex-start;
	gap: 1rem;
	padding: 0.35rem 0;
	border-bottom: 1px solid #f1f3f5;
}

.reclamo-item:last-child {
	border-bottom: 0;
}

/* ── Lista y vista previa de mensajes WhatsApp ── */
.temporada-option {
	border: 2px solid #e9ecef !important;
	background: #fff;
	cursor: pointer;
	transition: all 0.2s ease;
}

.temporada-option:hover {
	border-color: #93c5fd !important;
	background: #f8faff;
}

.temporada-option.active {
	border-color: #0d6efd !important;
	background: #eef4ff;
}

.preview-mensaje-wrap {
	position: relative;
	padding-left: 9px;
}

.preview-mensaje-acciones {
	display: flex;
	align-items: center;
	gap: 0.5rem;
	margin-bottom: 0.6rem;
}

.preview-destino {
	display: flex;
	align-items: center;
	gap: 0.4rem;
	margin-right: auto;
	font-size: 0.85rem;
	color: #495057;
	white-space: nowrap;
}

.preview-destino input {
	width: 12rem;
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

.preview-mensaje::before {
	content: '';
	position: absolute;
	top: 0;
	left: -8px;
	width: 10px;
	height: 14px;
	background: #dcf8c6;
	clip-path: polygon(100% 0, 100% 100%, 0 0);
}

.preview-mensaje-cuerpo {
	max-height: 420px;
	overflow: auto;
	white-space: pre-wrap;
}

.preview-mensaje-editando {
	outline: 2px solid #0d6efd;
	outline-offset: 2px;
}

.preview-mensaje-editando .preview-mensaje-cuerpo {
	cursor: text;
}

.preview-mensaje :deep(a) {
	color: #0b6bcb;
}
</style>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import api from '@/services/axios';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useVentasStore } from '@/stores/ventaStore';
import { usePagosStore } from '@/stores/pagoStore';
import { useLogisticaStore } from '@/stores/logisticaStore';
import { useCajaStore } from '@/stores/cajaStore';
import { useClienteStore } from '@/stores/clienteStore';
import { normalizarCelular, celularParaEditar, esCelularValido } from '@/composables/celular';
import { normalizarCorreo, esCorreoValido } from '@/composables/correo';
import { useProveedoresStore } from '@/stores/proveedorStore';
import { useConfiguracionStore } from '@/stores/configuracionStore';
import { useFormat } from '@/composables/formatos';
import Swal from 'sweetalert2';
import { Modal, Offcanvas } from 'bootstrap';
import OffcanvasAsociarHospedaje from '@/components/OffcanvasAsociarHospedaje.vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const ventaStore = useVentasStore();
const pagosStore = usePagosStore();
const logisticaStore = useLogisticaStore();
const cajaStore = useCajaStore();
const clienteStore = useClienteStore();
const proveedorStore = useProveedoresStore();
const configStore = useConfiguracionStore();
const { encodeForUrl, formatMoneda, fechaLatamSimple, formatDate, capitalize, capitalizeFirst } = useFormat();

const venta = ref(null);

// ── Asociar hospedaje (offcanvas derecho) ──
const offcanvasHospedajeRef = ref(null);
const asignacionesHospedaje = ref({});

const abrirOffcanvasHospedaje = (item) => {
	offcanvasHospedajeRef.value?.abrir(item);
};

const cargarAsignacionesHospedaje = () => {
	const mapa = {};
	for (const item of venta.value?.items || []) {
		if (item.tipo === 'hospedaje' && item.detalle?.hospedaje) {
			mapa[item.id] = item.detalle.hospedaje;
		}
	}
	asignacionesHospedaje.value = mapa;
};

const alSeleccionarHospedaje = ({ item, hospedaje, registro }) => {
	if (!item?.id) return;
	if (registro) item.detalle = registro;
	if (hospedaje) asignacionesHospedaje.value[item.id] = hospedaje;
};
const cargando = ref(true);
const error = ref('');

const personas = ref([]);
const modalInstance = ref(null);
const personaEditando = ref(null);
const guardando = ref(false);

const personaForm = ref({
	dni: '',
	nombre: '',
	celular: '',
	fecha_nacimiento: '',
	parentesco: 'acompañante',
	es_titular: false,
	enfermedades: 'no',
	detalle_enfermedades: '',
	pasaporte: '',
	fecha_caducidad_pasaporte: '',
	pais_emision: '',
	vacunas: 'no',
	detalle_vacunas: '',
	observaciones: '',
});

const parentescos = [
	'titular', 'acompañante', 'alumno', 'amistad', 'empleado', 'esposo/a',
	'hermano/a', 'hijo', 'jefe', 'madre', 'padre', 'pareja', 'tio/a', 'tutor/a'
];

const getIcono = (tipo) => {
	const iconos = {
		web: '🌐',
		tour: '🧳',
		hospedaje: '🏨',
		vuelo: '✈️',
		restaurante: '🍽️',
		transporte: '🚌',
	};
	return iconos[tipo] || '📦';
};

const formatPrecio = (val) => {
	if (val === null || val === undefined || val === '') return '0.00';
	const num = Number(val);
	return isNaN(num) ? '0.00' : num.toFixed(2);
};

const parseLocalDate = (fecha) => {
	if (!fecha) return null;
	const [y, m, d] = fecha.slice(0, 10).split('-');
	return new Date(Number(y), Number(m) - 1, Number(d));
};

const formatFecha = (fecha) => {
	if (!fecha) return '-';
	const d = parseLocalDate(fecha);
	if (!d) return '-';
	return d.toLocaleDateString('es-PE', { year: 'numeric', month: 'long', day: 'numeric' });
};

const formatFechaLarga = (fecha) => {
	if (!fecha) return '-';
	const d = parseLocalDate(fecha);
	if (!d) return '-';
	return d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
};

const formatFechaSimple = (fecha) => {
	if (!fecha) return '-';
	const d = parseLocalDate(fecha);
	if (!d) return '-';
	return d.toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
};

const formatHora = (hora) => {
	if (!hora) return '';
	const [h, m] = hora.split(':').map(Number);
	if (isNaN(h) || isNaN(m)) return hora;
	const periodo = h >= 12 ? 'p.m.' : 'a.m.';
	const h12 = h % 12 || 12;
	return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${periodo}`;
};


const calcularEdad = (fecha) => {
	if (!fecha) return null;
	const d = new Date(fecha.slice(0, 10));
	if (isNaN(d.getTime())) return null;
	const hoy = new Date();
	let edad = hoy.getFullYear() - d.getFullYear();
	const mes = hoy.getMonth() - d.getMonth();
	if (mes < 0 || (mes === 0 && hoy.getDate() < d.getDate())) edad--;
	return edad;
};

const formatFechaNacimiento = (fecha) => {
	if (!fecha) return '-';
	const d = new Date(fecha.slice(0, 10));
	if (isNaN(d.getTime())) return fecha;
	const dia = String(d.getDate()).padStart(2, '0');
	const mes = String(d.getMonth() + 1).padStart(2, '0');
	const anio = d.getFullYear();
	const edad = calcularEdad(fecha);
	return `${dia}/${mes}/${anio} (${edad} años)`;
};

const formatFechaDestino = (fecha) => {
	if (!fecha) return '-';
	const d = new Date(fecha);
	return d.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

// Enlace de WhatsApp: si el número tiene 9 dígitos se asume Perú y se antepone 51.
const linkWhatsApp = (celular) => {
	const digitos = String(celular ?? '').replace(/\D/g, '');
	if (!digitos) return null;
	return `https://wa.me/${digitos.length === 9 ? `51${digitos}` : digitos}`;
};

const stripHtml = (html) => {
	if (!html) return '';
	const tmp = document.createElement('div');
	tmp.innerHTML = html;
	return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
};

const temporadas = computed(() => configStore.temporadas);
const servicioConfirmacion = ref(null);
const modoRecordatorio = ref('recordatorio'); // 'recordatorio' | 'confirmacion'

const abrirModalConfirmacionServicio = (item) => {
	servicioConfirmacion.value = item;
	modoRecordatorio.value = 'confirmacion';
	// Recordar la temporada guardada anteriormente en la venta
	const guardada = venta.value?.temporada_id;
	const idx = temporadas.value.findIndex(t => Number(t.id) === Number(guardada));
	recordatorioTemporadaSeleccionada.value = idx >= 0 ? idx : -1;
	if (!modalRecordatorioInstance) {
		modalRecordatorioInstance = new Modal(document.getElementById('modalRecordatorio'));
	}
	modalRecordatorioInstance.show();
};

const clienteNombre = computed(() => {
	if (!venta.value?.cliente) return '-';
	const c = venta.value.cliente;
	return c.razon_social || (c.apellidos + ' ' + c.nombres) || '-';
});

const ventaIdFormateado = computed(() => {
	const num = Number(route.params.id);
	return 'GEA-' + String(num).padStart(3, '0');
});

const estadoBadgeColor = computed(() => {
	const e = (venta.value?.estado || '').toLowerCase();
	if (e === 'anulado') return 'danger';
	if (e === 'activo' || e === 'confirmado') return 'success';
	return 'secondary';
});

const tieneVuelo = computed(() => {
	return venta.value?.items?.some(item => (item.tipo || '').toLowerCase() === 'vuelo') ?? false;
});

const totalFinal = computed(() => {
	if (!venta.value) return 0;
	return Number(venta.value.precio || 0);
});

const totalPersonas = computed(() => {
	if (!venta.value) return 0;
	return Number(venta.value.cuantas_personas || (venta.value.adults + venta.value.kids) || 0);
});

const faltanCheckin = computed(() => {
	return Math.max(0, totalPersonas.value - personas.value.length);
});

const celularEmergenciaTitular = computed(() => {
	const titular = personas.value.find(p => p.es_titular);
	return titular?.celular_emergencia || '';
});

const contactoEmergenciaTitular = computed(() => {
	const titular = personas.value.find(p => p.es_titular);
	return titular?.contacto_emergencia || '';
});

const pagos = ref([]);
const modalPagoInstance = ref(null);
const pagoEditando = ref(null);
const guardandoPago = ref(false);

const pagoForm = ref({
	numeroComprobante: '',
	fechaPago: new Date().toISOString().slice(0, 10),
	monto: '',
	metodoPago: 'efectivo',
	observaciones: '',
	estadoPago: 'pendiente',
	quienPaga: '',
});

const modalLogisticaInstance = ref(null);
const logisticaSalidas = ref([]);
const guardandoEnvio = ref(false);
const logisticaForm = ref({
	fecha: '',
	titulo: '',
	logisticaExistenteId: '',
});

watch(() => logisticaForm.value.fecha, async (nuevaFecha) => {
	if (nuevaFecha) {
		try {
			const salidas = await logisticaStore.listarPorFecha(nuevaFecha);
			logisticaSalidas.value = salidas;
			if (salidas.length === 0) {
				logisticaForm.value.logisticaExistenteId = '';
			}
		} catch {}
	}
});

// Sync parentesco ↔ es_titular
watch(() => personaForm.value.parentesco, (nuevo) => {
	personaForm.value.es_titular = (nuevo === 'titular');
});

watch(() => personaForm.value.es_titular, (esTitular) => {
	personaForm.value.parentesco = esTitular ? 'titular' : 'acompañante';
});

const resetLogisticaForm = () => {
	const firstItem = venta.value?.items?.[0];
	const tituloDefault = firstItem ? `${capitalize(firstItem.tipo)} - ${firstItem.descripcion}` : '';
	logisticaForm.value = {
		fecha: venta.value?.fecha_inicio?.slice(0, 10) || new Date().toISOString().slice(0, 10),
		titulo: tituloDefault,
		logisticaExistenteId: '',
	};
};

const totalPagado = computed(() => {
	return pagos.value
		.filter(p => p.estado_pago !== 'anulado')
		.reduce((sum, p) => sum + Number(p.monto_abonado || 0), 0);
});

const saldoPendiente = computed(() => {
	return Math.max(0, totalFinal.value - totalPagado.value);
});

const apiBaseUrl = import.meta.env.MODE === 'production'
	? 'https://apipanel2.grupoeuroandino.com/api'
	: 'http://127.0.0.1:8000/api';

const abrirTicketPago = (pagoId) => {
	const encoded = encodeForUrl({ idVenta: Number(route.params.id), pago: pagoId });
	window.open(`${apiBaseUrl}/ticket-pdf/${encoded}`, '_blank');
};

const badgeEstadoPago = (estado) => {
	const map = {
		pagado: 'border-success text-success',
		adelantado: 'border-info text-info',
		pendiente: 'border-warning text-warning',
		anulado: 'border-danger text-danger',
	};
	return map[estado?.toLowerCase()] || 'border-secondary text-secondary';
};

const cargarPagos = async () => {
	try {
		const res = await api.get(`/ventas/${route.params.id}/pagos`);
		pagos.value = res.data;
	} catch (err) {
		console.error('Error al cargar pagos:', err);
	}
};

const resetPagoForm = () => {
	pagoForm.value = {
		numeroComprobante: '',
		fechaPago: new Date().toISOString().slice(0, 10),
		monto: '',
		metodoPago: 'efectivo',
		observaciones: '',
		estadoPago: 'pendiente',
		quienPaga: '',
	};
};

const cajaAbierta = ref(null);

const abrirModalNuevoPago = async () => {
	cajaAbierta.value = await cajaStore.obtenerCajaAbierta();
	if (!cajaAbierta.value) {
		Swal.fire({
			title: 'No hay caja abierta',
			html: 'No Hay ninguna caja abierta. <a href="/caja" target="_blank">Ir a aperturar caja</a>',
			icon: 'warning',
		});
		return;
	}
	pagoEditando.value = null;
	resetPagoForm();
	if (!modalPagoInstance.value) {
		const el = document.getElementById('modalPago');
		modalPagoInstance.value = new Modal(el);
	}
	modalPagoInstance.value.show();
};

const abrirModalEditarPago = (pago) => {
	pagoEditando.value = pago;
	pagoForm.value = {
		numeroComprobante: pago.codigo_referencia || '',
		fechaPago: pago.fecha ? new Date(pago.fecha).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
		monto: pago.monto_abonado ?? '',
		metodoPago: pago.metodo_pago || 'efectivo',
		observaciones: pago.observaciones || '',
		estadoPago: pago.estado_pago || 'pendiente',
		quienPaga: pago.quien_paga || '',
	};
	if (!modalPagoInstance.value) {
		const el = document.getElementById('modalPago');
		modalPagoInstance.value = new Modal(el);
	}
	modalPagoInstance.value.show();
};

const guardarPago = async () => {
	if (!pagoForm.value.monto || Number(pagoForm.value.monto) <= 0) {
		Swal.fire('Validación', 'El monto debe ser mayor a 0', 'warning');
		return;
	}
	guardandoPago.value = true;
	try {
		const nuevoTotalPagado = totalPagado.value + Number(pagoForm.value.monto);
		const estadoPagoCalculado = nuevoTotalPagado >= totalFinal.value ? 'pagado' : 'adelantado';
		const nuevoSaldoPendiente = Math.max(0, totalFinal.value - nuevoTotalPagado);
		const payload = {
			fecha: pagoForm.value.fechaPago,
			monto_abonado: Number(pagoForm.value.monto),
			metodo_pago: pagoForm.value.metodoPago,
			estado_pago: estadoPagoCalculado,
			codigo_referencia: pagoForm.value.numeroComprobante || null,
			observaciones: pagoForm.value.observaciones || null,
			concepto: venta.value?.items?.[0]?.descripcion || 'Pago de venta',
			saldo_pendiente: nuevoSaldoPendiente,
			quien_paga: pagoForm.value.quienPaga || null,
		};
		let pagoCreado;
		if (pagoEditando.value) {
			pagoCreado = await pagosStore.actualizar(route.params.id, pagoEditando.value.id, payload);
		} else {
			pagoCreado = await pagosStore.guardar(route.params.id, payload);
			const firstItem = venta.value?.items?.[0];
			await api.post('/caja_detalles', {
				caja_id: cajaAbierta.value?.id,
				tipo: 'ingreso',
				categoria: 'venta',
				monto: Number(pagoForm.value.monto),
				concepto: `${estadoPagoCalculado === 'pagado' ? 'Pago' : 'Adelanto'} de ${firstItem?.tipo || ''} ${firstItem?.descripcion || ''}`.trim(),
				fecha: pagoForm.value.fechaPago,
				comprobante_pago: 'interno',
				venta_id: Number(route.params.id),
				observaciones: '',
				proveedor_id: 1,
				metodo_pago: pagoForm.value.metodoPago,
				estado_pago: estadoPagoCalculado,
			});
		}
		venta.value = ventaStore.ventaActual;
		modalPagoInstance.value?.hide();
		await cargarPagos();
		Swal.fire({
			title: 'Éxito',
			text: pagoEditando.value ? 'Pago actualizado' : 'Pago registrado',
			icon: 'success',
			showCancelButton: true,
			confirmButtonText: 'Ver ticket interno',
			cancelButtonText: 'Cerrar',
		}).then(result => {
			if (result.isConfirmed) {
				abrirTicketPago(pagoCreado.id);
			}
		});
	} catch (err) {
		console.error('Error al guardar pago:', err);
		Swal.fire('Error', 'No se pudo guardar el pago', 'error');
	} finally {
		guardandoPago.value = false;
	}
};

const anularPago = async (pago) => {
	const result = await Swal.fire({
		title: '¿Anular pago?',
		text: `Se anulará el pago de S/ ${formatPrecio(pago.monto_abonado)}`,
		icon: 'warning',
		showCancelButton: true,
		confirmButtonText: 'Sí, anular',
		cancelButtonText: 'Cancelar',
		confirmButtonColor: '#d33',
	});
	if (!result.isConfirmed) return;
	try {
		await pagosStore.eliminar(route.params.id, pago.id);
		venta.value = ventaStore.ventaActual;
		await cargarPagos();
		Swal.fire('Anulado', 'Pago anulado', 'success');
	} catch (err) {
		console.error('Error al anular pago:', err);
		Swal.fire('Error', 'No se pudo anular el pago', 'error');
	}
};

const cargarPersonas = async () => {
	try {
		const res = await api.get('/personas', { params: { venta_id: route.params.id } });
		// Titular primero, luego el resto por id ascendente.
		personas.value = [...res.data].sort((a, b) => {
			const titularA = a.es_titular ? 0 : 1;
			const titularB = b.es_titular ? 0 : 1;
			if (titularA !== titularB) return titularA - titularB;
			return Number(a.id) - Number(b.id);
		});
	} catch (err) {
		console.error('Error al cargar personas:', err);
	}
};

// ── Reclamos ─────────────────────────────────────────────────
const reclamos = ref([]);
const reclamoSeleccionado = ref(null);
let offcanvasReclamoInstance = null;

const estadosReclamo = ['Recibido', 'En análisis', 'En negociación', 'Resuelto', 'Cerrado sin solución', 'Derivado legal'];
const tiposAccion = ['Llamada', 'Email', 'Reunión', 'Negociación', 'Compensación otorgada'];

const titularVenta = computed(() => personas.value.find((p) => p.es_titular) || null);

const gestion = ref({ estado: 'Recibido', funcionario_asignado: '', observaciones_internas: '', fecha_cierre: '', adjuntos: [] });
const bitacoraForm = ref({ fecha_hora_accion: '', tipo_accion: 'Llamada', descripcion: '', proxima_accion: '', proxima_accion_fecha: '', adjuntos: [] });
const guardandoGestion = ref(false);
const guardandoBitacora = ref(false);
const subiendoGestion = ref(false);
const subiendoBitacora = ref(false);
const editandoGestion = ref(false);
const mostrandoNuevaGestion = ref(false);

const baseArchivos = import.meta.env.MODE === 'production'
	? 'https://apipanel2.grupoeuroandino.com'
	: 'http://127.0.0.1:8000';

const urlAdjunto = (path) => {
	if (!path) return '';
	if (path.startsWith('http')) return path;
	return `${baseArchivos}/${path}`;
};

const LIMITE_MB = 5;

const excedeLimite = (archivos) => archivos.some((a) => a.size > LIMITE_MB * 1024 * 1024);

const iconoAdjunto = (path) => {
	const ext = (path || '').split('.').pop().toLowerCase();
	if (ext === 'pdf') return 'bi-file-earmark-pdf';
	if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) return 'bi-file-earmark-image';
	if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'bi-file-earmark-zip';
	return 'bi-file-earmark';
};

const quitarAdjuntoGestion = (index) => {
	gestion.value.adjuntos.splice(index, 1);
};

const quitarAdjuntoBitacora = (index) => {
	bitacoraForm.value.adjuntos.splice(index, 1);
};

const ahoraLocal = () => {
	const d = new Date();
	const off = d.getTimezoneOffset();
	return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
};

const formatFechaHora = (valor) => (valor ? formatDate(valor, 'DD/MM/YYYY hh:mm a') : '-');

const claseEstadoReclamo = (estado) => {
	const map = {
		'Recibido': 'bg-secondary',
		'En análisis': 'bg-info text-dark',
		'En negociación': 'bg-warning text-dark',
		'Resuelto': 'bg-success',
		'Cerrado sin solución': 'bg-dark',
		'Derivado legal': 'bg-danger',
	};
	return map[estado] || 'bg-secondary';
};

const cargarReclamos = async () => {
	try {
		const res = await api.get(`/ventas/${route.params.id}/reclamos`);
		reclamos.value = res.data;
	} catch (err) {
		console.error('Error al cargar reclamos:', err);
		reclamos.value = [];
	}
};

const cargarGestionDesdeReclamo = () => {
	const r = reclamoSeleccionado.value;
	gestion.value = {
		estado: r?.estado || 'Recibido',
		funcionario_asignado: r?.funcionario_asignado || '',
		observaciones_internas: r?.observaciones_internas || '',
		fecha_cierre: r?.fecha_cierre ? String(r.fecha_cierre).slice(0, 16) : '',
		adjuntos: [...(r?.adjuntos || [])],
	};
};

const resetBitacoraForm = () => {
	bitacoraForm.value = {
		fecha_hora_accion: ahoraLocal(),
		tipo_accion: 'Llamada',
		descripcion: '',
		proxima_accion: '',
		proxima_accion_fecha: '',
		adjuntos: [],
	};
};

const actualizarReclamoEnLista = (reclamo) => {
	const idx = reclamos.value.findIndex((r) => r.id === reclamo.id);
	if (idx >= 0) reclamos.value.splice(idx, 1, reclamo);
};

const abrirDetalleReclamo = async (reclamo) => {
	reclamoSeleccionado.value = { ...reclamo, adjuntos: [...(reclamo.adjuntos || [])] };
	editandoGestion.value = false;
	mostrandoNuevaGestion.value = false;
	cargarGestionDesdeReclamo();
	resetBitacoraForm();

	if (!offcanvasReclamoInstance) {
		offcanvasReclamoInstance = new Offcanvas(document.getElementById('offcanvasReclamo'));
	}
	offcanvasReclamoInstance.show();

	try {
		const { data } = await api.get(`/reclamos/${reclamo.id}`);
		reclamoSeleccionado.value = data;
		if (!editandoGestion.value) cargarGestionDesdeReclamo();
		actualizarReclamoEnLista(data);
	} catch (err) {
		console.error('Error al cargar el detalle del reclamo:', err);
	}
};

const cancelarEdicionGestion = () => {
	cargarGestionDesdeReclamo();
	editandoGestion.value = false;
};

const cancelarNuevaGestion = () => {
	resetBitacoraForm();
	mostrandoNuevaGestion.value = false;
};

const guardarGestion = async () => {
	if (!reclamoSeleccionado.value || guardandoGestion.value) return;
	guardandoGestion.value = true;
	try {
		const { data } = await api.put(`/reclamos/${reclamoSeleccionado.value.id}`, gestion.value);
		reclamoSeleccionado.value = data;
		cargarGestionDesdeReclamo();
		editandoGestion.value = false;
		actualizarReclamoEnLista(data);
		Swal.fire({ icon: 'success', title: 'Gestión actualizada', timer: 1500, showConfirmButton: false });
	} catch (err) {
		console.error('Error al guardar gestión:', err);
		Swal.fire('Error', 'No se pudo guardar la gestión', 'error');
	} finally {
		guardandoGestion.value = false;
	}
};

const subirAdjuntosGestion = async (e) => {
	const archivos = Array.from(e.target.files || []);
	if (!archivos.length) return;
	if (excedeLimite(archivos)) {
		e.target.value = '';
		Swal.fire('Archivo muy grande', 'El archivo no puede ser superior a 5MB', 'warning');
		return;
	}
	const formData = new FormData();
	archivos.forEach((a) => formData.append('archivos[]', a));
	subiendoGestion.value = true;
	try {
		const { data } = await api.post('/reclamos/adjuntos', formData);
		gestion.value.adjuntos.push(...(data.archivos || []));
	} catch (err) {
		console.error('Error al subir adjuntos:', err);
		const msg = err.response?.data?.message || 'No se pudieron subir los archivos';
		Swal.fire('Error', msg, 'error');
	} finally {
		subiendoGestion.value = false;
		e.target.value = '';
	}
};

const subirAdjuntosBitacora = async (e) => {
	const archivos = Array.from(e.target.files || []);
	if (!archivos.length) return;
	if (excedeLimite(archivos)) {
		e.target.value = '';
		Swal.fire('Archivo muy grande', 'El archivo no puede ser superior a 5MB', 'warning');
		return;
	}
	const formData = new FormData();
	archivos.forEach((a) => formData.append('archivos[]', a));
	subiendoBitacora.value = true;
	try {
		const { data } = await api.post('/reclamos/adjuntos', formData);
		bitacoraForm.value.adjuntos.push(...(data.archivos || []));
	} catch (err) {
		console.error('Error al subir adjuntos:', err);
		const msg = err.response?.data?.message || 'No se pudieron subir los archivos';
		Swal.fire('Error', msg, 'error');
	} finally {
		subiendoBitacora.value = false;
		e.target.value = '';
	}
};

const guardarBitacora = async () => {
	if (!reclamoSeleccionado.value || guardandoBitacora.value) return;
	if (!bitacoraForm.value.descripcion.trim()) {
		Swal.fire('Falta la descripción', 'Describe la gestión realizada', 'warning');
		return;
	}
	guardandoBitacora.value = true;
	try {
		const { data } = await api.post(`/reclamos/${reclamoSeleccionado.value.id}/bitacora`, bitacoraForm.value);
		reclamoSeleccionado.value.bitacora = [data, ...(reclamoSeleccionado.value.bitacora || [])];
		resetBitacoraForm();
		mostrandoNuevaGestion.value = false;
		Swal.fire({ icon: 'success', title: 'Gestión agregada', timer: 1500, showConfirmButton: false });
	} catch (err) {
		console.error('Error al guardar bitácora:', err);
		Swal.fire('Error', 'No se pudo agregar la gestión', 'error');
	} finally {
		guardandoBitacora.value = false;
	}
};

const resetForm = () => {
	personaForm.value = {
		dni: '',
		nombre: '',
		celular: '',
		fecha_nacimiento: '',
		parentesco: 'acompañante',
		es_titular: false,
		enfermedades: 'no',
		detalle_enfermedades: '',
		pasaporte: '',
		fecha_caducidad_pasaporte: '',
		pais_emision: '',
		vacunas: 'no',
		detalle_vacunas: '',
		observaciones: '',
	};
};

const abrirModalNuevaPersona = () => {
	personaEditando.value = null;
	resetForm();
	personaForm.value.es_titular = personas.value.length === 0;
	if (!modalInstance.value) {
		const el = document.getElementById('modalPersona');
		modalInstance.value = new Modal(el);
	}
	modalInstance.value.show();
};

const abrirModalEditarPersona = (persona) => {
	personaEditando.value = persona;
	personaForm.value = {
		dni: persona.dni || '',
		nombre: persona.nombre || '',
		celular: persona.celular || '',
		fecha_nacimiento: persona.fecha_nacimiento || '',
		parentesco: persona.parentesco || 'acompañante',
		es_titular: Boolean(persona.es_titular),
		enfermedades: persona.enfermedades || 'no',
		detalle_enfermedades: persona.detalle_enfermedades || '',
		pasaporte: persona.pasaporte || '',
		fecha_caducidad_pasaporte: persona.fecha_caducidad_pasaporte || '',
		pais_emision: persona.pais_emision || '',
		vacunas: persona.vacunas || 'no',
		detalle_vacunas: persona.detalle_vacunas || '',
		observaciones: persona.observaciones || '',
	};
	if (!modalInstance.value) {
		const el = document.getElementById('modalPersona');
		modalInstance.value = new Modal(el);
	}
	modalInstance.value.show();
};

const guardarPersona = async () => {
	if (!personaForm.value.nombre.trim()) {
		Swal.fire('Validación', 'El nombre es obligatorio', 'warning');
		return;
	}
	const celularPersona = String(personaForm.value.celular ?? '').trim();
	if (!esCelularValido(celularPersona)) {
		Swal.fire('Validación', 'El celular debe tener entre 9 y 15 dígitos', 'warning');
		return;
	}
	guardando.value = true;
	try {
		const payload = {
			...personaForm.value,
			celular: normalizarCelular(celularPersona),
			venta_id: Number(route.params.id),
		};
		if (personaEditando.value) {
			await api.put(`/personas/${personaEditando.value.id}`, payload);
		} else {
			await api.post('/personas', payload);
		}
		modalInstance.value?.hide();
		await cargarPersonas();
		Swal.fire({ title: 'Éxito', text: personaEditando.value ? 'Persona actualizada' : 'Persona agregada', icon: 'success', timer: 3000, timerProgressBar: true, showConfirmButton: false });
	} catch (err) {
		console.error('Error al guardar persona:', err);
		Swal.fire('Error', 'No se pudo guardar la persona', 'error');
	} finally {
		guardando.value = false;
	}
};

const eliminarPersona = async (persona) => {
	const result = await Swal.fire({
		title: '¿Eliminar persona?',
		text: `Se eliminará a "${persona.nombre}"`,
		icon: 'warning',
		showCancelButton: true,
		confirmButtonText: 'Sí, eliminar',
		cancelButtonText: 'Cancelar',
		confirmButtonColor: '#d33',
	});
	if (!result.isConfirmed) return;
	try {
		await api.delete(`/personas/${persona.id}`);
		await cargarPersonas();
		Swal.fire('Eliminado', 'Persona eliminada', 'success');
	} catch (err) {
		console.error('Error al eliminar persona:', err);
		Swal.fire('Error', 'No se pudo eliminar la persona', 'error');
	}
};

// ── Cambiar cliente ──
const terminoBusquedaCliente = ref('');
const resultadosClientes = ref([]);
const sinResultadosClientes = ref(false);
const buscandoClientes = ref(false);
let modalCambiarClienteInstance = null;

const abrirModalCambiarCliente = () => {
	terminoBusquedaCliente.value = '';
	resultadosClientes.value = [];
	sinResultadosClientes.value = false;
	if (!modalCambiarClienteInstance) {
		modalCambiarClienteInstance = new Modal(document.getElementById('modalCambiarCliente'));
	}
	modalCambiarClienteInstance.show();
};

// ── Edición inline de celular y nacionalidad del cliente ──
const editandoCliente = ref(false);
const guardandoCliente = ref(false);
const clienteEdit = ref({ celular: '', correo: '', nacionalidad: 'peruano' });
// Cliente genérico/sin identificar: nunca debe editarse.
const esClienteGenerico = computed(() => Number(venta.value?.cliente?.id) === 1);

const iniciarEdicionCliente = () => {
	// El cliente genérico (id 1) no se puede editar.
	if (esClienteGenerico.value) {
		Swal.fire('No permitido', 'El cliente genérico no se puede editar', 'info');
		return;
	}
	clienteEdit.value = {
		celular: celularParaEditar(venta.value?.cliente?.celular),
		correo: venta.value?.cliente?.correo || '',
		nacionalidad: venta.value?.cliente?.nacionalidad || 'peruano',
	};
	editandoCliente.value = true;
};

const cancelarEdicionCliente = () => {
	editandoCliente.value = false;
};

const guardarEdicionCliente = async () => {
	const celular = String(clienteEdit.value.celular ?? '').trim();
	if (!esCelularValido(celular)) {
		Swal.fire('Validación', 'El celular debe tener entre 9 y 15 dígitos', 'warning');
		return;
	}
	const correo = String(clienteEdit.value.correo ?? '').trim();
	if (!esCorreoValido(correo)) {
		Swal.fire('Validación', 'Ingresa un correo válido', 'warning');
		return;
	}
	const cliente = venta.value?.cliente;
	if (!cliente?.id) return;
	if (esClienteGenerico.value) {
		Swal.fire('No permitido', 'El cliente genérico no se puede editar', 'info');
		return;
	}

	guardandoCliente.value = true;
	try {
		const actualizado = await clienteStore.actualizarCliente({
			...cliente,
			celular: normalizarCelular(celular),
			correo: normalizarCorreo(correo),
			nacionalidad: clienteEdit.value.nacionalidad,
		});

		// ventas.nacionalidad usa enum peruana/extranjera: se mantiene sincronizado con el cliente.
		const nacionalidadVenta = clienteEdit.value.nacionalidad === 'extranjero' ? 'extranjera' : 'peruana';
		await ventaStore.actualizar(route.params.id, { venta: { nacionalidad: nacionalidadVenta } });

		venta.value.cliente = { ...cliente, ...actualizado };
		venta.value.nacionalidad = nacionalidadVenta;
		editandoCliente.value = false;
		Swal.fire({ title: 'Cliente actualizado', icon: 'success', timer: 3000, showConfirmButton: false });
	} catch (err) {
		console.error('Error al actualizar el cliente:', err);
		Swal.fire('Error', 'No se pudo actualizar el cliente', 'error');
	} finally {
		guardandoCliente.value = false;
	}
};

const buscarClientes = async () => {
	const termino = terminoBusquedaCliente.value.trim();
	if (!termino) return;
	buscandoClientes.value = true;
	sinResultadosClientes.value = false;
	resultadosClientes.value = [];
	try {
		await clienteStore.buscarClientes(termino);
		resultadosClientes.value = clienteStore.clientes;
		sinResultadosClientes.value = resultadosClientes.value.length === 0;
	} catch (err) {
		console.error('Error al buscar clientes:', err);
		sinResultadosClientes.value = true;
	} finally {
		buscandoClientes.value = false;
	}
};

const seleccionarCliente = async (cliente) => {
	try {
		await ventaStore.actualizar(route.params.id, { venta: { cliente_id: cliente.id } });
		venta.value.cliente = cliente;
		await cargarPersonas();
		modalCambiarClienteInstance?.hide();
		Swal.fire({ title: 'Cliente actualizado', icon: 'success', timer: 3000, showConfirmButton: false });
	} catch (err) {
		console.error('Error al cambiar cliente:', err);
		Swal.fire('Error', 'No se pudo cambiar el cliente', 'error');
	}
};

// ── Edición de Punto de Recojo, Ruta, Servicios, Incluye, No incluye ──
const editandoPuntoRecojo = ref(false);
const puntoRecojoEdit = ref('');

const iniciarEdicionPuntoRecojo = () => {
	puntoRecojoEdit.value = venta.value?.punto_recojo || '';
	editandoPuntoRecojo.value = true;
};

const guardarPuntoRecojo = async () => {
	try {
		await ventaStore.actualizar(route.params.id, { venta: { punto_recojo: puntoRecojoEdit.value } });
		venta.value.punto_recojo = puntoRecojoEdit.value;
		editandoPuntoRecojo.value = false;
	} catch (err) {
		console.error('Error al guardar punto de recojo:', err);
		Swal.fire('Error', 'No se pudo guardar el punto de recojo', 'error');
	}
};

const cancelarEdicionPuntoRecojo = () => {
	editandoPuntoRecojo.value = false;
};

const editandoRuta = ref(false);
const rutaEdit = ref('');

const iniciarEdicionRuta = () => {
	rutaEdit.value = venta.value?.ruta || '';
	editandoRuta.value = true;
};

const guardarRuta = async () => {
	try {
		await ventaStore.actualizar(route.params.id, { venta: { ruta: rutaEdit.value } });
		venta.value.ruta = rutaEdit.value;
		editandoRuta.value = false;
	} catch (err) {
		console.error('Error al guardar ruta:', err);
		Swal.fire('Error', 'No se pudo guardar la ruta', 'error');
	}
};

const cancelarEdicionRuta = () => {
	editandoRuta.value = false;
};

// ── Edición de hora de inicio ──
const editandoHora = ref(false);
const horaEdit = ref('');

const iniciarEdicionHora = () => {
	horaEdit.value = venta.value?.hora_inicio || '';
	editandoHora.value = true;
};

const guardarHora = async () => {
	try {
		await ventaStore.actualizar(route.params.id, { venta: { hora_inicio: horaEdit.value || null } });
		venta.value.hora_inicio = horaEdit.value || null;
		editandoHora.value = false;
	} catch (err) {
		console.error('Error al guardar hora de inicio:', err);
		Swal.fire('Error', 'No se pudo guardar la hora de inicio', 'error');
	}
};

const cancelarEdicionHora = () => {
	editandoHora.value = false;
};

// ── Edición de fechas de inicio y fin ──
const editandoFechas = ref(false);
const fechaInicioEdit = ref('');
const fechaFinEdit = ref('');

const iniciarEdicionFechas = () => {
	fechaInicioEdit.value = venta.value?.fecha_inicio?.slice(0, 10) || '';
	fechaFinEdit.value = venta.value?.fecha_fin?.slice(0, 10) || '';
	editandoFechas.value = true;
};

const guardarFechas = async () => {
	try {
		await ventaStore.actualizar(route.params.id, {
			venta: {
				fecha_inicio: fechaInicioEdit.value || null,
				fecha_fin: fechaFinEdit.value || null,
			}
		});
		venta.value.fecha_inicio = fechaInicioEdit.value || null;
		venta.value.fecha_fin = fechaFinEdit.value || null;
		editandoFechas.value = false;
	} catch (err) {
		console.error('Error al guardar fechas:', err);
		Swal.fire('Error', 'No se pudieron guardar las fechas', 'error');
	}
};

const cancelarEdicionFechas = () => {
	editandoFechas.value = false;
};

// Si la fecha fin queda antes que la fecha inicio, se iguala al mismo día
watch(() => fechaInicioEdit.value, (nueva) => {
	if (nueva && fechaFinEdit.value && fechaFinEdit.value < nueva) {
		fechaFinEdit.value = nueva;
	}
});

// ── Edición de modalidad (compartido/privado) ──
const editandoModalidad = ref(false);
const modalidadEdit = ref('compartido');

const iniciarEdicionModalidad = () => {
	modalidadEdit.value = venta.value?.compartido || 'compartido';
	editandoModalidad.value = true;
};

const guardarModalidad = async () => {
	try {
		await ventaStore.actualizar(route.params.id, { venta: { compartido: modalidadEdit.value } });
		venta.value.compartido = modalidadEdit.value;
		editandoModalidad.value = false;
		Swal.fire({ title: 'Modalidad actualizada', icon: 'success', timer: 3000, showConfirmButton: false });
	} catch (err) {
		console.error('Error al cambiar modalidad:', err);
		Swal.fire('Error', 'No se pudo actualizar la modalidad', 'error');
	}
};

const cancelarEdicionModalidad = () => {
	editandoModalidad.value = false;
};

// ── Vendedor ──
const vendedoresLista = ref([]);

const esAdmin = computed(() => {
	return authStore.user?.perfil === 'administrador';
});

const vendedorActualNombre = computed(() => {
	const id = venta.value?.vendedor_id;
	if (!id) return 'Sin asignar';
	const found = vendedoresLista.value.find(v => Number(v.id) === Number(id));
	if (found) return found.razon_social || found.nombre;
	return venta.value?.vendedor?.razon_social || venta.value?.vendedor?.nombre || `Vendedor ${id}`;
});

// Los vendedores son proveedores con categoría 'vendedor'
const cargarVendedores = async () => {
	try {
		const res = await proveedorStore.listar({ categoria: 'vendedor' });
		vendedoresLista.value = Array.isArray(res) ? res : [];
	} catch (err) {
		console.error('Error al cargar vendedores:', err);
	}
};

const cambiarVendedor = async (valor) => {
	// '' → null (ningún vendedor)
	const nuevoId = valor === '' || valor === null ? null : Number(valor);
	try {
		await ventaStore.actualizar(route.params.id, { venta: { vendedor_id: nuevoId } });
		venta.value.vendedor_id = nuevoId;
		Swal.fire({ title: nuevoId ? 'Vendedor actualizado' : 'Vendedor asignado: ninguno', icon: 'success', timer: 3000, showConfirmButton: false });
	} catch (err) {
		console.error('Error al cambiar vendedor:', err);
		Swal.fire('Error', 'No se pudo actualizar el vendedor', 'error');
	}
};

const guardarArrays = async (campo, valor) => {
	try {
		await ventaStore.actualizar(route.params.id, { venta: { [campo]: valor } });
		venta.value[campo] = [...valor];
	} catch (err) {
		console.error(`Error al guardar ${campo}:`, err);
		Swal.fire('Error', `No se pudo guardar ${campo}`, 'error');
	}
};

const agregarServicio = async () => {
	const { value: val } = await Swal.fire({
		title: 'Agregar servicio',
		input: 'text',
		inputPlaceholder: 'Nombre del servicio...',
		showCancelButton: true,
		confirmButtonText: 'Agregar',
		cancelButtonText: 'Cancelar',
	});
	if (!val || !val.trim()) return;
	const arr = [...(venta.value.servicios || [])];
	arr.push(val.trim());
	guardarArrays('servicios', arr);
};

const eliminarServicio = (index) => {
	const arr = [...(venta.value.servicios || [])];
	arr.splice(index, 1);
	guardarArrays('servicios', arr);
};

const agregarIncluye = async () => {
	const { value: val } = await Swal.fire({
		title: 'Agregar incluido',
		input: 'text',
		inputPlaceholder: 'Qué incluye...',
		showCancelButton: true,
		confirmButtonText: 'Agregar',
		cancelButtonText: 'Cancelar',
	});
	if (!val || !val.trim()) return;
	const arr = [...(venta.value.incluye || [])];
	arr.push(val.trim());
	guardarArrays('incluye', arr);
};

const eliminarIncluye = (index) => {
	const arr = [...(venta.value.incluye || [])];
	arr.splice(index, 1);
	guardarArrays('incluye', arr);
};

const agregarNoIncluye = async () => {
	const { value: val } = await Swal.fire({
		title: 'Agregar no incluido',
		input: 'text',
		inputPlaceholder: 'Qué no incluye...',
		showCancelButton: true,
		confirmButtonText: 'Agregar',
		cancelButtonText: 'Cancelar',
	});
	if (!val || !val.trim()) return;
	const arr = [...(venta.value.no_incluye || [])];
	arr.push(val.trim());
	guardarArrays('no_incluye', arr);
};

const eliminarNoIncluye = (index) => {
	const arr = [...(venta.value.no_incluye || [])];
	arr.splice(index, 1);
	guardarArrays('no_incluye', arr);
};

onMounted(async () => {
	try {
		await configStore.cargarTemporadas();
		if (esAdmin.value) {
			await cargarVendedores();
		}
		const data = await ventaStore.obtenerPorId(route.params.id);
		venta.value = data;
		cargarAsignacionesHospedaje();
		await Promise.all([cargarPersonas(), cargarPagos(), cargarReclamos()]);
	} catch (err) {
		console.error('Error al cargar venta:', err);
		error.value = 'No se pudo cargar la venta. Verifica que exista o intente nuevamente.';
	} finally {
		cargando.value = false;
	}
});

const enviarLogistica = async () => {
	resetLogisticaForm();
	if (!modalLogisticaInstance.value) {
		const el = document.getElementById('modalLogistica');
		modalLogisticaInstance.value = new Modal(el);
	}
	try {
		const salidas = await logisticaStore.listarPorFecha(logisticaForm.value.fecha);
		logisticaSalidas.value = salidas;
	} catch {}
	modalLogisticaInstance.value.show();
};

const confirmarEnvioLogistica = async () => {
	guardandoEnvio.value = true;
	try {
		let logisticaId = logisticaForm.value.logisticaExistenteId;
		if (!logisticaId) {
			const nueva = await logisticaStore.guardar({
				fecha: logisticaForm.value.fecha,
				titulo: logisticaForm.value.titulo,
				estado: 'pendiente',
				destino: venta.value?.departamento?.departamento || null,
				usuario_id: authStore.user?.id || null,
				venta_id: Number(route.params.id),
			});
			logisticaId = nueva.id;
		} else {
			await logisticaStore.vincularVenta(logisticaId, Number(route.params.id));
		}
		const data = await ventaStore.actualizar(route.params.id, { nivel: 2 });
		venta.value = data;
		modalLogisticaInstance.value?.hide();
		window.location.href = '/logistica';
	} catch (err) {
		console.error('Error al enviar a logística:', err);
		Swal.fire('Error', 'No se pudo enviar a logística', 'error');
	} finally {
		guardandoEnvio.value = false;
	}
};


// ── Enviar mensajes WhatsApp con las variables de venta ──
const modalMensajesWhatsappInstance = ref(null);
const mensajeWhatsappId = ref(null);
const editandoMensajeWhatsapp = ref(false);
const mensajeWhatsappEditado = ref(null);
const telefonoWhatsappDestino = ref('');

const mensajeWhatsappSeleccionado = computed(() =>
	configStore.mensajesWhatsapp.find((m) => m.id === mensajeWhatsappId.value) || null
);

const linkCheckinVenta = computed(() => {
	const parametro = encodeForUrl({ id: route.params.id });
	const baseUrl = import.meta.env.MODE === 'production' ? 'https://panel.grupoeuroandino.com/' : 'http://localhost:5173/';
	return baseUrl + 'recopilacion-datos.html?p=' + parametro;
});

const valoresWhatsappVenta = computed(() => {
	const v = venta.value || {};
	const items = v.items || [];
	const servicios = items.map((i) => i.descripcion).filter(Boolean);

	// Nombre del viajero: solo sus nombres, sin apellidos.
	const nombre = String(v.cliente?.nombres || v.cliente?.razon_social || '').trim() || '-';
	// Nombre del servicio: título de la venta; si no existe, lista de servicios.
	const nombreServicio = String(v.titulo || '').trim() || servicios.join(', ') || '-';

	// Duración: fecha_fin - fecha_inicio; si no hay fecha_fin, 1 día.
	let dias = 1;
	if (v.fecha_inicio && v.fecha_fin) {
		const d1 = parseLocalDate(v.fecha_inicio);
		const d2 = parseLocalDate(v.fecha_fin);
		if (d1 && d2) {
			dias = Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
		}
	}

	const personas = Number(v.adults || 0) + Number(v.kids || 0) || totalPersonas.value || 0;
	const incluye = (v.incluye || []).filter(Boolean).join(', ') || 'No especificado';
	const adelanto = pagos.value
		.filter((p) => p.estado_pago?.toLowerCase() === 'adelantado')
		.reduce((sum, p) => sum + Number(p.monto_abonado || 0), 0);

	return {
		'{nombre}': nombre,
		'{pago_total}': formatPrecio(totalFinal.value),
		'{adelanto}': formatPrecio(adelanto),
		'{pendiente}': formatPrecio(saldoPendiente.value),
		'{codigo_tour}': String(Number(route.params.id) || ''),
		'{nombre_servicio}': nombreServicio,
		'{duracion}': `${dias} día${dias === 1 ? '' : 's'}`,
		'{fecha_viaje}': formatFecha(v.fecha_inicio),
		'{totalPersonas}': String(personas),
		'{punto_partida}': v.punto_recojo || 'Por confirmar',
		'{url_checkin}': linkCheckinVenta.value,
		'{incluye}': incluye,
	};
});

// Reemplazo en una sola pasada para no confundir {nombre} con {nombre_servicio}.
const reemplazarVariablesWhatsappVenta = (texto) => {
	const valores = valoresWhatsappVenta.value;
	return String(texto ?? '').replace(/\{([a-zA-Z_]+)\}/g, (token) =>
		Object.prototype.hasOwnProperty.call(valores, token) ? valores[token] : token
	);
};

const htmlATextoWhatsapp = (html) => {
	if (!html) return '';
	const contenedor = document.createElement('div');
	contenedor.innerHTML = String(html)
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<\/(p|div|li|h[1-6])>/gi, '\n');
	return (contenedor.textContent || '')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
};

const mensajeWhatsappPreview = computed(() => {
	const m = mensajeWhatsappSeleccionado.value;
	if (!m) return null;
	const contenido = mensajeWhatsappEditado.value ?? reemplazarVariablesWhatsappVenta(m?.valor?.contenido || '');
	return {
		titulo: m?.valor?.titulo || 'Mensaje',
		html: contenido,
		texto: htmlATextoWhatsapp(contenido),
	};
});

const abrirModalMensajesWhatsapp = () => {
	if (!modalMensajesWhatsappInstance.value) {
		modalMensajesWhatsappInstance.value = new Modal(document.getElementById('modalMensajesWhatsapp'));
	}
	if (!mensajeWhatsappId.value && configStore.mensajesWhatsapp.length) {
		mensajeWhatsappId.value = configStore.mensajesWhatsapp[0].id;
	}
	// Copia del celular del titular; editable para enviar a otro número.
	const titular = personas.value.find((p) => p.es_titular);
	telefonoWhatsappDestino.value = titular?.celular || venta.value?.cliente?.celular || '';
	modalMensajesWhatsappInstance.value.show();
};

const seleccionarMensajeWhatsapp = (m) => {
	mensajeWhatsappId.value = m.id;
	mensajeWhatsappEditado.value = null;
	editandoMensajeWhatsapp.value = false;
};

// Edición temporal de la vista previa (doble clic). No se guarda en la BD.
const iniciarEdicionMensajeWhatsapp = () => {
	if (!mensajeWhatsappPreview.value) return;
	editandoMensajeWhatsapp.value = true;
};

const finalizarEdicionMensajeWhatsapp = (event) => {
	if (!editandoMensajeWhatsapp.value) return;
	mensajeWhatsappEditado.value = event?.target?.innerHTML ?? mensajeWhatsappPreview.value?.html ?? '';
	editandoMensajeWhatsapp.value = false;
};

const enviarMensajeWhatsappVenta = () => {
	const texto = mensajeWhatsappPreview.value?.texto;
	if (!texto) return;
	const digitos = String(telefonoWhatsappDestino.value ?? '').replace(/\D/g, '');
	const telefono = digitos ? (digitos.length === 9 ? `51${digitos}` : digitos) : '';
	const url = telefono
		? `https://api.whatsapp.com/send?phone=${telefono}&text=${encodeURIComponent(texto)}`
		: `https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`;
	window.open(url, '_blank');
};

const copiarMensajeWhatsappVenta = async () => {
	const texto = mensajeWhatsappPreview.value?.texto;
	if (!texto) return;
	try {
		await navigator.clipboard.writeText(texto);
	} catch {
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

const copiarLinkCheckin = () => {
	const parametro = encodeForUrl({ id: route.params.id });
	const baseUrl = import.meta.env.MODE === 'production' ? 'https://panel.grupoeuroandino.com/' : 'http://localhost:5173/';
	const url = baseUrl + 'recopilacion-datos.html?p=' + parametro;
	navigator.clipboard.writeText(url);

	const celularCliente = venta.value?.cliente?.celular;

	Swal.fire({
		title: 'Link copiado',
		text: 'Link copiado al portapapeles',
		icon: 'success',
		timer: 3000,
		timerProgressBar: true,
		showDenyButton: !!celularCliente,
		showCancelButton: true,
		confirmButtonText: 'Abrir link',
		denyButtonText: '💬 Enviar por WhatsApp',
		denyButtonColor: '#25D366',
		cancelButtonText: 'Cerrar',
	}).then(result => {
		if (result.isConfirmed) {
			window.open(url, '_blank');
		} else if (result.isDenied && celularCliente) {
			const mensaje = `Le envío mi pdf ${url}`;
			const codificado = encodeURIComponent(mensaje);
			const wame = `https://wa.me/${celularCliente}?text=${codificado}`;
			window.open(wame, '_blank');
		}
	});
};

// ── Enviar recordatorio / confirmación ──
const recordatorioTemporadaSeleccionada = ref(-1);
let modalRecordatorioInstance = null;
let modalRecordatorioOpcionesInstance = null;

const confirmarRecordatorio = async () => {
	const temporadaId = recordatorioTemporadaSeleccionada.value === -1
		? null
		: temporadas.value[recordatorioTemporadaSeleccionada.value]?.id || null;
	try {
		await ventaStore.actualizar(route.params.id, { venta: { temporada_id: temporadaId } });
		venta.value.temporada_id = temporadaId;
	} catch (err) {
		console.error('Error al guardar temporada:', err);
	}
	modalRecordatorioInstance?.hide();
	if (!modalRecordatorioOpcionesInstance) {
		modalRecordatorioOpcionesInstance = new Modal(document.getElementById('modalRecordatorioOpciones'));
	}
	modalRecordatorioOpcionesInstance.show();
};

const textoRecordatorio = computed(() => {
	const temporada = recordatorioTemporadaSeleccionada.value === -1
		? null
		: temporadas.value[recordatorioTemporadaSeleccionada.value];

	const recomendaciones = temporada?.valor?.contenido
		? stripHtml(temporada.valor.contenido)
		: '• Usar ropa cómoda y abrigada.\n• Mantener hidratación durante todo el recorrido.\n• Llevar protector solar y agua.\n• Llegar con 10 a 15 minutos de anticipación.';

	const nombre = clienteNombre.value || 'Viajero';
	const servicio = modoRecordatorio.value === 'confirmacion'
		? (servicioConfirmacion.value?.descripcion || 'Servicio')
		: (venta.value?.items?.[0]?.descripcion || 'Tour');
	const puntoRecojo = venta.value?.punto_recojo || 'Por confirmar';

	return `¡Hola ${nombre}! 👋 Te saluda el equipo de Grupo Euro Andino. 🇵🇪 Queremos que mañana tengas un excelente día. ☀️ 

Le escribimos para re-confirmar su reserva para el tour: ${servicio} 🚐 para el día de mañana. 

📍 Punto de encuentro: ${puntoRecojo}
⏰ Hora de recojo: 10:30 a. m .
Favor de presentarse de 10 a 15 minutos antes. 

🎒 Recomendaciones para tu viaje: 
${recomendaciones}

Cualquier consulta estamos para ayudarles. ¡Nos vemos mañana! 😊✨`;
});

const enviarRecordatorioWhatsApp = () => {
	const cliente = venta.value?.cliente;
	if (!cliente?.celular) {
		Swal.fire('Aviso', 'El cliente no tiene celular registrado', 'warning');
		return;
	}
	const telefono = String(cliente.celular).replace(/\D/g, '').replace(/^51/, '');
	const wame = `https://api.whatsapp.com/send?phone=51${telefono}&text=${encodeURIComponent(textoRecordatorio.value)}`;
	modalRecordatorioOpcionesInstance?.hide();
	window.open(wame, '_blank');
};

const copiarRecordatorio = () => {
	navigator.clipboard.writeText(textoRecordatorio.value);
	modalRecordatorioOpcionesInstance?.hide();
	Swal.fire({ title: 'Copiado', text: 'Mensaje copiado al portapapeles', icon: 'success', timer: 3000, showConfirmButton: false });
};
</script>
