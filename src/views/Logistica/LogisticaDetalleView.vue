<template>
	<div class="container-fluid">
		<nav aria-label="breadcrumb">
			<ol class="breadcrumb">
				<li class="breadcrumb-item"><a href="/"><i class="bi bi-house"></i></a></li>
				<li class="breadcrumb-item"><router-link to="/logistica">Logística</router-link></li>
				<li class="breadcrumb-item active" v-if="logistica"> {{ logistica.titulo }}</li>
			</ol>
		</nav>

		<div v-if="cargando" class="text-center py-5">
			<div class="spinner-border text-primary" role="status">
				<span class="visually-hidden">Cargando...</span>
			</div>
		</div>

		<div v-else-if="logistica">
			<div class="card mb-3">
				<div class="card-body">
					<div class="d-flex justify-content-between align-items-start">
						<div>
							<h3 class="mb-1">{{ logistica.titulo }}</h3>
							<p class="text-muted mb-1"><strong>Salida programada: </strong>{{ formatFechaDestino(logistica.fecha) }}</p>
							<p class="mb-1">
								<strong>Hora de salida:</strong>
								<span class="ms-2" v-if="!editandoHora">
									{{ convertirHora(logistica.hora) || 'No asignado' }}
									<button class="btn btn-sm btn-link p-0 ms-1" @click="iniciarEdicionHora" title="Editar">
										<i class="bi bi-pencil"></i>
									</button>
								</span>
								<span v-else class="d-inline-flex align-items-center gap-1">
									<input type="time" class="form-control form-control-sm d-inline-block" style="width: 160px;" v-model="horaEdit">
									<button class="btn btn-sm btn-success" @click="guardarHora" title="Guardar"><i class="bi bi-check-lg"></i></button>
									<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionHora" title="Cancelar"><i class="bi bi-x-lg"></i></button>
								</span>
							</p>
							<p class="mb-1">
								<strong>Lugar de salida:</strong>
								<span class="ms-2" v-if="!editandoLugar">
									{{ logistica.lugar || 'No asignado' }}
									<button class="btn btn-sm btn-link p-0 ms-1" @click="iniciarEdicionLugar" title="Editar">
										<i class="bi bi-pencil"></i>
									</button>
								</span>
								<span v-else class="d-inline-flex align-items-center gap-1">
									<input type="text" class="form-control form-control-sm d-inline-block" style="width: 200px;" v-model="lugarEdit" placeholder="Ingrese lugar de salida">
									<button class="btn btn-sm btn-success" @click="guardarLugar" title="Guardar"><i class="bi bi-check-lg"></i></button>
									<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionLugar" title="Cancelar"><i class="bi bi-x-lg"></i></button>
								</span>
							</p>
							
							<p class="mb-0"><strong>Recaudación total:</strong> S/ {{ formatNum(recaudacionTotal) }}</p>
						</div>
						<div class="d-flex align-items-center gap-2">
							<span class="d-inline-block rounded-circle" :style="{ width: '14px', height: '14px', backgroundColor: colorEstado(logistica.estado) }"></span>
							<select class="form-select form-select-sm" style="width: auto;" :value="logistica.estado" @change="cambiarEstado($event.target.value)">
								<option value="pendiente">Pendiente</option>
								<option value="en curso">En curso</option>
								<option value="finalizado">Finalizado</option>
								<option value="anulado">Anulado</option>
							</select>
						</div>
					</div>
				</div>
			</div>

			<div class="card mb-3">
				<div class="card-body">
					<div class="row g-2">
						<div class="col-md-4 d-flex flex-column">
							<strong class="small">Guía</strong>
							<div v-if="logistica.guia" class="small text-muted mt-1">
								<div><span class="fw-semibold">DNI:</span> {{ logistica.guia.dni || '-' }}</div>
								<div><span class="fw-semibold">Nombre:</span> {{ logistica.guia.nombre || '-' }}</div>
								<div><span class="fw-semibold">Celular:</span> {{ logistica.guia.celular || '-' }}</div>
								<div><span class="fw-semibold">Especialidad:</span> {{ logistica.guia.especialidad || '-' }}</div>
								<div class="mt-1 d-flex align-items-center gap-1">
									<span class="fw-semibold">Comisión:</span>
									<template v-if="editandoComisionTipo !== 'guia'">
										<span>S/ {{ formatNum(comisionGuia?.monto) }}</span>
										<button class="btn btn-sm btn-link p-0" @click="iniciarEdicionComision('guia')" title="Editar comisión">
											<i class="bi bi-pencil"></i>
										</button>
									</template>
									<template v-else>
										<input type="number" step="1" min="0" class="form-control form-control-sm d-inline-block" style="width: 110px;" v-model="comisionEditMonto" @keyup.enter="guardarComision('guia')">
										<button class="btn btn-sm btn-success" @click="guardarComision('guia')" title="Guardar"><i class="bi bi-check-lg"></i></button>
										<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionComision" title="Cancelar"><i class="bi bi-x-lg"></i></button>
									</template>
								</div>
								<div class="mt-1 d-flex gap-1" v-if="logistica.estado !== 'finalizado'">
									<button v-if="logistica.guia?.celular" class="btn btn-sm btn-outline-success" @click="compartirGuia">
										<i class="bi bi-whatsapp"></i> Compartir link
									</button>
									<button class="btn btn-sm btn-outline-danger" @click="quitarGuia">
										<i class="bi bi-arrow-bar-left"></i> Retirar
									</button>
								</div>
							</div>
							<button v-else-if="logistica.estado !== 'finalizado'" class="btn btn-sm btn-outline-secondary mt-1 align-self-start" @click="abrirModalGuia">
								<i class="bi bi-person-plus"></i> Asignar guía
							</button>
						</div>
						<div class="col-md-4 d-flex flex-column">
							<strong class="small">Vehículo</strong>
							<div v-if="logistica.vehiculo" class="small text-muted mt-1">
								<div><span class="fw-semibold">Tipo:</span> {{ formatVehiculo(logistica.vehiculo) }}</div>
								<div><span class="fw-semibold">Placa:</span> {{ logistica.vehiculo.placa || '-' }}</div>
								<div><span class="fw-semibold">Combustible:</span> {{ logistica.vehiculo.tipo_combustible || '-' }}</div>
								<hr class="my-1">
								<div><span class="fw-semibold">Conductor:</span> {{ logistica.vehiculo.nombre_conductor || '-' }}</div>
								<div><span class="fw-semibold">DNI conductor:</span> {{ logistica.vehiculo.dni_conductor || '-' }}</div>
								<div><span class="fw-semibold">Celular:</span> {{ logistica.vehiculo.celular || '-' }}</div>
								<div class="mt-1 d-flex align-items-center gap-1">
									<span class="fw-semibold">Comisión:</span>
									<template v-if="editandoComisionTipo !== 'vehiculo'">
										<span>S/ {{ formatNum(comisionVehiculo?.monto) }}</span>
										<button class="btn btn-sm btn-link p-0" @click="iniciarEdicionComision('vehiculo')" title="Editar comisión">
											<i class="bi bi-pencil"></i>
										</button>
									</template>
									<template v-else>
										<input type="number" step="1" min="0" class="form-control form-control-sm d-inline-block" style="width: 110px;" v-model="comisionEditMonto" @keyup.enter="guardarComision('vehiculo')">
										<button class="btn btn-sm btn-success" @click="guardarComision('vehiculo')" title="Guardar"><i class="bi bi-check-lg"></i></button>
										<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionComision" title="Cancelar"><i class="bi bi-x-lg"></i></button>
									</template>
								</div>
								<div class="mt-1 d-flex gap-1" v-if="logistica.estado !== 'finalizado'">
									<button v-if="logistica.vehiculo?.celular" class="btn btn-sm btn-outline-success" @click="compartirVehiculo">
										<i class="bi bi-whatsapp"></i> Compartir link
									</button>
									<button class="btn btn-sm btn-outline-danger" @click="quitarVehiculo">
										<i class="bi bi-arrow-bar-left"></i> Retirar
									</button>
								</div>
							</div>
							<button v-else-if="logistica.estado !== 'finalizado'" class="btn btn-sm btn-outline-secondary mt-1 align-self-start" @click="abrirModalVehiculo">
								<i class="bi bi-truck"></i> Asignar vehículo
							</button>
						</div>
						<div class="col-md-4 d-flex flex-column">
							<strong class="small">Agencia</strong>
							<div v-if="logistica.agencia" class="small text-muted mt-1">
								<div><span class="fw-semibold">RUC:</span> {{ logistica.agencia.ruc || '-' }}</div>
								<div><span class="fw-semibold">Razón social:</span> {{ logistica.agencia.razon_social || '-' }}</div>
								<div><span class="fw-semibold">Contacto:</span> {{ logistica.agencia.contacto || '-' }}</div>
								<div><span class="fw-semibold">Celular:</span> {{ logistica.agencia.celular || '-' }}</div>
								<div class="mt-1 d-flex align-items-center gap-1">
									<span class="fw-semibold">Comisión:</span>
									<template v-if="editandoComisionTipo !== 'agencia'">
										<span>S/ {{ formatNum(comisionAgencia?.monto) }}</span>
										<button class="btn btn-sm btn-link p-0" @click="iniciarEdicionComision('agencia')" title="Editar comisión">
											<i class="bi bi-pencil"></i>
										</button>
									</template>
									<template v-else>
										<input type="number" step="1" min="0" class="form-control form-control-sm d-inline-block" style="width: 110px;" v-model="comisionEditMonto" @keyup.enter="guardarComision('agencia')">
										<button class="btn btn-sm btn-success" @click="guardarComision('agencia')" title="Guardar"><i class="bi bi-check-lg"></i></button>
										<button class="btn btn-sm btn-outline-secondary" @click="cancelarEdicionComision" title="Cancelar"><i class="bi bi-x-lg"></i></button>
									</template>
								</div>
								<div class="mt-1 d-flex gap-1" v-if="logistica.estado !== 'finalizado'">
									<button class="btn btn-sm btn-outline-danger" @click="quitarAgencia">
										<i class="bi bi-arrow-bar-left"></i> Retirar
									</button>
								</div>
							</div>
							<button v-else-if="logistica.estado !== 'finalizado'" class="btn btn-sm btn-outline-secondary mt-1 align-self-start" @click="abrirModalAgencia">
								<i class="bi bi-building"></i> Agregar agencia
							</button>
						</div>
					</div>
					<div class="row g-2 mt-2">
						<div class="col-12">
							<strong class="small">Compartir</strong>
							<div class="d-flex flex-wrap gap-2 mt-1">
								<button class="btn btn-sm btn-outline-primary" @click="copiarLinkManifiesto">
									<i class="bi bi-share"></i> Compartir Manifiesto Completo
								</button>
								<button class="btn btn-sm btn-outline-secondary" @click="copiarLinkManifiestoPasajeros">
									<i class="bi bi-person-lines-fill"></i> Compartir Manifiesto Pasajeros
								</button>
							</div>
						</div>
					</div>
				</div>
			</div>

			<div class="d-flex justify-content-between align-items-center mb-2">
				<h6 class="fw-bold mb-0">Lista de pasajeros</h6>
				<div class="text-muted small">
					Pasajeros inscritos: {{ totalPasajeros }}/{{ totalPersonas }}
					<span v-if="faltanCheckin > 0" class="text-danger ms-2">Faltan check-in: {{ faltanCheckin }}</span>
					<span v-else class="text-success ms-2">Check-ins completos</span>
				</div>
			</div>
					<div v-if="totalPasajeros === 0" class="text-muted text-center py-4">
						<i class="bi bi-inbox" style="font-size: 1.5rem;"></i>
						<p class="mt-1 mb-0">No hay pasajeros registrados</p>
					</div>
					<div v-else class="table-responsive">
						<table class="table table-bordered align-middle mb-0">
							<thead class="table-light">
								<tr>
									<th class="text-center" style="width: 40px;">N°</th>
									<th>Nombre</th>
									<th>DNI</th>
									<th>Celular</th>
									<th>Edad</th>
									<th>Enfermedades</th>
									<th>Alergias</th>
									<th>Pedido especial</th>
									<th class="text-end">Saldo a cobrar</th>
								</tr>
							</thead>
							<tbody>
								<template v-for="venta in logistica.ventas" :key="venta.id">
									<tr class="table-secondary">
										<td colspan="9">
											<router-link
												:to="{ name: 'detalleVenta', params: { id: venta.id } }"
												class="fw-bold text-primary text-decoration-none me-2"
											>
												GEA-{{ String(venta.id).padStart(3, '0') }}
											</router-link>
											<strong>Vendedor:</strong> {{ capitalize(venta.vendedor?.razon_social || venta.vendedor?.contacto) || 'Desconocido' }} · <strong>Punto de recojo:</strong> {{ venta.punto_recojo || '-' }}
										</td>
									</tr>
									<tr v-for="(persona, pIdx) in venta.personas" :key="persona.id">
										<td class="text-center text-muted">{{ indexGlobal(venta, pIdx) }}</td>
										<td>
											{{ capitalize(persona.nombre) }}
											<span v-if="persona.es_titular" class="badge bg-primary ms-1">Titular</span>
											<router-link
												:to="{ name: 'detalleVenta', params: { id: venta.id } }"
												class="btn btn-sm btn-link text-primary p-0 ms-1"
												title="Ver venta"
											>
												<i class="bi bi-box-arrow-up-right"></i>
											</router-link>
										</td>
										<td>{{ persona.dni || '-' }}</td>
										<td class="nowrap-cell">
											<a
												v-if="persona?.celular && (logistica.estado === 'pendiente' || logistica.estado === 'en curso')"
												:href="urlWhatsAppPasajero(persona)"
												target="_blank"
												rel="noopener noreferrer"
												class="text-success text-decoration-none"
												title="Enviar confirmación"
											>
												<i class="bi bi-whatsapp"></i> {{ persona.celular }}
											</a>
											<a
												v-else-if="persona?.celular && (logistica.estado === 'finalizado' || logistica.estado === 'anulado')"
												:href="urlCuestionarioServicio(persona)"
												target="_blank"
												rel="noopener noreferrer"
												class="text-info text-decoration-none"
												title="Cuestionario de servicio"
											>
												<i class="bi bi-whatsapp"></i> {{ persona.celular }}
											</a>
											<span v-else>{{ persona.celular || '-' }}</span>
										</td>
										<td>{{ calcularEdad(persona.fecha_nacimiento) !== null ? calcularEdad(persona.fecha_nacimiento) + ' años' : '-' }}</td>
										<td class="text-danger">
											<span v-if="persona.enfermedades === 'si'">{{ capitalize('Sí') }}</span>
											<span v-else>{{ capitalize('No') }}</span>
											<span v-if="persona.enfermedades === 'si' && persona.detalle_enfermedades" class="small ms-1">({{ capitalize(persona.detalle_enfermedades) }})</span>
										</td>
										<td class="text-danger">
											<span v-if="persona.alergia === 'si'">{{ capitalize('Sí') }}</span>
											<span v-else>{{ capitalize('No') }}</span>
											<span v-if="persona.alergia === 'si' && persona.detalle_alergia" class="small ms-1">({{ capitalize(persona.detalle_alergia) }})</span>
										</td>
										<td class="text-danger">{{ capitalize(persona.pedido_especial) || '-' }}</td>
										<td class="text-end fw-semibold">
											<span v-if="pIdx === 0" :class="saldoColor(venta)">{{ formatSaldo(venta) }}</span>
										</td>
									</tr>
								</template>
							</tbody>
						</table>
					</div>
					<div v-if="totalPasajeros > 0" class="border-top fw-bold px-3 py-3 d-flex justify-content-between">
						<span>Total de pasajeros: {{ totalPasajeros }}</span>
						<span>Total a cobrar en ruta: S/ {{ formatNum(totalCobrar) }}</span>
					</div>

					<div class="card mt-3">
						<div class="card-body">
							<div class="d-flex justify-content-between align-items-center">
								<div>
									<h6 class="fw-bold mb-0 text-danger"><i class="bi bi-exclamation-triangle"></i> Incidentes</h6>
									<p class="text-muted small mb-0">¿Hubo algún incidente? Regístralo aquí.</p>
								</div>
								<router-link
									v-if="logistica.estado !== 'finalizado'"
									:to="{ name: 'NuevoIncidente', params: { id: route.params.id } }"
									class="btn btn-sm btn-outline-danger"
								>
									<i class="bi bi-plus-lg"></i> Registrar incidente
								</router-link>
							</div>
							<div v-if="incidentes.length === 0" class="text-muted small mt-3">
								<i class="bi bi-inbox"></i> Sin incidentes registrados.
							</div>
							<div v-else class="list-group mt-3">
								<button
									v-for="inc in incidentes"
									:key="inc.id"
									class="list-group-item list-group-item-action text-start"
									@click="abrirDetalleIncidente(inc)"
								>
									<div class="fw-semibold">{{ inc.asunto }}</div>
									<small class="text-muted">
										{{ capitalizeFirst(inc.tipo_evento) }} · {{ fechaHoraIncidente(inc.fecha, inc.hora) }}
										<template v-if="inc.detalle?.gravedad"> · Gravedad: {{ capitalizeFirst(inc.detalle.gravedad) }}</template>
									</small>
								</button>
							</div>
						</div>
					</div>
				</div>
		
	</div>

	<div class="modal fade" id="modalGuia" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
		<div class="modal-dialog modal-sm modal-dialog-scrollable">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title">Asignar guía</h5>
					<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
				</div>
				<div class="modal-body">
					<div class="mb-3">
						<label class="form-label small">Buscar guía</label>
						<input type="text" class="form-control form-control-sm" v-model="guiaSearch" @input="buscarGuiasDebounce" placeholder="Nombre, DNI o celular">
					</div>
					<div v-if="guias.length === 0" class="text-muted text-center py-3">
						<small>No se encontraron guías</small>
					</div>
					<div v-else class="list-group">
						<button
							v-for="g in guias"
							:key="g.id"
							class="list-group-item list-group-item-action text-start"
							@click="asignarGuia(g)"
						>
							<div class="fw-semibold">{{ g.nombre }}</div>
							<small class="text-muted">DNI: {{ g.dni || '-' }} · Cel: {{ g.celular || '-' }}</small>
						</button>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="modal fade" id="modalVehiculo" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
		<div class="modal-dialog modal-sm modal-dialog-scrollable">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title">Asignar vehículo</h5>
					<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
				</div>
				<div class="modal-body">
					<div class="mb-3">
						<label class="form-label small">Buscar vehículo</label>
						<input type="text" class="form-control form-control-sm" v-model="vehiculoSearch" @input="buscarVehiculosDebounce" placeholder="Placa, tipo o conductor">
					</div>
					<div v-if="vehiculos.length === 0" class="text-muted text-center py-3">
						<small>No se encontraron vehículos</small>
					</div>
					<div v-else class="list-group">
						<button
							v-for="v in vehiculos"
							:key="v.id"
							class="list-group-item list-group-item-action text-start"
							@click="asignarVehiculo(v)"
						>
							<div class="fw-semibold">{{ v.placa }} - {{ formatVehiculo(v) }}</div>
							<small class="text-muted">Conductor: {{ v.nombre_conductor || '-' }} · Cel: {{ v.celular || '-' }}</small>
						</button>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="modal fade" id="modalAgencia" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
		<div class="modal-dialog modal-sm modal-dialog-scrollable">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title">Agregar agencia</h5>
					<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
				</div>
				<div class="modal-body">
					<div class="mb-3">
						<label class="form-label small">Buscar agencia</label>
						<input type="text" class="form-control form-control-sm" v-model="agenciaSearch" @input="buscarAgenciasDebounce" placeholder="RUC o razón social">
					</div>
					<div v-if="agencias.length === 0" class="text-muted text-center py-3">
						<small>No se encontraron agencias</small>
					</div>
					<div v-else class="list-group">
						<button
							v-for="a in agencias"
							:key="a.id"
							class="list-group-item list-group-item-action text-start"
							@click="asignarAgencia(a)"
						>
							<div class="fw-semibold">{{ a.razon_social || a.contacto || '-' }}</div>
							<small class="text-muted">RUC: {{ a.ruc || '-' }} · Contacto: {{ a.contacto || '-' }} · Cel: {{ a.celular || '-' }}</small>
						</button>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="offcanvas offcanvas-end" tabindex="-1" id="offcanvasIncidente" aria-labelledby="offcanvasIncidenteLabel">
		<div class="offcanvas-header">
			<h5 class="offcanvas-title" id="offcanvasIncidenteLabel">Reporte de incidente</h5>
			<button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
		</div>
		<div class="offcanvas-body" v-if="incidenteSeleccionado">
			<div class="mb-3">
				<div class="incidente-label">Asunto</div>
				<div class="fw-semibold">{{ incidenteSeleccionado.asunto }}</div>
			</div>
			<div class="mb-3">
				<span class="badge bg-danger-subtle text-danger-emphasis border border-danger-subtle">{{ capitalizeFirst(incidenteSeleccionado.tipo_evento) }}</span>
				<span v-if="incidenteSeleccionado.detalle?.gravedad" class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle ms-1">
					Gravedad: {{ capitalizeFirst(incidenteSeleccionado.detalle.gravedad) }}
				</span>
			</div>
			<div class="small">
				<div class="incidente-item">
					<span class="incidente-label">Fecha y hora</span>
					<span class="text-end">{{ fechaHoraIncidente(incidenteSeleccionado.fecha, incidenteSeleccionado.hora) }}</span>
				</div>
				<div class="incidente-item">
					<span class="incidente-label">Lugar</span>
					<span class="text-end">{{ incidenteSeleccionado.lugar || '-' }}</span>
				</div>
				<div class="incidente-item">
					<span class="incidente-label">Proveedor involucrado</span>
					<span class="text-end">{{ incidenteSeleccionado.proveedor_involucrado || '-' }}</span>
				</div>
				<div class="incidente-item">
					<span class="incidente-label">Registrado por</span>
					<span class="text-end">{{ incidenteSeleccionado.usuario?.nombre || '-' }}</span>
				</div>
				<div class="incidente-item">
					<span class="incidente-label">Atención médica</span>
					<span class="text-end">{{ incidenteSeleccionado.detalle?.atencion_medica ? 'Sí' : 'No' }}</span>
				</div>
				<div class="incidente-item">
					<span class="incidente-label">Involucró autoridades</span>
					<span class="text-end">{{ incidenteSeleccionado.detalle?.involucro_autoridades ? 'Sí' : 'No' }}</span>
				</div>
				<div class="incidente-item" v-if="incidenteSeleccionado.detalle?.involucro_autoridades">
					<span class="incidente-label">Autoridad</span>
					<span class="text-end">{{ incidenteSeleccionado.detalle?.que_autoridad || '-' }}</span>
				</div>
				<div class="incidente-item">
					<span class="incidente-label">N° de Acta/Registro</span>
					<span class="text-end">{{ incidenteSeleccionado.detalle?.acta || '-' }}</span>
				</div>
				<div class="incidente-item">
					<span class="incidente-label">Detalles</span>
					<span class="text-end">{{ incidenteSeleccionado.observaciones || '-' }}</span>
				</div>
				<div class="incidente-item">
					<span class="incidente-label">Desembolso</span>
					<span class="text-end">S/ {{ formatNum(incidenteSeleccionado.detalle?.desembolso) }}</span>
				</div>
				<div class="incidente-item">
					<span class="incidente-label">Motivo del desembolso</span>
					<span class="text-end">{{ incidenteSeleccionado.detalle?.motivo_desembolso || '-' }}</span>
				</div>
			</div>
			<div v-if="incidenteSeleccionado.detalle?.fotos?.length" class="mt-3">
				<div class="incidente-label mb-2">Fotos</div>
				<div class="d-flex flex-wrap gap-2">
					<a v-for="foto in incidenteSeleccionado.detalle.fotos" :key="foto" :href="urlFoto(foto)" target="_blank" rel="noopener">
						<img :src="urlFoto(foto)" alt="Foto del incidente" class="rounded border" style="width: 110px; height: 110px; object-fit: cover;">
					</a>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { Modal, Offcanvas } from 'bootstrap';
import api from '@/services/axios';

const formatVehiculo = (v) => {
	if (!v) return '-';
	const tipo = v.tipo_carro && v.tipo_carro !== 'ninguno' ? v.tipo_carro.charAt(0).toUpperCase() + v.tipo_carro.slice(1) : 'Sin especificar';
	const cap = v.capacidad ? ` (cap. ${v.capacidad} asientos)` : '';
	return tipo + cap;
};
import { useFormat } from '@/composables/formatos';
import Swal from 'sweetalert2';

const route = useRoute();
const logistica = ref(null);
const cargando = ref(true);
const { convertirHora, fechaLatamSimple, encodeForUrl, capitalize, capitalizeFirst } = useFormat();

const incidentes = ref([]);
const incidenteSeleccionado = ref(null);
let offcanvasIncidenteInstance = null;

const baseArchivos = import.meta.env.MODE === 'production'
	? 'https://apipanel2.grupoeuroandino.com'
	: 'http://127.0.0.1:8000';

const urlFoto = (path) => {
	if (!path) return '';
	if (path.startsWith('http')) return path;
	return `${baseArchivos}/${path}`;
};

const horaIncidente = (hora) => (hora ? String(hora).slice(0, 5) : '');

const fechaHoraIncidente = (fecha, hora) => {
	const fechaTexto = fecha ? fechaLatamSimple(fecha) : '-';
	const horaTexto = convertirHora(hora) || horaIncidente(hora);
	return `${fechaTexto} ${horaTexto}`.trim();
};

const cargarIncidentes = async () => {
	try {
		const res = await api.get(`/logistica/${route.params.id}/incidentes`);
		incidentes.value = res.data;
	} catch (err) {
		console.error('Error al cargar incidentes:', err);
		incidentes.value = [];
	}
};

const abrirDetalleIncidente = (incidente) => {
	incidenteSeleccionado.value = incidente;
	if (!offcanvasIncidenteInstance) {
		offcanvasIncidenteInstance = new Offcanvas(document.getElementById('offcanvasIncidente'));
	}
	offcanvasIncidenteInstance.show();
};

const guiaSearch = ref('');
const guias = ref([]);
const vehiculoSearch = ref('');
const vehiculos = ref([]);
const agenciaSearch = ref('');
const agencias = ref([]);
let modalGuiaInstance = null;
let modalVehiculoInstance = null;
let modalAgenciaInstance = null;
let debounceTimer = null;

const abrirModalGuia = () => {
	guiaSearch.value = '';
	guias.value = [];
	if (!modalGuiaInstance) {
		modalGuiaInstance = new Modal(document.getElementById('modalGuia'));
	}
	modalGuiaInstance.show();
	buscarGuias();
};

const abrirModalVehiculo = () => {
	vehiculoSearch.value = '';
	vehiculos.value = [];
	if (!modalVehiculoInstance) {
		modalVehiculoInstance = new Modal(document.getElementById('modalVehiculo'));
	}
	modalVehiculoInstance.show();
	buscarVehiculos();
};

const abrirModalAgencia = () => {
	agenciaSearch.value = '';
	agencias.value = [];
	if (!modalAgenciaInstance) {
		modalAgenciaInstance = new Modal(document.getElementById('modalAgencia'));
	}
	modalAgenciaInstance.show();
	buscarAgencias();
};

const buscarGuiasDebounce = () => {
	clearTimeout(debounceTimer);
	debounceTimer = setTimeout(buscarGuias, 300);
};

const buscarVehiculosDebounce = () => {
	clearTimeout(debounceTimer);
	debounceTimer = setTimeout(buscarVehiculos, 300);
};

const buscarAgenciasDebounce = () => {
	clearTimeout(debounceTimer);
	debounceTimer = setTimeout(buscarAgencias, 300);
};

const buscarGuias = async () => {
	try {
		const params = { limite: 10 };
		if (guiaSearch.value.trim()) params.buscar = guiaSearch.value;
		const res = await api.get('/guias', { params });
		guias.value = res.data;
	} catch (err) {
		console.error('Error al buscar guías:', err);
	}
};

const buscarVehiculos = async () => {
	try {
		const params = { limite: 10 };
		if (vehiculoSearch.value.trim()) params.buscar = vehiculoSearch.value;
		const res = await api.get('/vehiculos', { params });
		vehiculos.value = res.data;
	} catch (err) {
		console.error('Error al buscar vehículos:', err);
	}
};

const buscarAgencias = async () => {
	try {
		const params = { categoria: 'agencia' };
		if (agenciaSearch.value.trim()) params.buscar = agenciaSearch.value.trim();
		const res = await api.get('/proveedores', { params });
		agencias.value = res.data;
	} catch (err) {
		console.error('Error al buscar agencias:', err);
	}
};

const asignarGuia = async (guia) => {
	try {
		await api.put(`/logistica/${route.params.id}`, { guia_id: guia.id });
		await cargarLogistica();
		modalGuiaInstance?.hide();
	} catch (err) {
		console.error('Error al asignar guía:', err);
	}
};

const asignarVehiculo = async (vehiculo) => {
	try {
		await api.put(`/logistica/${route.params.id}`, { vehiculo_id: vehiculo.id });
		await cargarLogistica();
		modalVehiculoInstance?.hide();
	} catch (err) {
		console.error('Error al asignar vehículo:', err);
	}
};

const quitarGuia = async () => {
	try {
		await api.put(`/logistica/${route.params.id}`, { guia_id: null });
		await cargarLogistica();
	} catch (err) {
		console.error('Error al quitar guía:', err);
	}
};

const quitarVehiculo = async () => {
	try {
		await api.put(`/logistica/${route.params.id}`, { vehiculo_id: null });
		await cargarLogistica();
	} catch (err) {
		console.error('Error al quitar vehículo:', err);
	}
};

const asignarAgencia = async (agencia) => {
	try {
		await api.put(`/logistica/${route.params.id}`, { agencia_id: agencia.id });
		await cargarLogistica();
		modalAgenciaInstance?.hide();
	} catch (err) {
		console.error('Error al asignar agencia:', err);
	}
};

const quitarAgencia = async () => {
	try {
		await api.put(`/logistica/${route.params.id}`, { agencia_id: null });
		await cargarLogistica();
	} catch (err) {
		console.error('Error al quitar agencia:', err);
	}
};

const editandoLugar = ref(false);
const lugarEdit = ref('');

const iniciarEdicionLugar = () => {
	lugarEdit.value = logistica.value.lugar || '';
	editandoLugar.value = true;
};

const guardarLugar = async () => {
	try {
		await api.put(`/logistica/${route.params.id}`, { lugar: lugarEdit.value });
		logistica.value.lugar = lugarEdit.value;
		editandoLugar.value = false;
		Swal.fire({ title: 'Lugar actualizado', icon: 'success', timer: 2000, showConfirmButton: false });
	} catch (err) {
		console.error('Error al guardar lugar:', err);
		Swal.fire('Error', 'No se pudo guardar el lugar', 'error');
	}
};

const cancelarEdicionLugar = () => {
	editandoLugar.value = false;
};

const editandoHora = ref(false);
const horaEdit = ref('');

const iniciarEdicionHora = () => {
	horaEdit.value = logistica.value.hora || '';
	editandoHora.value = true;
};

const guardarHora = async () => {
	try {
		await api.put(`/logistica/${route.params.id}`, { hora: horaEdit.value });
		logistica.value.hora = horaEdit.value;
		editandoHora.value = false;
		Swal.fire({ title: 'Hora actualizada', icon: 'success', timer: 2000, showConfirmButton: false });
	} catch (err) {
		console.error('Error al guardar hora:', err);
		Swal.fire('Error', 'No se pudo guardar la hora', 'error');
	}
};

const cancelarEdicionHora = () => {
	editandoHora.value = false;
};

// ── Comisión de guía / vehículo ────────────────────────────────
const editandoComisionTipo = ref(null); // 'guia' | 'vehiculo' | null
const comisionEditMonto = ref(0);

const comisionDe = (entidad, tipo) => {
	if (!entidad) return null;
	return (logistica.value?.comisiones || []).find(
		c => c.comisionable_type === tipo && Number(c.comisionable_id) === Number(entidad.id)
	) || null;
};

const comisionGuia = computed(() => comisionDe(logistica.value?.guia, 'App\\Models\\Guia'));
const comisionVehiculo = computed(() => comisionDe(logistica.value?.vehiculo, 'App\\Models\\Vehiculo'));
const comisionAgencia = computed(() => comisionDe(logistica.value?.agencia, 'App\\Models\\Proveedor'));

const iniciarEdicionComision = (tipo) => {
	const comision = tipo === 'guia'
		? comisionGuia.value
		: tipo === 'agencia' ? comisionAgencia.value : comisionVehiculo.value;
	comisionEditMonto.value = Number(comision?.monto ?? 0);
	editandoComisionTipo.value = tipo;
};

const cancelarEdicionComision = () => {
	editandoComisionTipo.value = null;
};

const actualizarComisionLocal = (comision) => {
	if (!logistica.value) return;
	if (!Array.isArray(logistica.value.comisiones)) logistica.value.comisiones = [];
	const idx = logistica.value.comisiones.findIndex(c => c.id === comision.id);
	if (idx >= 0) {
		logistica.value.comisiones.splice(idx, 1, comision);
	} else {
		logistica.value.comisiones.push(comision);
	}
};

const guardarComision = async (tipo) => {
	try {
		const monto = Math.max(0, Number(comisionEditMonto.value) || 0);
		const res = await api.put(`/logistica/${route.params.id}/comision`, { tipo, monto });
		actualizarComisionLocal(res.data);
		editandoComisionTipo.value = null;
		Swal.fire({ title: 'Comisión actualizada', icon: 'success', timer: 2000, showConfirmButton: false });
	} catch (err) {
		console.error('Error al guardar comisión:', err);
		Swal.fire('Error', 'No se pudo guardar la comisión', 'error');
	}
};

const obtenerUrlManifiesto = () => {
	const apiBaseUrl = import.meta.env.MODE === 'production'
		? 'https://apipanel2.grupoeuroandino.com/api'
		: 'http://127.0.0.1:8000/api';
	const encoded = encodeForUrl({ id: Number(route.params.id) });
	return `${apiBaseUrl}/manifiesto-pdf/${encoded}`;
};

const compartirVehiculo = () => {
	const url = obtenerUrlManifiestoPasajeros();
	const mensaje = `Te comparto el manifiesto de pasajeros del ${logistica.value.titulo}, ingresa a este link: ${url}`;
	window.open(`https://api.whatsapp.com/send/?phone=${logistica.value.vehiculo.celular}&text=${encodeURIComponent(mensaje)}`, '_blank');
};

const compartirGuia = () => {
	const url = obtenerUrlManifiesto();
	const mensaje = `Te comparto el manifiesto del ${logistica.value.titulo}, ingresa a este link: ${url}`;
	window.open(`https://api.whatsapp.com/send/?phone=${logistica.value.guia.celular}&text=${encodeURIComponent(mensaje)}`, '_blank');
};

const copiarLinkManifiesto = () => {
	const url = obtenerUrlManifiesto();
	navigator.clipboard.writeText(url);
	Swal.fire({
		title: 'Link copiado',
		text: 'Link del manifiesto PDF copiado al portapapeles',
		icon: 'success',
		showCancelButton: true,
		confirmButtonText: 'Abrir link',
		cancelButtonText: 'Cerrar',
	}).then(result => {
		if (result.isConfirmed) {
			window.open(url, '_blank');
		}
	});
};

const obtenerUrlManifiestoPasajeros = () => {
	const apiBaseUrl = import.meta.env.MODE === 'production'
		? 'https://apipanel2.grupoeuroandino.com/api'
		: 'http://127.0.0.1:8000/api';
	const encoded = encodeForUrl({ id: Number(route.params.id) });
	return `${apiBaseUrl}/manifiesto-pasajeros-pdf/${encoded}`;
};

const copiarLinkManifiestoPasajeros = () => {
	const url = obtenerUrlManifiestoPasajeros();
	navigator.clipboard.writeText(url);
	Swal.fire({
		title: 'Link copiado',
		text: 'Link del manifiesto de pasajeros copiado al portapapeles',
		icon: 'success',
		showCancelButton: true,
		confirmButtonText: 'Abrir link',
		cancelButtonText: 'Cerrar',
	}).then(result => {
		if (result.isConfirmed) {
			window.open(url, '_blank');
		}
	});
};

const formatFechaDestino = (fecha) => {
	if (!fecha) return '-';
	const d = new Date(fecha);
	return d.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
};

const colorEstado = (estado) => {
	const map = {
		'pendiente': '#ffc107',
		'en curso': '#0d6efd',
		'finalizado': '#198754',
		'anulado': '#dc3545',
	};
	return map[estado] || '#6c757d';
};

const cambiarEstado = async (nuevoEstado) => {
	try {
		const payload = { estado: nuevoEstado };
		if (nuevoEstado === 'finalizado') {
			const sumaPrecios = (logistica.value.ventas || []).reduce((sum, v) => sum + Number(v.precio || 0), 0);
			payload.monto = sumaPrecios;
		}
		await api.put(`/logistica/${route.params.id}`, payload);
		logistica.value.estado = nuevoEstado;
		Swal.fire({ title: 'Estado actualizado', icon: 'success', timer: 2000, showConfirmButton: false });
	} catch (err) {
		console.error(err);
		Swal.fire('Error', 'No se pudo actualizar el estado', 'error');
	}
};

const ventasConPersonas = computed(() => {
	return (logistica.value?.ventas || []).filter(v => v.personas && v.personas.length > 0);
});

const totalPasajeros = computed(() => {
	return ventasConPersonas.value.reduce((sum, v) => sum + v.personas.length, 0);
});

const totalPersonas = computed(() => {
	return (logistica.value?.ventas || []).reduce((sum, v) => sum + Number(v.cuantas_personas || 0), 0);
});

const recaudacionTotal = computed(() => {
	return (logistica.value?.ventas || []).reduce((sum, v) => sum + Number(v.precio || 0), 0);
});

const faltanCheckin = computed(() => {
	return Math.max(0, totalPersonas.value - totalPasajeros.value);
});

const totalCobrar = computed(() => {
	return ventasConPersonas.value.reduce((sum, v) => {
		const saldo = Number(v.precio || 0) - Number(v.adelanto || 0);
		return sum + Math.max(0, saldo);
	}, 0);
});

const saldoColor = (venta) => {
	const saldo = Number(venta.precio || 0) - Number(venta.adelanto || 0);
	return saldo <= 0 ? 'text-success' : 'text-danger';
};

const formatSaldo = (venta) => {
	const saldo = Number(venta.precio || 0) - Number(venta.adelanto || 0);
	if (saldo <= 0) return '100% Pagado';
	return `Debe S/ ${formatNum(saldo)}`;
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

const formatNum = (val) => {
	return Number(val || 0).toFixed(2);
};

const urlCuestionarioServicio = (persona) => {
	const telefono = persona?.celular;
	if (!telefono) return null;

	const nombre = persona.nombre;
	const lugar = logistica.value?.lugar || 'Huancayo';

	const mensaje = `¡Hola, ${nombre}! 👋 Esperamos que hayas tenido un excelente y seguro viaje de regreso a casa.

En nombre de toda la familia de Grupo Euro Andino, queremos agradecerte de corazón por habernos elegido y permitirnos ser parte de tu aventura. Nos llena de alegría haber compartido contigo nuestros paisajes y nuestra cultura.

Nuestro mayor compromiso siempre ha sido, y será, brindarte un servicio con la más alta responsabilidad, seguridad y calidad humana. Para nosotros, no eres solo un pasajero, sino un amigo viajero. 🏔️

Para seguir mejorando y asegurarnos de ofrecer siempre experiencias memorables, nos ayudaría muchísimo conocer tu opinión. ¿Nos regalarías un par de minutos para responder esta breve encuesta sobre tu experiencia? 📝

👉 [Insertar Enlace del Cuestionario de Servicio aquí]

🎁 ¡Queremos volver a verte pronto!
Como muestra de nuestro agradecimiento por tu confianza, queremos otorgarte un 10% de descuento en un servicio como cortesía en tu próximo tour con nosotros. Este beneficio también es válido si se lo quieres regalar a un amigo o familiar que nos visite. ¡Solo tienen que mencionar este mensaje al momento de cotizar!

Te enviamos un abrazo muy cálido desde ${lugar} y esperamos que los buenos viajes nunca se detengan. ✨

Atentamente,
El equipo de Grupo Euro Andino`;

	return `https://api.whatsapp.com/send?phone=51${String(telefono).replace(/\D/g, '').replace(/^51/, '')}&text=${encodeURIComponent(mensaje)}`;
};

const urlWhatsAppPasajero = (persona) => {
	const telefono = persona?.celular;
	if (!telefono) return null;

	const nombre = persona.nombre;
	const titulo = logistica.value?.titulo || 'Tour';
	const lugar = logistica.value?.lugar || 'Por confirmar';

	const mensaje = `¡Hola ${nombre}! 👋 Te saluda el equipo de Grupo Euro Andino. 🇵🇪 Queremos que mañana tengas un excelente día. ☀️

Le escribimos para re-confirmar su reserva para el tour: ${titulo} 🚐 para el día de mañana.

📍 Punto de encuentro: ${lugar}

Favor de presentarse de 10 a 15 minutos antes.

🎒 Recomendaciones para tu viaje:
🧥 Llevar ropa abrigadora en capas.
🧴 Usar bloqueador solar y lentes de sol.
💧 Traer agua y algunos snacks.
📸 Cámara o celular cargados para las fotos.

Cualquier consulta estamos para ayudarles. ¡Nos vemos mañana! 😊✨`;

	return `https://api.whatsapp.com/send?phone=51${String(telefono).replace(/\D/g, '').replace(/^51/, '')}&text=${encodeURIComponent(mensaje)}`;
};

const indexGlobal = (currentVenta, pIdx) => {
	let idx = 0;
	for (const v of (logistica.value?.ventas || [])) {
		if (v.id === currentVenta.id) {
			return idx + pIdx + 1;
		}
		idx += (v.personas || []).length;
	}
	return 0;
};

const cargarLogistica = async () => {
	const res = await api.get(`/logistica/${route.params.id}`);
	logistica.value = res.data;
};

onMounted(async () => {
	try {
		await cargarLogistica();
		await cargarIncidentes();
	} catch (err) {
		console.error('Error al cargar logística:', err);
	} finally {
		cargando.value = false;
	}
});
</script>

<style scoped>
.nowrap-cell {
	white-space: nowrap;
}

.incidente-label {
	color: #6c757d;
	font-weight: 600;
	font-size: 0.82rem;
}

.incidente-item {
	display: flex;
	justify-content: space-between;
	align-items: flex-start;
	gap: 1rem;
	padding: 0.35rem 0;
	border-bottom: 1px solid #f1f3f5;
}

.incidente-item:last-child {
	border-bottom: 0;
}
</style>
