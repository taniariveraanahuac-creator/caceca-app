/* ============================================================
   Adaptador Supabase para la app de seguimiento CACECA.
   Implementa la misma interfaz que el entorno de artefactos de
   Claude (claude.use('db' | 'assets' | 'user')), de modo que el
   código de la aplicación funciona sin cambios.
   ============================================================ */
(function () {
  var BUCKET = 'evidencias';
  var URL_ = (window.SUPABASE_URL || '').replace(/\/+$/, '');
  var KEY_ = window.SUPABASE_ANON_KEY || '';

  function pantalla(titulo, cuerpo) {
    document.body.innerHTML =
      '<div style="font-family:Inter,system-ui,sans-serif;max-width:620px;margin:12vh auto;padding:30px;' +
      'border:1px solid #E2DBCF;border-radius:18px;background:#fff;line-height:1.6">' +
      '<h2 style="font-family:\'Space Grotesk\',system-ui;margin:0 0 10px;font-size:23px">' + titulo + '</h2>' +
      '<div style="color:#1B2433">' + cuerpo + '</div></div>';
  }

  if (!URL_ || !KEY_ || /TU_/.test(URL_) || /TU_/.test(KEY_)) {
    pantalla('Falta configurar la conexión',
      '<p>Abre el archivo <b>config.js</b> y escribe ahí la <b>Project URL</b> y la clave <b>anon public</b> de tu proyecto de Supabase.</p>' +
      '<p style="color:#5B6472;font-size:14px">Las encuentras en Supabase → Settings → API.</p>');
    return;
  }
  if (!window.supabase || !window.supabase.createClient) {
    pantalla('No se pudo cargar Supabase',
      '<p>No se descargó la librería de Supabase. Revisa tu conexión a internet y recarga la página.</p>');
    return;
  }

  var sb = window.supabase.createClient(URL_, KEY_);
  var ME = null, PROF = null;

  /* ---------- Inicio de sesión ---------- */
  function login() {
    return new Promise(function (resolve) {
      var w = document.createElement('div');
      w.setAttribute('style', 'position:fixed;inset:0;z-index:99999;background:linear-gradient(160deg,#0A1128,#1B2A52);display:grid;place-items:center;padding:20px;font-family:Inter,system-ui,sans-serif');
      w.innerHTML =
        '<form style="background:#fff;padding:30px;border-radius:18px;width:min(100%,390px);box-shadow:0 24px 60px rgba(0,0,0,.35)">' +
        '<h2 style="font-family:\'Space Grotesk\',system-ui;margin:0 0 2px;font-size:23px;color:#1B2433">Seguimiento CACECA</h2>' +
        '<p style="color:#5B6472;font-size:13.5px;margin:0 0 18px">Escuela Internacional de Negocios · Anáhuac Cancún</p>' +
        '<label style="font-size:13px;font-weight:700;color:#1B2433">Correo</label>' +
        '<input name="e" type="email" required autocomplete="username" style="width:100%;box-sizing:border-box;padding:11px;margin:5px 0 13px;border:1px solid #E2DBCF;border-radius:10px;font-size:15px">' +
        '<label style="font-size:13px;font-weight:700;color:#1B2433">Contraseña</label>' +
        '<input name="p" type="password" required autocomplete="current-password" style="width:100%;box-sizing:border-box;padding:11px;margin:5px 0 16px;border:1px solid #E2DBCF;border-radius:10px;font-size:15px">' +
        '<button style="width:100%;padding:12px;background:#E8551E;color:#fff;border:0;border-radius:10px;font-weight:700;font-size:15px;cursor:pointer">Entrar</button>' +
        '<div data-err style="color:#B3261E;font-size:13px;margin-top:12px"></div>' +
        '</form>';
      document.body.appendChild(w);
      w.querySelector('form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var f = ev.target, b = f.querySelector('button'), er = f.querySelector('[data-err]');
        b.disabled = true; b.textContent = 'Entrando…'; er.textContent = '';
        sb.auth.signInWithPassword({ email: f.e.value.trim(), password: f.p.value }).then(function (r) {
          if (r.error) {
            er.textContent = r.error.message === 'Invalid login credentials'
              ? 'Correo o contraseña incorrectos.'
              : 'No se pudo entrar: ' + r.error.message;
            b.disabled = false; b.textContent = 'Entrar'; return;
          }
          w.remove(); resolve(r.data.user);
        });
      });
    });
  }

  /* ---------- Errores con los códigos que la app entiende ---------- */
  function mapErr(e) {
    var m = (e && e.message) || '';
    var err = new Error(m);
    if (/row-level security|permission|denied|JWT/i.test(m)) err.code = 'invalid_argument';
    else if (/quota|storage|exceeded/i.test(m)) err.code = 'quota_or_state';
    else err.code = 'unavailable';
    return err;
  }
  function cut(p) { var i = p.lastIndexOf('/'); return [p.slice(0, i), p.slice(i + 1)]; }
  function snap(rows) {
    return {
      docs: (rows || []).map(function (r) {
        return { id: r.id, exists: true, data: function () { return r.data || {}; } };
      })
    };
  }

  /* ---------- Base de datos ---------- */
  var db = {
    doc: function (path) {
      var pr = cut(path), col = pr[0], id = pr[1];
      return {
        set: function (data) {
          return sb.from('docs').upsert({ col: col, id: id, data: data, updated_at: new Date().toISOString() })
            .then(function (r) { if (r.error) throw mapErr(r.error); });
        },
        get: function () {
          return sb.from('docs').select('data').eq('col', col).eq('id', id).maybeSingle()
            .then(function (r) {
              if (r.error) throw mapErr(r.error);
              return { exists: !!r.data, data: function () { return r.data ? r.data.data : {}; } };
            });
        }
      };
    },
    collection: function (col) {
      var filtros = [];
      var api = {
        where: function (campo, _op, valor) { filtros.push([campo, valor]); return api; },
        add: function (data) {
          var id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2));
          return sb.from('docs').insert({ col: col, id: id, data: data })
            .then(function (r) { if (r.error) throw mapErr(r.error); return { id: id }; });
        },
        get: function () {
          return sb.from('docs').select('id,data').eq('col', col)
            .then(function (r) { if (r.error) throw mapErr(r.error); return snap(r.data); });
        },
        onSnapshot: function (cb, onErr) {
          var vivo = true, canal = null;
          function traer() {
            sb.from('docs').select('id,data').eq('col', col).then(function (r) {
              if (!vivo) return;
              if (r.error) { if (onErr) onErr(mapErr(r.error)); return; }
              var filas = r.data || [];
              if (filtros.length) filas = filas.filter(function (f) {
                return filtros.every(function (p) { return f.data && f.data[p[0]] === p[1]; });
              });
              cb(snap(filas));
            });
          }
          traer();
          try {
            canal = sb.channel('c' + Math.random().toString(36).slice(2))
              .on('postgres_changes',
                { event: '*', schema: 'public', table: 'docs', filter: 'col=eq.' + col },
                traer)
              .subscribe();
          } catch (e) { /* sin tiempo real: queda la carga inicial */ }
          return function () { vivo = false; if (canal) { try { sb.removeChannel(canal); } catch (e) {} } };
        }
      };
      return api;
    }
  };

  /* ---------- Archivos de evidencia ---------- */
  var assets = {
    upload: function (file, opt) {
      var ext = (file.name.split('.').pop() || 'bin').toLowerCase();
      var ruta = Date.now() + '-' + Math.random().toString(36).slice(2, 12) + '.' + ext;
      return sb.storage.from(BUCKET).upload(ruta, file, { contentType: file.type || undefined, upsert: false })
        .then(function (r) {
          if (r.error) {
            var e = new Error(r.error.message);
            e.code = /size|large/i.test(r.error.message) ? 'too_large' : 'quota_or_state';
            throw e;
          }
          return { id: ruta, contentType: file.type || '', sizeBytes: file.size };
        });
    },
    list: function () {
      return sb.storage.from(BUCKET).list('', { limit: 1000 }).then(function (r) {
        var f = r.data || [];
        var bytes = f.reduce(function (s, x) { return s + ((x.metadata && x.metadata.size) || 0); }, 0);
        return { usage: { files: f.length, maxFiles: 5000, bytes: bytes, maxBytes: 1073741824 } };
      });
    }
  };
  window.BLOB_BASE = URL_ + '/storage/v1/object/public/' + BUCKET + '/';

  /* ---------- Identidad y permisos ---------- */
  var user = {
    id: function () { return Promise.resolve(ME ? ME.id : null); },
    canEdit: function () { return Promise.resolve(!!PROF && PROF.role !== 'LECTURA'); },
    isOwner: function () { return Promise.resolve(!!PROF && PROF.role === 'LIDER'); },
    profiles: function (ids) {
      return sb.from('profiles').select('id,name').in('id', ids || []).then(function (r) {
        var o = {}; (r.data || []).forEach(function (p) { o[p.id] = { name: p.name }; }); return o;
      });
    }
  };

  /* ---------- Arranque ---------- */
  (function boot() {
    sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      return s ? s.user : login();
    }).then(function (u) {
      ME = u;
      return sb.from('profiles').select('id,name,role').eq('id', u.id).maybeSingle();
    }).then(function (r) {
      PROF = (r && r.data) || { role: 'LECTURA', name: 'Participante' };
      window.__ROLE = PROF.role;
      window.__PERFIL = PROF;
      window.claude = {
        use: function (q) {
          if (q === 'db') return Promise.resolve(db);
          if (q === 'assets') return Promise.resolve(assets);
          if (q === 'user') return Promise.resolve(user);
          return Promise.reject(new Error('no disponible'));
        }
      };
    }).catch(function (e) {
      pantalla('No se pudo conectar',
        '<p>' + ((e && e.message) || 'Error desconocido') + '</p>' +
        '<p style="color:#5B6472;font-size:14px">Verifica que corriste <b>setup.sql</b> en Supabase y que config.js tiene los datos correctos.</p>');
    });
  })();

  /* Cerrar sesión desde la consola o un botón: window.salir() */
  window.salir = function () { sb.auth.signOut().then(function () { location.reload(); }); };
})();
