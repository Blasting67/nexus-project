import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePlatform } from '../context/PlatformContext'
import { userService } from '../services/userService'

export const SettingsPage: React.FC = () => {
  const { user, isGuest, updateUserProfile, logout, showToast } = usePlatform()
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [isSavingProfile, setIsSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSavingPassword, setIsSavingPassword] = useState(false)

  const [showDeactivate, setShowDeactivate] = useState(false)
  const [deactivatePassword, setDeactivatePassword] = useState('')
  const [isDeactivating, setIsDeactivating] = useState(false)

  const navigate = useNavigate()

  useEffect(() => {
    setName(user.name)
    setEmail(user.email)
  }, [user.name, user.email])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim()) {
      showToast('Nombre y correo son obligatorios.', 'error')
      return
    }
    if (!user.id || isGuest) {
      updateUserProfile({ name: name.trim(), email: email.trim() })
      showToast('Ajustes guardados', 'success')
      return
    }
    setIsSavingProfile(true)
    try {
      const updated = await userService.updateUser(user.id, { name: name.trim(), email: email.trim() })
      updateUserProfile({ name: updated.name, email: updated.email })
      showToast('Ajustes guardados', 'success')
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'No se pudieron guardar los ajustes', 'error')
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user.id || isGuest) return
    if (newPassword.length < 6) {
      showToast('La nueva contraseña debe tener al menos 6 caracteres.', 'error')
      return
    }
    if (newPassword !== confirmPassword) {
      showToast('Las contraseñas nuevas no coinciden.', 'error')
      return
    }
    setIsSavingPassword(true)
    try {
      await userService.updatePassword(user.id, currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      showToast('Contraseña actualizada', 'success')
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar la contraseña', 'error')
    } finally {
      setIsSavingPassword(false)
    }
  }

  const handleDeactivate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user.id || isGuest || !deactivatePassword) return
    setIsDeactivating(true)
    try {
      await userService.deactivateAccount(user.id, deactivatePassword)
      logout()
      showToast('Tu cuenta ha sido desactivada.', 'info')
      navigate('/')
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'No se pudo desactivar la cuenta', 'error')
    } finally {
      setIsDeactivating(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="max-w-2xl mx-auto py-4 space-y-8">
      <div className="border-b border-[var(--border)] pb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--text)] tracking-tight">
          Configuración
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Ajustes de cuenta, seguridad y preferencias de sesión.
        </p>
      </div>

      <form onSubmit={handleSave} className="platform-card p-6 space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
          Datos de Usuario
        </h2>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              Nombre
            </label>
            <input
              type="text"
              required
              disabled={isSavingProfile}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="platform-input"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              Correo Electrónico
            </label>
            <input
              type="email"
              required
              disabled={isSavingProfile}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="platform-input"
            />
          </div>

          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              Usuario
            </label>
            <input
              type="text"
              disabled
              value={user.username}
              className="platform-input opacity-50 cursor-not-allowed font-mono"
            />
          </div>

          <div className="pt-2 text-right">
            <button type="submit" disabled={isSavingProfile} className="platform-btn-primary py-1.5 px-4 text-xs font-semibold disabled:opacity-60">
              {isSavingProfile ? (
                <>
                  <i className="fa-solid fa-circle-notch fa-spin mr-1.5"></i>
                  Guardando...
                </>
              ) : (
                'Guardar cambios'
              )}
            </button>
          </div>
        </div>
      </form>

      {!isGuest && user.id && (
        <form onSubmit={handlePasswordSubmit} className="platform-card p-6 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
            Seguridad y Contraseña
          </h2>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                Contraseña actual
              </label>
              <input
                type="password"
                required
                disabled={isSavingPassword}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="platform-input"
              />
            </div>

            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                Nueva contraseña (mínimo 6 caracteres)
              </label>
              <input
                type="password"
                required
                minLength={6}
                disabled={isSavingPassword}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="platform-input"
              />
            </div>

            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                Confirmar nueva contraseña
              </label>
              <input
                type="password"
                required
                minLength={6}
                disabled={isSavingPassword}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="platform-input"
              />
            </div>

            <div className="pt-2 text-right">
              <button type="submit" disabled={isSavingPassword} className="platform-btn-primary py-1.5 px-4 text-xs font-semibold disabled:opacity-60">
                {isSavingPassword ? (
                  <>
                    <i className="fa-solid fa-circle-notch fa-spin mr-1.5"></i>
                    Actualizando...
                  </>
                ) : (
                  'Cambiar contraseña'
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="platform-card p-6 space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
          Sesión
        </h2>

        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-[var(--text-muted)]">
            Cerrar la sesión actual en este navegador.
          </p>

          <button
            type="button"
            onClick={handleLogout}
            className="platform-btn-secondary py-1.5 px-3 text-xs text-rose-400 hover:bg-rose-500/10"
          >
            Cerrar Sesión
          </button>
        </div>

        {!isGuest && user.id && (
          <div className="border-t border-[var(--border)] pt-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-rose-400">Desactivar cuenta</div>
                <p className="text-xs text-[var(--text-muted)]">
                  Deshabilita el acceso a tu cuenta y cierra tus sesiones activas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeactivate((prev) => !prev)}
                className="platform-btn-secondary py-1.5 px-3 text-xs text-rose-400 hover:bg-rose-500/10 shrink-0"
              >
                {showDeactivate ? 'Cancelar' : 'Desactivar'}
              </button>
            </div>

            {showDeactivate && (
              <form onSubmit={handleDeactivate} className="flex flex-wrap items-end gap-3 pt-1">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    Confirma tu contraseña
                  </label>
                  <input
                    type="password"
                    required
                    disabled={isDeactivating}
                    value={deactivatePassword}
                    onChange={(e) => setDeactivatePassword(e.target.value)}
                    className="platform-input"
                    placeholder="Contraseña actual"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isDeactivating || !deactivatePassword}
                  className="platform-btn-secondary py-2 px-4 text-xs font-semibold text-rose-400 border-rose-500/40 hover:bg-rose-500/10 disabled:opacity-50"
                >
                  {isDeactivating ? 'Desactivando...' : 'Confirmar desactivación'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
