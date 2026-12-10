import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '@/views/LoginView.vue'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
	history: createWebHistory(import.meta.env.BASE_URL),
	routes: [
		/* {
			path: '/',
			name: 'home',
			component: HomeView,
		}, */
		{
			path: '/login',
			name: 'login',
			component: LoginView,
			meta: { requiresGuest: true } // Solo accesible si no está autenticado
		},
		{
			path: '/no-autorizado',
			name: 'noAutorizado',
			component: () => import('@/views/NoAutorizado.vue'),
		},
		{
			path: '/',
			component: () => import('@/views/layouts/MainLayout.vue'),
			meta: { requiresAuth: true }, // Requiere autenticación
			children: [
				{
					path: '',
					redirect: { name: 'dashboard' }
				},
				{
					path: '/dashboard',
					name: 'dashboard',
					component: () => import('@/views/Inicio.vue'),
					//component: () => import('@/views/Inicio.vue'),
					meta: { requiresAuth: true }
				},
				{
					path: '/clientes',
					name: 'Clientes',
					component: () => import('../views/Clientes/ClientesView.vue'),
				},
				{
					path: '/cliente/nuevo',
					name: 'nuevoCliente',
					component: () => import('../views/Clientes/NuevoCliente.vue'),
				},
				{
					path: '/cliente/editar/:id',
					name: 'editarCliente',
					component: () => import('../views/Clientes/editar.vue'),
				},
				{
					path: '/cliente/perfil/:id',
					name: 'perfilCliente',
					component: () => import('../views/Clientes/PerfilCliente.vue'),
					props: true
				},
				{
					path: '/proveedores',
					name: 'Proveedores',
					component: () => import('../views/Proveedores/ProveedoresView.vue'),
				},
				{
					path: '/proveedor/perfil/:id',
					name: 'perfilProveedor',
					component: () => import('../views/Proveedores/PerfilProveedor.vue'),
					props: true
				},
				{
					path: '/proveedor/nuevo',
					name: 'nuevoProveedor',
					component: () => import('../views/Proveedores/NuevoProveedor.vue'),
				},
				{
					path: '/proveedor/editar/:id',
					name: 'editarProveedor',
					component: () => import('../views/Proveedores/EditarProveedor.vue'),
				},
				{
					path: '/vehiculos',
					name: 'Vehiculos',
					component: () => import('../views/Vehiculos/VehiculosView.vue'),
				},
				{
					path: '/vehiculo/perfil/:id',
					name: 'perfilVehiculo',
					component: () => import('../views/Vehiculos/PerfilVehiculo.vue'),
					props: true
				},
				{
					path: '/vehiculo/nuevo',
					name: 'nuevoVehiculo',
					component: () => import('../views/Vehiculos/NuevoVehiculo.vue'),
				},
				{
					path: '/vehiculo/editar/:id',
					name: 'editarVehiculo',
					component: () => import('../views/Vehiculos/EditarVehiculo.vue'),
				},
				{
					path: '/hospedajes',
					name: 'Hospedajes',
					component: () => import('../views/Hospedajes/HospedajesView.vue'),
				},
				{
					path: '/hospedaje/perfil/:id',
					name: 'perfilHospedaje',
					component: () => import('../views/Hospedajes/PerfilHospedaje.vue'),
					props: true
				},
				{
					path: '/hospedaje/nuevo',
					name: 'nuevoHospedaje',
					component: () => import('../views/Hospedajes/NuevoHospedaje.vue'),
				},
				{
					path: '/hospedaje/editar/:id',
					name: 'editarHospedaje',
					component: () => import('../views/Hospedajes/EditarHospedaje.vue'),
				},
				{
					path: '/guias',
					name: 'Guias',
					component: () => import('../views/Guias/GuiasView.vue'),
				},
				{
					path: '/guia/perfil/:id',
					name: 'perfilGuia',
					component: () => import('../views/Guias/PerfilGuia.vue'),
					props: true
				},
				{
					path: '/guia/nuevo',
					name: 'nuevoGuia',
					component: () => import('../views/Guias/NuevoGuia.vue'),
				},
				{
					path: '/guia/editar/:id',
					name: 'editarGuia',
					component: () => import('../views/Guias/EditarGuia.vue'),
				},
				{
					path: '/vuelos',
					name: 'Vuelos',
					component: () => import('../views/Vuelos/VuelosView.vue'),
				},
				{
					path: '/cajas',
					name: 'Cajas',
					component: () => import('../views/Cajas/CajasView.vue'),
				},
				{
					path: '/caja/detalle/:id',
					name: 'detalleCaja',
					component: () => import('../views/Cajas/DetalleCaja.vue'),
					props: true
				},
				{
					path: '/caja/nueva',
					name: 'nuevaCaja',
					component: () => import('../views/Cajas/NuevaCaja.vue'),
				},
				{
					path: '/tarifario',
					name: 'Tarifario',
					component: () => import('../views/Tarifario/Tarifario.vue'),
				},
				{
					path: '/rutas-de-servicio',
					name: 'RutasDeServicio',
					component: () => import('../views/Ventas/RutaVentas.vue'),
				},
				{
					path: '/ventas',
					name: 'Ventas',
					component: () => import('../views/Ventas/VentasView.vue'),
				},
				{
					path: '/venta/detalle/:id',
					name: 'detalleVenta',
					component: () => import('../views/Ventas/DetalleVenta.vue'),
					props: true
				},
				{
					path: '/venta/:id/nuevo_reclamo',
					name: 'NuevoReclamo',
					component: () => import('../views/Ventas/NuevoReclamoView.vue'),
					props: true
				},
				{
					path: '/venta/nueva',
					name: 'nuevaVenta',
					component: () => import('../views/Ventas/NuevaVenta.vue'),
				},
				{
					path: '/venta/editar/:id',
					name: 'editarVenta',
					component: () => import('../views/Ventas/NuevaVenta.vue'),
					props: true
				},
				{
					path: '/pagos',
					name: 'Pagos',
					component: () => import('../views/Pagos/PagosView.vue'),
				},
				{
					path: '/recordatorios/',
					name: 'recordatorios',
					component: () => import('../views/Recordatorios/RecordatoriosView.vue'),
				},
				{
					path: '/cotizaciones',
					name: 'cotizaciones',
					component: () => import('../views/Cotizaciones/CotizacionesView.vue'),
				},
				{
					path: '/cotizacion/nueva',
					name: 'nuevaCotizacion',
					component: () => import('../views/Cotizaciones/NuevaCotizacionView.vue'),
				},
				{
					path: '/cotizacion/detalle/:id',
					name: 'detalleCotizacion',
					component: () => import('../views/Cotizaciones/DetalleCotizacionView.vue'),
					props: true
				},
				{
					path: '/cotizacion/previsualizacion/:id',
					name: 'previsualizacionCotizacion',
					component: () => import('../views/Cotizaciones/PrevisualizacionCotizacionView.vue'),
					props: true
				},
				{
					path: '/logistica',
					name: 'Logistica',
					component: () => import('../views/Logistica/LogisticaView.vue'),
				},
				{
					path: '/logistica/:id',
					name: 'LogisticaDetalle',
					component: () => import('../views/Logistica/LogisticaDetalleView.vue'),
					props: true,
				},
				{
					path: '/logistica/:id/nuevo_incidente',
					name: 'NuevoIncidente',
					component: () => import('../views/Logistica/NuevoIncidenteView.vue'),
					props: true,
				},
				{
					path: '/cierre-operativo',
					name: 'CierreOperativo',
					component: () => import('../views/Logistica/CierreOperativoView.vue'),
				},
				{
					path: '/operaciones',
					name: 'operaciones',
					component: () => import('../views/Operaciones/OperacionesView.vue'),
				},
				{
					path: '/finanzas',
					name: 'finanzas',
					component: () => import('../views/Finanzas/FinanzasView.vue'),
				},
				{
					path: '/pagos',
					name: 'Pagos',
					component: () => import('../views/Pagos/PagosView.vue'),
				},
				{
					path: '/pago/:id',
					name: 'detallePago',
					component: () => import('../views/Pagos/DetalleCobro.vue'),
					props: (route) => ({ id: route.params.id, tipo: 'pago-pagar' }),
				},
				{
					path: '/comision/:id',
					name: 'detalleComision',
					component: () => import('../views/Pagos/DetalleComision.vue'),
					props: true,
				},
				{
					path: '/cobro/:id',
					name: 'detalleCobro',
					component: () => import('../views/Pagos/DetalleCobro.vue'),
					props: true,
				},
				{
					path: '/configuraciones',
					name: 'configuraciones',
					component: () => import('../views/Configuracion/ConfiguracionView.vue'),
				},
			]
		},

	],
})

// ─────────────────────────────────────────────
// Mapa de accesos por perfil
// ─────────────────────────────────────────────
const roleAccess = {
	'/dashboard': ['administrador', 'counter', 'logística', 'caja'],
	'/clientes': ['administrador', 'counter'],
	'/cliente/': ['administrador', 'counter'],
	'/cotizacion': ['administrador', 'counter'],
	'/venta': ['administrador', 'counter'],
	'/tarifario': ['administrador', 'counter'],
	'/rutas-de-servicio': ['administrador', 'counter'],
	'/guias': ['administrador', 'logística'],
	'/guia/': ['administrador', 'logística'],
	'/vehiculo': ['administrador', 'logística'],
	'/proveedor': ['administrador', 'logística'],
	'/logistica': ['administrador', 'logística'],
	'/cierre-operativo': ['administrador', 'logística'],
	'/caja': ['administrador', 'caja'],
	'/pago': ['administrador', 'caja'],
	'/cobro': ['administrador', 'caja'],
	'/comision': ['administrador', 'caja', 'logística'],
	'/finanzas': ['administrador', 'caja'],
	'/configuraciones': ['administrador', 'counter', 'logística', 'caja'],
	'/recordatorios': ['administrador'],
	'/operaciones': ['administrador'],
	'/hospedaje': ['administrador'],
	'/vuelo': ['administrador'],
}

function tieneAcceso(perfil, path) {
	// Administrador tiene acceso a todo
	if (perfil === 'administrador') return true

	for (const [prefix, perfiles] of Object.entries(roleAccess)) {
		if (path.startsWith(prefix)) {
			return perfiles.includes(perfil)
		}
	}
	// Por defecto, permitir (rutas sin restricción explícita)
	return true
}

// Guardia de navegación global
router.beforeEach((to, from, next) => {
	const authStore = useAuthStore()
	const isAuthenticated = authStore.isAuthenticated

	// Si la ruta requiere autenticación y el usuario no está autenticado
	if (to.meta.requiresAuth && !isAuthenticated) {
		next('/login')
		return
	}
	// Si la ruta es solo para invitados y el usuario está autenticado
	if (to.meta.requiresGuest && isAuthenticated) {
		next('/dashboard')
		return
	}

	// Verificar acceso por perfil
	if (isAuthenticated && authStore.user?.perfil) {
		if (!tieneAcceso(authStore.user.perfil, to.path)) {
			next('/no-autorizado')
			return
		}
	}

	next()
})

export default router
