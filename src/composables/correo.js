// Validación simple de correo: algo@algo.dominio
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const normalizarCorreo = (valor) => {
	const correo = String(valor ?? '').trim();
	return correo || null;
};

export const esCorreoValido = (valor) => {
	const correo = String(valor ?? '').trim();
	if (correo === '') return true;
	return PATRON_CORREO.test(correo);
};
