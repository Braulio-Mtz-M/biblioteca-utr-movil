# Sistema de Gestión Bibliotecaria UTR — Aplicación Móvil (Proyecto A)

Aplicación móvil multiplataforma desarrollada con **React Native y Expo** para la consulta del catálogo bibliográfico, solicitud de préstamos estudiantiles y administración bibliotecaria de la **Universidad Tecnológica El Retoño (UTR)**.

## Tecnologías Utilizadas

* **Core:** React Native, Expo SDK, JavaScript (ES6+)
* **Navegación:** React Navigation (Native Stack & Bottom Tabs)
* **Almacenamiento Seguro:** `expo-secure-store` para el resguardo cifrado del JWT y sesión del usuario
* **Iconografía:** Lucide React Native (`lucide-react-native` & `react-native-svg`)
* **Seguridad y Autenticación:** Esquema Doble JWT (`x-api-token` + `Authorization: Bearer`) con interceptores automáticos para respuestas `401` y `403`

## Arquitectura del Proyecto

```text
├── App.js                      # Navegación condicional por sesión y rol (Admin vs Estudiante)
├── app.json                    # Configuración de Expo y paquete Android (com.utr.bibliotecautr)
├── .env.example                # Plantilla de variables de entorno públicas de Expo
└── src/
    ├── context/
    │   └── AuthContext.js      # Estado global de sesión JWT con persistencia en SecureStore
    ├── screens/
    │   ├── AdminScreen.js      # Panel administrativo (Libros, Préstamos, Usuarios y Bajas)
    │   ├── CatalogScreen.js    # Catálogo con FlatList, búsqueda, filtros y modal de préstamo
    │   ├── LoginScreen.js      # Inicio de sesión institucional
    │   ├── MyLoansScreen.js    # Historial de préstamos del estudiante
    │   └── RegisterScreen.js   # Registro de nuevos estudiantes
    ├── services/
    │   ├── apiFetch.js         # Cliente HTTP genérico con inyección de doble token
    │   └── bibliotecaService.js# Servicios REST para /auth, /books, /loans y /users
    └── utils/
        └── isbnGenerator.js    # Generador automático de códigos ISBN-13 con dígito verificador
```

## Funcionalidades por Rol

### Estudiante (`USER`)
* **Autenticación Persistente:** Registro de cuenta nueva e inicio de sesión resguardado con `expo-secure-store`.
* **Catálogo Bibliográfico:** Listado nativo (`FlatList`) con búsqueda en tiempo real por título o autor y filtrado por categorías.
* **Solicitud de Préstamos:** Modal inferior interactivo para reservar ejemplares disponibles con fecha estimada de devolución.
* **Historial de Préstamos:** Consulta de libros solicitados y seguimiento de estatus (`PRESTADO` / `DEVUELTO`).

### Administrador (`ADMIN`)
* **Vista Aislada:** Acceso directo y exclusivo al panel administrativo, restringiendo vistas y pestañas de estudiante.
* **Gestión de Inventario:** Alta y edición de libros con asignación automática de **ISBN-13**, creación de **categorías dinámicas** y control de disponibilidad.
* **Control de Préstamos:** Listado general de préstamos y registro de devoluciones con observaciones de recepción.
* **Gestión de Usuarios:** Búsqueda por nombre o matrícula, cambio de roles (`USER` / `ADMIN`) y baja lógica de cuentas.

## Instalación y Ejecución Local

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/Braulio-Mtz-M/biblioteca-utr-movil.git
   cd biblioteca-utr-movil
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   Crea un archivo `.env` en la raíz del proyecto tomando como base `.env.example`:
   ```env
   EXPO_PUBLIC_API_BASE_URL=https://proyecto-idgs9-v1.onrender.com
   EXPO_PUBLIC_API_APP_TOKEN=tu_token_de_aplicacion_aqui
   ```

4. **Iniciar el servidor de desarrollo (Expo Go):**
   ```bash
   npx expo start -c
   ```

## Compilación Local del APK (Android)

Para generar el instalable de producción de forma local sin depender de servicios en la nube:

1. **Generar el proyecto nativo de Android:**
   ```bash
   npx expo prebuild --platform android
   ```

2. **Compilar el paquete release con Gradle:**
   ```bash
   cd android
   ./gradlew assembleRelease
   ```
   El archivo final se generará en `android/app/build/outputs/apk/release/app-release.apk`.

## Flujo de Trabajo (GitFlow)

* `main`: Código estable listo para producción y compilación de APK.
* `develop`: Rama de integración continua de funcionalidades completadas.
* `feature/*`: Ramas individuales por módulo (`feature/auth-y-vistas-usuario`, `feature/panel-admin`).

## Autor

* **Braulio Martínez Mora** — Ingeniería en Desarrollo y Gestión de Software (IDGS), Universidad Tecnológica El Retoño (Equipo A2).