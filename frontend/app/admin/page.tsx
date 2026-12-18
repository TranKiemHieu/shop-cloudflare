"use client";

import { useState, useEffect, useRef } from "react";
import { productsApi, categoriesApi, ordersApi, adminToken, Product, Category, Order, ProductInput, formatPrice } from "@/lib/api";

type Tab = "products" | "orders";
type ModalMode = "create" | "edit";
/** checking: asking the server; needed: ask for the token; locked: server has no token set. */
type Access = "checking" | "ok" | "needed" | "locked";

const EMPTY_FORM = {
  name: "", description: "", price: "", original_price: "",
  category_id: "", stock: "", sizes: "", is_featured: false, image_data: "",
};

/** Our own image endpoint is not something to paste back as an image URL. */
const isOwnImageUrl = (url: string | null) => !!url && /\/api\/products\/\d+\/image$/.test(url);

export default function AdminPage() {
  const [access, setAccess] = useState<Access>("checking");
  const [accessError, setAccessError] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [tab, setTab] = useState<Tab>("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; mode: ModalMode; product?: Product }>({ open: false, mode: "create" });
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageChanged, setImageChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  /** Returns false (and shows the token form) when the server refuses the token. */
  const checkAuth = (status: number, error?: string): boolean => {
    if (status === 401) {
      const hadToken = adminToken.get() !== null;
      adminToken.clear();
      setAccess("needed");
      setAccessError(hadToken ? "Mã quản lý không còn đúng. Nhập lại mã để tiếp tục." : "");
      return false;
    }
    if (status === 503) {
      setAccess("locked");
      setAccessError(error ?? "");
      return false;
    }
    return true;
  };

  const fetchData = async () => {
    setLoading(true);
    const [pRes, cRes] = await Promise.all([productsApi.list({ limit: 100 }), categoriesApi.list()]);
    setProducts(pRes.data ?? []);
    setCategories(cRes.data ?? []);
    setLoading(false);
  };

  const fetchOrders = async (): Promise<boolean> => {
    const res = await ordersApi.list();
    if (!checkAuth(res.status, res.error)) return false;
    setOrders(res.data ?? []);
    return true;
  };

  const start = async () => {
    setAccess("checking");
    if (await fetchOrders()) {
      setAccess("ok");
      fetchData();
    }
  };

  useEffect(() => { start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (tab === "orders" && access === "ok") fetchOrders();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const submitToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    adminToken.set(tokenInput.trim());
    const res = await ordersApi.list();
    if (res.status === 401) {
      adminToken.clear();
      setAccessError("Mã quản lý không đúng. Kiểm tra lại ADMIN_TOKEN rồi nhập lại.");
      return;
    }
    if (!checkAuth(res.status, res.error)) return;
    setOrders(res.data ?? []);
    setTokenInput("");
    setAccessError("");
    setAccess("ok");
    fetchData();
  };

  const signOut = () => {
    adminToken.clear();
    setAccess("needed");
    setOrders([]);
  };

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setImagePreview("");
    setImageChanged(false);
    setModal({ open: true, mode: "create" });
  };

  const openEdit = (p: Product) => {
    setForm({
      name: p.name,
      description: p.description ?? "",
      price: String(p.price),
      original_price: String(p.original_price ?? ""),
      category_id: String(p.category_id ?? ""),
      stock: String(p.stock),
      sizes: p.sizes.join(", "),
      is_featured: p.is_featured,
      image_data: isOwnImageUrl(p.image_url) ? "" : p.image_url ?? "",
    });
    setImagePreview(p.image_url ?? "");
    setImageChanged(false);
    setModal({ open: true, mode: "edit", product: p });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Ảnh lớn hơn 5MB. Chọn ảnh nhỏ hơn.", "error");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setImagePreview(result);
      setImageChanged(true);
      setForm((f) => ({ ...f, image_data: result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.price) {
      showToast("Nhập tên và giá bán trước khi lưu", "error");
      return;
    }
    setSaving(true);
    const payload: ProductInput = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: Number(form.price),
      original_price: form.original_price ? Number(form.original_price) : null,
      category_id: form.category_id ? parseInt(form.category_id) : null,
      stock: form.stock ? parseInt(form.stock) : 0,
      sizes: form.sizes.split(",").map((s) => s.trim()).filter(Boolean),
      is_featured: form.is_featured,
    };
    // Only send the image when it changed, so an untouched upload stays as it is.
    if (modal.mode === "create" || imageChanged) payload.image_data = form.image_data || null;

    const res = modal.mode === "create"
      ? await productsApi.create(payload)
      : await productsApi.update(modal.product!.id, payload);
    setSaving(false);
    if (!checkAuth(res.status, res.error)) return;

    if (res.success) {
      showToast(modal.mode === "create" ? "Đã thêm sản phẩm" : "Đã lưu thay đổi");
      setModal({ open: false, mode: "create" });
      fetchData();
    } else {
      showToast(res.error ?? "Chưa lưu được sản phẩm", "error");
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Xóa sản phẩm "${name}"? Không hoàn tác được.`)) return;
    const res = await productsApi.delete(id);
    if (!checkAuth(res.status, res.error)) return;
    if (res.success) { showToast("Đã xóa sản phẩm"); fetchData(); }
    else showToast(res.error ?? "Chưa xóa được sản phẩm", "error");
  };

  const handleStatusChange = async (orderId: number, status: string) => {
    const res = await ordersApi.updateStatus(orderId, status);
    if (!checkAuth(res.status, res.error)) return;
    if (!res.success) showToast(res.error ?? "Chưa đổi được trạng thái", "error");
    else showToast(status === "cancelled" ? "Đã hủy đơn, hàng đã trả lại tồn kho" : "Đã cập nhật trạng thái");
    fetchOrders();
    fetchData();
  };

  const STATUS_LABELS: Record<string, string> = {
    pending: "Chờ xác nhận", confirmed: "Đã xác nhận",
    shipping: "Đang giao", delivered: "Đã giao", cancelled: "Đã hủy",
  };

  if (access !== "ok") {
    return (
      <div className="container admin-page">
        <div className="page-head">
          <div>
            <h1>Quản lý cửa hàng</h1>
            <p>Khu vực này chỉ dành cho người quản lý cửa hàng.</p>
          </div>
        </div>
        {access === "checking" && <p className="muted">Đang kiểm tra quyền truy cập…</p>}
        {access === "locked" && (
          <div className="notice notice-error" role="alert" style={{ maxWidth: "60ch" }}>
            {accessError || "Máy chủ chưa cấu hình ADMIN_TOKEN."} Đặt ADMIN_TOKEN cho backend
            (file backend/.dev.vars khi chạy local, hoặc wrangler secret put ADMIN_TOKEN khi deploy) rồi tải lại trang.
          </div>
        )}
        {access === "needed" && (
          <form onSubmit={submitToken} style={{ maxWidth: 420, display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-token">Mã quản lý</label>
              <input
                id="admin-token"
                className="form-input"
                type="password"
                autoComplete="current-password"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                aria-invalid={accessError ? true : undefined}
                aria-describedby={accessError ? "token-error" : "token-hint"}
              />
              {accessError
                ? <span id="token-error" className="form-error">{accessError}</span>
                : <span id="token-hint" className="form-hint">Là giá trị ADMIN_TOKEN đã đặt cho backend. Mã chỉ lưu trong tab này.</span>}
            </div>
            <button className="btn btn-primary" type="submit" disabled={!tokenInput.trim()}>Mở trang quản lý</button>
          </form>
        )}
      </div>
    );
  }

  return (
    <>
      <style>{`
        .admin-page { padding: 0 0 80px; min-height: 80vh; }
        .status-select { width: auto; min-width: 150px; padding: 6px 34px 6px 12px; font-size: 13px; }
        .table-name { font-weight: 600; }
        .admin-header {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 32px; flex-wrap: wrap; gap: 16px;
        }
        .tab-bar {
          display: inline-flex; gap: 4px; padding: 4px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 999px;
          margin-bottom: 28px;
        }
        .tab-btn {
          padding: 9px 20px; border-radius: 999px;
          font-size: 14px; font-weight: 500;
          cursor: pointer; border: none;
          background: transparent;
          color: var(--text-secondary);
          transition: var(--transition-fast);
          display: flex; align-items: center; gap: 8px;
        }
        .tab-btn[aria-selected="true"] { background: var(--text-primary); color: var(--on-accent); font-weight: 600; }
        .tab-btn:hover:not([aria-selected="true"]) { background: var(--bg-secondary); color: var(--text-primary); }
        /* Stats */
        .admin-stats {
          display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 28px;
        }
        .admin-stats > div, .stat-card {
          background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-md);
          padding: 20px; display: flex; flex-direction: column; gap: 8px;
        }
        .admin-stats dt, .stat-card-label { font-size: 14px; font-weight: 500; color: var(--text-secondary); }
        .admin-stats dd, .stat-card-value { font-size: 36px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.1; color: var(--text-primary); font-family: var(--font-display); }
        /* Table */
        .admin-table-wrap {
          background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-md); overflow: hidden;
        }
        .admin-table { width: 100%; border-collapse: collapse; }
        .admin-table th {
          padding: 12px 16px; text-align: left; font-size: 13px; font-weight: 600;
          color: var(--text-secondary);
          background: var(--bg-secondary); border-bottom: 1px solid var(--border);
        }
        .admin-table td { padding: 14px 16px; border-bottom: 1px solid var(--border); font-size: 14px; }
        .admin-table tr:last-child td { border-bottom: none; }
        .admin-table tr:hover td { background: var(--bg-card-hover); }
        .table-img {
          width: 48px; height: 58px; border-radius: 6px; overflow: hidden;
          background: var(--bg-secondary); flex-shrink: 0;
        }
        .table-img img { width: 100%; height: 100%; object-fit: cover; }
        .table-name { font-weight: 600; max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        /* Modal */
        .modal-overlay {
          position: fixed; inset: 0; background: rgba(27,32,48,0.45);
          backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center;
          z-index: 200; padding: 20px;
        }
        .modal-box {
          background: var(--bg-card); border: 1px solid var(--border-hover);
          border-radius: var(--radius-lg); width: 100%; max-width: 640px; box-shadow: var(--shadow-lg);
          max-height: 90vh; overflow-y: auto; animation: fadeIn 0.25s ease;
        }
        .modal-header {
          padding: 24px 28px 20px; border-bottom: 1px solid var(--border);
          display: flex; align-items: center; justify-content: space-between;
          position: sticky; top: 0; background: var(--bg-card); z-index: 1;
        }
        .modal-header h3 { font-family: var(--font-display); font-size: 26px; letter-spacing: -0.02em; }
        .modal-close {
          width: 36px; height: 36px;
          display: flex; align-items: center; justify-content: center;
          border-radius: 50%; border: 1px solid var(--border);
          background: transparent; color: var(--text-secondary);
          cursor: pointer; font-size: 18px; transition: var(--transition-fast);
        }
        .modal-close:hover { background: var(--bg-secondary); color: var(--error); }
        .modal-body { padding: 24px 28px; display: flex; flex-direction: column; gap: 16px; }
        .modal-footer {
          padding: 20px 28px; border-top: 1px solid var(--border);
          display: flex; gap: 12px; justify-content: flex-end;
          position: sticky; bottom: 0; background: var(--bg-card);
        }
        /* Image upload */
        .img-upload-area {
          border: 2px dashed var(--border); border-radius: var(--radius-sm);
          padding: 20px; text-align: center; cursor: pointer; width: 100%; display: block;
          transition: var(--transition-fast);
        }
        .img-upload-area:hover { border-color: var(--gold); background: var(--gold-glow); }
        .img-upload-area:focus-visible { border-color: var(--gold); }
        .img-preview {
          width: 100%; max-height: 200px; object-fit: cover;
          border-radius: var(--radius-sm); margin-top: 12px;
        }
        /* Toast */
        .toast-wrap {
          position: fixed; bottom: 24px; right: 24px; z-index: 300;
          animation: slideInRight 0.3s ease;
        }
        .toast-msg {
          background: var(--bg-card); border: 1px solid var(--border);
          border-radius: var(--radius-sm); padding: 14px 20px;
          font-size: 14px; box-shadow: var(--shadow-lg);
          display: flex; align-items: center; gap: 10px; min-width: 280px;
        }
        .toast-msg.success { border-left: 3px solid var(--success); }
        .toast-msg.error { border-left: 3px solid var(--error); }
        @media (max-width: 900px) {
          .admin-stats { grid-template-columns: 1fr 1fr; }
          .admin-table-wrap { overflow-x: auto; }
        }
        @media (max-width: 480px) {
          .admin-stats { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="admin-page">
        <div className="container">
          <div className="page-head">
            <div>
              <h1>Quản lý cửa hàng</h1>
              <p>Thêm, sửa sản phẩm và cập nhật trạng thái đơn hàng.</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={signOut}>Khóa trang quản lý</button>
          </div>

          <dl className="admin-stats">
            <div><dt>Sản phẩm</dt><dd>{products.length}</dd></div>
            <div><dt>Danh mục</dt><dd>{categories.length}</dd></div>
            <div><dt>Đơn hàng</dt><dd>{orders.length}</dd></div>
            <div>
              <dt>Doanh thu (trừ đơn hủy)</dt>
              <dd>{formatPrice(orders.filter(o => o.status !== "cancelled").reduce((s, o) => s + o.total, 0))}</dd>
            </div>
          </dl>

          <div className="tab-bar" role="tablist" aria-label="Khu vực quản lý">
            <button role="tab" className="tab-btn" aria-selected={tab === "products"} onClick={() => setTab("products")}>
              Sản phẩm
            </button>
            <button role="tab" className="tab-btn" aria-selected={tab === "orders"} onClick={() => setTab("orders")}>
              Đơn hàng
            </button>
          </div>

          {/* Products Tab */}
          {tab === "products" && (
            <>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "16px" }}>
                <button className="btn btn-primary" onClick={openCreate}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                  Thêm sản phẩm
                </button>
              </div>

              <div className="admin-table-wrap">
                {loading ? (
                  <div style={{ padding: "40px", textAlign: "center", color: "var(--text-secondary)" }}>Đang tải…</div>
                ) : (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Sản phẩm</th>
                        <th>Giá</th>
                        <th>Danh mục</th>
                        <th>Tồn kho</th>
                        <th>Trang chủ</th>
                        <th><span className="sr-only">Thao tác</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                              <div className="table-img">
                                {p.image_url
                                  ? <img src={p.image_url} alt="" />
                                  : <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }} aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>
                                }
                              </div>
                              <span className="table-name">{p.name}</span>
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{formatPrice(p.price)}</div>
                            {p.original_price && (
                              <div style={{ fontSize: "12px", color: "var(--text-secondary)", textDecoration: "line-through" }}>
                                {formatPrice(p.original_price)}
                              </div>
                            )}
                          </td>
                          <td style={{ color: "var(--text-secondary)" }}>{p.category_name ?? "—"}</td>
                          <td>
                            <span style={{ color: p.stock === 0 ? "var(--error)" : p.stock < 10 ? "var(--warning)" : "var(--success)", fontWeight: 600 }}>
                              {p.stock}
                            </span>
                          </td>
                          <td>
                            {p.is_featured ? <span>Có</span> : <span style={{ color: "var(--text-secondary)" }}>—</span>}
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: "8px" }}>
                              <button className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}>Sửa</button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id, p.name)}>Xóa</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {products.length === 0 && (
                        <tr><td colSpan={6} style={{ textAlign: "center", padding: "40px", color: "var(--text-secondary)" }}>
                          Chưa có sản phẩm. Bấm “Thêm sản phẩm” để bắt đầu.
                        </td></tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* Orders Tab */}
          {tab === "orders" && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>#</th><th>Khách hàng</th><th>SĐT</th><th>Thành phố</th>
                    <th>Tổng</th><th>Trạng thái</th><th>Ngày</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td style={{ color: "var(--text-primary)", fontWeight: 700 }}>#{o.id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{o.customer_name}</div>
                        <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{o.email}</div>
                      </td>
                      <td style={{ color: "var(--text-secondary)" }}>{o.phone}</td>
                      <td style={{ color: "var(--text-secondary)" }}>{o.city}</td>
                      <td style={{ fontWeight: 700, color: "var(--text-primary)" }}>{formatPrice(o.total)}</td>
                      <td>
                        <select
                          className="form-input status-select"
                          aria-label={`Trạng thái đơn #${o.id}`}
                          value={o.status}
                          onChange={(e) => handleStatusChange(o.id, e.target.value)}
                        >
                          {Object.entries(STATUS_LABELS).map(([v, l]) => (
                            <option key={v} value={v}>{l}</option>
                          ))}
                        </select>
                      </td>
                      <td style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                        {new Date(o.created_at).toLocaleDateString("vi-VN")}
                      </td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr><td colSpan={7} style={{ textAlign: "center", padding: "40px", color: "var(--text-secondary)" }}>
                      Chưa có đơn hàng nào
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {modal.open && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setModal({ open: false, mode: "create" }); }}>
          <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-header">
              <h3 id="modal-title">{modal.mode === "create" ? "Thêm sản phẩm" : "Sửa sản phẩm"}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal({ open: false, mode: "create" })}>Đóng</button>
            </div>

            <div className="modal-body">
              {/* Image Upload */}
              <div className="form-group">
                <span className="form-label">Ảnh sản phẩm</span>
                <button type="button" className="img-upload-area" onClick={() => fileRef.current?.click()}>
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="img-preview" />
                  ) : (
                    <>
                      <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>Bấm để chọn ảnh từ máy</p>
                      <p style={{ color: "var(--text-secondary)", fontSize: "12px", marginTop: "4px" }}>JPG, PNG, WEBP (tối đa 5MB)</p>
                    </>
                  )}
                </button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
                {imagePreview && (
                  <button className="btn btn-ghost btn-sm" style={{ marginTop: "8px" }}
                    onClick={() => { setImagePreview(""); setImageChanged(true); setForm(f => ({ ...f, image_data: "" })); if (fileRef.current) fileRef.current.value = ""; }}>
                    Bỏ ảnh này
                  </button>
                )}
                <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                  Hoặc dán đường dẫn ảnh:
                </p>
                <input
                  className="form-input"
                  aria-label="Đường dẫn ảnh"
                  placeholder="https://example.com/image.jpg"
                  value={form.image_data.startsWith("data:") ? "" : form.image_data}
                  onChange={(e) => {
                    setImageChanged(true);
                    setForm(f => ({ ...f, image_data: e.target.value }));
                    setImagePreview(e.target.value);
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                  <label className="form-label" htmlFor="p-name">Tên sản phẩm (bắt buộc)</label>
                  <input id="p-name" className="form-input" placeholder="Ví dụ: Áo sơ mi linen trắng" value={form.name}
                    onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="p-price">Giá bán, đồng (bắt buộc)</label>
                  <input id="p-price" className="form-input" type="number" placeholder="450000" value={form.price}
                    onChange={(e) => setForm(f => ({ ...f, price: e.target.value }))} />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="p-orig">Giá gốc, đồng</label>
                  <input id="p-orig" className="form-input" type="number" placeholder="600000" value={form.original_price}
                    onChange={(e) => setForm(f => ({ ...f, original_price: e.target.value }))} />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="p-cat">Danh mục</label>
                  <select id="p-cat" className="form-input" value={form.category_id}
                    onChange={(e) => setForm(f => ({ ...f, category_id: e.target.value }))}>
                    <option value="">Chọn danh mục</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="p-stock">Tồn kho</label>
                  <input id="p-stock" className="form-input" type="number" placeholder="50" value={form.stock}
                    onChange={(e) => setForm(f => ({ ...f, stock: e.target.value }))} />
                </div>

                <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                  <label className="form-label" htmlFor="p-sizes">Size, cách nhau bằng dấu phẩy</label>
                  <input id="p-sizes" className="form-input" placeholder="S, M, L, XL hoặc 28, 29, 30, 31" value={form.sizes}
                    onChange={(e) => setForm(f => ({ ...f, sizes: e.target.value }))} />
                </div>

                <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                  <label className="form-label" htmlFor="p-desc">Mô tả</label>
                  <textarea id="p-desc" className="form-input" rows={3} placeholder="Mô tả chi tiết sản phẩm..."
                    value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                    style={{ resize: "vertical" }} />
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <input type="checkbox" id="is_featured" checked={form.is_featured}
                    onChange={(e) => setForm(f => ({ ...f, is_featured: e.target.checked }))}
                    style={{ width: "16px", height: "16px", accentColor: "var(--text-primary)" }} />
                  <label className="form-label" htmlFor="is_featured" style={{ fontSize: "14px", cursor: "pointer" }}>
                    Hiện trong mục “Được chọn nhiều” ở trang chủ
                  </label>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal({ open: false, mode: "create" })}>Hủy</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? "Đang lưu…" : modal.mode === "create" ? "Thêm sản phẩm" : "Lưu thay đổi"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type === "error" ? "toast-error" : "toast-success"}`} role="status">
            {toast.msg}
          </div>
        </div>
      )}
    </>
  );
}
