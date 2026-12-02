import { defineStore } from 'pinia';
import api from '@/services/axios';

const CLAVE_TEMPORADA = 'temporada';
const CLAVE_WHATSAPP = 'vault_whatsapp';

const porClave = (items, clave) => items.filter((i) => i.clave === clave);

export const useConfiguracionStore = defineStore('configuraciones', {
	state: () => ({
		items: [],
		temporadas: [],
		mensajesWhatsapp: [],
	}),

	actions: {
		setItems(data) {
			this.items = Array.isArray(data) ? data : [];
			this.temporadas = porClave(this.items, CLAVE_TEMPORADA);
			this.mensajesWhatsapp = porClave(this.items, CLAVE_WHATSAPP);
		},

		async cargarTodas() {
			try {
				const { data } = await api.get('/configuraciones');
				this.setItems(data);
			} catch (err) {
				console.error('Error al cargar configuraciones:', err);
			}
			return this.items;
		},

		async cargarTemporadas() {
			await this.cargarTodas();
			return this.temporadas;
		},

		async cargarMensajesWhatsapp() {
			await this.cargarTodas();
			return this.mensajesWhatsapp;
		},

		async guardarTemporada(titulo, contenido) {
			const resp = await api.post('/configuraciones', {
				clave: CLAVE_TEMPORADA,
				valor: { titulo, contenido },
			});
			this.setItems([...this.items, resp.data]);
			return resp.data;
		},

		async actualizarTemporada(id, titulo, contenido) {
			const resp = await api.put(`/configuraciones/${id}`, {
				clave: CLAVE_TEMPORADA,
				valor: { titulo, contenido },
			});
			this.setItems(this.items.map((i) => (i.id === id ? resp.data : i)));
			return resp.data;
		},

		async eliminarTemporada(id) {
			await api.delete(`/configuraciones/${id}`);
			this.setItems(this.items.filter((i) => i.id !== id));
		},

		async guardarMensajeWhatsapp(titulo, contenido) {
			const resp = await api.post('/configuraciones', {
				clave: CLAVE_WHATSAPP,
				valor: { titulo, contenido },
			});
			this.setItems([...this.items, resp.data]);
			return resp.data;
		},

		async actualizarMensajeWhatsapp(id, titulo, contenido) {
			const resp = await api.put(`/configuraciones/${id}`, {
				clave: CLAVE_WHATSAPP,
				valor: { titulo, contenido },
			});
			this.setItems(this.items.map((i) => (i.id === id ? resp.data : i)));
			return resp.data;
		},

		async eliminarMensajeWhatsapp(id) {
			await api.delete(`/configuraciones/${id}`);
			this.setItems(this.items.filter((i) => i.id !== id));
		},
	},
});
