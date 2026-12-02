import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Icon } from './components/Icon'
import type { IconName } from './components/Icon'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || '/api'
const TODAY = new Date().toISOString().slice(0, 10)
const CURRENT_YEAR = new Date().getFullYear()
const IVA_RATE = 0.15

interface Cliente {
  codigo?: number
  nombre: string
  correo: string
}

interface Producto {
  codigo?: number
  nombre: string
  descripcion: string
  precio: number
  stock: number
}

type ProductoForm = Omit<Producto, 'codigo' | 'precio' | 'stock'> & {
  precio: string
  stock: string
}

interface Detalle {
  codigo: number
  cod_producto: number
  cantidad: number
  subtotal: number
}

interface DetalleBorrador {
  id: number
  cod_producto: number
  cantidad: number
}

interface Factura {
  codigo: string
  fecha: string
  cod_cliente: number
  descuento: number
  iva: number
  total: number
  total_a_pagar: number
  detalles_factura: Detalle[]
}

type Tab = 'clientes' | 'productos' | 'facturas'

const navigation: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'clientes', label: 'Clientes', icon: 'users' },
  { id: 'productos', label: 'Productos', icon: 'box' },
  { id: 'facturas', label: 'Facturación', icon: 'receipt' },
]

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('token')
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(body.mensaje || body.detail || `Error HTTP ${response.status}`)
  }
  return body as T
}

function confirmDelete(entity: string, name: string) {
  return window.confirm(`¿Estás seguro de que deseas eliminar ${entity} "${name}"? Esta acción no se puede deshacer.`)
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [role, setRole] = useState(localStorage.getItem('role') || '')
  const [tab, setTab] = useState<Tab>('clientes')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const notify = useCallback((text: string) => {
    setError('')
    setMessage(text)
  }, [])
  const fail = useCallback((exception: unknown) => {
    setMessage('')
    setError(exception instanceof Error ? exception.message : 'Ocurrió un error')
  }, [])

  if (!token) {
    return (
      <Login onLogin={(newToken, username, newRole) => {
        localStorage.setItem('token', newToken)
        localStorage.setItem('role', newRole)
        localStorage.setItem('username', username)
        setToken(newToken)
        setRole(newRole)
      }} />
    )
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('username')
    setToken(null)
    setRole('')
  }
  const username = localStorage.getItem('username') || 'Usuario'
  const activeSection = navigation.find(item => item.id === tab)?.label || 'Panel'

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Sistema Facturación, inicio">
          <span className="brand-mark"><Icon name="spark" size={21} /></span>
          <span className="brand-name">Sistema <span>Facturación</span></span>
        </a>

        <div className="sidebar-caption">ESPACIO DE TRABAJO</div>
        <nav className="side-nav" aria-label="Navegación principal">
          {navigation.map(item => (
            <button
              className={`nav-item ${tab === item.id ? 'active' : ''}`}
              key={item.id}
              onClick={() => setTab(item.id)}
              aria-current={tab === item.id ? 'page' : undefined}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {tab === item.id && <span className="nav-indicator" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-note">
          <span className="note-icon"><Icon name="shield" size={18} /></span>
          <p>Tu operación, organizada en un solo lugar.</p>
          <span>Gestión simple. Decisiones claras.</span>
        </div>

        <div className="sidebar-profile">
          <span className="avatar">{username.slice(0, 1).toUpperCase()}</span>
          <span className="profile-copy">
            <strong>{username}</strong>
            <small>{role || 'Usuario'}</small>
          </span>
          <button className="icon-button logout-button" onClick={logout} title="Cerrar sesión" aria-label="Cerrar sesión">
            <Icon name="logout" size={18} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs"><span>Espacio de trabajo</span><b>/</b><strong>{activeSection}</strong></div>
          <div className="topbar-user">
            <span className="topbar-status"><span /> Sesión activa</span>
            <span className="topbar-divider" />
            <span className="avatar avatar-small">{username.slice(0, 1).toUpperCase()}</span>
            <span className="topbar-name">{username}</span>
          </div>
        </header>

        <div className="page-content">
          {(message || error) && (
            <div className={`alert ${error ? 'error' : 'success'}`} role="status">
              <Icon name={error ? 'shield' : 'check'} size={18} />
              <span>{error || message}</span>
              <button className="alert-close" onClick={() => { setMessage(''); setError('') }} aria-label="Cerrar notificación">×</button>
            </div>
          )}
          {tab === 'clientes' && <Clientes onSuccess={notify} onError={fail} />}
          {tab === 'productos' && <Productos onSuccess={notify} onError={fail} />}
          {tab === 'facturas' && <Facturas isAdmin={role === 'ADMINISTRADOR'} onSuccess={notify} onError={fail} />}
        </div>
        <footer className="page-footer"><span>Sistema Facturación · Administración</span><span>Gestión comercial</span></footer>
      </main>
    </div>
  )
}

function Login({ onLogin }: {
  onLogin: (token: string, username: string, role: string) => void
}) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!username.trim() || !password) {
      setError('Escribe tu usuario y contraseña')
      return
    }
    if (username.trim().length > 50 || password.length > 72) {
      setError('El usuario admite hasta 50 caracteres y la contraseña hasta 72')
      return
    }
    setLoading(true)
    try {
      const result = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      })
      const body = await result.json()
      if (!result.ok) throw new Error(body.mensaje || 'No se pudo iniciar sesión')
      onLogin(body.token, body.username, body.role)
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'No se pudo iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-showcase">
        <a className="brand brand-light" href="#" aria-label="Sistema Facturación">
          <span className="brand-mark"><Icon name="spark" size={21} /></span>
          <span className="brand-name">Sistema <span>Facturación</span></span>
        </a>
        <div className="showcase-content">
          <div className="showcase-kicker"><span /> CONTROL · CLARIDAD · CRECIMIENTO</div>
          <h1>Tus operaciones,<br />en <em>armonía.</em></h1>
          <p>Una forma más clara de gestionar clientes, productos y facturación desde un mismo espacio.</p>
          <div className="showcase-card">
            <div className="showcase-card-icon"><Icon name="receipt" size={20} /></div>
            <div><strong>Todo en orden</strong><span>Tu gestión comercial, sin complicaciones.</span></div>
            <Icon name="check" size={18} />
          </div>
        </div>
        <div className="showcase-footnote"><span>01</span> Plataforma de gestión comercial</div>
      </section>

      <section className="login-panel">
        <div className="login-form-wrap">
          <div className="login-mobile-brand brand">
            <span className="brand-mark"><Icon name="spark" size={21} /></span>
            <span className="brand-name">Sistema <span>Facturación</span></span>
          </div>
          <div className="login-heading-icon"><Icon name="shield" size={21} /></div>
          <p className="eyebrow">QUÉ BUENO TENERTE DE VUELTA</p>
          <h2>Inicia sesión</h2>
          <p className="login-subtitle">Ingresa tus credenciales para continuar a tu espacio de trabajo.</p>

          <form className="login-form" onSubmit={submit}>
            <label className="field">
              <span>Usuario</span>
              <input
                required
                maxLength={50}
                autoComplete="username"
                placeholder="Tu nombre de usuario"
                value={username}
                onChange={event => setUsername(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Contraseña</span>
              <input
                required
                maxLength={72}
                type="password"
                autoComplete="current-password"
                placeholder="Ingresa tu contraseña"
                value={password}
                onChange={event => setPassword(event.target.value)}
              />
            </label>
            {error && <div className="login-error" role="alert"><Icon name="shield" size={17} />{error}</div>}
            <button className="button button-primary login-submit" type="submit" disabled={loading}>
              <span>{loading ? 'Validando acceso...' : 'Entrar a mi espacio'}</span>
              <Icon name="login" size={18} />
            </button>
          </form>
          <div className="login-security"><Icon name="shield" size={15} /> Acceso protegido · Credenciales configuradas para tu entorno</div>
        </div>
        <div className="login-bottom">© {CURRENT_YEAR} Sistema Facturación · Gestión comercial</div>
      </section>
    </main>
  )
}

type Actions = {
  onSuccess: (text: string) => void
  onError: (error: unknown) => void
}

function PageHeading({ icon, eyebrow, title, description, metric }: {
  icon: IconName
  eyebrow: string
  title: string
  description: string
  metric?: string
}) {
  return (
    <div className="page-heading">
      <div className="heading-icon"><Icon name={icon} size={23} /></div>
      <div className="heading-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="heading-description">{description}</p>
      </div>
      {metric && <div className="heading-metric"><span className="metric-dot" />{metric}</div>}
    </div>
  )
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name="spark" size={21} /></span>
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
  )
}

function Clientes({ onSuccess, onError }: Actions) {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [editing, setEditing] = useState<number | null>(null)
  const [form, setForm] = useState<Cliente>({ nombre: '', correo: '' })
  const load = useCallback(() => api<Cliente[]>('/clientes').then(setClientes).catch(onError), [onError])
  useEffect(() => { void load() }, [load])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const nombre = form.nombre.trim()
    const correo = form.correo.trim()
    if (!nombre) {
      onError(new Error('El nombre es obligatorio'))
      return
    }
    if (nombre.length > 60) {
      onError(new Error('El nombre admite hasta 60 caracteres'))
      return
    }
    if (/[<>]/.test(nombre)) {
      onError(new Error('No se permiten los caracteres < y > en el nombre'))
      return
    }
    if (correo.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) {
      onError(new Error('Completa el nombre y proporciona un correo válido'))
      return
    }
    const data = { nombre, correo }
    try {
      if (editing) {
        await api(`/clientes/${editing}`, { method: 'PATCH', body: JSON.stringify(data) })
        onSuccess('Cliente actualizado')
      } else {
        await api('/clientes', { method: 'POST', body: JSON.stringify(data) })
        onSuccess('Cliente registrado')
      }
      setEditing(null)
      setForm({ nombre: '', correo: '' })
      load()
    } catch (exception) {
      onError(exception)
    }
  }

  const remove = async (codigo: number, nombre: string) => {
    if (!confirmDelete('al cliente', nombre)) return
    try {
      await api(`/clientes/${codigo}`, { method: 'DELETE' })
      onSuccess('Cliente eliminado')
      load()
    } catch (exception) {
      onError(exception)
    }
  }

  const cancel = () => { setEditing(null); setForm({ nombre: '', correo: '' }) }

  return (
    <section className="section-view">
      <PageHeading icon="users" eyebrow="RELACIONES Y CONTACTOS" title="Clientes" description="Administra tu cartera de clientes y mantén su información siempre al día." metric={`${clientes.length} ${clientes.length === 1 ? 'cliente' : 'clientes'}`} />
      <div className="workspace-grid">
        <section className="surface form-panel">
          <div className="panel-heading">
            <div><span className="panel-kicker">{editing ? 'ACTUALIZACIÓN' : 'NUEVO REGISTRO'}</span><h2>{editing ? 'Editar cliente' : 'Agregar cliente'}</h2></div>
            <span className="panel-icon"><Icon name={editing ? 'edit' : 'plus'} size={19} /></span>
          </div>
          <p className="panel-description">Completa los datos de contacto para guardar el registro.</p>
          <form className="stack-form" onSubmit={submit}>
            <label className="field"><span>Nombre completo</span><input required maxLength={60} placeholder="Ej. María García" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} /></label>
            <label className="field"><span>Correo electrónico</span><input required maxLength={120} type="email" placeholder="nombre@empresa.com" value={form.correo} onChange={e => setForm({ ...form, correo: e.target.value })} /></label>
            <div className="form-actions">
              <button className="button button-primary" type="submit"><Icon name={editing ? 'check' : 'plus'} size={17} />{editing ? 'Guardar cambios' : 'Crear cliente'}</button>
              {editing && <button className="button button-secondary" type="button" onClick={cancel}>Cancelar</button>}
            </div>
          </form>
        </section>

        <section className="surface list-panel">
          <div className="panel-heading list-heading">
            <div><span className="panel-kicker">DIRECTORIO</span><h2>Tu cartera</h2></div>
            <span className="count-pill">{clientes.length} registros</span>
          </div>
          {clientes.length === 0 ? <EmptyState title="Aún no hay clientes" description="Cuando registres un cliente, aparecerá aquí." /> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>CLIENTE</th><th>CORREO ELECTRÓNICO</th><th className="actions-heading">ACCIONES</th></tr></thead>
                <tbody>{clientes.map(cliente => (
                  <tr key={cliente.codigo}>
                    <td><div className="table-person"><span className="table-avatar">{cliente.nombre.slice(0, 1).toUpperCase()}</span><span><strong>{cliente.nombre}</strong><small>Registro #{cliente.codigo}</small></span></div></td>
                    <td className="muted-cell">{cliente.correo}</td>
                    <td><div className="row-actions">
                      <button className="icon-button edit-action" title="Editar cliente" aria-label={`Editar ${cliente.nombre}`} onClick={() => { setEditing(cliente.codigo!); setForm(cliente) }}><Icon name="edit" size={16} /></button>
                      <button className="icon-button delete-action" title="Eliminar cliente" aria-label={`Eliminar ${cliente.nombre}`} onClick={() => void remove(cliente.codigo!, cliente.nombre)}><Icon name="trash" size={16} /></button>
                    </div></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}

function Productos({ onSuccess, onError }: Actions) {
  const [productos, setProductos] = useState<Producto[]>([])
  const [editing, setEditing] = useState<number | null>(null)
  const [form, setForm] = useState<ProductoForm>({ nombre: '', descripcion: '', precio: '', stock: '0' })
  const load = useCallback(() => api<Producto[]>('/productos').then(setProductos).catch(onError), [onError])
  useEffect(() => { void load() }, [load])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const nombre = form.nombre.trim()
    const descripcion = form.descripcion.trim()
    const precio = Number(form.precio)
    const stock = Number(form.stock)
    if (!nombre || nombre.length > 20 || /[<>]/.test(nombre)) {
      onError(new Error('El nombre es obligatorio, admite hasta 20 caracteres y no puede contener < ni >'))
      return
    }
    if (!descripcion || descripcion.length > 100 || /[<>]/.test(descripcion)) {
      onError(new Error('La descripción es obligatoria, admite hasta 100 caracteres y no puede contener < ni >'))
      return
    }
    if (!Number.isFinite(precio) || precio <= 0 || precio > 1000000) {
      onError(new Error('El precio debe ser mayor que 0 y no superar 1 000 000'))
      return
    }
    if (!form.stock.trim() || !Number.isInteger(stock) || stock < 0 || stock > 1000000) {
      onError(new Error('El stock debe ser un entero entre 0 y 1 000 000'))
      return
    }
    const data = { nombre, descripcion, precio, stock }
    try {
      if (editing) {
        await api(`/productos/${editing}`, { method: 'PATCH', body: JSON.stringify(data) })
        onSuccess('Producto actualizado')
      } else {
        await api('/productos', { method: 'POST', body: JSON.stringify(data) })
        onSuccess('Producto registrado')
      }
      setEditing(null)
      setForm({ nombre: '', descripcion: '', precio: '', stock: '0' })
      load()
    } catch (exception) {
      onError(exception)
    }
  }

  const remove = async (codigo: number, nombre: string) => {
    if (!confirmDelete('el producto', nombre)) return
    try {
      await api(`/productos/${codigo}`, { method: 'DELETE' })
      onSuccess('Producto eliminado')
      load()
    } catch (exception) {
      onError(exception)
    }
  }
  const cancel = () => { setEditing(null); setForm({ nombre: '', descripcion: '', precio: '', stock: '0' }) }

  return (
    <section className="section-view">
      <PageHeading icon="box" eyebrow="CATÁLOGO COMERCIAL" title="Productos" description="Organiza tu catálogo, controla existencias y mantén tus precios actualizados." metric={`${productos.length} ${productos.length === 1 ? 'producto' : 'productos'}`} />
      <div className="workspace-grid">
        <section className="surface form-panel">
          <div className="panel-heading">
            <div><span className="panel-kicker">{editing ? 'ACTUALIZACIÓN' : 'NUEVO REGISTRO'}</span><h2>{editing ? 'Editar producto' : 'Agregar producto'}</h2></div>
            <span className="panel-icon"><Icon name={editing ? 'edit' : 'plus'} size={19} /></span>
          </div>
          <p className="panel-description">Añade la información del producto a tu catálogo.</p>
          <form className="stack-form" onSubmit={submit}>
            <label className="field"><span>Nombre del producto</span><input required maxLength={20} placeholder="Ej. Agenda clásica" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} /></label>
            <label className="field"><span>Descripción</span><input required maxLength={100} placeholder="Describe brevemente el producto" value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} /></label>
            <div className="field-row">
              <label className="field"><span>Precio</span><div className="input-affix"><span>$</span><input required type="number" min="0.01" max="1000000" step="0.01" value={form.precio} onChange={e => setForm({ ...form, precio: e.target.value })} /></div></label>
              <label className="field"><span>Stock</span><input required type="number" min="0" max="1000000" step="1" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} /></label>
            </div>
            <div className="form-actions">
              <button className="button button-primary" type="submit"><Icon name={editing ? 'check' : 'plus'} size={17} />{editing ? 'Guardar cambios' : 'Crear producto'}</button>
              {editing && <button className="button button-secondary" type="button" onClick={cancel}>Cancelar</button>}
            </div>
          </form>
        </section>

        <section className="surface list-panel">
          <div className="panel-heading list-heading">
            <div><span className="panel-kicker">INVENTARIO</span><h2>Catálogo</h2></div>
            <span className="count-pill">{productos.length} registros</span>
          </div>
          {productos.length === 0 ? <EmptyState title="Tu catálogo está vacío" description="Agrega un producto para empezar a organizar tu inventario." /> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>PRODUCTO</th><th>PRECIO</th><th>STOCK</th><th className="actions-heading">ACCIONES</th></tr></thead>
                <tbody>{productos.map(producto => (
                  <tr key={producto.codigo}>
                    <td><div className="table-person"><span className="product-avatar"><Icon name="box" size={17} /></span><span><strong>{producto.nombre}</strong><small>{producto.descripcion}</small></span></div></td>
                    <td className="price-cell">${Number(producto.precio).toFixed(2)}</td>
                    <td><span className={`stock-pill ${producto.stock === 0 ? 'stock-empty' : ''}`}>{producto.stock} unidades</span></td>
                    <td><div className="row-actions">
                      <button className="icon-button edit-action" title="Editar producto" aria-label={`Editar ${producto.nombre}`} onClick={() => {
                        setEditing(producto.codigo!)
                        setForm({ nombre: producto.nombre, descripcion: producto.descripcion, precio: String(producto.precio), stock: String(producto.stock) })
                      }}><Icon name="edit" size={16} /></button>
                      <button className="icon-button delete-action" title="Eliminar producto" aria-label={`Eliminar ${producto.nombre}`} onClick={() => void remove(producto.codigo!, producto.nombre)}><Icon name="trash" size={16} /></button>
                    </div></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}

function Facturas({ isAdmin, onSuccess, onError }: Actions & { isAdmin: boolean }) {
  const [facturas, setFacturas] = useState<Factura[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [form, setForm] = useState({ codigo: '', fecha: TODAY, cod_cliente: 0, descuento: 0 })
  const [lineas, setLineas] = useState<DetalleBorrador[]>([{ id: 1, cod_producto: 0, cantidad: 1 }])
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => api<Factura[]>('/facturas').then(setFacturas).catch(onError), [onError])
  useEffect(() => {
    void load()
    api<Cliente[]>('/clientes').then(setClientes).catch(onError)
    api<Producto[]>('/productos').then(setProductos).catch(onError)
  }, [load, onError])

  const agregarLinea = () => setLineas(current => [
    ...current,
    {
      id: current.reduce((maximo, linea) => Math.max(maximo, linea.id), 0) + 1,
      cod_producto: 0,
      cantidad: 1,
    },
  ])
  const actualizarLinea = (id: number, cambios: Partial<DetalleBorrador>) => {
    setLineas(current => current.map(linea => linea.id === id ? { ...linea, ...cambios } : linea))
  }
  const quitarLinea = (id: number) => {
    setLineas(current => current.length > 1 ? current.filter(linea => linea.id !== id) : current)
  }

  const crear = async (event: FormEvent) => {
    event.preventDefault()
    if (!isAdmin) {
      onError(new Error('Solo el administrador puede crear facturas'))
      return
    }
    const codigo = form.codigo
    if (!/^[A-Za-z0-9-]{1,20}$/.test(codigo)) {
      onError(new Error('El código admite de 1 a 20 letras, números y guiones'))
      return
    }
    if (!form.fecha) {
      onError(new Error('Selecciona la fecha'))
      return
    }
    if (!clientes.some(cliente => cliente.codigo === form.cod_cliente)) {
      onError(new Error('Selecciona un cliente válido'))
      return
    }
    if (lineas.some(linea =>
      !productos.some(producto => producto.codigo === linea.cod_producto) ||
      !Number.isInteger(linea.cantidad) ||
      linea.cantidad < 1 ||
      linea.cantidad > 10000
    )) {
      onError(new Error('Selecciona un producto y una cantidad entera entre 1 y 10 000 en cada detalle'))
      return
    }
    if (!Number.isFinite(form.descuento) || form.descuento < 0 || form.descuento > subtotalEstimado) {
      onError(new Error('El descuento debe estar entre 0 y el total de productos'))
      return
    }
    setSaving(true)
    try {
      await api('/facturas', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          codigo,
          detalles_factura: lineas.map(({ cod_producto, cantidad }) => ({ cod_producto, cantidad })),
        }),
      })
      onSuccess('Factura registrada con sus productos')
      setForm({ codigo: '', fecha: TODAY, cod_cliente: 0, descuento: 0 })
      setLineas([{ id: 1, cod_producto: 0, cantidad: 1 }])
      load()
    } catch (exception) {
      onError(exception)
    } finally {
      setSaving(false)
    }
  }

  const remove = async (codigo: string) => {
    if (!isAdmin) {
      onError(new Error('Solo el administrador puede eliminar facturas'))
      return
    }
    if (!confirmDelete('la factura', codigo)) return
    try {
      await api(`/facturas/${codigo}`, { method: 'DELETE' })
      onSuccess('Factura eliminada')
      load()
    } catch (exception) {
      onError(exception)
    }
  }

  const formatMoney = (value: number) => `$${Number(value || 0).toFixed(2)}`
  const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100
  const subtotalEstimado = roundMoney(lineas.reduce((acumulado, linea) => {
    const producto = productos.find(item => item.codigo === linea.cod_producto)
    return acumulado + (producto ? roundMoney(Number(producto.precio) * linea.cantidad) : 0)
  }, 0))
  const descuentoEstimado = Math.min(Math.max(form.descuento, 0), subtotalEstimado)
  const baseImponibleEstimada = roundMoney(subtotalEstimado - descuentoEstimado)
  const ivaEstimado = roundMoney(baseImponibleEstimada * IVA_RATE)
  const totalEstimado = roundMoney(baseImponibleEstimada + ivaEstimado)

  return (
    <section className="section-view">
      <PageHeading icon="receipt" eyebrow="VENTAS Y DOCUMENTOS" title="Facturación" description={isAdmin ? 'Registra facturas con sus productos y revisa automáticamente impuestos y totales.' : 'Consulta las facturas registradas. Solo el administrador puede crear o eliminar facturas.'} metric={`${facturas.length} ${facturas.length === 1 ? 'factura' : 'facturas'}`} />
      {isAdmin && (
        <div className="invoice-tools">
        <section className="surface invoice-create">
          <div className="panel-heading">
            <div><span className="panel-kicker">DOCUMENTO Y ARTÍCULOS</span><h2>Nueva factura</h2></div>
            <span className="panel-icon"><Icon name="receipt" size={19} /></span>
          </div>
          <form className="invoice-form" onSubmit={crear}>
            <label className="field"><span>Código de factura</span><input required maxLength={20} placeholder="Ej. FAC-001" value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} /></label>
            <label className="field"><span>Fecha</span><div className="input-affix input-date"><Icon name="calendar" size={16} /><input required type="date" value={form.fecha} onChange={e => setForm({ ...form, fecha: e.target.value })} /></div></label>
            <label className="field"><span>Cliente</span><select required value={form.cod_cliente} onChange={e => setForm({ ...form, cod_cliente: Number(e.target.value) })}>
              <option value={0}>Selecciona un cliente</option>
              {clientes.map(cliente => <option key={cliente.codigo} value={cliente.codigo}>{cliente.nombre}</option>)}
            </select></label>
            <label className="field"><span>Descuento</span><div className="input-affix"><span>$</span><input type="number" min="0" step="0.01" value={form.descuento} onChange={e => setForm({ ...form, descuento: Number(e.target.value) })} /></div></label>
            <div className="invoice-draft-items">
              <div className="invoice-draft-heading">
                <strong>Productos de la factura</strong>
                <button className="button button-secondary invoice-add-line" type="button" onClick={agregarLinea}>
                  <Icon name="plus" size={15} />Agregar producto
                </button>
              </div>
              {lineas.map((linea, index) => (
                <div className="invoice-draft-line" key={linea.id}>
                  <label className="field">
                    <span>Producto {index + 1}</span>
                    <select required value={linea.cod_producto} onChange={event => actualizarLinea(linea.id, { cod_producto: Number(event.target.value) })}>
                      <option value={0}>Selecciona un producto</option>
                      {productos.map(producto => <option key={producto.codigo} value={producto.codigo}>{producto.nombre} · {formatMoney(Number(producto.precio))}</option>)}
                    </select>
                  </label>
                  <label className="field">
                    <span>Cantidad</span>
                    <input required type="number" min="1" max="10000" step="1" value={linea.cantidad} onChange={event => actualizarLinea(linea.id, { cantidad: Number(event.target.value) })} />
                  </label>
                  <button className="icon-button delete-action" type="button" title={`Quitar producto ${index + 1}`} aria-label={`Quitar producto ${index + 1}`} disabled={lineas.length === 1} onClick={() => quitarLinea(linea.id)}>
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              ))}
            </div>
            <div className="invoice-tax-note">
              <span className="invoice-tax-rate">{IVA_RATE * 100}%</span>
              <span><strong>IVA automático</strong><small>Se calcula sobre el subtotal menos el descuento.</small></span>
            </div>
            <div className="invoice-preview">
              <div><span>Subtotal estimado</span><strong>{formatMoney(subtotalEstimado)}</strong></div>
              <div><span>Descuento aplicado</span><strong>-{formatMoney(descuentoEstimado)}</strong></div>
              <div><span>IVA ({IVA_RATE * 100}%)</span><strong>{formatMoney(ivaEstimado)}</strong></div>
              <div className="invoice-preview-total"><span>Total estimado</span><strong>{formatMoney(totalEstimado)}</strong></div>
            </div>
            <button className="button button-primary" type="submit" disabled={saving}><Icon name="plus" size={17} />{saving ? 'Guardando…' : 'Crear factura con productos'}</button>
          </form>
        </section>

        </div>
      )}

      <div className="invoice-list-heading">
        <div><span className="panel-kicker">ACTIVIDAD RECIENTE</span><h2>Facturas registradas</h2></div>
        <span className="count-pill">{facturas.length} documentos</span>
      </div>
      {facturas.length === 0 ? (
        <section className="surface invoice-empty"><EmptyState title="Aún no hay facturas" description={isAdmin ? 'Crea una factura con al menos un producto para comenzar.' : 'No hay facturas registradas para consultar.'} /></section>
      ) : (
        <div className="invoice-grid">
          {facturas.map(factura => {
            const cliente = clientes.find(item => item.codigo === factura.cod_cliente)
            const items = factura.detalles_factura ?? []
            const subtotal = Number(factura.total || 0)
            const descuentoAplicado = Math.min(Math.max(Number(factura.descuento || 0), 0), subtotal)
            return (
              <article className="surface invoice-card" key={factura.codigo}>
                <div className="invoice-card-head">
                  <span className="invoice-symbol"><Icon name="receipt" size={18} /></span>
                  <div className="invoice-title"><strong>{factura.codigo}</strong><span><Icon name="calendar" size={13} /> {String(factura.fecha).slice(0, 10)}</span></div>
                  {isAdmin && <button className="icon-button delete-action invoice-delete" title="Eliminar factura" aria-label={`Eliminar factura ${factura.codigo}`} onClick={() => void remove(factura.codigo)}><Icon name="trash" size={16} /></button>}
                </div>
                <div className="invoice-client"><span>CLIENTE</span><strong>{cliente?.nombre || `Cliente #${factura.cod_cliente}`}</strong></div>
                <div className="invoice-items">
                  {items.length ? items.map(item => {
                    const producto = productos.find(entry => entry.codigo === item.cod_producto)
                    return <div className="invoice-line" key={item.codigo}><span>{producto?.nombre || `Producto #${item.cod_producto}`} <small>× {item.cantidad}</small></span><strong>{formatMoney(item.subtotal)}</strong></div>
                  }) : <span className="no-items">Sin artículos todavía</span>}
                </div>
                <div className="invoice-breakdown">
                  <div><span>Subtotal</span><strong>{formatMoney(subtotal)}</strong></div>
                  <div><span>Descuento aplicado</span><strong>-{formatMoney(descuentoAplicado)}</strong></div>
                  <div><span>IVA ({IVA_RATE * 100}%)</span><strong>{formatMoney(factura.iva)}</strong></div>
                </div>
                <div className="invoice-total"><span>Total a pagar</span><strong>{formatMoney(factura.total_a_pagar)}</strong></div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default App
