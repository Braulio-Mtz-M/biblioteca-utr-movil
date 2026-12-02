import { apiFetch } from './apiFetch';

// --- Auth ---
export const loginRequest = (credentials) =>
  apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });

export const registerRequest = (userData) =>
  apiFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ ...userData, rol: 'USER' }),
  });

// --- Catálogo y Gestión de Libros ---
export const getBooksRequest = (search = '', categoria = '') => {
  const params = new URLSearchParams();
  if (search.trim()) params.append('search', search.trim());
  if (categoria.trim()) params.append('categoria', categoria.trim());
  const queryString = params.toString() ? `?${params.toString()}` : '';
  return apiFetch(`/api/books${queryString}`);
};

export const createBookRequest = (bookData) =>
  apiFetch('/api/books', {
    method: 'POST',
    body: JSON.stringify({
      ...bookData,
      stockTotal: Number(bookData.stockTotal),
    }),
  });

export const updateBookRequest = (id, bookData) =>
  apiFetch(`/api/books/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      ...bookData,
      stockTotal: Number(bookData.stockTotal),
    }),
  });

// --- Préstamos y Devoluciones ---
export const createLoanRequest = (loanPayload) =>
  apiFetch('/api/loans/books', {
    method: 'POST',
    body: JSON.stringify(loanPayload),
  });

export const getLoansRequest = () => apiFetch('/api/loans/books');

export const returnLoanRequest = (loanId, observaciones) =>
  apiFetch(`/api/loans/books/${loanId}/return`, {
    method: 'PATCH',
    body: JSON.stringify({ observaciones }),
  });

// --- Gestión de Usuarios, Roles y Bajas ---
export const getUsersRequest = () => apiFetch('/api/users');

export const updateUserRoleRequest = (userId, rol) =>
  apiFetch(`/api/users/${userId}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ rol }),
  });

export const deactivateUserRequest = (userId) =>
  apiFetch(`/api/users/${Number(userId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ activo: false }),
  });