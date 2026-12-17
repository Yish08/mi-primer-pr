import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import UserForm from "../components/Admin/UserForm/UserForm";
import Badge from "../components/common/Badge/Badge";
import Button from "../components/common/Button";
import ErrorMessage from "../components/common/ErrorMessage/ErrorMessage";
import Icon from "../components/common/Icon/Icon";
import Loading from "../components/common/Loading/Loading";
import { getFetchErrorMessage } from "../hooks/useFetch";
import {
  createUser,
  deleteUser,
  getAllUsers,
  updateUser,
} from "../services/usersService";
import { getCurrentUser } from "../utils/auth";
import "./AdminProducts.css";
import "./AdminCategories.css";
import "./AdminUsers.css";

const USERS_QUERY_KEY = ["admin", "users"];

const formatDate = (iso) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U";

const getApiError = (err, fallback) => {
  const data = err.response?.data;
  if (data?.errors?.length) return data.errors.map((e) => e.msg).join(". ");
  return data?.message || fallback;
};

export default function AdminUsers() {
  const queryClient = useQueryClient();
  const formRef = useRef(null);
  const currentUser = getCurrentUser();
  const currentUserId = currentUser?.userId ? String(currentUser.userId) : null;

  const [roleFilter, setRoleFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [formMode, setFormMode] = useState(null); // null | "create" | "edit"
  const [editingUser, setEditingUser] = useState(null);
  const [busyUserId, setBusyUserId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const {
    data: users = [],
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: USERS_QUERY_KEY,
    queryFn: getAllUsers,
  });

  const error = queryError
    ? getFetchErrorMessage(queryError, {
        defaultErrorMessage: "No se pudieron cargar los usuarios",
        preferBackendMessage: true,
      })
    : null;

  const closeForm = () => {
    setFormMode(null);
    setEditingUser(null);
  };

  const createUserMutation = useMutation({
    mutationFn: (payload) => createUser(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(USERS_QUERY_KEY, (prev = []) => [
        created,
        ...prev,
      ]);
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      closeForm();
      setFeedback({
        type: "success",
        text: `Usuario "${created.name}" creado correctamente.`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        text: getApiError(err, "No se pudo guardar el usuario"),
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, payload }) => updateUser(id, payload),
    onSuccess: (updated, variables) => {
      queryClient.setQueryData(USERS_QUERY_KEY, (prev = []) =>
        prev.map((u) => (u._id === updated._id ? updated : u)),
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      if (variables.closeAfter) {
        closeForm();
      }
      setFeedback({
        type: "success",
        text:
          variables.successMessage ||
          `Usuario "${updated.name}" actualizado correctamente.`,
      });
    },
    onError: (err, variables) => {
      setFeedback({
        type: "error",
        text: getApiError(
          err,
          variables.errorFallback || "No se pudo guardar el usuario",
        ),
      });
    },
    onSettled: () => {
      setBusyUserId(null);
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (user) => deleteUser(user._id),
    onMutate: (user) => {
      setBusyUserId(user._id);
      setFeedback(null);
    },
    onSuccess: (_data, user) => {
      queryClient.setQueryData(USERS_QUERY_KEY, (prev = []) =>
        prev.filter((u) => u._id !== user._id),
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      if (editingUser?._id === user._id) {
        closeForm();
      }
      setFeedback({
        type: "success",
        text: `Usuario "${user.name}" eliminado.`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        text: getApiError(err, "No se pudo eliminar el usuario"),
      });
    },
    onSettled: () => {
      setBusyUserId(null);
    },
  });

  const adminCount = useMemo(
    () => users.filter((u) => u.role === "admin").length,
    [users],
  );
  const customerCount = users.length - adminCount;

  const filteredUsers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== "all" && user.role !== roleFilter) return false;
      if (!query) return true;
      return (
        (user.name || "").toLowerCase().includes(query) ||
        (user.email || "").toLowerCase().includes(query) ||
        (user.phone || "").toLowerCase().includes(query)
      );
    });
  }, [users, roleFilter, searchTerm]);

  const formInitialValues = useMemo(() => {
    if (formMode !== "edit" || !editingUser) return undefined;
    return {
      name: editingUser.name ?? "",
      email: editingUser.email ?? "",
      phone: editingUser.phone ?? "",
      role: editingUser.role ?? "customer",
      password: "",
    };
  }, [formMode, editingUser]);

  const openCreateForm = () => {
    setEditingUser(null);
    setFormMode((prev) => (prev === "create" ? null : "create"));
    setFeedback(null);
  };

  const openEditForm = (user) => {
    setEditingUser(user);
    setFormMode("edit");
    setFeedback(null);
    formRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };

  const handleSubmitForm = async (payload) => {
    setFeedback(null);
    try {
      if (formMode === "edit" && editingUser) {
        await updateUserMutation.mutateAsync({
          id: editingUser._id,
          payload,
          closeAfter: true,
        });
      } else {
        await createUserMutation.mutateAsync(payload);
      }
    } catch {
      // Manejado en onError de la mutación
    }
  };

  const handleToggleRole = (user) => {
    if (String(user._id) === currentUserId) return;
    const nextRole = user.role === "admin" ? "customer" : "admin";
    const nextRoleLabel = nextRole === "admin" ? "Administrador" : "Cliente";

    setBusyUserId(user._id);
    setFeedback(null);
    updateUserMutation.mutate({
      id: user._id,
      payload: { role: nextRole },
      successMessage: `Rol de "${user.name}" cambiado a ${nextRoleLabel}.`,
      errorFallback: "No se pudo cambiar el rol del usuario",
    });
  };

  const handleDeleteUser = (user) => {
    if (String(user._id) === currentUserId) return;
    const confirmed = window.confirm(
      `¿Eliminar al usuario "${user.name}" (${user.email})? Esta acción no se puede deshacer.`,
    );
    if (!confirmed) return;
    deleteUserMutation.mutate(user);
  };

  const submitting =
    createUserMutation.isPending ||
    (updateUserMutation.isPending && busyUserId === null);

  if (loading) {
    return (
      <div className="admin-page">
        <Loading message="Cargando usuarios..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-page">
        <ErrorMessage message={error}>
          <Button variant="outline" onClick={() => refetch()}>
            Reintentar
          </Button>
        </ErrorMessage>
      </div>
    );
  }

  return (
    <div className="admin-page admin-users">
      <header className="admin-header">
        <div>
          <p className="eyebrow">Panel de administración</p>
          <h1>Usuarios</h1>
          <p className="admin-subtitle">
            {users.length} registrados · {adminCount} administradores ·{" "}
            {customerCount} clientes
          </p>
        </div>
        <div className="admin-header-actions">
          <Button variant="outline" onClick={() => refetch()}>
            <Icon name="refresh" size={16} />
            Actualizar
          </Button>
          <Button onClick={openCreateForm}>
            <Icon name="plus" size={16} />
            {formMode === "create" ? "Ocultar formulario" : "Nuevo usuario"}
          </Button>
        </div>
      </header>

      {feedback && (
        <div
          className={`admin-feedback admin-feedback--${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            className="admin-feedback-close"
            onClick={() => setFeedback(null)}
            aria-label="Cerrar aviso"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      )}

      {formMode && (
        <section ref={formRef} aria-label="Formulario de usuario">
          <UserForm
            key={editingUser?._id ?? "new-user"}
            initialValues={formInitialValues}
            isEdit={formMode === "edit"}
            isSelf={
              formMode === "edit" &&
              String(editingUser?._id) === String(currentUserId)
            }
            submitting={submitting}
            onSubmit={handleSubmitForm}
            onCancel={closeForm}
          />
        </section>
      )}

      <section className="admin-section-card" aria-label="Lista de usuarios">
        <div className="admin-toolbar">
          <div className="admin-role-filters" role="group" aria-label="Filtrar por rol">
            <button
              type="button"
              className={`admin-filter-pill${roleFilter === "all" ? " is-active" : ""}`}
              onClick={() => setRoleFilter("all")}
            >
              Todos ({users.length})
            </button>
            <button
              type="button"
              className={`admin-filter-pill${roleFilter === "admin" ? " is-active" : ""}`}
              onClick={() => setRoleFilter("admin")}
            >
              Admins ({adminCount})
            </button>
            <button
              type="button"
              className={`admin-filter-pill${roleFilter === "customer" ? " is-active" : ""}`}
              onClick={() => setRoleFilter("customer")}
            >
              Clientes ({customerCount})
            </button>
          </div>

          <div className="admin-search-box">
            <Icon name="search" size={16} />
            <input
              type="search"
              className="admin-search-input"
              placeholder="Buscar por nombre, correo o teléfono..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar usuarios"
            />
          </div>
        </div>

        {filteredUsers.length > 0 ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Teléfono</th>
                  <th>Rol</th>
                  <th>Registro</th>
                  <th className="admin-table-actions">Acciones de admin</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const isSelf = String(user._id) === currentUserId;
                  const isBusy = busyUserId === user._id;
                  const isAdminRole = user.role === "admin";
                  return (
                    <tr
                      key={user._id}
                      className={
                        editingUser?._id === user._id ? "is-editing-row" : ""
                      }
                    >
                      <td data-label="Usuario">
                        <div className="admin-user-cell">
                          <span className="admin-user-avatar" aria-hidden="true">
                            {getInitials(user.name)}
                          </span>
                          <div className="admin-user-info">
                            <span className="admin-user-name">
                              {user.name}
                              {isSelf && (
                                <span className="admin-self-tag">Tú</span>
                              )}
                            </span>
                            <span className="admin-user-email">
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td data-label="Teléfono">{user.phone || "—"}</td>
                      <td data-label="Rol">
                        <Badge
                          text={isAdminRole ? "Admin" : "Cliente"}
                          variant={isAdminRole ? "warning" : "info"}
                        />
                      </td>
                      <td data-label="Registro">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="admin-table-actions">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleToggleRole(user)}
                          disabled={isSelf || isBusy}
                          title={
                            isSelf
                              ? "No puedes cambiar tu propio rol"
                              : isAdminRole
                                ? "Cambiar a cliente"
                                : "Promover a administrador"
                          }
                        >
                          {isAdminRole ? "Hacer cliente" : "Hacer admin"}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditForm(user)}
                          disabled={isBusy}
                        >
                          Editar
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleDeleteUser(user)}
                          disabled={isSelf || isBusy}
                          title={
                            isSelf
                              ? "No puedes eliminar tu propia cuenta"
                              : "Eliminar usuario"
                          }
                        >
                          Eliminar
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="admin-empty">
            {users.length
              ? "No se encontraron usuarios con esos filtros."
              : "Todavía no hay usuarios registrados."}
          </p>
        )}
      </section>
    </div>
  );
}
