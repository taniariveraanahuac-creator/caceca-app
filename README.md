# Seguimiento CACECA — versión autónoma (GitHub Pages + Supabase)

Esta es la misma aplicación, pero corriendo en **tu dominio** y guardando todo en **tu propia base de datos**: claves de acceso, periodos, evidencias, archivos PDF y buzón. No depende de Claude.

- **Servidor y almacén:** Supabase (gratis: 500 MB de base de datos y 1 GB de archivos).
- **Hospedaje:** GitHub Pages (gratis).
- **Costo total:** $0.

---

## Paso 1 · Crea el proyecto en Supabase (5 minutos)

1. Entra a **supabase.com** → **Start your project** → crea tu cuenta (puedes entrar con GitHub).
2. **New project**. Nombre: `caceca`. Pon una contraseña de base de datos y **guárdala** donde no se pierda. Región: **East US (North Virginia)**. → **Create new project**.
3. Espera unos 2 minutos a que termine de aprovisionarse.

## Paso 2 · Instala la base de datos

1. En el menú izquierdo entra a **SQL Editor** → **New query**.
2. Abre el archivo **`setup.sql`** de este paquete, copia **todo** su contenido y pégalo ahí.
3. Botón **Run**. Debe decir *Success*.

Eso crea la tabla de datos, los perfiles, la seguridad por filas y el almacén de archivos `evidencias`.

## Paso 3 · Conecta la app con tu proyecto

1. En Supabase ve a **Settings → API**.
2. Copia dos valores:
   - **Project URL** (algo como `https://abcdefgh.supabase.co`)
   - **anon public** (una clave larga)
3. Abre **`config.js`** de este paquete con el Bloc de notas y sustituye los dos textos:

```js
window.SUPABASE_URL      = "https://abcdefgh.supabase.co";
window.SUPABASE_ANON_KEY = "eyJhbGciOi...";
```

> La clave `anon public` es pública por diseño: va dentro de la página. Lo que protege los datos son las políticas de seguridad que instaló `setup.sql`: **sin iniciar sesión no se lee ni se escribe nada**. Nunca pongas aquí la clave `service_role`.

## Paso 4 · Crea las cuentas del equipo

Ya no hay "claves" por licenciatura: cada persona entra con **su correo y su contraseña**.

1. En Supabase: **Authentication → Users → Add user → Create new user**.
2. Escribe su correo institucional y una contraseña temporal. **Marca "Auto Confirm User"**.
3. Repite para cada integrante.
4. Luego ve a **SQL Editor** y asigna el papel de cada quien (ajusta correos y nombres):

```sql
update public.profiles set role='LIDER', name='Mtra. Tania Rivera Lozano'
  where id=(select id from auth.users where email='tania@anahuac.mx');
update public.profiles set role='AUD',   name='Dra. Xareni Figueroa'
  where id=(select id from auth.users where email='xareni.figueroa@anahuac.mx');
update public.profiles set role='OBS',   name='Mtro. Pablo Sobrado'
  where id=(select id from auth.users where email='pablo.sobrado@anahuac.mx');
update public.profiles set role='LADE',  name='Mtra. Tania Rivera Lozano'
  where id=(select id from auth.users where email='coordadmin.uac@anahuac.mx');
update public.profiles set role='LME',   name='Mtra. Mary Janet Escobar Figueroa'
  where id=(select id from auth.users where email='CORREO@anahuac.mx');
update public.profiles set role='LNI',   name='Mtra. Cinthya Aranda de Paz'
  where id=(select id from auth.users where email='CORREO@anahuac.mx');
update public.profiles set role='LFCP',  name='Mtra. Berenice Muñoz Álvarez'
  where id=(select id from auth.users where email='CORREO@anahuac.mx');
```

Papeles válidos: `LIDER`, `AUD`, `OBS`, `LADE`, `LME`, `LNI`, `LFCP`, `LECTURA`.
Quien no tenga papel asignado entra como `LECTURA` (solo mira, no guarda).

## Paso 5 · Publica la página

1. En GitHub crea un repositorio **público** (por ejemplo `caceca-app`). Debe ser público para que GitHub Pages funcione con cuenta gratuita.
2. **Add file → Upload files** y sube: `index.html`, `config.js`, `supabase-shim.js` y la **carpeta `img`** completa.
3. **Settings → Pages** → *Source*: **Deploy from a branch** → rama `main`, carpeta `/ (root)` → **Save**.
4. En 1–2 minutos queda en `https://TU-USUARIO.github.io/caceca-app/`.

> Subir esto a un repositorio público expone el **membrete oficial** (`img/membrete.jpg`), las fotos y los correos del equipo. Si eso te preocupa, borra `img/membrete.jpg` antes de subir: solo se usa para imprimir oficios con membrete y seguirás teniendo esa función en la app de Claude.

## Paso 6 · Dominio propio (opcional)

GitHub no vende dominios. Cuando compres uno (GoDaddy, Namecheap, Cloudflare):

1. En el repo: **Add file → Create new file**, nombre exacto `CNAME`, y dentro solo tu dominio.
2. Con tu registrador: subdominio → registro **CNAME** hacia `TU-USUARIO.github.io`. Dominio raíz → 4 registros **A** a `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`.
3. En **Settings → Pages**, marca **Enforce HTTPS**.

---

## Cosas que debes saber

**Empieza vacía.** Esta instalación no trae los datos que ya tienes en la app de Claude: arranca sin periodos ni evidencias. Las dos pueden convivir, pero son bases separadas. Si quieres que pase la información de una a otra, se puede hacer con un script de migración.

**Los archivos de evidencia quedan accesibles por su enlace.** El almacén es público por URL, con nombres aleatorios imposibles de adivinar, porque la app enlaza los PDF directamente. Quien tenga el enlace exacto de un archivo puede abrirlo sin iniciar sesión. La base de datos sí está cerrada: sin sesión no se ve nada.

**Dónde viven las evidencias.** En los servidores de Supabase, no en infraestructura de la Anáhuac. Para una acreditación eso es una decisión institucional que te corresponde tomar.

**El apartado "Claves" de Gestión ya no sirve** en esta versión: el acceso ahora es por correo y contraseña desde Supabase. Lo dejé en la interfaz para no alterar el resto de la app.

**Para cerrar sesión**, usa el botón *Cerrar sesión* de la app: ahora cierra también la sesión de Supabase.
