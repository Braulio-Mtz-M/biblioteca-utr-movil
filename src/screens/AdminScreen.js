import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Edit3, LogOut, Plus, RefreshCw, Search, UserX, X } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { generateISBN } from '../utils/isbnGenerator';
import {
  createBookRequest,
  deactivateUserRequest,
  getBooksRequest,
  getLoansRequest,
  getUsersRequest,
  returnLoanRequest,
  updateBookRequest,
  updateUserRoleRequest,
} from '../services/bibliotecaService';

const DEFAULT_CATEGORIES = ['Software', 'Redes', 'Bases de Datos', 'Seguridad', 'Matemáticas'];

const buildInitialBookForm = () => ({
  isbn: generateISBN(),
  titulo: '',
  autor: '',
  categoria: 'Software',
  stockTotal: '',
});

export function AdminScreen() {
  const { user: currentUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('libros');

  // --- Pestaña 1: Libros ---
  const [books, setBooks] = useState([]);
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [bookModalVisible, setBookModalVisible] = useState(false);
  const [editingBookId, setEditingBookId] = useState(null);
  const [bookForm, setBookForm] = useState(buildInitialBookForm);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [savingBook, setSavingBook] = useState(false);

  // --- Pestaña 2: Préstamos ---
  const [loans, setLoans] = useState([]);
  const [loadingLoans, setLoadingLoans] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [observaciones, setObservaciones] = useState('Entregado en buen estado');
  const [returningLoan, setReturningLoan] = useState(false);

  // --- Pestaña 3: Usuarios ---
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [processingUserId, setProcessingUserId] = useState(null);

  const getUserId = (u) => u?.id || u?._id || u?.userId || u?.email;

  const availableCategories = useMemo(() => {
    const bookCats = books.map((b) => b.categoria).filter(Boolean);
    return Array.from(new Set([...DEFAULT_CATEGORIES, ...bookCats]));
  }, [books]);

  useEffect(() => {
    if (activeTab === 'libros') fetchBooks();
    if (activeTab === 'prestamos') fetchLoans();
    if (activeTab === 'usuarios') fetchUsers();
  }, [activeTab]);

  const fetchBooks = async () => {
    try {
      setLoadingBooks(true);
      const data = await getBooksRequest();
      setBooks(Array.isArray(data) ? data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'No se pudo cargar el inventario.');
    } finally {
      setLoadingBooks(false);
    }
  };

  const fetchLoans = async () => {
    try {
      setLoadingLoans(true);
      const data = await getLoansRequest();
      setLoans(Array.isArray(data) ? data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'No se pudieron cargar los préstamos.');
    } finally {
      setLoadingLoans(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const data = await getUsersRequest();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'No se pudo cargar la lista de usuarios.');
    } finally {
      setLoadingUsers(false);
    }
  };

  // --- Manejadores Libros ---
  const handleChange = (name, value) => {
    setBookForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleOpenCreateBook = () => {
    setEditingBookId(null);
    setIsCustomCategory(false);
    setCustomCategory('');
    setBookForm(buildInitialBookForm());
    setBookModalVisible(true);
  };

  const handleSelect = (book) => {
    setEditingBookId(book.id || book._id);
    setIsCustomCategory(false);
    setCustomCategory('');
    setBookForm({
      isbn: book.isbn || generateISBN(),
      titulo: book.titulo || '',
      autor: book.autor || '',
      categoria: book.categoria || 'Software',
      stockTotal: String(book.stockTotal ?? book.stockDisponible ?? 1),
    });
    setBookModalVisible(true);
  };

  const handleSubmit = async () => {
    const finalCategory = isCustomCategory ? customCategory.trim() : bookForm.categoria.trim();

    if (
      !bookForm.isbn.trim() ||
      !bookForm.titulo.trim() ||
      !bookForm.autor.trim() ||
      !finalCategory ||
      !bookForm.stockTotal
    ) {
      Alert.alert('Campos requeridos', 'Completa todos los campos del libro y su categoría.');
      return;
    }

    const payload = { ...bookForm, categoria: finalCategory };

    try {
      setSavingBook(true);
      if (editingBookId) {
        await updateBookRequest(editingBookId, payload);
        setBookModalVisible(false);
        Alert.alert('Éxito', 'Libro actualizado correctamente.');
      } else {
        await createBookRequest(payload);
        setBookModalVisible(false);
        Alert.alert('Éxito', `Libro registrado con ISBN ${payload.isbn}.`);
      }
      fetchBooks();
    } catch (err) {
      Alert.alert('Error', err.message || 'No se pudo guardar el libro.');
    } finally {
      setSavingBook(false);
    }
  };

  // --- Manejadores Devoluciones ---
  const handleOpenReturnModal = (loan) => {
    setSelectedLoan(loan);
    setObservaciones('Entregado en buen estado');
  };

  const handleReturn = async () => {
    const loanId = selectedLoan.loanId || selectedLoan.id || selectedLoan._id;

    try {
      setReturningLoan(true);
      await returnLoanRequest(loanId, observaciones.trim() || 'Sin observaciones');
      setSelectedLoan(null);
      Alert.alert('Devolución registrada', 'El ejemplar volvió al inventario disponible.');
      fetchLoans();
    } catch (err) {
      Alert.alert('Error', err.message || 'No se pudo registrar la devolución.');
    } finally {
      setReturningLoan(false);
    }
  };

  // --- Manejadores Usuarios y Bajas ---
  const handleRoleChange = async (targetUser, newRole) => {
    const targetId = getUserId(targetUser);
    if (targetUser.rol === newRole) return;
    if (targetId === getUserId(currentUser)) {
      Alert.alert('Acción no permitida', 'No puedes cambiar tu propio rol mientras estás conectado.');
      return;
    }

    try {
      setProcessingUserId(targetId);
      await updateUserRoleRequest(targetId, newRole);
      setUsers((prev) =>
        prev.map((u) => (getUserId(u) === targetId ? { ...u, rol: newRole } : u))
      );
      Alert.alert('Rol actualizado', `${targetUser.nombre} ahora es ${newRole}.`);
    } catch (err) {
      Alert.alert('Error', err.message || 'No se pudo cambiar el rol.');
    } finally {
      setProcessingUserId(null);
    }
  };

  const handleDeactivateUser = (targetUser) => {
    const targetId = getUserId(targetUser);
    if (targetId === getUserId(currentUser)) {
      Alert.alert('Acción no permitida', 'No puedes dar de baja tu propia cuenta.');
      return;
    }

    Alert.alert(
      'Confirmar baja',
      `¿Seguro que deseas dar de baja a ${targetUser.nombre} (${targetUser.matricula})?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Dar de baja',
          style: 'destructive',
          onPress: async () => {
            try {
              setProcessingUserId(targetId);
              await deactivateUserRequest(targetId);
              setUsers((prev) =>
                prev.map((u) => (getUserId(u) === targetId ? { ...u, activo: false } : u))
              );
              Alert.alert('Usuario dado de baja', `${targetUser.nombre} fue desactivado.`);
            } catch (err) {
              Alert.alert('Error', err.message || 'No se pudo dar de baja al usuario.');
            } finally {
              setProcessingUserId(null);
            }
          },
        },
      ]
    );
  };

  const filteredUsers = users.filter((u) => {
    const query = userSearch.toLowerCase().trim();
    if (!query) return true;
    return (
      u.nombre?.toLowerCase().includes(query) ||
      u.matricula?.toLowerCase().includes(query)
    );
  });

  // --- Renders de Tarjetas ---
  const renderBookItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text style={styles.cardTitle}>{item.titulo}</Text>
          <Text style={styles.cardSub}>{item.autor}</Text>
          <Text style={styles.cardMeta}>
            {item.categoria} · ISBN: {item.isbn} · Disp: {item.stockDisponible}
          </Text>
        </View>
        <Pressable style={styles.btnEdit} onPress={() => handleSelect(item)}>
          <Edit3 size={15} color="#1E3A8A" />
          <Text style={styles.btnEditText}>Editar</Text>
        </Pressable>
      </View>
    </View>
  );

  const renderLoanItem = ({ item }) => {
    const isReturned = item.estatus === 'DEVUELTO';
    return (
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { flex: 1, paddingRight: 8 }]}>
            {item.libro || item.book?.titulo}
          </Text>
          <View style={[styles.badge, isReturned ? styles.bgSuccess : styles.bgWarning]}>
            <Text style={isReturned ? styles.textSuccess : styles.textWarning}>{item.estatus}</Text>
          </View>
        </View>

        <Text style={styles.cardSub}>
          Alumno: {item.usuario || item.user?.nombre || 'Estudiante UTR'}
        </Text>
        <Text style={styles.cardMeta}>
          Límite: {item.fechaDevolucionEstimada?.slice(0, 10) || '—'}
        </Text>

        {!isReturned && (
          <Pressable
            style={[styles.btnPrimary, { marginTop: 12 }]}
            onPress={() => handleOpenReturnModal(item)}
          >
            <Text style={styles.btnPrimaryText}>Registrar Devolución</Text>
          </Pressable>
        )}
      </View>
    );
  };

  const renderUserItem = ({ item }) => {
    const itemId = getUserId(item);
    const isSelf = itemId === getUserId(currentUser);
    const isInactive = item.activo === false;
    const isBusy = processingUserId === itemId;

    return (
      <View style={[styles.card, isInactive && { opacity: 0.65 }]}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>{item.nombre}</Text>
          <View style={[styles.badge, !isInactive ? styles.bgSuccess : styles.bgDanger]}>
            <Text style={!isInactive ? styles.textSuccess : styles.textDanger}>
              {!isInactive ? 'Activo' : 'Baja'}
            </Text>
          </View>
        </View>

        <Text style={styles.cardSub}>Matrícula: {item.matricula}</Text>
        <Text style={styles.cardMeta}>{item.email}</Text>

        <View style={styles.roleSwitchRow}>
          <Pressable
            style={[
              styles.roleOption,
              item.rol === 'USER' && styles.roleOptionActive,
              (isSelf || isBusy || isInactive) && { opacity: 0.6 },
            ]}
            disabled={isSelf || isBusy || isInactive}
            onPress={() => handleRoleChange(item, 'USER')}
          >
            <Text style={[styles.roleOptionText, item.rol === 'USER' && styles.roleOptionTextActive]}>
              USER
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.roleOption,
              item.rol === 'ADMIN' && styles.roleOptionActive,
              (isSelf || isBusy || isInactive) && { opacity: 0.6 },
            ]}
            disabled={isSelf || isBusy || isInactive}
            onPress={() => handleRoleChange(item, 'ADMIN')}
          >
            <Text
              style={[styles.roleOptionText, item.rol === 'ADMIN' && styles.roleOptionTextActive]}
            >
              ADMIN
            </Text>
          </Pressable>
        </View>

        {!isInactive && !isSelf && (
          <Pressable
            style={[styles.btnDanger, isBusy && { opacity: 0.6 }]}
            disabled={isBusy}
            onPress={() => handleDeactivateUser(item)}
          >
            <UserX size={15} color="#991B1B" />
            <Text style={styles.btnDangerText}>Dar de baja usuario</Text>
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Panel Admin</Text>
        <Pressable onPress={logout} style={styles.logoutBtn}>
          <LogOut size={18} color="#991B1B" />
        </Pressable>
      </View>

      <View style={styles.segmentContainer}>
        <Pressable
          style={[styles.segmentBtn, activeTab === 'libros' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('libros')}
        >
          <Text style={[styles.segmentText, activeTab === 'libros' && styles.segmentTextActive]}>
            Libros
          </Text>
        </Pressable>

        <Pressable
          style={[styles.segmentBtn, activeTab === 'prestamos' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('prestamos')}
        >
          <Text
            style={[styles.segmentText, activeTab === 'prestamos' && styles.segmentTextActive]}
          >
            Préstamos
          </Text>
        </Pressable>

        <Pressable
          style={[styles.segmentBtn, activeTab === 'usuarios' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('usuarios')}
        >
          <Text style={[styles.segmentText, activeTab === 'usuarios' && styles.segmentTextActive]}>
            Usuarios
          </Text>
        </Pressable>
      </View>

      {activeTab === 'libros' && (
        <View style={{ flex: 1 }}>
          <Pressable style={styles.btnAddBook} onPress={handleOpenCreateBook}>
            <Plus size={18} color="#FFFFFF" />
            <Text style={styles.btnPrimaryText}>Registrar Nuevo Libro</Text>
          </Pressable>

          {loadingBooks ? (
            <ActivityIndicator size="large" color="#1E3A8A" style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={books}
              keyExtractor={(item) => String(item.id || item._id)}
              renderItem={renderBookItem}
              contentContainerStyle={styles.listContent}
            />
          )}
        </View>
      )}

      {activeTab === 'prestamos' && (
        <View style={{ flex: 1 }}>
          {loadingLoans ? (
            <ActivityIndicator size="large" color="#1E3A8A" style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={loans}
              keyExtractor={(item) => String(item.loanId || item.id || item._id)}
              renderItem={renderLoanItem}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No hay préstamos registrados.</Text>
              }
            />
          )}
        </View>
      )}

      {activeTab === 'usuarios' && (
        <View style={{ flex: 1 }}>
          <View style={styles.searchBox}>
            <Search size={18} color="#64748B" />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar nombre o matrícula..."
              placeholderTextColor="#94A3B8"
              value={userSearch}
              onChangeText={setUserSearch}
            />
          </View>

          {loadingUsers ? (
            <ActivityIndicator size="large" color="#1E3A8A" style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={filteredUsers}
              keyExtractor={(item) => String(getUserId(item))}
              renderItem={renderUserItem}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No se encontraron usuarios.</Text>
              }
            />
          )}
        </View>
      )}

      {/* Modal Crear / Editar Libro */}
      <Modal
        visible={bookModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBookModalVisible(false)}
      >
        <KeyboardAvoidingView behavior="padding" style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>
                {editingBookId ? 'Editar Libro' : 'Registrar Libro'}
              </Text>
              <Pressable onPress={() => setBookModalVisible(false)}>
                <X size={22} color="#475569" />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>ISBN (Asignación automática)</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                <TextInput
                  style={[
                    styles.input,
                    { flex: 1, marginBottom: 0, backgroundColor: '#F1F5F9', color: '#475569' },
                  ]}
                  editable={false}
                  value={bookForm.isbn}
                />
                {!editingBookId && (
                  <Pressable
                    style={styles.btnRegenerate}
                    onPress={() => handleChange('isbn', generateISBN())}
                  >
                    <RefreshCw size={18} color="#1E3A8A" />
                  </Pressable>
                )}
              </View>

              <Text style={styles.label}>Título</Text>
              <TextInput
                style={styles.input}
                placeholder="Clean Code"
                value={bookForm.titulo}
                onChangeText={(t) => handleChange('titulo', t)}
              />

              <Text style={styles.label}>Autor</Text>
              <TextInput
                style={styles.input}
                placeholder="Robert C. Martin"
                value={bookForm.autor}
                onChangeText={(t) => handleChange('autor', t)}
              />

              <Text style={styles.label}>Categoría</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 12 }}
              >
                {availableCategories.map((cat) => {
                  const selected = !isCustomCategory && bookForm.categoria === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => {
                        setIsCustomCategory(false);
                        handleChange('categoria', cat);
                      }}
                      style={[styles.catChip, selected && styles.catChipActive]}
                    >
                      <Text style={[styles.catChipText, selected && styles.catChipTextActive]}>
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
                <Pressable
                  onPress={() => {
                    setIsCustomCategory(true);
                    setCustomCategory('');
                  }}
                  style={[styles.catChip, isCustomCategory && styles.catChipActive]}
                >
                  <Text style={[styles.catChipText, isCustomCategory && styles.catChipTextActive]}>
                    + Nueva
                  </Text>
                </Pressable>
              </ScrollView>

              {isCustomCategory && (
                <>
                  <Text style={styles.label}>Nueva categoría</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ej. Inteligencia Artificial"
                    value={customCategory}
                    onChangeText={setCustomCategory}
                  />
                </>
              )}

              <Text style={styles.label}>Stock Total</Text>
              <TextInput
                style={styles.input}
                placeholder="5"
                keyboardType="numeric"
                value={bookForm.stockTotal}
                onChangeText={(t) => handleChange('stockTotal', t)}
              />

              <Pressable
                style={[styles.btnPrimary, savingBook && styles.btnDisabled]}
                onPress={handleSubmit}
                disabled={savingBook}
              >
                <Text style={styles.btnPrimaryText}>
                  {savingBook
                    ? 'Guardando...'
                    : editingBookId
                    ? 'Actualizar Libro'
                    : 'Guardar Libro'}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Registrar Devolución */}
      <Modal
        visible={Boolean(selectedLoan)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedLoan(null)}
      >
        <KeyboardAvoidingView behavior="padding" style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.rowBetween}>
                <Text style={styles.modalTitle}>Registrar Devolución</Text>
                <Pressable onPress={() => setSelectedLoan(null)}>
                  <X size={22} color="#475569" />
                </Pressable>
              </View>

              {selectedLoan && (
                <View style={styles.summaryBox}>
                  <Text style={styles.cardTitle}>
                    {selectedLoan.libro || selectedLoan.book?.titulo}
                  </Text>
                  <Text style={styles.cardSub}>
                    Alumno: {selectedLoan.usuario || selectedLoan.user?.nombre || 'N/A'}
                  </Text>
                </View>
              )}

              <Text style={styles.label}>Observaciones</Text>
              <TextInput
                style={styles.input}
                placeholder="Entregado en buen estado"
                value={observaciones}
                onChangeText={setObservaciones}
              />

              <Pressable
                style={[styles.btnPrimary, returningLoan && styles.btnDisabled]}
                onPress={handleReturn}
                disabled={returningLoan}
              >
                <Text style={styles.btnPrimaryText}>
                  {returningLoan ? 'Procesando...' : 'Confirmar Devolución'}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#0F172A' },
  logoutBtn: { padding: 8, backgroundColor: '#FEE2E2', borderRadius: 8 },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    marginHorizontal: 16,
    borderRadius: 10,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: '#1E3A8A' },
  segmentText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  segmentTextActive: { color: '#FFFFFF' },
  btnAddBook: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#1E3A8A',
    marginHorizontal: 16,
    marginBottom: 12,
    height: 44,
    borderRadius: 8,
  },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  cardSub: { fontSize: 14, color: '#475569', marginTop: 2 },
  cardMeta: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  btnEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  btnEditText: { color: '#1E3A8A', fontWeight: '600', fontSize: 13 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  bgSuccess: { backgroundColor: '#DCFCE7' },
  bgWarning: { backgroundColor: '#FEF3C7' },
  bgDanger: { backgroundColor: '#FEE2E2' },
  textSuccess: { color: '#166534', fontSize: 12, fontWeight: '600' },
  textWarning: { color: '#92400E', fontSize: 12, fontWeight: '600' },
  textDanger: { color: '#991B1B', fontSize: 12, fontWeight: '600' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    height: 44,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: '#0F172A' },
  roleSwitchRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 3,
    marginTop: 12,
  },
  roleOption: { flex: 1, paddingVertical: 7, alignItems: 'center', borderRadius: 6 },
  roleOptionActive: { backgroundColor: '#1E3A8A' },
  roleOptionText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  roleOptionTextActive: { color: '#FFFFFF' },
  btnDanger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    borderRadius: 8,
    height: 38,
    marginTop: 10,
  },
  btnDangerText: { color: '#991B1B', fontSize: 13, fontWeight: '600' },
  emptyText: { textAlign: 'center', color: '#64748B', marginTop: 32 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '85%',
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  summaryBox: { backgroundColor: '#F8FAFC', padding: 12, borderRadius: 8, marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '500', color: '#475569', marginBottom: 6 },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 12,
    color: '#0F172A',
  },
  btnRegenerate: {
    width: 44,
    height: 44,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    marginRight: 8,
  },
  catChipActive: { backgroundColor: '#1E3A8A' },
  catChipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  catChipTextActive: { color: '#FFFFFF' },
  btnPrimary: {
    height: 44,
    backgroundColor: '#1E3A8A',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnDisabled: { backgroundColor: '#94A3B8' },
  btnPrimaryText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
});