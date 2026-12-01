// Longitud máxima de un número de celular (E.164 permite hasta 15 dígitos).
export const MAX_DIGITOS_CELULAR = 15;

const soloDigitos = (valor) => String(valor ?? '').replace(/\D/g, '');

// Si el número local tiene 9 dígitos se le antepone "51"; en cualquier otro
// caso el valor se guarda tal cual, recortado a 15 dígitos.
export const normalizarCelular = (valor) => {
	const digitos = soloDigitos(valor).slice(0, MAX_DIGITOS_CELULAR);
	if (!digitos) return null;
	return digitos.length === 9 ? `51${digitos}` : digitos;
};

// Valor que se muestra en el input al editar: solo dígitos, hasta 15.
export const celularParaEditar = (valor) => soloDigitos(valor).slice(0, MAX_DIGITOS_CELULAR);

export const esCelularValido = (valor) => {
	const digitos = soloDigitos(valor);
	if (digitos === '') return true;
	return digitos.length >= 9 && digitos.length <= MAX_DIGITOS_CELULAR;
};
